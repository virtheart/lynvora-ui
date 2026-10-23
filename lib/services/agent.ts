"use client";

import { api, ApiError, API_BASE, authHeaders } from "@/lib/http";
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
  const response = await fetch(`${API_BASE}/agent/chat`, {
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

  return consumeTurnStream(response, options);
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
  const response = await fetch(`${API_BASE}/agent/chat/resume`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify({
      suspendId: options.suspendId,
      approved: options.approved,
    }),
    signal: options.signal,
  });

  return consumeTurnStream(response, options);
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
): Promise<TurnResult> {
  const contentType = response.headers.get("Content-Type") ?? "";
  if (!contentType.includes("text/event-stream")) {
    // 校验失败走 JSON 信封：HTTP 200 + body.code 或直接 4xx。
    // 读不到可解析的 msg 时把状态码也带上：一句无信息的「发送失败」
    // 会把「后端没起 / 代理挡了 / 真崩了」全盖成同一个样，排障时从头查起。
    const body = await response.text();
    let message = `服务未返回流式响应（HTTP ${response.status}），请稍后再试`;
    try {
      const parsed = JSON.parse(body);
      if (parsed?.msg) message = parsed.msg;
    } catch {
      // 非 JSON 响应体（网关错误页等），保留带状态码的默认文案
    }
    throw new ApiError(response.status, message);
  }
  if (!response.body) {
    throw new ApiError(response.status, "浏览器不支持流式响应");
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
    const payload = JSON.parse(data);
    if (event === "delta" && payload.t) {
      options.onDelta(payload.t);
    } else if (event === "reasoning" && payload.t) {
      options.onReasoning?.(payload.t);
    } else if (event === "step") {
      options.onStep?.(payload as AgentStep);
    } else if (event === "sources") {
      options.onSources?.((payload.items ?? []) as AgentSource[]);
    } else if (event === "ui") {
      options.onUi?.(payload as A2UICommandPayload);
    } else if (event === "done") {
      result = payload as TurnResult;
    } else if (event === "error") {
      streamError = payload.message ?? "模型暂时不可用";
    }
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let index: number;
    while ((index = buffer.indexOf("\n\n")) !== -1) {
      const block = buffer.slice(0, index);
      buffer = buffer.slice(index + 2);
      handleBlock(block);
    }
  }
  if (buffer.trim()) handleBlock(buffer);

  if (streamError) throw new ApiError(502, streamError);
  if (!result) throw new ApiError(502, "模型响应中断，请稍后再试");
  return result;
}
