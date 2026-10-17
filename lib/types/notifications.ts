// 通知的读取模型与分类。字段与后端 vo/NotificationVO 对齐（type/content，不是 kind/body）：
// 少一层映射，就少一处会悄悄对不上的地方。

export type NotificationKind = "deadline" | "membership" | "credit" | "system";

export type Notification = {
  id: string;
  type: NotificationKind;
  title: string;
  content: string;
  /** 点击跳转的前端路径；没有可去的地方时为 null */
  href: string | null;
  read: boolean;
  /** ISO 时间串，展示时本地化 */
  at: string;
};

export const KINDS: { value: NotificationKind; label: string }[] = [
  { value: "deadline", label: "截止提醒" },
  { value: "membership", label: "会员" },
  { value: "credit", label: "额度" },
  { value: "system", label: "系统" },
];

export function unreadCount(source: Notification[]): number {
  return source.filter((item) => !item.read).length;
}
