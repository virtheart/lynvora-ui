import type { ErrorEvent, EventHint } from "@sentry/nextjs";

/**
 * client / nodejs / edge 三个运行时共用的一份配置。
 *
 * <p>DSN 只从环境变量来，代码里不留副本：NEXT_PUBLIC_* 是构建期内联的，
 * 值由 build-push-lynvora-ui.sh 从根目录 .env 读出后传给 pnpm build
 * （与后端 SENTRY_DSN 并列放在同一处，换项目只改那一行）。
 *
 * <p>留空即不初始化 SDK：本地 `pnpm dev` 不配就不会往线上项目塞开发期的噪音。
 */
export const sentryDsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

/** 区分「本地 dev」与「线上产物」：NODE_ENV 在构建期就定了，不会混 */
export const sentryEnvironment =
  process.env.NEXT_PUBLIC_SENTRY_ENVIRONMENT ?? process.env.NODE_ENV ?? "production";

/**
 * 浏览器里那些「不是缺陷」的报错，按文案丢弃。
 *
 * <p>这几类是公认噪音：ResizeObserver 的循环提示由浏览器自己抛、用户点「停止生成」会 abort、
 * 部署换版后旧页面拉不到 chunk。留着只会把真问题挤下去。
 */
const IGNORED_MESSAGES = [
  "ResizeObserver loop limit exceeded",
  "ResizeObserver loop completed with undelivered notifications",
  "Non-Error promise rejection captured",
  "Failed to fetch dynamically imported module",
  "Importing a module script failed",
];

/** 后端业务失败：ApiError 且 4xx。这类已经变成一句给用户看的提示，不是缺陷 */
function isApiBusinessFailure(error: unknown): boolean {
  if (!error || typeof error !== "object") {
    return false;
  }
  const { name, status } = error as { name?: unknown; status?: unknown };
  return name === "ApiError" && typeof status === "number" && status < 500;
}

/** 用户主动取消（停止生成、切页面 abort）：不是错误 */
function isAbort(error: unknown): boolean {
  if (!error || typeof error !== "object") {
    return false;
  }
  const { name, message } = error as { name?: unknown; message?: unknown };
  return name === "AbortError" || (typeof message === "string" && /aborted|AbortError/i.test(message));
}

/** 离线时的网络失败：断网本身不是缺陷，恢复联网后用户会自己重试 */
function isOfflineNetworkError(error: unknown): boolean {
  if (typeof navigator === "undefined" || navigator.onLine) {
    return false;
  }
  const message = error instanceof Error ? error.message : "";
  return /Failed to fetch|Load failed|NetworkError/i.test(message);
}

/**
 * 把 URL 上的敏感查询参数抹掉。
 *
 * <p>微信扫码回调是 `?ticket=…` / `?pending_ticket=…` 落在页面地址上的，
 * 一旦进了 breadcrumb 或事件里的 url 字段，等于把一次性登录凭据写进第三方存储。
 */
export function scrubUrl(raw: string): string {
  const cut = raw.indexOf("?");
  if (cut < 0) {
    return raw;
  }
  const search = raw.slice(cut + 1);
  const hasSecret = /(^|&)(ticket|pending_ticket|code|state|token)=/i.test(search);
  return hasSecret ? `${raw.slice(0, cut)}?[已脱敏]` : raw;
}

/** 三个运行时共用的 beforeSend：丢噪音、抹 URL */
export function beforeSend(event: ErrorEvent, hint: EventHint): ErrorEvent | null {
  const error = hint.originalException;

  if (isApiBusinessFailure(error) || isAbort(error) || isOfflineNetworkError(error)) {
    return null;
  }

  const message = event.exception?.values?.[0]?.value ?? "";
  if (IGNORED_MESSAGES.some((pattern) => message.includes(pattern))) {
    return null;
  }

  if (event.request?.url) {
    event.request.url = scrubUrl(event.request.url);
  }
  return event;
}

/**
 * 只作用于浏览器端：面包屑里的 URL 也要脱敏。
 * fetch/xhr 面包屑带的是请求地址，navigation 面包屑带的是页面地址。
 */
export function beforeBreadcrumb(breadcrumb: { data?: Record<string, unknown>; message?: string }) {
  const data = breadcrumb.data;
  if (!data) {
    return breadcrumb;
  }
  for (const key of ["url", "from", "to"]) {
    const value = data[key];
    if (typeof value === "string") {
      data[key] = scrubUrl(value);
    }
  }
  return breadcrumb;
}
