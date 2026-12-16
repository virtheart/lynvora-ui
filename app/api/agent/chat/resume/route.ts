import * as Sentry from "@sentry/nextjs";
import type { NextRequest } from "next/server";

/**
 * HITL 恢复回合的流式代理：确认/取消卡片后恢复挂起的回合，
 * 模型的后续回答从这条 SSE 继续。压缩处理同 ../chat/route.ts。
 */

const BACKEND = process.env.API_PROXY_TARGET ?? "http://127.0.0.1:9999";

export async function POST(request: NextRequest) {
  const body = await request.text();
  const authorization = request.headers.get("authorization");

  const upstream = await fetch(`${BACKEND}/agent/chat/resume`, {
    method: "POST",
    headers: {
      "Content-Type": request.headers.get("content-type") ?? "application/json",
      ...(authorization ? { Authorization: authorization } : {}),
      // 同 ../chat/route.ts：留出 JSON 作为错误响应格式，否则前置失败会被吞成空 500
      Accept: "text/event-stream, application/json",
      // 关键：不要让上游压，也别让中间层改写分块
      "Accept-Encoding": "identity",
    },
    body,
    cache: "no-store",
  });

  if (upstream.status >= 500) {
    // 确认卡点了没反应时，先看这里：恢复回合在上游就挂了
    Sentry.logger.error("agent chat 恢复回合上游失败", {
      route: "/agent/chat/resume",
      status: upstream.status,
    });
  }

  const contentType = upstream.headers.get("content-type") ?? "";
  if (!contentType.includes("text/event-stream")) {
    // 校验失败（确认已过期等）走 JSON 信封，原样回给前端判读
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
