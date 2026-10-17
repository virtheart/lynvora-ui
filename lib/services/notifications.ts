"use client";

import { api } from "@/lib/http";
import type { NotificationKind } from "@/lib/types/notifications";

/** 通知接口。userId 一律走会话，路径里不出现别人的 id */

export type NotificationPage = {
  items: {
    id: string;
    type: NotificationKind;
    title: string;
    content: string;
    href: string | null;
    read: boolean;
    at: string;
  }[];
  total: number;
  unread: number;
};

export function fetchNotifications(type?: NotificationKind, pageNum = 1, pageSize = 20) {
  const query = new URLSearchParams({ pageNum: String(pageNum), pageSize: String(pageSize) });
  if (type) query.set("type", type);
  return api<NotificationPage>(`/notifications?${query.toString()}`);
}

export function markNotificationRead(id: string) {
  return api<void>(`/notifications/${id}/read`, { method: "PATCH" });
}

export function markAllNotificationsRead() {
  return api<void>("/notifications/read-all", { method: "POST" });
}

export function removeNotification(id: string) {
  return api<void>(`/notifications/${id}`, { method: "DELETE" });
}
