"use client";

import { api } from "@/lib/http";

/** LLM 模型配置管理（管理员）。api_key 只写不读：出参只有掩码，更新留空 = 不修改 */

export type LlmModelRow = {
  id: string;
  provider: string;
  modelCode: string;
  displayName: string;
  baseUrl: string;
  maskedKey: string | null;
  configured: boolean;
  priority: number;
  maxConcurrency: number;
  status: number;
  enableThinking: number;
  /** 供应商成本价 元/百万 tokens */
  inputPrice: string;
  outputPrice: string;
  /** 售出价 Credits/百万 tokens；null = 按成本透传 */
  creditInput: string | null;
  creditOutput: string | null;
  remark: string | null;
};

export type LlmModelUpsert = {
  provider: string;
  modelCode: string;
  displayName: string;
  baseUrl: string;
  apiKey?: string;
  priority: number;
  maxConcurrency: number;
  status: number;
  enableThinking: number;
  inputPrice: string;
  outputPrice: string;
  creditInput?: string | null;
  creditOutput?: string | null;
  remark?: string;
};

export type LlmUsageModel = {
  modelCode: string;
  displayName: string;
  turns: number;
  inputTokens: number;
  outputTokens: number;
  credits: number;
  costYuan: number;
  revenueYuan: number;
  profitYuan: number;
  /** 成本是否为估算（快照上线前的历史行，按模型当前成本价折算） */
  costEstimated: boolean;
};

export type LlmUsageDetail = {
  id: string;
  createTime: string;
  userId: string;
  nickname: string;
  conversationId: string;
  modelCode: string | null;
  inputTokens: number;
  outputTokens: number;
  credits: number;
  /** 扣费时的售出价快照（Credits/百万tokens） */
  creditInput: number | null;
  creditOutput: number | null;
  costYuan: number;
  revenueYuan: number;
  profitYuan: number;
  costEstimated: boolean;
};

export type LlmUsageDetailPage = {
  list: LlmUsageDetail[];
  total: number;
  pageNum: number;
  pageSize: number;
  pages: number;
};

export type LlmUsage = {
  days: number;
  turns: number;
  inputTokens: number;
  outputTokens: number;
  credits: number;
  costYuan: number;
  revenueYuan: number;
  profitYuan: number;
  models: LlmUsageModel[];
};

/**
 * 模型列表。BigDecimal 价格列（inputPrice/outputPrice/creditInput/creditOutput）
 * 在后端序列化成 JSON 数字，而表单按字符串用（Input 的 value、.trim() 都认字符串）——
 * 这里统一归一化回字符串，别让数字漏进表单：曾经 `row.creditInput ?? ""`
 * 保住了数字，保存时 `.trim()` 直接 TypeError（编辑模型永远存不下去）。
 */
export async function fetchLlmModels(): Promise<LlmModelRow[]> {
  const raw = await api<Record<string, unknown>[]>("/llm/model");
  return raw.map((m) => ({
    id: String(m.id),
    provider: String(m.provider ?? ""),
    modelCode: String(m.modelCode ?? ""),
    displayName: String(m.displayName ?? ""),
    baseUrl: String(m.baseUrl ?? ""),
    maskedKey: m.maskedKey == null ? null : String(m.maskedKey),
    configured: m.configured === true,
    priority: Number(m.priority),
    maxConcurrency: Number(m.maxConcurrency),
    status: Number(m.status),
    enableThinking: Number(m.enableThinking),
    inputPrice: m.inputPrice == null ? "" : String(m.inputPrice),
    outputPrice: m.outputPrice == null ? "" : String(m.outputPrice),
    creditInput: m.creditInput == null ? null : String(m.creditInput),
    creditOutput: m.creditOutput == null ? null : String(m.creditOutput),
    remark: m.remark == null ? null : String(m.remark),
  }));
}

export function createLlmModel(payload: LlmModelUpsert): Promise<void> {
  return api<void>("/llm/model", { method: "POST", body: JSON.stringify(payload) });
}

export function updateLlmModel(id: string, payload: LlmModelUpsert): Promise<void> {
  return api<void>(`/llm/model/${id}`, { method: "PUT", body: JSON.stringify(payload) });
}

export function deleteLlmModel(id: string): Promise<void> {
  return api<void>(`/llm/model/${id}`, { method: "DELETE" });
}

/**
 * days=7/30 为窗口，0=全部。
 * 后端全局把 Long 序列化成字符串（雪花 ID 防精度丢失），统计数字在这里归一化回 number。
 */
export async function fetchLlmUsage(days = 30): Promise<LlmUsage> {
  const raw = await api<Record<string, unknown>>(`/llm/usage?days=${days}`);
  const models = ((raw.models as Record<string, unknown>[]) ?? []).map((m) => ({
    modelCode: String(m.modelCode),
    displayName: String(m.displayName),
    turns: Number(m.turns),
    inputTokens: Number(m.inputTokens),
    outputTokens: Number(m.outputTokens),
    credits: Number(m.credits),
    costYuan: Number(m.costYuan),
    revenueYuan: Number(m.revenueYuan),
    profitYuan: Number(m.profitYuan),
    costEstimated: m.costEstimated === true,
  }));
  return {
    days: Number(raw.days),
    turns: Number(raw.turns),
    inputTokens: Number(raw.inputTokens),
    outputTokens: Number(raw.outputTokens),
    credits: Number(raw.credits),
    costYuan: Number(raw.costYuan),
    revenueYuan: Number(raw.revenueYuan),
    profitYuan: Number(raw.profitYuan),
    models,
  };
}

/** 调用明细分页：每次模型调用一行，带计价快照 */
export async function fetchLlmUsageDetail(
  days: number,
  pageNum = 1,
  pageSize = 15,
): Promise<LlmUsageDetailPage> {
  const raw = await api<Record<string, unknown>>(
    `/llm/usage/detail?days=${days}&pageNum=${pageNum}&pageSize=${pageSize}`,
  );
  const list = ((raw.list as Record<string, unknown>[]) ?? []).map((m) => ({
    id: String(m.id),
    createTime: String(m.createTime ?? ""),
    userId: String(m.userId),
    nickname: String(m.nickname ?? "—"),
    conversationId: String(m.conversationId),
    modelCode: m.modelCode == null ? null : String(m.modelCode),
    inputTokens: Number(m.inputTokens),
    outputTokens: Number(m.outputTokens),
    credits: Number(m.credits),
    creditInput: m.creditInput == null ? null : Number(m.creditInput),
    creditOutput: m.creditOutput == null ? null : Number(m.creditOutput),
    costYuan: Number(m.costYuan),
    revenueYuan: Number(m.revenueYuan),
    profitYuan: Number(m.profitYuan),
    costEstimated: m.costEstimated === true,
  }));
  return {
    list,
    total: Number(raw.total),
    pageNum: Number(raw.pageNum),
    pageSize: Number(raw.pageSize),
    pages: Number(raw.pages),
  };
}
