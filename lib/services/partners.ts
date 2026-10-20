"use client";

import { api } from "@/lib/http";
import type { PageResult } from "@/lib/types/console";

/** 后台推广伙伴与佣金接口 */

export type PartnerRow = {
  userId: string;
  nickname: string;
  inviteCode: string;
  status: number;
  inviteCount: number;
  pendingAmount: number;
  settledAmount: number;
  totalAmount: number;
  createTime: string;
};

export type CommissionRow = {
  id: string;
  inviteCode: string | null;
  partnerNickname: string;
  buyerNickname: string;
  orderNo: string;
  orderKind: "membership" | "credit";
  orderAmount: number;
  rate: number;
  amount: number;
  status: "pending" | "settled" | "reversed";
  settleTime: string | null;
  createTime: string;
};

export type PayoutRow = {
  id: string;
  payoutNo: string;
  partnerId: string;
  partnerNickname: string;
  inviteCode: string | null;
  amount: number;
  accountType: "alipay" | "wechat" | "bank";
  accountName: string;
  accountNo: string;
  status: "pending" | "paid" | "rejected";
  rejectReason: string | null;
  operatorId: string | null;
  paidTime: string | null;
  createTime: string;
};

export function fetchPartners(keyword: string, pageNum: number, pageSize = 20) {
  const query = new URLSearchParams({ pageNum: String(pageNum), pageSize: String(pageSize) });
  if (keyword.trim()) query.set("keyword", keyword.trim());
  return api<PageResult<PartnerRow>>(`/partner/admin/page?${query.toString()}`);
}

export function fetchCommissions(
  status: string,
  keyword: string,
  pageNum: number,
  pageSize = 20,
) {
  const query = new URLSearchParams({ pageNum: String(pageNum), pageSize: String(pageSize) });
  if (status) query.set("status", status);
  if (keyword.trim()) query.set("keyword", keyword.trim());
  return api<PageResult<CommissionRow>>(`/partner/admin/commissions?${query.toString()}`);
}

export function fetchPayouts(status: string, keyword: string, pageNum: number, pageSize = 20) {
  const query = new URLSearchParams({ pageNum: String(pageNum), pageSize: String(pageSize) });
  if (status) query.set("status", status);
  if (keyword.trim()) query.set("keyword", keyword.trim());
  return api<PageResult<PayoutRow>>(`/partner/admin/payouts?${query.toString()}`);
}

/** 标记已打款 */
export function markPayoutPaid(id: string) {
  return api<void>(`/partner/admin/payouts/${id}/paid`, { method: "POST" });
}

/** 驳回提现：金额回到可提现余额 */
export function rejectPayout(id: string, reason: string) {
  return api<void>(`/partner/admin/payouts/${id}/reject`, {
    method: "POST",
    body: JSON.stringify({ reason }),
  });
}

/** 批量结算：服务端只动 pending 的行，重复提交无副作用 */
export function settleCommissions(ids: string[]) {
  return api<void>("/partner/admin/commissions/settle", {
    method: "POST",
    body: JSON.stringify({ ids }),
  });
}
