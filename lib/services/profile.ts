"use client";

import { api } from "@/lib/http";

/** 个人信息的三段结构化经历；字段都可空，前端表单按需填 */
export type Education = {
  school?: string;
  major?: string;
  degree?: string;
  startYear?: number;
  endYear?: number;
};

export type Experience = {
  company?: string;
  title?: string;
  type?: string;
  startDate?: string;
  endDate?: string;
  description?: string;
};

export type Skill = { name?: string; level?: number };

export type UserProfile = {
  realName: string | null;
  phone: string | null;
  email: string | null;
  cityCode: string | null;
  jobStatus: string | null;
  graduationYear: number | null;
  targetRole: string | null;
  targetCity: string | null;
  expectedSalary: string | null;
  summary: string | null;
  educations: Education[];
  experiences: Experience[];
  skills: Skill[];
  /** 完整度百分比与缺失段，后台/会话都用它判断要不要提示补全 */
  completeness: number;
  missing: string[];
};

export type ProfileUpdate = Partial<
  Omit<UserProfile, "completeness" | "missing">
>;

export function fetchProfile(): Promise<UserProfile> {
  return api<UserProfile>("/profile");
}

export function updateProfile(body: ProfileUpdate): Promise<UserProfile> {
  return api<UserProfile>("/profile", { method: "PUT", body: JSON.stringify(body) });
}

/** 确认执行 AI 提议的动作（个人信息修改 / 投递进展） */
export function applyAgentAction(id: string): Promise<{ kind: string }> {
  return api<{ kind: string }>(`/agent/actions/${id}/apply`, { method: "POST" });
}

export function rejectAgentAction(id: string): Promise<void> {
  return api<void>(`/agent/actions/${id}/reject`, { method: "POST" });
}
