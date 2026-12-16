import * as Sentry from "@sentry/nextjs";

import {
  beforeSend,
  beforeSendSpan,
  sentryDsn,
  sentryEnvironment,
  sentryRelease,
  sentryTracesSampleRate,
  tracePropagationTargets,
} from "./sentry.shared";

/**
 * Node 运行时（SSR、/api 路由、服务端组件）的初始化。
 *
 * <p>这个应用的 /api 只是转发到后端的薄代理，真正的业务异常由后端上报；
 * 这里负责的是代理本身出错（后端不可达、流式转发中断、SSR 渲染失败）这一类。
 */
Sentry.init({
  dsn: sentryDsn,
  release: sentryRelease,
  environment: sentryEnvironment,
  tracesSampleRate: sentryTracesSampleRate,
  // 服务端还要放行 API_PROXY_TARGET：SSE 代理是 Next 直连后端的第二跳
  tracePropagationTargets,
  // v11 把 sendDefaultPii 拆成了细粒度的 dataCollection。
  // 请求体一律不采（里面有手机号、验证码、密码），URL 上的一次性票据也要挡掉，
  // 用户身份同样不采：账号资料留在自己的库里。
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
});
