"use client";

import { Bell } from "lucide-react";
import { useUnreadCount } from "@/lib/services/notifications-store";

export default function NotificationBell() {
  const unread = useUnreadCount();

  return (
    <span className="relative">
      <Bell size={18} strokeWidth={2} />
      {unread > 0 && (
        <span
          className="absolute -right-1 -top-1 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-accent px-1 text-[9px] font-medium leading-none text-black"
          aria-label={`${unread} 条未读`}
        >
          {unread > 99 ? "99+" : unread}
        </span>
      )}
    </span>
  );
}
