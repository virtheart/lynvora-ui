"use client";

import { api } from "@/lib/http";
import type { AgentCredit, Membership, Plan } from "@/lib/types/billing";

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

/** 我的额度：余额 + 最近 20 条流水。首次调用会补发新人额度 */
export function fetchMyCredits() {
  return api<AgentCredit>("/agent/credits/me");
}

/* ===== 下单与支付 ===== */

/** 支付场景：pc 电脑网站支付 / wap 手机网站支付 */
export type OrderScene = "pc" | "wap";

export type Order = {
  orderNo: string;
  kind: "membership" | "credit";
  planId: string | null;
  amount: number;
  credits: number | null;
  status: "pending" | "paid" | "closed";
  channel: string;
  paidAt: string | null;
};

export type OrderCreated = {
  order: Order;
  /**
   * 支付宝网关返回的自动提交表单 HTML。
   *
   * <p>这是表单不是 URL：必须渲染进 DOM 再 submit，location.href 只会看到一串参数。
   */
  paymentHtml: string;
};

/**
 * 创建订单并取支付表单。
 *
 * <p>金额由服务端按商品重算（套餐价格 / 元数 ×100），客户端传什么都不影响最终价格。
 */
export function createOrder(body: {
  kind: "membership" | "credit";
  planId?: string;
  amountYuan?: number;
  scene?: OrderScene;
}) {
  return api<OrderCreated>("/order", { method: "POST", body: JSON.stringify(body) });
}

/** 查订单：pending 超时会触发一次渠道查询兜底（异步通知丢失时靠它对齐） */
export function fetchOrder(orderNo: string) {
  return api<Order>(`/order/${encodeURIComponent(orderNo)}`);
}
