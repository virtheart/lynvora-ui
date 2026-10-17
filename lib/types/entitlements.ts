// 会员与 Agent 套餐是两条独立的产品线：会员决定「功能能不能用」，Agent 套餐决定「AI 用量有多少额度」。
// 这里只放类型、档位目录与展示助手——某个账号当前的会员档位与 Agent 用量是用户状态，
// 等后端在会话里下发，组件从调用处取，不再有写死的 mock 常量。

export type MembershipTier = "basic" | "premium";

export type Quota = { used: number; total: number };

export type Membership = {
  tier: MembershipTier;
  label: string;
  renewsAt: string;
  /** 权益清单：只说明这个档位给什么，不重复功能开关 */
  perks: string[];
  /** 功能可用性：会员真正管的东西 */
  features: { name: string; unlocked: boolean }[];
};

export type AgentPlan = {
  name: string;
  cycle: string;
  planCredits: Quota;
  resourcePack: Quota;
  history: { period: string; credits: number }[];
};

/** 头像底色与字色：身份本身由会话层给（services/auth.ts），这里只管那张兜底脸的配色 */
export const avatar = { bg: "#e7af8d", fg: "#7a5636" };

/** 档位目录：权益对比页摆的就是这份，价格由你定，先不放数字 */
export type Plan = {
  tier: MembershipTier;
  label: string;
  perks: string[];
};

export const plans: Plan[] = [
  {
    tier: "basic",
    label: "基础会员",
    perks: [
      "职位库基础筛选",
      "同时跟踪 5 段投递",
      "AI 会话按套餐额度使用",
      "投递截止提醒",
    ],
  },
  {
    tier: "premium",
    label: "高级会员",
    perks: [
      "职位库全量筛选与订阅",
      "求职进展不限条数与历史编辑",
      "简历多版本与 AI 改写",
      "面试提醒与复盘归档",
    ],
  },
];

export function remaining(quota: Quota): number {
  return Math.max(quota.total - quota.used, 0);
}

/** 参考图里的「已使用 92%」：用量向上取整，绝不把用掉的报少；total 为 0 时不能算出 NaN */
export function usedPercent(quota: Quota): number {
  if (quota.total <= 0) return 0;
  return Math.min(100, Math.ceil((quota.used / quota.total) * 100));
}
