"use client";

import { api } from "@/lib/http";
import type { Application, Stage } from "@/lib/types/progress";

/** 求职进展接口：全部按当前会话的人收口，故意不接受 userId 参数 */

export type ApplicationBrief = { id: string; stage: Stage };

export function fetchApplications() {
  return api<Application[]>("/applications");
}

export function createApplication(positionId: string) {
  return api<Application>("/applications", {
    method: "POST",
    body: JSON.stringify({ positionId }),
  });
}

export function addApplicationEvent(
  id: string,
  body: { stage: Stage; step?: string; at?: string; note?: string },
) {
  return api<Application>(`/applications/${id}/events`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function removeApplication(id: string) {
  return api<void>(`/applications/${id}`, { method: "DELETE" });
}

/** 把某份简历的版本关联到投递；versionNo 不传取最新版本 */
export function bindApplicationResume(
  id: string,
  body: { resumeId: string; versionNo?: number },
) {
  return api<Application>(`/applications/${id}/resume`, {
    method: "PUT",
    body: JSON.stringify(body),
  });
}

/** 这个岗位我记过没有；没记过返回 null（后端 data 就是 null） */
export function fetchApplicationBrief(positionId: string) {
  return api<ApplicationBrief | null>(`/applications/by-position/${positionId}`);
}
