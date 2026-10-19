"use client";

import { api } from "@/lib/http";

/**
 * 扫码入口与 App 版本管理（/app）。
 *
 * <p>公开读只有 {@link fetchAppEntry}：首页扫码模块与 /download 落地页共用，
 * 出参里的 url 都是后端现签的带签名链接（1 天有效），页面重开自然续。
 * 其余是后台管理接口（后端 @SaCheckRole(admin) 兜底）。
 */

/** 小程序平台：微信 / 抖音 */
export type MiniProgramPlatform = "wechat" | "douyin";

/** 公开出参：小程序码现签链接 + iOS 商店地址 + 当前安卓版本 */
export type AppEntry = {
  wechatQrUrl: string | null;
  douyinQrUrl: string | null;
  iosStoreUrl: string | null;
  android: AppDownloadInfo | null;
};

/** 当前安卓版本 + 可直接下载的 APK 链接 */
export type AppDownloadInfo = {
  versionName: string;
  versionCode: number;
  releaseNotes: string | null;
  /** APK 大小（字节） */
  fileSize: number;
  downloadUrl: string;
};

/** 后台版本行（含已下线） */
export type AppVersionRow = {
  id: string;
  versionName: string;
  versionCode: number;
  apkFileName: string;
  apkFileSize: number;
  releaseNotes: string | null;
  /** 1启用 0下线；同时至多一个启用 */
  status: number;
  createTime: string;
};

/** 上传后的文件回执 */
export type UploadedFile = {
  id: string;
  scene: string;
  original: string;
  type: string;
  fileSize: number;
  url: string;
};

export function fetchAppEntry(): Promise<AppEntry> {
  return api<AppEntry>("/app/entry");
}

/** 上传（替换）小程序码：只收图片，微信/抖音的码图从各自开放平台下载后原样上传 */
export function uploadMiniprogramQr(platform: MiniProgramPlatform, file: File): Promise<UploadedFile> {
  const form = new FormData();
  form.append("file", file);
  return api<UploadedFile>(`/app/miniprogram-qr/${platform}`, { method: "POST", body: form });
}

export function removeMiniprogramQr(platform: MiniProgramPlatform): Promise<void> {
  return api<void>(`/app/miniprogram-qr/${platform}`, { method: "DELETE" });
}

/** 更新 iOS 应用商店地址；传空串 = 清空（落地页提示审核中） */
export function updateAppEntry(iosStoreUrl: string): Promise<void> {
  return api<void>("/app/entry", {
    method: "PUT",
    body: JSON.stringify({ iosStoreUrl }),
  });
}

export function fetchAppVersions(): Promise<AppVersionRow[]> {
  return api<AppVersionRow[]>("/app/version");
}

/** 上传新版本；enabled=true 直接顶掉当前启用版 */
export function uploadAppVersion(input: {
  file: File;
  versionName: string;
  versionCode: number;
  releaseNotes: string;
  enabled: boolean;
}): Promise<string> {
  const form = new FormData();
  form.append("file", input.file);
  form.append("versionName", input.versionName);
  form.append("versionCode", String(input.versionCode));
  form.append("releaseNotes", input.releaseNotes);
  form.append("enabled", String(input.enabled));
  return api<string>("/app/version", { method: "POST", body: form });
}

export function setAppVersionEnabled(id: string, enabled: boolean): Promise<void> {
  return api<void>(`/app/version/${id}/status?enabled=${enabled}`, { method: "PATCH" });
}

export function removeAppVersion(id: string): Promise<void> {
  return api<void>(`/app/version/${id}`, { method: "DELETE" });
}
