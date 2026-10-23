import * as Sentry from "@sentry/nextjs";

/**
 * 服务端初始化入口：Next 在启动时调用一次 `register()`。
 *
 * <p>按运行时分开加载——edge 产物里不能出现 node 专用的 API，
 * 所以不能把两份配置合成一个文件。
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    await import("./sentry.server.config");
  }
  if (process.env.NEXT_RUNTIME === "edge") {
    await import("./sentry.edge.config");
  }
}

/**
 * 服务端渲染/路由处理器抛出的异常走这里。
 *
 * <p>客户端异常由 instrumentation-client 里的 init 接管，这里只补服务端那一半；
 * 少了这个导出，RSC 与 /api 路由里的报错就只会出现在容器日志里。
 */
export const onRequestError = Sentry.captureRequestError;
