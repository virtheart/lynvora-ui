import type { NextConfig } from "next";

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

export default nextConfig;
