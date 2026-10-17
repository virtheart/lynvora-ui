"use client";

import { useCallback, useSyncExternalStore } from "react";
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  removeNotification,
} from "@/lib/services/notifications";
import type { Notification, NotificationKind } from "@/lib/types/notifications";

/**
 * 通知的全局 store：侧栏铃铛、头像旁的弹窗、通知页读的都是这一份。
 *
 * <p>按 ownerId 分桶：退出换号后不会看到上一个人的未读数。
 * 与 billing-store 同一套形状，读一遍就认得。
 */

export type NotificationState = {
  ownerId: string | null;
  items: Notification[];
  unread: number;
  loaded: boolean;
  loading: boolean;
  error: string | null;
};

const EMPTY: NotificationState = {
  ownerId: null,
  items: [],
  unread: 0,
  loaded: false,
  loading: false,
  error: null,
};

let state: NotificationState = EMPTY;
let inflight: Promise<void> | null = null;
const listeners = new Set<() => void>();

function emit(next: NotificationState) {
  state = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** 拉最近一页。同一时刻的并发调用合流成一次请求 */
export function loadNotifications(ownerId: string): Promise<void> {
  if (inflight) return inflight;
  emit({ ...state, loading: true, error: null });
  inflight = fetchNotifications(undefined, 1, 20)
    .then((page) => {
      emit({
        ownerId,
        items: page.items.map(normalize),
        unread: page.unread,
        loaded: true,
        loading: false,
        error: null,
      });
    })
    .catch((cause: unknown) => {
      emit({
        ...state,
        loading: false,
        error: cause instanceof Error ? cause.message : "通知读不到",
      });
    })
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

/** 强制回源：刚做过已读/删除，或从别的标签页回来 */
export function reloadNotifications(ownerId: string): Promise<void> {
  inflight = null;
  return loadNotifications(ownerId);
}

export function markNotificationReadLocally(id: string): void {
  emit({
    ...state,
    items: state.items.map((item) => (item.id === id ? { ...item, read: true } : item)),
    unread: Math.max(0, state.unread - (state.items.find((i) => i.id === id && !i.read) ? 1 : 0)),
  });
}

export function markAllNotificationsReadLocally(): void {
  emit({
    ...state,
    items: state.items.map((item) => ({ ...item, read: true })),
    unread: 0,
  });
}

export function removeNotificationLocally(id: string): void {
  const target = state.items.find((item) => item.id === id);
  emit({
    ...state,
    items: state.items.filter((item) => item.id !== id),
    unread: target && !target.read ? Math.max(0, state.unread - 1) : state.unread,
  });
}

/** 换号或退出：清空，避免下一个人看到上一个人的红点 */
export function resetNotifications(): void {
  emit(EMPTY);
}

/** 标记已读：先改本地（界面立刻响应），再请求后端；失败就回源 */
export async function readNotification(id: string): Promise<void> {
  markNotificationReadLocally(id);
  try {
    await markNotificationRead(id);
  } catch {
    if (state.ownerId) await reloadNotifications(state.ownerId);
  }
}

/** 全部已读：同上 */
export async function readAllNotifications(): Promise<void> {
  markAllNotificationsReadLocally();
  try {
    await markAllNotificationsRead();
  } catch {
    if (state.ownerId) await reloadNotifications(state.ownerId);
  }
}

/** 删除：同上 */
export async function deleteNotification(id: string): Promise<void> {
  removeNotificationLocally(id);
  try {
    await removeNotification(id);
  } catch {
    if (state.ownerId) await reloadNotifications(state.ownerId);
  }
}

export function useNotificationStore(): NotificationState {
  return useSyncExternalStore(subscribe, () => state, () => state);
}

/** 未读数：铃铛只用这一个数字 */
export function useUnreadCount(): number {
  const { unread, loaded } = useNotificationStore();
  return loaded ? unread : 0;
}

/** 最近几条：弹窗里摆的短列表 */
export function useRecentNotifications(limit = 3): Notification[] {
  const { items } = useNotificationStore();
  return useCallback(() => items.slice(0, limit), [items, limit])();
}

/** 后端 type 与前端 NotificationKind 一致，这里只做一道兜底校验 */
function normalize(item: {
  id: string;
  type: string;
  title: string;
  content: string;
  href: string | null;
  read: boolean;
  at: string;
}): Notification {
  return {
    id: item.id,
    type: (item.type || "system") as NotificationKind,
    title: item.title,
    content: item.content,
    href: item.href ?? null,
    read: Boolean(item.read),
    at: item.at,
  };
}
