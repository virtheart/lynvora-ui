"use client";

import type { Job, JobFilters, JobListResult } from "@/lib/types/jobs";
import { api } from "@/lib/http";

/**
 * 岗位库接口。
 *
 * <p>可见范围（最新 20 条 / 全量）由服务端按会话里的会员身份判定，
 * 这里不传任何身份参数——传了也不会被采纳，少一个能被伪造成员的入口。
 */
export const JOBS_PAGE_SIZE = 24;

function toQuery(filters: JobFilters, page: number, pageSize: number): string {
  const params = new URLSearchParams();
  params.set("pageNum", String(page));
  params.set("pageSize", String(pageSize));
  const keyword = filters.keyword.trim();
  if (keyword) params.set("keyword", keyword);
  // 多选维度用重复参数：industry=C&industry=64，后端按 List 接收
  for (const code of filters.industry) params.append("industry", code);
  for (const code of filters.city) params.append("city", code);
  for (const value of filters.education) params.append("education", value);
  for (const value of filters.ownership) params.append("ownership", value);
  if (filters.batchYear) params.set("batchYear", filters.batchYear);
  if (filters.batchSeason) params.set("batchSeason", filters.batchSeason);
  params.set("sort", filters.sort);
  if (filters.hideClosed) params.set("hideClosed", "true");
  return params.toString();
}

export function fetchJobs(filters: JobFilters, page: number, pageSize = JOBS_PAGE_SIZE) {
  return api<JobListResult>(`/jobs?${toQuery(filters, page, pageSize)}`);
}

export function fetchJob(id: string) {
  return api<Job>(`/jobs/${id}`);
}
