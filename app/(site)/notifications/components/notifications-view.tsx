"use client";

import FadeContent from "@/components/FadeContent";
import NotificationFilters from "./notification-filters";
import NotificationList from "./notification-list";
import NotificationsHeader from "./notifications-header";
import { unreadOf, useNotifications } from "../hooks/use-notifications";

// 页面容器：筛选状态只有这里持有。
// 已读/删除先留空操作：通知数据层就位后换成对同一来源的真实调用，侧栏红点随之同步。
export default function NotificationsView() {
  const {
    items,
    visible,
    counts,
    kind,
    setKind,
    onlyUnread,
    setOnlyUnread,
  } = useNotifications();
  const unread = unreadOf(items);

  return (
    <FadeContent blur duration={800} className="h-full">
      <div className="h-full overflow-y-auto rounded-2xl">
        <div className="flex flex-col gap-4 p-6">
          <NotificationsHeader unread={unread} total={items.length} />

          <NotificationFilters
            kind={kind}
            counts={counts}
            total={items.length}
            onlyUnread={onlyUnread}
            unread={unread}
            onKind={setKind}
            onOnlyUnread={setOnlyUnread}
            onMarkAll={() => {}}
          />

          <NotificationList
            items={visible}
            onRead={() => {}}
            onRemove={() => {}}
          />
        </div>
      </div>
    </FadeContent>
  );
}
