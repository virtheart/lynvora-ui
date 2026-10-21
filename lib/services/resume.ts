"use client";

import { api } from "@/lib/http";
import type {
  PageResult,
} from "@/lib/types/console";
import type {
  ResumeCreateInput,
  ResumeDetail,
  ResumeList,
  ResumeTemplateAdminRow,
  ResumeTemplateCard,
  ResumeTemplatePayload,
  ResumeVersionDetail,
  ResumeVersionItem,
} from "@/lib/types/resume";

/**
 * 简历接口：用户端与后台模板管理共用这一个出口。
 * 业务组件不直接 fetch；403 的额度原因由 ApiError 透出，页面按需展示升级提示。
 */

export type UploadedFile = {
  id: string;
  scene: string;
  original: string;
  type: string;
  fileSize: number;
  url: string;
};

export function uploadResumeFile(
  file: File,
  scene: "resume_photo" | "resume_template_cover",
): Promise<UploadedFile> {
  const form = new FormData();
  form.append("file", file);
  return api<UploadedFile>(`/file?scene=${scene}`, { method: "POST", body: form });
}

export function fetchResumes(): Promise<ResumeList> {
  return api<ResumeList>("/resume");
}

export function fetchResume(id: string): Promise<ResumeDetail> {
  return api<ResumeDetail>(`/resume/${id}`);
}

export function createResume(input: ResumeCreateInput): Promise<ResumeDetail> {
  return api<ResumeDetail>("/resume", { method: "POST", body: JSON.stringify(input) });
}

export function saveResumeDraft(
  id: string,
  body: { data: unknown; presentation: unknown; revision: number },
): Promise<ResumeDetail> {
  return api<ResumeDetail>(`/resume/${id}`, { method: "PUT", body: JSON.stringify(body) });
}

export function renameResume(id: string, title: string): Promise<ResumeDetail> {
  return api<ResumeDetail>(`/resume/${id}/title`, {
    method: "PUT",
    body: JSON.stringify({ title }),
  });
}

export function removeResume(id: string): Promise<void> {
  return api<void>(`/resume/${id}`, { method: "DELETE" });
}

export function duplicateResume(id: string, title?: string): Promise<ResumeDetail> {
  return api<ResumeDetail>(`/resume/${id}/duplicate`, {
    method: "POST",
    body: JSON.stringify({ title: title?.trim() || null }),
  });
}

export function fetchResumeTemplates(): Promise<ResumeTemplateCard[]> {
  return api<ResumeTemplateCard[]>("/resume/templates");
}

export function fetchResumeTemplate(id: string): Promise<ResumeTemplateCard> {
  return api<ResumeTemplateCard>(`/resume/templates/${id}`);
}

export function changeResumeTemplate(id: string, templateId: string): Promise<ResumeDetail> {
  return api<ResumeDetail>(`/resume/${id}/template`, {
    method: "PUT",
    body: JSON.stringify({ templateId }),
  });
}

export function importResumeProfile(id: string, sections: string[]): Promise<ResumeDetail> {
  return api<ResumeDetail>(`/resume/${id}/import-profile`, {
    method: "POST",
    body: JSON.stringify({ sections }),
  });
}

export function fetchResumeVersions(
  id: string,
  pageNum = 1,
  pageSize = 50,
): Promise<PageResult<ResumeVersionItem>> {
  const query = new URLSearchParams({
    pageNum: String(pageNum),
    pageSize: String(pageSize),
  });
  return api<PageResult<ResumeVersionItem>>(`/resume/${id}/versions?${query.toString()}`);
}

export function fetchResumeVersion(id: string, versionNo: number): Promise<ResumeVersionDetail> {
  return api<ResumeVersionDetail>(`/resume/${id}/versions/${versionNo}`);
}

export function saveResumeVersion(id: string, changeSummary?: string): Promise<ResumeDetail> {
  return api<ResumeDetail>(`/resume/${id}/versions`, {
    method: "POST",
    body: JSON.stringify({ changeSummary: changeSummary?.trim() || null }),
  });
}

export function rollbackResume(id: string, versionNo: number): Promise<ResumeDetail> {
  return api<ResumeDetail>(`/resume/${id}/versions/${versionNo}/rollback`, { method: "POST" });
}

export function fetchAdminResumeTemplates(params: {
  keyword?: string;
  categoryCode?: string;
  tier?: string;
  status?: number;
  pageNum: number;
  pageSize?: number;
}): Promise<PageResult<ResumeTemplateAdminRow>> {
  const query = new URLSearchParams();
  query.set("pageNum", String(params.pageNum));
  query.set("pageSize", String(params.pageSize ?? 20));
  if (params.keyword?.trim()) query.set("keyword", params.keyword.trim());
  if (params.categoryCode) query.set("categoryCode", params.categoryCode);
  if (params.tier) query.set("tier", params.tier);
  if (params.status !== undefined) query.set("status", String(params.status));
  return api<PageResult<ResumeTemplateAdminRow>>(`/resume-template?${query.toString()}`);
}

export function fetchAdminResumeTemplate(id: string): Promise<ResumeTemplateAdminRow> {
  return api<ResumeTemplateAdminRow>(`/resume-template/${id}`);
}

export function createAdminResumeTemplate(
  payload: ResumeTemplatePayload,
): Promise<ResumeTemplateAdminRow> {
  return api<ResumeTemplateAdminRow>("/resume-template", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateAdminResumeTemplate(
  id: string,
  payload: ResumeTemplatePayload,
): Promise<ResumeTemplateAdminRow> {
  return api<ResumeTemplateAdminRow>(`/resume-template/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function publishAdminResumeTemplate(id: string): Promise<ResumeTemplateAdminRow> {
  return api<ResumeTemplateAdminRow>(`/resume-template/${id}/publish`, { method: "POST" });
}

export function offlineAdminResumeTemplate(id: string): Promise<ResumeTemplateAdminRow> {
  return api<ResumeTemplateAdminRow>(`/resume-template/${id}/offline`, { method: "POST" });
}

export function duplicateAdminResumeTemplate(id: string): Promise<ResumeTemplateAdminRow> {
  return api<ResumeTemplateAdminRow>(`/resume-template/${id}/duplicate`, { method: "POST" });
}

export function removeAdminResumeTemplate(id: string): Promise<void> {
  return api<void>(`/resume-template/${id}`, { method: "DELETE" });
}
