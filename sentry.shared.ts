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
 * 发布版本，由 build-push-lynvora-ui.sh 按镜像版本注入（lynvora-ui@<version>）。
 *
 * <p>后端是 lynvora@<version>，两端在 Sentry 里能分辨；source map 上传时
 * 构建插件用同一个 SENTRY_RELEASE，事件与产物才能对上。
 */
export const sentryRelease = process.env.NEXT_PUBLIC_SENTRY_RELEASE;

/**
 * 只把追踪头带到自己的接口上。
 *
 * <p>浏览器请求走相对路径 /api（或 NEXT_PUBLIC_API_BASE 指向的绝对地址）；
 * 服务端的 SSE 代理直连 API_PROXY_TARGET，这条也要放行，否则 Next 到后端的
 * 那一跳会换一个 trace，用户侧的一整轮对话在 Sentry 里就断成两段。
 */
export const tracePropagationTargets: (string | RegExp)[] = [
  /^\//,
  "localhost",
  ...(process.env.API_PROXY_TARGET ? [process.env.API_PROXY_TARGET] : []),
  ...(process.env.NEXT_PUBLIC_API_BASE?.startsWith("http")
    ? [process.env.NEXT_PUBLIC_API_BASE]
    : []),
];

/**
 * 链路采样率 0~1。与后端共用 .env 里的 SENTRY_TRACES_SAMPLE_RATE：
 * 后端运行时读，前端由构建脚本内联成 NEXT_PUBLIC_SENTRY_TRACES_SAMPLE_RATE。
 *
 * <p>默认 0.2：这个应用的重头是长 SSE 对话，全量追踪既贵又会淹没真正慢的请求。
 */
export const sentryTracesSampleRate = parseRate(
  process.env.NEXT_PUBLIC_SENTRY_TRACES_SAMPLE_RATE,
);

/** 非法或未配置时回落到 0.2：空字符串会被 Number() 读成 0，静默关掉采样 */
function parseRate(raw: string | undefined): number {
  if (raw == null || raw.trim() === "") {
    return 0.2;
  }
  const value = Number(raw);
  return Number.isFinite(value) && value >= 0 && value <= 1 ? value : 0.2;
}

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
 * URL 上的敏感查询参数。
 *
 * <p>微信扫码回调是 `?ticket=…` / `?pending_ticket=…` 落在页面地址上的，
 * 一旦进了 breadcrumb、span 或事件里的 url 字段，等于把一次性登录凭据写进日志平台。
 * 命中后整段 query 替换，不逐项打码——其余参数对排查没有价值，也避免漏掉没登记的口令参数。
 */
const SENSITIVE_QUERY = /(^|[?&])(ticket|pending_ticket|code|state|token|secret|access_token|refresh_token)=/i;

/**
 * 把 URL 或纯 query 字符串上的敏感参数抹掉。
 *
 * <p>没有 `?` 的字符串（`http.query` 这类）整串就是 query，命中后直接替换成占位符。
 */
export function scrubUrl(raw: string): string {
  const cut = raw.indexOf("?");
  if (cut < 0) {
    return SENSITIVE_QUERY.test(raw) ? "[已脱敏]" : raw;
  }
  const search = raw.slice(cut + 1);
  return SENSITIVE_QUERY.test(search) ? `${raw.slice(0, cut)}?[已脱敏]` : raw;
}

/**
 * 字段名本身即是凭据：不论值长什么样都替换。
 *
 * <p>URL 上的一次性票据由 {@link scrubUrl} 处理；这里挡的是 span attributes、
 * breadcrumb data 这类结构化载体，鉴权头与 token 常常原样躺在里面。
 */
const SENSITIVE_KEY =
  /^(authorization|cookie|set-cookie|password|passwd|secret|token|access_token|refresh_token|ticket|pending_ticket)$/i;

/** 递归脱敏一层普通对象；限制深度，避免异常对象上的环把 beforeSend 拖死 */
function scrubRecord(record: Record<string, unknown>, depth = 0): void {
  if (depth > 3) {
    return;
  }
  for (const [key, value] of Object.entries(record)) {
    if (SENSITIVE_KEY.test(key)) {
      record[key] = "[已脱敏]";
    } else if (typeof value === "string") {
      record[key] = scrubUrl(value);
    } else if (Array.isArray(value)) {
      record[key] = value.map((item) => (typeof item === "string" ? scrubUrl(item) : item));
    } else if (value && typeof value === "object") {
      scrubRecord(value as Record<string, unknown>, depth + 1);
    }
  }
}

/**
 * 链路数据脱敏。
 *
 * <p>v11 默认逐 span 流式上报，`beforeSendTransaction` 在这种情况下不生效，
 * 能改发送内容的只有 `beforeSendSpan`：它拿到的是最终要发的 span，
 * name、description、attributes 与 data 里的 URL/凭据都在这里处理。
 *
 * <p>只约束实际会带数据的字段，不依赖 @sentry/core 的类型导出。
 */
export function beforeSendSpan<
  T extends {
    name: string;
    attributes?: Record<string, unknown>;
    description?: string;
    data?: Record<string, unknown>;
  },
>(span: T): T {
  span.name = scrubUrl(span.name);
  if (typeof span.description === "string") {
    span.description = scrubUrl(span.description);
  }
  if (span.attributes) {
    scrubRecord(span.attributes);
  }
  if (span.data) {
    scrubRecord(span.data);
  }
  return span;
}

/** 三个运行时共用的 beforeSend：丢噪音、抹 URL 与异常文案里的凭据 */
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
  if (event.message) {
    event.message = scrubUrl(event.message);
  }
  if (event.logentry?.message) {
    event.logentry.message = scrubUrl(event.logentry.message);
  }
  for (const value of event.exception?.values ?? []) {
    if (value.value) {
      value.value = scrubUrl(value.value);
    }
  }
  return event;
}

/**
 * 只作用于浏览器端：面包屑里的 URL、文案与结构化字段也要脱敏。
 * fetch/xhr 面包屑带的是请求地址，navigation 面包屑带的是页面地址。
 */
export function beforeBreadcrumb(breadcrumb: { data?: Record<string, unknown>; message?: string }) {
  if (breadcrumb.message) {
    breadcrumb.message = scrubUrl(breadcrumb.message);
  }
  if (breadcrumb.data) {
    scrubRecord(breadcrumb.data);
  }
  return breadcrumb;
}
