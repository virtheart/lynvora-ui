"use client";

import * as Sentry from "@sentry/nextjs";

/**
 * 显式上报的唯一入口。
 *
 * <p>同一个错误对象可能先后落到请求漏斗、业务 catch 与路由错误边界，
 * 重复 capture 只会在 Issue 里堆副本；这里用 WeakSet 认对象去重。
 *
 * <p>两类错误一律不报：用户主动取消（AbortError）与 4xx 业务失败——
 * 前者是操作不是缺陷，后者已经变成一句给人看的提示。5xx 与网络故障才进 Sentry。
 */
type CaptureContext = {
  tags?: Record<string, string>;
  fingerprint?: string[];
};

const reported = new WeakSet<object>();

function isAbort(error: unknown): boolean {
  if (!error || typeof error !== "object") {
    return false;
  }
  const { name, message } = error as { name?: unknown; message?: unknown };
  return name === "AbortError" || (typeof message === "string" && /aborted|AbortError/i.test(message));
}

function isBusinessFailure(error: unknown): boolean {
  if (!error || typeof error !== "object") {
    return false;
  }
  const { name, status } = error as { name?: unknown; status?: unknown };
  return name === "ApiError" && typeof status === "number" && status < 500;
}

export function captureOnce(error: unknown, context?: CaptureContext): void {
  if (isAbort(error) || isBusinessFailure(error)) {
    return;
  }
  if (typeof error === "object" && error !== null) {
    if (reported.has(error)) {
      return;
    }
    reported.add(error);
  }
  Sentry.captureException(error, context);
}
