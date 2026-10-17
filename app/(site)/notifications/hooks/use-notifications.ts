"use client";

import { useMemo, useState } from "react";
import type { Notification } from "@/lib/types/notifications";

export const ALL = "all";

/**
 * 通知查询。数据层就位前是空列表：/notifications 接口接上后把 items 换成
 * 服务端下发，筛选与未读计数逻辑原样保留。
 */
export function useNotifications() {
  const [kind, setKind] = useState<string>(ALL);
  const [onlyUnread, setOnlyUnread] = useState(false);
  const items = useMemo(() => [] as Notification[], []);

  const counts = useMemo(() => {
    const map: Record<string, number> = { [ALL]: items.length };
    for (const item of items) map[item.kind] = (map[item.kind] ?? 0) + 1;
    return map;
  }, [items]);

  const visible = useMemo(
    () =>
      items.filter(
        (item) =>
          (kind === ALL || item.kind === kind) &&
          (!onlyUnread || item.read === false),
      ),
    [items, kind, onlyUnread],
  );

  return { items, visible, counts, kind, setKind, onlyUnread, setOnlyUnread };
}

export function unreadOf(items: Notification[]): number {
  return items.filter((item) => !item.read).length;
}
