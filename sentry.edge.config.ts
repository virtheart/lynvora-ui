import * as Sentry from "@sentry/nextjs";

import { beforeSend, sentryDsn, sentryEnvironment } from "./sentry.shared";

/**
 * Edge 运行时的初始化。
 *
 * <p>本项目没有 edge 路由，但 middleware 与 Next 的 edge 产物仍然会走这条路径；
 * 少了它，edge 侧异常会变成静默失败（只在容器日志里）。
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
