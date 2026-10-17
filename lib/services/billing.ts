"use client";

import { api } from "@/lib/http";
import type { AgentCredit, CreditPurchase, Membership, Plan } from "@/lib/types/billing";

/**
 * 会员、套餐与 Agent 额度接口。都只作用于当前登录者，没有"按 id 查别人"的入口。
 *
 * <p>请求统一走 @/lib/http 的 api，不要在这里直接 fetch。
 */

/** 上架中的套餐 */
export function fetchPlans() {
  return api<Plan[]>("/plan");
}

/** 我的会员；没买过时为 null */
export function fetchMyMembership() {
  return api<Membership | null>("/membership/me");
}

/**
 * 订阅套餐。
 *
 * <p>当前后端没有接支付网关，调用即生效——接入支付后这里会变成"下单 → 等回调"，
 * 届时本函数的返回语义要跟着改（返回待支付订单而不是会员）。
 */
export function subscribePlan(planId: string) {
  return api<Membership>("/membership/subscribe", {
    method: "POST",
    body: JSON.stringify({ planId }),
  });
}

/** 我的额度：余额 + 最近 20 条流水。首次调用会补发新人额度 */
export function fetchMyCredits() {
  return api<AgentCredit>("/agent/credits/me");
}

/** 购买额度：10 元 = 1000 Credits，最低 1 元 */
export function purchaseCredits(amountYuan: number) {
  return api<CreditPurchase>("/agent/credits/purchase", {
    method: "POST",
    body: JSON.stringify({ amountYuan }),
  });
}
