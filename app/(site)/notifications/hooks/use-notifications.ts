"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useCurrentUser } from "@/lib/services/auth";
import {
  deleteNotification,
  loadNotifications,
  readAllNotifications,
  readNotification,
  reloadNotifications,
  useNotificationStore,
} from "@/lib/services/notifications-store";
import { unreadCount, type Notification, type NotificationKind } from "@/lib/types/notifications";

export const ALL = "all";

/**
 * 通知页的数据源：与侧栏铃铛、头像弹窗同一份 store（按当前登录人分桶）。
 *
 * <p>筛选在本地做：一页 20 条够翻，四种类型各是什么量级心里有数，
 * 不必为「只看未读」再回一次服务端。
 */
export function useNotifications() {
  const user = useCurrentUser();
  const ownerId = user?.id ?? null;
  const { items, unread, loaded, loading, error } = useNotificationStore();
  const [kind, setKind] = useState<string>(ALL);
  const [onlyUnread, setOnlyUnread] = useState(false);

  useEffect(() => {
    if (!ownerId || loaded) return;
    void loadNotifications(ownerId);
  }, [ownerId, loaded]);

  const refresh = useCallback(() => {
    if (ownerId) void reloadNotifications(ownerId);
  }, [ownerId]);

  const counts = useMemo(() => {
    const map: Record<string, number> = { [ALL]: items.length };
    for (const item of items) map[item.type] = (map[item.type] ?? 0) + 1;
    return map;
  }, [items]);

  const visible = useMemo(
    () =>
      items.filter(
        (item) =>
          (kind === ALL || item.type === kind) &&
          (!onlyUnread || item.read === false),
      ),
    [items, kind, onlyUnread],
  );

  const onRead = useCallback((id: string) => void readNotification(id), []);
  const onRemove = useCallback((id: string) => void deleteNotification(id), []);
  const onMarkAll = useCallback(() => void readAllNotifications(), []);

  return {
    items,
    visible,
    counts,
    kind,
    setKind,
    onlyUnread,
    setOnlyUnread,
    unread,
    loading,
    error,
    refresh,
    onRead,
    onRemove,
    onMarkAll,
  };
}

export function unreadOf(items: Notification[]): number {
  return unreadCount(items);
}

export type { NotificationKind };
