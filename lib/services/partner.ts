"use client";

import { api } from "@/lib/http";

/**
 * 推广伙伴（代理）域：邀请码、等级、佣金与归因。
 *
 * <p>邀请码由服务端签发并落库（`GET /partner/profile`），前端不再自己派生——
 * 派生值换个算法就会让已经发出去的链接失效，也无法在服务端核对归因。
 *
 * <p>归因码仍然存在本地：落地页 `?ref=CODE` 由根布局的 RefCapture 写进 localStorage，
 * 注册时随请求交给服务端。它只用于「这一次注册」，登录不需要。
 */

const REF_KEY = "lynvora.partner.ref";

export type PartnerProfile = {
  inviteCode: string;
  level: number;
  levelName: string;
  /** 当前返佣比例，0.2 = 20% */
  rate: number;
  /** 距下一等级还差几位有效邀请；最高等级为 0 */
  nextLevelInvites: number;
  inviteCount: number;
  pendingAmount: number;
  settledAmount: number;
  totalAmount: number;
  /** 可提现 = 已结算 - 已申请提现（待打款 + 已打款） */
  availableAmount: number;
  withdrawnAmount: number;
  /** 单笔最低提现金额 */
  minPayout: number;
};

export type PartnerPayout = {
  payoutNo: string;
  amount: number;
  accountType: "alipay" | "wechat" | "bank";
  accountMasked: string;
  status: "pending" | "paid" | "rejected";
  rejectReason: string | null;
  paidTime: string | null;
  createTime: string;
};

export type PayoutRequest = {
  amount: number;
  accountType: "alipay" | "wechat" | "bank";
  accountName: string;
  accountNo: string;
  note?: string;
};

export type PartnerCommission = {
  id: string;
  orderNo: string;
  orderKind: string;
  orderAmount: number;
  rate: number;
  amount: number;
  status: "pending" | "settled" | "reversed";
  settleTime: string | null;
  createTime: string;
};

/** 我的推广面板；首次调用会在服务端生成邀请码 */
export function fetchPartnerProfile(): Promise<PartnerProfile> {
  return api<PartnerProfile>("/partner/profile");
}

/** 我的提现记录 */
export function fetchPartnerPayouts(limit = 20): Promise<PartnerPayout[]> {
  return api<PartnerPayout[]>(`/partner/payouts?limit=${limit}`);
}

/** 发起提现 */
export function requestPartnerPayout(payload: PayoutRequest): Promise<PartnerPayout> {
  return api<PartnerPayout>("/partner/payouts", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

/** 我的佣金流水（最近 limit 条） */
export function fetchPartnerCommissions(limit = 20): Promise<PartnerCommission[]> {
  return api<PartnerCommission[]>(`/partner/commissions?limit=${limit}`);
}

/**
 * 邀请落地页指到首页而不是 /agent：被邀请的人要看的是产品，不是招募页。
 * 正式域名优先取构建期配置，和 metadataBase 用同一个变量，免得生成的链接指向内网穿透地址。
 */
export function inviteLinkFor(code: string): string {
  const base = (process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/\/+$/, "");
  if (base) return `${base}/?ref=${code}`;
  if (typeof window === "undefined") return `/?ref=${code}`;
  return `${window.location.origin}/?ref=${code}`;
}

export type Referral = { code: string; at: string };

/** 落地时把 ?ref= 记下来，注册时随请求提交；重复进入取最新一次 */
export function captureRefParam(): Referral | null {
  if (typeof window === "undefined") return null;
  const raw = new URLSearchParams(window.location.search).get("ref");
  if (!raw || !/^[0-9A-Z]{6}$/i.test(raw)) return null;
  const record: Referral = { code: raw.toUpperCase(), at: new Date().toISOString() };
  try {
    window.localStorage.setItem(REF_KEY, JSON.stringify(record));
  } catch {
    // 隐私模式写不进本地就只当没记住，不该影响页面本身
  }
  return record;
}

/** 读本机记下的邀请归因（只读，不清）：注册请求要把它的 code 带上 */
export function readReferral(): Referral | null {
  if (typeof window === "undefined") return null;
  try {
    const parsed = JSON.parse(window.localStorage.getItem(REF_KEY) ?? "null") as Referral | null;
    if (!parsed || typeof parsed.code !== "string") return null;
    return parsed;
  } catch {
    return null;
  }
}
