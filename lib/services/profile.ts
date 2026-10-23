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

/** 荣誉奖项与证书共用：名称必填，时间与说明可空 */
export type Honor = { name?: string; date?: string; detail?: string };

export type UserProfile = {
  realName: string | null;
  phone: string | null;
  email: string | null;
  /** 微信号，用户主动填写，用于 HR 联系 */
  wechatId: string | null;
  /** QQ 号，用户主动填写，用于 HR 联系 */
  qq: string | null;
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
  awards: Honor[];
  certificates: Honor[];
  /** 完整度百分比与缺失段，后台/会话都用它判断要不要提示补全 */
  completeness: number;
  missing: string[];
};

export type ProfileUpdate = Partial<
  Omit<UserProfile, "completeness" | "missing">
>;

// 旧后端不返回后加的 awards/certificates 等数组字段；缺省按空段处理，别让页面崩在 .filter/.length 上
function normalizeProfile(profile: UserProfile): UserProfile {
  return {
    ...profile,
    educations: profile.educations ?? [],
    experiences: profile.experiences ?? [],
    skills: profile.skills ?? [],
    awards: profile.awards ?? [],
    certificates: profile.certificates ?? [],
    missing: profile.missing ?? [],
  };
}

export async function fetchProfile(): Promise<UserProfile> {
  return normalizeProfile(await api<UserProfile>("/profile"));
}

export async function updateProfile(body: ProfileUpdate): Promise<UserProfile> {
  return normalizeProfile(
    await api<UserProfile>("/profile", { method: "PUT", body: JSON.stringify(body) }),
  );
}

/** 个人照片：服务端按 avatar 场景校验并写入账号头像，返回可直接渲染的临时链接 */
export function uploadProfileAvatar(file: File): Promise<{ url: string }> {
  const form = new FormData();
  form.append("file", file);
  return api<{ url: string }>("/profile/avatar", { method: "POST", body: form });
}

/**
 * AI 发起的写操作不在这里确认：它走 AgentScope 权限 HITL，会话里点确认卡片
 * 后由 resumeChat（/api/agent/chat/resume）恢复挂起的回合，工具才真正执行。
 */
