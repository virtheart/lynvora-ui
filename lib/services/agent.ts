"use client";

import * as Sentry from "@sentry/nextjs";
import { api, ApiError, API_BASE, authHeaders } from "@/lib/http";
import { captureOnce } from "@/lib/sentry-capture";
import type { A2UICommandPayload } from "@/lib/a2ui/protocol";

/**
 * Agent 会话域：会话 CRUD + 流式对话（SSE over fetch）。
 *
 * <p>后端 POST /agent/chat 返回 text/event-stream 裸流，事件 delta / done / error；
 * 校验类错误（额度不足、内容为空）在建立流之前发生，返回的是普通 JSON 信封——
 * 所以这里先看 Content-Type 再决定走哪条解析路。
 */

export type AgentModel = {
  id: string;
  modelCode: string;
  displayName: string;
  provider: string;
  thinking: boolean;
};

export type AgentConversation = {
  id: string;
  title: string;
  modelId: string | null;
  lastMessageAt: string | null;
  createTime: string;
};

export type AgentMessage = {
  id: string;
  seq: number;
  role: "user" | "assistant";
  content: string;
  /** 思考链原文：历史会话回看时「思考过程」面板要用 */
  reasoning: string | null;
  /** A2UI 卡片 surface（JSON 字符串），历史回看时重新渲染 */
  ui: string | null;
  /** 检索步骤（JSON 字符串），历史回看时还原「检索过程」 */
  steps: string | null;
  /** 引用来源（JSON 字符串），历史回看时还原来源面板 */
  sources: string | null;
  modelCode: string | null;
  inputTokens: number | null;
  outputTokens: number | null;
  credits: number | null;
  createTime: string;
};

/** 检索阶段的一条思考步骤，key 相同的后到事件覆盖前一条 */
export type AgentStep = {
  key: string;
  title: string;
  description: string;
  status: "loading" | "success" | "error";
};

/** 引用来源：站内岗位（kind=job）或联网网页（kind=web） */
export type AgentSource = {
  key: string;
  title: string;
  url: string;
  description: string;
  kind: "job" | "web";
};

export type TurnResult = {
  messageId: string;
  conversationId: string;
  modelCode: string;
  inputTokens: number;
  outputTokens: number;
  credits: number;
  balance: number;
  /** 写工具被拦下时本回合以暂停收尾，suspendId 用于确认卡恢复 */
  suspended?: boolean;
  suspendId?: string;
};

/**
 * 当前页面线索：告诉模型用户正看着哪份简历/哪个岗位。
 *
 * <p>ID 保持字符串：雪花 ID 超过 Number.MAX_SAFE_INTEGER，转数字会丢精度。
 * 服务端只把它当提示，归属仍由工具按登录人校验。
 */
export type AgentChatContext = {
  page?: string;
  resumeId?: string;
  versionNo?: number;
  templateId?: string;
  positionId?: string;
  applicationId?: string;
};

export function fetchAgentModels(): Promise<AgentModel[]> {
  return api<AgentModel[]>("/agent/models");
}

export function fetchConversations(): Promise<AgentConversation[]> {
  return api<AgentConversation[]>("/agent/conversations");
}

export function createConversation(
  title?: string,
  modelId?: string,
): Promise<AgentConversation> {
  return api<AgentConversation>("/agent/conversations", {
    method: "POST",
    body: JSON.stringify({ title, modelId }),
  });
}

export function deleteConversation(id: string): Promise<void> {
  return api<void>(`/agent/conversations/${id}`, { method: "DELETE" });
}

export function fetchMessages(conversationId: string): Promise<AgentMessage[]> {
  return api<AgentMessage[]>(`/agent/conversations/${conversationId}/messages`);
}

/**
 * 发起一轮流式对话。
 *
 * @param onDelta     每次正文增量
 * @param onReasoning 每次思考链增量（模型先想后答，这段先出现）
 * @param onStep      检索步骤：loading 表示开始，success/error 表示结束
 * @param onSources   引用来源整表下发（每次替换，不增量合并）
 * @returns 回合结算（tokens/扣费/余额）；被打断或服务端报错时 reject
 */
export async function streamChat(options: {
  content: string;
  conversationId?: string | null;
  modelId?: string | null;
  webSearch?: boolean;
  /** 思考等级：low / medium / high / ultra */
  effort?: string | null;
  /** 页面上下文：用户从简历/岗位页跳来时带上的线索 */
  context?: AgentChatContext | null;
  onDelta: (text: string) => void;
  onReasoning?: (text: string) => void;
  onStep?: (step: AgentStep) => void;
  onSources?: (sources: AgentSource[]) => void;
  onUi?: (payload: A2UICommandPayload) => void;
  signal?: AbortSignal;
}): Promise<TurnResult> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}/agent/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders() },
      body: JSON.stringify({
        conversationId: options.conversationId ?? null,
        content: options.content,
        modelId: options.modelId ?? null,
        webSearch: options.webSearch ?? false,
        effort: options.effort ?? null,
        context: options.context ?? null,
      }),
      signal: options.signal,
    });
  } catch (cause) {
    captureOnce(cause, {
      tags: { "agent.stream": "chat", "agent.stage": "fetch" },
    });
    throw cause;
  }

  return consumeTurnStream(response, options, "chat");
}

/**
 * 恢复一个等待确认的回合（AgentScope 权限 HITL）。
 *
 * <p>写工具被 ASK 拦下时回合是「暂停」而不是「结束」：确认卡片上的 suspendId
 * 指向服务端挂起的那个 agent 实例。确认/取消后打这条接口，模型拿着
 * ConfirmResult 在原处继续——执行写工具、报结果、接续话题，都在这条流里。
 */
export async function resumeChat(options: {
  suspendId: string;
  approved: boolean;
  onDelta: (text: string) => void;
  onReasoning?: (text: string) => void;
  onStep?: (step: AgentStep) => void;
  onUi?: (payload: A2UICommandPayload) => void;
  signal?: AbortSignal;
}): Promise<TurnResult> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}/agent/chat/resume`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders() },
      body: JSON.stringify({
        suspendId: options.suspendId,
        approved: options.approved,
      }),
      signal: options.signal,
    });
  } catch (cause) {
    captureOnce(cause, {
      tags: { "agent.stream": "resume", "agent.stage": "fetch" },
    });
    throw cause;
  }

  return consumeTurnStream(response, options, "resume");
}

/** SSE 裸流 → 事件回调。streamChat / resumeChat 共用同一套解析。 */
async function consumeTurnStream(
  response: Response,
  options: {
    onDelta: (text: string) => void;
    onReasoning?: (text: string) => void;
    onStep?: (step: AgentStep) => void;
    onSources?: (sources: AgentSource[]) => void;
    onUi?: (payload: A2UICommandPayload) => void;
  },
  operation: "chat" | "resume",
): Promise<TurnResult> {
  const startedAt = performance.now();
  const contentType = response.headers.get("Content-Type") ?? "";
  if (!contentType.includes("text/event-stream")) {
    // 校验失败走 JSON 信封：HTTP 200 + body.code 或直接 4xx。
    // 读不到可解析的 msg 时把状态码也带上：一句无信息的「发送失败」
    // 会把「后端没起 / 代理挡了 / 真崩了」全盖成同一个样，排障时从头查起。
    const body = await response.text();
    let message = `服务未返回流式响应（HTTP ${response.status}），请稍后再试`;
    let parsed = false;
    try {
      const envelope = JSON.parse(body) as { msg?: string } | null;
      parsed = true;
      if (envelope?.msg) message = envelope.msg;
    } catch {
      // 非 JSON 响应体（网关错误页等），保留带状态码的默认文案
    }
    const invalidEnvelope = response.ok && !parsed;
    const error = new ApiError(invalidEnvelope ? 502 : response.status, message);
    if (response.status >= 500 || invalidEnvelope) {
      captureOnce(error, {
        tags: {
          "agent.stream": operation,
          "agent.stage": "rejected",
          "agent.status": String(response.status),
        },
      });
    }
    throw error;
  }
  if (!response.body) {
    const error = new ApiError(502, "浏览器不支持流式响应");
    captureOnce(error, {
      tags: { "agent.stream": operation, "agent.stage": "no_body" },
    });
    throw error;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let result: TurnResult | null = null;
  let streamError: string | null = null;

  const handleBlock = (block: string) => {
    let event: string | null = null;
    let data = "";
    for (const line of block.split("\n")) {
      if (line.startsWith("event:")) {
        event = line.slice(6).trim();
      } else if (line.startsWith("data:")) {
        data += line.slice(5).trim();
      }
    }
    if (!event || !data) return;
    let payload: { t?: string; items?: AgentSource[]; message?: string } & Record<string, unknown>;
    try {
      payload = JSON.parse(data);
    } catch (cause) {
      // 半个 JSON 说明上游或代理把流切坏了，继续解析只会连环失败
      captureOnce(cause, {
        tags: { "agent.stream": operation, "agent.stage": "parse", "agent.event": event },
      });
      throw new ApiError(502, "流式响应解析失败，请稍后再试");
    }
    if (event === "delta" && payload.t) {
      options.onDelta(payload.t);
    } else if (event === "reasoning" && payload.t) {
      options.onReasoning?.(payload.t);
    } else if (event === "step") {
      options.onStep?.(payload as unknown as AgentStep);
    } else if (event === "sources") {
      options.onSources?.(payload.items ?? []);
    } else if (event === "ui") {
      options.onUi?.(payload as unknown as A2UICommandPayload);
    } else if (event === "done") {
      result = payload as unknown as TurnResult;
    } else if (event === "error") {
      streamError = payload.message ?? "模型暂时不可用";
    }
  };

  try {
    while (true) {
      let chunk: ReadableStreamReadResult<Uint8Array>;
      try {
        chunk = await reader.read();
      } catch (cause) {
        // 流读到一半断开时浏览器只给一个 TypeError，必须在断开处留痕
        captureOnce(cause, {
          tags: { "agent.stream": operation, "agent.stage": "read" },
        });
        throw cause;
      }
      if (chunk.done) break;
      buffer += decoder.decode(chunk.value, { stream: true });
      let index: number;
      while ((index = buffer.indexOf("\n\n")) !== -1) {
        const block = buffer.slice(0, index);
        buffer = buffer.slice(index + 2);
        handleBlock(block);
      }
    }
    if (buffer.trim()) handleBlock(buffer);
  } catch (cause) {
    // 解析失败或上游中途断开：别把连接吊着，取消掉让浏览器释放
    void reader.cancel().catch(() => {});
    throw cause;
  }

  if (streamError) {
    const error = new ApiError(502, streamError);
    captureOnce(error, {
      tags: { "agent.stream": operation, "agent.stage": "error_event" },
    });
    throw error;
  }
  if (!result) {
    const error = new ApiError(502, "模型响应中断，请稍后再试");
    captureOnce(error, {
      tags: { "agent.stream": operation, "agent.stage": "missing_done" },
    });
    throw error;
  }

  // result 在事件回调里赋值，TS 的控制流分析看不到，这里收窄一次
  const settled = result as TurnResult;
  // 只记结算指标，不记提问与回答正文：内容留在业务库里
  Sentry.logger.info("agent.turn.completed", {
    "agent.stream": operation,
    "agent.conversation_id": settled.conversationId,
    "agent.message_id": settled.messageId,
    "agent.model": settled.modelCode,
    "agent.input_tokens": settled.inputTokens,
    "agent.output_tokens": settled.outputTokens,
    "agent.credits": settled.credits,
    "agent.suspended": Boolean(settled.suspended),
    "agent.duration_ms": Math.round(performance.now() - startedAt),
  });
  return settled;
}
