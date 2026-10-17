"use client";

import { api } from "@/lib/http";
import type { ConfigItem, MailTemplate } from "@/lib/types/config";

/** 系统配置与邮件模板接口，全部要求管理员角色 */

export function fetchConfig() {
  return api<ConfigItem[]>("/config");
}

export function updateConfig(items: { key: string; value: string }[]) {
  return api<void>("/config", { method: "PUT", body: JSON.stringify(items) });
}

export function fetchMailTemplates() {
  return api<MailTemplate[]>("/mail-template");
}

export function upsertMailTemplate(body: {
  id?: string;
  code: string;
  name: string;
  subject: string;
  body: string;
  variables?: string | null;
}) {
  return api<MailTemplate>("/mail-template", { method: "POST", body: JSON.stringify(body) });
}

export function setMailTemplateStatus(id: string, status: number) {
  return api<void>(`/mail-template/${id}/status?status=${status}`, { method: "PATCH" });
}

export function removeMailTemplate(id: string) {
  return api<void>(`/mail-template/${id}`, { method: "DELETE" });
}

/** 发一封测试邮件到指定地址：改完 SMTP 配置当场验，不用等业务触发 */
export function sendTestMail(to: string, templateCode?: string) {
  return api<void>("/mail/send-test", {
    method: "POST",
    body: JSON.stringify({ to, templateCode }),
  });
}
