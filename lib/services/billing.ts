"use client";

import { api } from "@/lib/http";
import type {
  AgentCredit,
  Membership,
  OrderScene,
  PayChannel,
  Plan,
} from "@/lib/types/billing";

/** 形状契约在 types/billing，这里转出去，调用方只认一个入口 */
export type { OrderScene, PayChannel } from "@/lib/types/billing";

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

/** 当前可用的支付渠道；访客也能查（公开信息） */
export function fetchPayChannels() {
  return api<PayChannel[]>("/pay/channels");
}

/** 开/关到期提醒：站内信始终发，已绑定邮箱/手机号时同步邮件、短信；不会自动扣款 */
export function setRenewRemind(enabled: boolean) {
  return api<void>("/membership/renew-remind", {
    method: "PATCH",
    body: JSON.stringify({ enabled }),
  });
}

/** 我的额度：余额 + 最近 20 条流水。首次调用会补发新人额度 */
export function fetchMyCredits() {
  return api<AgentCredit>("/agent/credits/me");
}

/* ===== 下单与支付 ===== */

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
  paymentHtml: string | null;
  /**
   * 微信 Native 二维码链接（weixin://wxpay/bizpayurl?...）。
   *
   * <p>前端转成二维码图片展示，有效期 2 小时；不要截断或改写。
   */
  codeUrl: string | null;
  /**
   * 微信 H5 支付跳转链接，有效期 5 分钟。
   *
   * <p>官方规则：整串直接跳，只允许已有 redirect_url 参数，禁止再拼其他参数或截断。
   */
  h5Url: string | null;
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
  /** 会员订单：到期前是否接收提醒 */
  renewRemind?: boolean;
  /** 支付渠道，多个渠道都启用时由用户选 */
  channel?: "alipay" | "wechat";
}) {
  return api<OrderCreated>("/order", { method: "POST", body: JSON.stringify(body) });
}

/** 查订单：pending 超时会触发一次渠道查询兜底（异步通知丢失时靠它对齐） */
export function fetchOrder(orderNo: string) {
  return api<Order>(`/order/${encodeURIComponent(orderNo)}`);
}
