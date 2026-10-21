"use client";

import { api } from "@/lib/http";
import type { PageResult } from "@/lib/types/console";

/**
 * 后台订单运营接口。
 *
 * <p>request 会真实调用渠道原路退款：支付宝同步完成、微信可能返回处理中；
 * sync 用于推进微信异步退款。confirm 是渠道后台已到账但接口查不到时的兜底。
 */

export type AdminRefund = {
  refundNo: string;
  amount: number;
  reason: string;
  status: "processing" | "success" | "failed" | "cancelled";
  channelStatus: string | null;
  channelRefundId: string | null;
  errorMsg: string | null;
  attempts: number | null;
  requestOperatorId: string | null;
  confirmOperatorId: string | null;
  channelRefundNo: string | null;
  finishTime: string | null;
  channelTime: string | null;
  createTime: string;
};

export type AdminOrder = {
  id: string;
  orderNo: string;
  userId: string;
  nickname: string | null;
  kind: "membership" | "credit";
  planId: string | null;
  planName: string | null;
  amount: number;
  credits: number | null;
  /** 买家当前额度余额（仅额度订单有值） */
  buyerCreditBalance: number | null;
  status: "pending" | "paid" | "closed" | "refunding" | "refunded" | "revoked";
  channel: string;
  tradeNo: string | null;
  /** 支付异常说明：金额不符等，有值时不自动发货 */
  payAnomaly: string | null;
  paidAt: string | null;
  refundAmount: number | null;
  refundReason: string | null;
  refundAt: string | null;
  refundOperator: string | null;
  createTime: string;
  refund: AdminRefund | null;
  /** 线下收款登记 / 赠送发起的管理员 */
  operatorId: string | null;
  operatorName: string | null;
  /** 内部备注：收款说明或赠送原因，不对用户展示 */
  remark: string | null;
  revokeReason: string | null;
  revokeOperator: string | null;
  revokeOperatorName: string | null;
  revokeAt: string | null;
};

export function fetchAdminOrders(params: {
  status?: string;
  kind?: string;
  keyword?: string;
  pageNum: number;
  pageSize?: number;
}) {
  const query = new URLSearchParams({ pageNum: String(params.pageNum) });
  query.set("pageSize", String(params.pageSize ?? 20));
  if (params.status) query.set("status", params.status);
  if (params.kind) query.set("kind", params.kind);
  if (params.keyword?.trim()) query.set("keyword", params.keyword.trim());
  return api<PageResult<AdminOrder>>(`/admin/order?${query.toString()}`);
}

export function fetchAdminOrder(orderNo: string) {
  return api<AdminOrder>(`/admin/order/${encodeURIComponent(orderNo)}`);
}

export type ManualGrantInput = {
  userId: string;
  kind: "membership" | "credit";
  planId?: string;
  amountYuan?: number;
  receiptNo: string;
  remark?: string;
};

export type GiftGrantInput = {
  requestId: string;
  userId: string;
  kind: "membership" | "credit";
  planId?: string;
  credits?: number;
  reason: string;
};

/** 登记线下收款：立即发货，凭证号全局唯一 */
export function grantManualOrder(input: ManualGrantInput) {
  return api<AdminOrder>("/admin/order/manual", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

/** 平台赠送：0 元订单，requestId 保证重复提交只发一次 */
export function grantGiftOrder(input: GiftGrantInput) {
  return api<AdminOrder>("/admin/order/gift", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

/** 撤销赠送：回收权益，订单置为已撤销 */
export function revokeGiftOrder(orderNo: string, reason: string) {
  return api<AdminOrder>(`/admin/order/${encodeURIComponent(orderNo)}/gift/revoke`, {
    method: "POST",
    body: JSON.stringify({ reason }),
  });
}

/** 发起退款：调用渠道原路退款，成功即回收权益并冲正佣金 */
export function requestOrderRefund(orderNo: string, reason: string) {
  return api<AdminRefund>(`/admin/order/${encodeURIComponent(orderNo)}/refund`, {
    method: "POST",
    body: JSON.stringify({ reason }),
  });
}

/** 同步渠道退款状态：微信异步退款、或发起后网络中断时的兜底 */
export function syncOrderRefund(orderNo: string) {
  return api<AdminRefund>(`/admin/order/${encodeURIComponent(orderNo)}/refund/sync`, {
    method: "POST",
  });
}

/** 手工确认已退款（兜底）：回收权益并冲正佣金 */
export function confirmOrderRefund(orderNo: string, channelRefundNo?: string) {
  return api<AdminRefund>(`/admin/order/${encodeURIComponent(orderNo)}/refund/confirm`, {
    method: "POST",
    body: JSON.stringify({ channelRefundNo: channelRefundNo ?? null }),
  });
}

/** 撤销退款申请：订单回到 paid */
export function cancelOrderRefund(orderNo: string) {
  return api<AdminRefund>(`/admin/order/${encodeURIComponent(orderNo)}/refund/cancel`, {
    method: "POST",
  });
}
