import * as Sentry from "@sentry/nextjs";

import { beforeBreadcrumb, beforeSend, sentryDsn, sentryEnvironment } from "./sentry.shared";

/**
 * 浏览器端初始化。
 *
 * <p>Next 15.3 起用 `instrumentation-client.ts` 取代 `sentry.client.config.ts`：
 * 它在 hydration 之前跑，能接住首屏渲染期的异常。
 *
 * <p>不采集性能数据（没设 tracesSampleRate）：这个应用的重头是长 SSE 对话，
 * 全量追踪的收益远小于它带来的开销与噪声。要开再加，别直接写 1.0。
 *
 * <p>也不调用 `Sentry.setUser`：用户身份（手机号、昵称）留在自己的库里，
 * 上报只带「哪个页面、什么错」，不建立可追踪的个人档案。
 */
Sentry.init({
  dsn: sentryDsn,
  environment: sentryEnvironment,
  // v11 把 sendDefaultPii 拆成了细粒度的 dataCollection。
  // 请求体一律不采（里面有手机号、验证码、密码），URL 上的一次性票据也要挡掉。
  dataCollection: {
    userInfo: true,
    cookies: false,
    httpHeaders: { request: { deny: ["authorization", "cookie", "set-cookie"] }, response: false },
    httpBodies: [],
    urlQueryParams: { deny: ["ticket", "pending_ticket", "code", "state", "token"] },
    stackFrameVariables: false,
  },
  beforeSend,
  beforeBreadcrumb,
});
