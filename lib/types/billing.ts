// 会员、套餐与 Agent 额度的形状契约。与后端 vo/PlanVO、MembershipVO、AgentCreditVO 对齐。
//
// 价格与有效期都来自库里的套餐行，前端不硬编码 29.9——改价不该要发版。

export type Plan = {
  id: string;
  code: string;
  name: string;
  /** 元 */
  price: number;
  /** 有效期（月），12 = 年付 */
  periodMonths: number;
  description: string | null;
  /** 权益清单，后端已按行拆成数组 */
  features: string[];
  status: number;
};

export type Membership = {
  id: string;
  /** 注册赠送的会员不属于任何套餐：planId / planCode / planName 均为 null */
  planId: string | null;
  planCode: string | null;
  planName: string | null;
  startTime: string;
  endTime: string;
  /** 服务端按“状态 + 是否到期”算好的结果，前端不重复判断时钟 */
  active: boolean;
  /** 用户选的到期提醒：站内信始终发，已绑定邮箱/手机号时同步邮件、短信；只提醒，不自动扣款 */
  renewRemind: boolean;
};

/** 可用支付渠道（后台开关决定展示几个） */
export type PayChannel = {
  channel: "alipay" | "wechat";
  label: string;
  hint: string;
  enabled: boolean;
};

/** 支付场景：pc 电脑网站支付 / wap 手机网站支付 */
export type OrderScene = "pc" | "wap";

export type CreditKind = "welcome" | "purchase" | "gift" | "consume" | "refund" | "revoke";

export type CreditEntry = {
  id: string;
  /** 正数获得，负数消耗 */
  changeCredits: number;
  kind: CreditKind;
  /** 购买金额（元），仅 purchase 有值 */
  amountYuan: number | null;
  remark: string | null;
  createTime: string;
};

export type AgentCredit = {
  balance: number;
  ledger: CreditEntry[];
  /**
   * 新人赠送的当前配置（后台可控）。
   *
   * <p>enabled=false 时前端不展示赠送说明——别把「注册即送 200」写在界面上，
   * 运营在后厨关掉赠送就该全网一起消失。
   */
  welcome: { enabled: boolean; amount: number };
};

/** 1 元 = 100 Credits（10 元 = 1000），与后端 AgentCreditServiceImpl 同源，只用于界面实时换算 */
export const CREDITS_PER_YUAN = 100;

/** 最低购买金额（元），与后端校验同源；界面的输入下限用它，别在组件里写魔法数 */
export const MIN_PURCHASE_YUAN = 1;

/** 金额 → Credits。只接受整数元，和后端一样不为小数留四舍五入的口子 */
export function creditsFor(amountYuan: number): number {
  if (!Number.isFinite(amountYuan) || amountYuan < MIN_PURCHASE_YUAN) return 0;
  return Math.floor(amountYuan) * CREDITS_PER_YUAN;
}
