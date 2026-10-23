"use client";

import { memo } from "react";
import Link from "next/link";
import { CalendarClock, CreditCard, Crown, Gauge, Trash2 } from "lucide-react";
import type {
  Notification,
  NotificationKind,
} from "@/lib/types/notifications";

const ICON: Record<NotificationKind, typeof CalendarClock> = {
  deadline: CalendarClock,
  membership: Crown,
  credit: CreditCard,
  system: Gauge,
};

const ACTION =
  "press text-xs text-zinc-500 transition-colors hover:text-white";

/** 时间只显示到分：通知是"刚才 / 今天 / 三天前"这种粒度，秒没有信息量 */
function timeLabel(at: string): string {
  const date = new Date(at);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getMonth() + 1}月${date.getDate()}日 ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function NotificationItem({
  item,
  onRead,
  onRemove,
}: {
  item: Notification;
  onRead: (id: string) => void;
  onRemove: (id: string) => void;
}) {
  const Icon = ICON[item.type] ?? ICON.system;

  return (
    <article
      className={`flex gap-3 px-4 py-3.5 transition-colors hover:bg-white/[0.03] ${
        item.read ? "" : "bg-white/[0.02]"
      }`}
    >
      <span
        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
          item.read
            ? "border-white/10 text-zinc-500"
            : "border-accent/40 bg-accent/10 text-white"
        }`}
      >
        <Icon size={15} />
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span
            aria-hidden
            className={`h-1.5 w-1.5 shrink-0 rounded-full ${
              item.read ? "bg-transparent" : "bg-accent"
            }`}
          />
          <h3
            className={`truncate text-sm ${
              item.read ? "text-zinc-400" : "font-medium text-white"
            }`}
          >
            {item.title}
          </h3>
          <span className="ml-auto shrink-0 text-[11px] tabular-nums text-zinc-600">
            {timeLabel(item.at)}
          </span>
        </div>

        <p className="mt-1 text-xs leading-5 text-zinc-400">{item.content}</p>

        <div className="mt-2 flex items-center gap-4">
          {item.href && (
            <Link
              href={item.href}
              onClick={() => onRead(item.id)}
              className="text-xs text-accent hover:underline"
            >
              去处理
            </Link>
          )}
          {!item.read && (
            <button
              type="button"
              onClick={() => onRead(item.id)}
              className={ACTION}
            >
              标为已读
            </button>
          )}
          <button
            type="button"
            onClick={() => onRemove(item.id)}
            className="ml-auto flex items-center gap-1 text-xs text-zinc-500 transition-colors hover:text-rose-200"
          >
            <Trash2 size={13} />
            删除
          </button>
        </div>
      </div>
    </article>
  );
}

export default memo(NotificationItem);
