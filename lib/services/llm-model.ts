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
  inputPrice: string;
  outputPrice: string;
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
  remark?: string;
};

export type LlmUsage = {
  turns: number;
  inputTokens: number;
  outputTokens: number;
  credits: number;
};

export function fetchLlmModels(): Promise<LlmModelRow[]> {
  return api<LlmModelRow[]>("/llm/model");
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

export function fetchLlmUsage(): Promise<LlmUsage> {
  return api<LlmUsage>("/llm/usage");
}
