"use client";

import Link from "next/link";
import type { Notification } from "@/lib/types/notifications";

const ROW =
  "flex items-start gap-2.5 px-4 py-2.5 transition-colors hover:bg-white/10";

export default function NotificationPopover() {
  // 通知数据后端就位前没有来源：弹窗固定摆「暂无通知」，接上后换成真实列表
  const items: Notification[] = [];
  const latest = items.slice(0, 3);
  const unread = items.reduce((count, item) => count + (item.read ? 0 : 1), 0);

  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 px-4 py-3">
        <p className="text-sm font-medium text-zinc-200">通知</p>
        <p className="text-[11px] text-zinc-500">{unread} 条未读</p>
      </div>

      {latest.length === 0 ? (
        <p className="px-4 pb-4 text-sm text-zinc-400">暂无通知</p>
      ) : (
        <div className="border-t border-white/[0.06] py-1">
          {latest.map((item) => (
            <Link key={item.id} href={item.href} className={ROW}>
              <span
                aria-hidden
                className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${
                  item.read ? "bg-white/20" : "bg-accent"
                }`}
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm text-zinc-200">
                  {item.title}
                </span>
                <span className="mt-0.5 block text-[11px] tabular-nums text-zinc-500">
                  {item.at}
                </span>
              </span>
            </Link>
          ))}
        </div>
      )}

      <Link
        href="/notifications"
        className="block border-t border-white/[0.06] px-4 py-2.5 text-xs text-accent transition-colors hover:bg-white/10"
      >
        查看全部
      </Link>
    </div>
  );
}
