"use client";

import { api } from "@/lib/http";
import type { DictNode, RegionNode } from "@/lib/types/dict";

/**
 * 字典与行政区划接口。
 *
 * <p>读接口后端匿名放行（公开参考数据）；写接口需要管理员角色。
 * 请求统一走 @/lib/http 的 api。
 */

/** 某一类型的字典节点（扁平） */
export function fetchDict(type: string, onlyEnabled = true) {
  const query = `?type=${encodeURIComponent(type)}&onlyEnabled=${onlyEnabled}`;
  return api<DictNode[]>(`/dict${query}`);
}

export function upsertDict(body: {
  id?: string;
  type: string;
  parentId?: string | null;
  code: string;
  name: string;
  sort?: number;
}) {
  return api<DictNode>("/dict", { method: "POST", body: JSON.stringify(body) });
}

export function setDictStatus(id: string, status: number) {
  return api<void>(`/dict/${id}/status?status=${status}`, { method: "PATCH" });
}

export function removeDict(id: string) {
  return api<void>(`/dict/${id}`, { method: "DELETE" });
}

/** 全部行政区划（扁平，前端按 parentId 组树） */
export function fetchRegions(onlyEnabled = true) {
  return api<RegionNode[]>(`/region?onlyEnabled=${onlyEnabled}`);
}

export function upsertRegion(body: {
  id?: string;
  parentId?: string | null;
  adcode: string;
  name: string;
  shortName?: string | null;
  sort?: number;
}) {
  return api<RegionNode>("/region", { method: "POST", body: JSON.stringify(body) });
}

export function setRegionStatus(id: string, status: number) {
  return api<void>(`/region/${id}/status?status=${status}`, { method: "PATCH" });
}

export function removeRegion(id: string) {
  return api<void>(`/region/${id}`, { method: "DELETE" });
}
