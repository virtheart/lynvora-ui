"use client";

import Panel from "@/components/panel";
import type { Notification } from "@/lib/types/notifications";
import NotificationItem from "./notification-item";

export default function NotificationList({
  items,
  onRead,
  onRemove,
}: {
  items: Notification[];
  onRead: (id: string) => void;
  onRemove: (id: string) => void;
}) {
  if (items.length === 0) {
    return (
      <Panel className="flex flex-col items-center gap-2 px-6 py-14 text-center">
        <p className="text-sm text-white">这里没有符合条件的通知</p>
        <p className="text-xs text-zinc-500">换一个类型看看，或关掉「只看未读」</p>
      </Panel>
    );
  }

  return (
    <Panel className="divide-y divide-white/[0.06] overflow-hidden">
      {items.map((item) => (
        <NotificationItem
          key={item.id}
          item={item}
          onRead={onRead}
          onRemove={onRemove}
        />
      ))}
    </Panel>
  );
}
