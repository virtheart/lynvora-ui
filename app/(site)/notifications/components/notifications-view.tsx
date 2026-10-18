"use client";

import FadeContent from "@/components/FadeContent";
import NotificationFilters from "./notification-filters";
import NotificationList from "./notification-list";
import NotificationsHeader from "./notifications-header";
import { useNotifications } from "../hooks/use-notifications";

// 页面容器：筛选状态只有这里持有。已读/删除走 notifications-store，
// 与侧栏铃铛、头像弹窗同一份数据，任一处操作三处一起变。
export default function NotificationsView() {
  const {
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
  } = useNotifications();

  return (
    <FadeContent blur duration={800} className="h-full">
      <div className="h-full overflow-y-auto rounded-2xl">
        <div className="flex flex-col gap-4 p-4 lg:p-6">
          <NotificationsHeader unread={unread} total={items.length} />

          {error && (
            <p className="text-xs text-rose-300">
              {error}
              <button type="button" onClick={refresh} className="ml-2 underline">
                重试
              </button>
            </p>
          )}

          <NotificationFilters
            kind={kind}
            counts={counts}
            total={items.length}
            onlyUnread={onlyUnread}
            unread={unread}
            onKind={setKind}
            onOnlyUnread={setOnlyUnread}
            onMarkAll={onMarkAll}
          />

          {loading && items.length === 0 ? (
            <p className="px-6 py-14 text-center text-sm text-zinc-500">
              读取中…
            </p>
          ) : (
            <NotificationList
              items={visible}
              onRead={onRead}
              onRemove={onRemove}
            />
          )}
        </div>
      </div>
    </FadeContent>
  );
}
