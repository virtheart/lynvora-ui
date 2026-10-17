"use client";

import { Bell } from "lucide-react";

// 通知数据后端就位前没有来源：铃铛不亮红点。
// 接上 /notifications 后这里换成真实未读数（来源与 useNotifications 一致）。
export default function NotificationBell() {
  return (
    <span className="relative">
      <Bell size={18} strokeWidth={2} />
    </span>
  );
}
