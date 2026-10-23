import * as Sentry from "@sentry/nextjs";

import { beforeSend, sentryDsn, sentryEnvironment } from "./sentry.shared";

/**
 * Node 运行时（SSR、/api 路由、服务端组件）的初始化。
 *
 * <p>这个应用的 /api 只是转发到后端的薄代理，真正的业务异常由后端上报；
 * 这里负责的是代理本身出错（后端不可达、流式转发中断、SSR 渲染失败）这一类。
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
});
