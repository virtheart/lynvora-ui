import * as Sentry from "@sentry/nextjs";

import {
  beforeBreadcrumb,
  beforeSend,
  beforeSendSpan,
  sentryDsn,
  sentryEnvironment,
  sentryRelease,
  sentryTracesSampleRate,
  tracePropagationTargets,
} from "./sentry.shared";

/**
 * 浏览器端初始化。
 *
 * <p>Next 15.3 起用 `instrumentation-client.ts` 取代 `sentry.client.config.ts`：
 * 它在 hydration 之前跑，能接住首屏渲染期的异常。
 *
 * <p>性能数据按 SENTRY_TRACES_SAMPLE_RATE 采样（默认 0.2）。这个应用的重头是长 SSE 对话，
 * 全量追踪既贵又会淹没真正慢的请求；采样后仍能看页面加载与路由切换的 P75。
 *
 * <p>也不调用 `Sentry.setUser`：用户身份（手机号、昵称）留在自己的库里，
 * 上报只带「哪个页面、什么错」，不建立可追踪的个人档案。
 */
Sentry.init({
  dsn: sentryDsn,
  release: sentryRelease,
  environment: sentryEnvironment,
  tracesSampleRate: sentryTracesSampleRate,
  // 只把追踪头带到自己的 /api（以及服务端代理的后端地址），不往第三方请求上挂
  tracePropagationTargets,
  // v11 把 sendDefaultPii 拆成了细粒度的 dataCollection。
  // 请求体一律不采（里面有手机号、验证码、密码），URL 上的一次性票据也要挡掉，
  // 用户身份同样不采：账号资料留在自己的库里，事件只回答「哪个页面、什么错」。
  dataCollection: {
    userInfo: false,
    cookies: false,
    httpHeaders: { request: { deny: ["authorization", "cookie", "set-cookie"] }, response: false },
    httpBodies: [],
    urlQueryParams: {
      deny: ["ticket", "pending_ticket", "code", "state", "token", "secret", "access_token", "refresh_token"],
    },
    stackFrameVariables: false,
  },
  beforeSend,
  beforeSendSpan,
  beforeBreadcrumb,
});

/** App Router 的客户端路由切换要显式接上，否则导航没有 span */
export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
