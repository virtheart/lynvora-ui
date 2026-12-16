import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";

/**
 * 后端地址：/api 这一跳由 Next 自己转，不依赖站点前面的反向代理——站点只把域名指到本服务，
 * 其余路径（含微信授权回调 /api/auth/wechat/callback）都在这里代理回后端。
 * rewrites 在 standalone 产物里是构建期定死的：compose 拓扑里后端是另一个容器，
 * 由 build-push-lynvora-ui.sh 传 API_PROXY_TARGET=http://lynvora:9999（服务名寻址）；
 * 本机 dev 与内网穿透场景默认 127.0.0.1:9999。
 */
const API_PROXY_TARGET = process.env.API_PROXY_TARGET ?? "http://127.0.0.1:9999";

const nextConfig: NextConfig = {
  output: "standalone",
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // 后台与个人中心的整片页面都在客户端登录门之后，校验渲染时登录态未就绪、
    // 页面段必然被丢弃；且这些页面是客户端组件，不能就地导出 instant=false。
    // 改为只校验显式声明了 instant 的段，需要时在具体页面 opt-in。
    instantInsights: { validationLevel: "manual-warning" },
  },
  allowedDevOrigins: ['lynvora.virtheart.com', '127.0.0.1', 'localhost'],
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${API_PROXY_TARGET}/:path*` }];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

const SENTRY_AUTH_TOKEN = process.env.SENTRY_AUTH_TOKEN;
const SENTRY_ORG = process.env.SENTRY_ORG;
const SENTRY_PROJECT = process.env.SENTRY_PROJECT;
const SENTRY_URL = process.env.SENTRY_URL;
const SENTRY_RELEASE = process.env.SENTRY_RELEASE;

// 四件套不齐就不上传。关闭上传时连 .map 都不生成：
// 留在产物里的 source map 等于把源码随静态资源一起公开。
const uploadSourcemaps = Boolean(SENTRY_AUTH_TOKEN && SENTRY_ORG && SENTRY_PROJECT);

export default withSentryConfig(nextConfig, {
  // 构建期不打印 Sentry 自己的日志，正常构建应该只有 Next 的输出
  silent: true,
  // 关掉构建遥测：这是自建实例，不需要往 sentry.io 报构建信息
  telemetry: false,
  ...(uploadSourcemaps
    ? {
        org: SENTRY_ORG,
        project: SENTRY_PROJECT,
        authToken: SENTRY_AUTH_TOKEN,
        ...(SENTRY_URL ? { sentryUrl: SENTRY_URL } : {}),
        sourcemaps: { deleteSourcemapsAfterUpload: true },
        // 版本由事件自动建立即可；Rustrak 不一定实现 release 的建/终结接口
        ...(SENTRY_RELEASE
          ? { release: { name: SENTRY_RELEASE, create: false, finalize: false } }
          : {}),
        // 自建实例的产物接口可能不完整：上传失败只告警，不能拦住发版
        errorHandler: (error: Error) => {
          console.warn("[sentry] source map 上传失败，产物继续构建：", error.message);
        },
      }
    : { sourcemaps: { disable: true } }),
  // 自建实例不经过广告拦截名单，不需要 /monitoring 隧道
});
