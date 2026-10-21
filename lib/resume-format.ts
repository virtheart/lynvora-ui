import type { ResumeQuota } from "@/lib/types/resume";

/** 简历页共用的轻量格式化；只处理展示，不做时区换算以外的业务判断。 */

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

export function formatResumeTime(value: string | null | undefined): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function quotaLabel(quota: ResumeQuota): string {
  if (!quota.member) return `免费版 ${quota.resumeUsed} / ${quota.resumeLimit}`;
  return `已用 ${quota.resumeUsed} / ${quota.resumeLimit}`;
}

export function versionLimitLabel(quota: ResumeQuota): string {
  return quota.versionLimit === null ? "版本不限" : `最多 ${quota.versionLimit} 个版本`;
}

export function targetLabel(targetPositionLabel: string | null): string {
  return targetPositionLabel?.trim() || "未绑定岗位";
}
