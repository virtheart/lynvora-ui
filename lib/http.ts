"use client";

import { captureOnce } from "@/lib/sentry-capture";

/**
 * 后端请求的唯一出口：基址、统一信封、token 注入、失败形状都收在这一处。
 * 业务代码只调 {@link api}，不要各自 fetch——各写一遍，信封与 401 处理迟早会漂。
 *
 * <p>本模块不存登录态：token 由 auth 模块通过 {@link setTokenProvider} 提供一个读取函数
 * （每次请求现取，刷新页面、跨标签页换号都能拿到最新的），401 时通过
 * {@link setUnauthorizedHandler} 通知 auth 清理。依赖方向是 auth → http，单向，不成环。
 */

/**
 * 后端基址。默认同源相对路径 /api，由 next.config.ts 的 rewrites 代理到后端。
 *
 * <p>同源是刻意的：页面无论在 localhost、内网穿透域名还是生产域名下打开，接口都与页面
 * 同源——HTTPS 页面直接请求 http:// 后端会被浏览器当混合内容拦掉，跨域也要后端放行。
 * 确需直连另一个后端地址时才用 {@code NEXT_PUBLIC_API_BASE} 覆盖（构建期内联，换地址要重打镜像）。
 *
 * <p>导出给 SSE 这类不能用 {@link api} 封装的调用方复用：流式请求要自己拼 header 与解析事件，
 * 但基址必须和普通请求一致，否则覆盖基址后只有流式接口还在打同源。
 */
export const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "/api";

/** 后端失败：HTTP 状态码 + 一句给人看的原因。调用方 catch 它，别再解析响应体 */
export class ApiError extends Error {
  /**
   * @param status HTTP 状态码
   * @param message 后端给的提示
   * @param code   信封里的业务码。后端的业务异常统一走 HTTP 200 + body.code，
   *               要区分「没权限 / 不存在」只能看它，不能靠匹配提示文案
   */
  constructor(readonly status: number, message: string, readonly code?: number) {
    super(message);
    this.name = "ApiError";
  }
}

/** 后端成功与失败共用一个形状，所以判定只看 HTTP 状态与 code */
type Envelope<T> = { code: number; msg: string; data: T };

/** token 读取函数，由 auth 模块注册；请求时现取，不缓存副本 */
let tokenProvider: () => string | null = () => null;

export function setTokenProvider(provider: () => string | null): void {
  tokenProvider = provider;
}

/** 收到 401 时的动作（清本地登录态），由 auth 模块注册 */
let onUnauthorized: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  onUnauthorized = handler;
}

/**
 * 带 token 的 JSON 请求。成功返回信封里的 data；失败抛 {@link ApiError}
 * （401 会先触发清理登录态的钩子）。
 */
export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const token = tokenProvider();
  const method = (init?.method ?? "GET").toUpperCase();
  // FormData 让浏览器自己带 boundary 的 Content-Type，这里不能预设 JSON 头
  const isFormData = init?.body instanceof FormData;
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers: {
        ...(isFormData ? {} : { "Content-Type": "application/json" }),
        ...(token ? { Authorization: token } : {}),
        ...(init?.headers ?? {}),
      },
    });
  } catch (cause) {
    // 组件层大多把失败吞成一句提示，只有这里还能看到「哪个接口、什么方法」
    captureOnce(cause, { tags: { "api.path": path, "api.method": method } });
    throw cause;
  }
  const body = (await response.json().catch(() => null)) as Envelope<T> | null;
  if (!response.ok || body == null || body.code !== 200) {
    if (response.status === 401) onUnauthorized?.();
    // 2xx 却解析不出信封 = 代理/网关给了非预期响应，按网关故障上报，
    // 不能沿用 200 让上层把它当业务失败过滤掉
    const invalidEnvelope = response.ok && body == null;
    const error = new ApiError(
      invalidEnvelope ? 502 : response.status,
      body?.msg ?? "服务端异常，请稍后重试",
      body?.code,
    );
    if (response.status >= 500 || invalidEnvelope) {
      captureOnce(error, {
        tags: {
          "api.path": path,
          "api.method": method,
          "api.status": String(response.status),
          ...(invalidEnvelope ? { "api.reason": "invalid_envelope" } : {}),
        },
      });
    }
    throw error;
  }
  return body.data;
}

/** SSE/流式请求专用：api() 走的是整体 JSON 信封，流式端点要自己拼鉴权头 */
export function authHeaders(): Record<string, string> {
  const token = tokenProvider();
  return token ? { Authorization: token } : {};
}
