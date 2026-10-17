// 会员与额度的领域词汇只剩两样：档位类型（徽章样式用）与兜底头像的配色。
//
// 套餐目录、价格、额度换算已经迁到 lib/types/billing.ts —— 那些以库里的行为准，
// 这里不能再留一份写死的 plans / Quota，否则两处迟早对不上。

export type MembershipTier = "basic" | "premium";

/** 头像底色与字色：身份本身由会话层给（services/auth.ts），这里只管那张兜底脸的配色 */
export const avatar = { bg: "#e7af8d", fg: "#7a5636" };
