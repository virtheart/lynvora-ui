import * as Sentry from "@sentry/nextjs";
import type { NextRequest } from "next/server";

/**
 * 会话流式端点的手写代理。
 *
 * <p>为什么不用 next.config 的 rewrite：Next 对响应体默认开 gzip，而 gzip 压缩器
 * 会把 SSE 攒到流结束才吐（Chrome 带 Accept-Encoding: gzip，实测 104 个增量合并成 1 个，
 * 用户看到的就是「一次性蹦出整段回答」）。这里显式要求上游 identity、并给浏览器回
 * no-transform，压缩器见到这个头就跳过，增量才能逐块落到前端。
 *
 * <p>rewrite 属 afterFiles，本文件是文件系统路由，优先命中，其余 /api 仍走 rewrite。
 */

const BACKEND = process.env.API_PROXY_TARGET ?? "http://127.0.0.1:9999";

export async function POST(request: NextRequest) {
  const body = await request.text();
  const authorization = request.headers.get("authorization");

  const upstream = await fetch(`${BACKEND}/agent/chat`, {
    method: "POST",
    headers: {
      "Content-Type": request.headers.get("content-type") ?? "application/json",
      ...(authorization ? { Authorization: authorization } : {}),
      // 同时接受 JSON：建立流之前的失败（未登录、额度不足）是 JSON 信封，
      // 只声明 text/event-stream 时后端无法序列化错误体，会变成无 body 的 500
      Accept: "text/event-stream, application/json",
      // 关键：不要让上游压，也别让中间层改写分块
      "Accept-Encoding": "identity",
    },
    body,
    cache: "no-store",
  });

  if (upstream.status >= 500) {
    // 上游 5xx 会原样回给前端，但不会经过异常钩子；不记这一条就只剩用户侧「发送失败」
    Sentry.logger.error("agent chat 上游失败", {
      route: "/agent/chat",
      status: upstream.status,
    });
  }

  const contentType = upstream.headers.get("content-type") ?? "";
  if (!contentType.includes("text/event-stream")) {
    // 校验失败（额度不足、内容为空）走 JSON 信封，原样回给前端判读
    return new Response(upstream.body, {
      status: upstream.status,
      headers: {
        "Content-Type": contentType || "application/json",
        "Cache-Control": "no-store",
      },
    });
  }

  return new Response(upstream.body, {
    status: 200,
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no",
      Connection: "keep-alive",
    },
  });
}
