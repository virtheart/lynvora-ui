// 通知的读取模型与分类。数据层（GET /notifications 与已读/删除）就位前这里只有类型、
// 分类常量与未读计数——列表来源接上后端后补，组件不用动。

export type NotificationKind = "deadline" | "interview" | "agent" | "system";

export type Notification = {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string;
  at: string;
  href: string;
  read: boolean;
};

export const KINDS: { value: NotificationKind; label: string }[] = [
  { value: "deadline", label: "截止提醒" },
  { value: "interview", label: "面试安排" },
  { value: "agent", label: "AI 任务" },
  { value: "system", label: "系统与额度" },
];

export function unreadCount(source: Notification[]): number {
  return source.filter((item) => !item.read).length;
}
