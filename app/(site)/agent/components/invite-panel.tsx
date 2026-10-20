"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { ArrowRight, Lock, QrCode as QrCodeIcon, Share2 } from "lucide-react";
import Panel from "@/components/panel";
import QrCode from "@/components/qr-code";
import { rememberReturnTo, useAuth } from "@/lib/services/auth";
import {
  inviteLinkFor,
  requestPartnerPayout,
  type PartnerCommission,
  type PartnerPayout,
  type PartnerProfile,
} from "@/lib/services/partner";
import CopyButton, { writeClipboard } from "./copy-button";

const LABEL = "text-[10px] font-medium tracking-[0.2em] text-zinc-500 uppercase";

const BTN_PRIMARY =
  "inline-flex items-center justify-center gap-1.5 rounded-full bg-white px-4 py-2 text-[13px] font-medium text-zinc-900 transition-colors hover:bg-zinc-200";
const BTN_GHOST =
  "inline-flex items-center justify-center gap-1.5 rounded-full border border-white/15 px-4 py-2 text-[13px] text-zinc-200 transition-colors hover:border-white/30 hover:bg-white/5";

const STATUS_LABEL: Record<PartnerCommission["status"], string> = {
  pending: "待结算",
  settled: "已结算",
  reversed: "已冲正",
};

const STATUS_TONE: Record<PartnerCommission["status"], string> = {
  pending: "text-amber-200/90",
  settled: "text-emerald-300/90",
  reversed: "text-zinc-500",
};

const PAYOUT_LABEL: Record<PartnerPayout["status"], string> = {
  pending: "待打款",
  paid: "已打款",
  rejected: "已驳回",
};

const PAYOUT_TONE: Record<PartnerPayout["status"], string> = {
  pending: "text-amber-200/90",
  paid: "text-emerald-300/90",
  rejected: "text-rose-300/90",
};

const ACCOUNT_LABEL: Record<PartnerPayout["accountType"], string> = {
  alipay: "支付宝",
  wechat: "微信",
  bank: "银行卡",
};

const INPUT =
  "w-full rounded-lg border border-white/15 bg-white/[0.04] px-3 py-2 text-[13px] text-white outline-none placeholder:text-zinc-600 focus:border-white/30";

function yuan(value: number | null | undefined): string {
  return `¥${Number(value ?? 0).toFixed(2)}`;
}

function shortDate(value: string | null): string {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("zh-CN", { month: "2-digit", day: "2-digit" });
}

function StatRow({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-white/[0.06] py-2.5 last:border-0 last:pb-0">
      <span className="text-[12px] text-zinc-400">{label}</span>
      <span className="flex items-baseline gap-1.5">
        <span className="text-lg leading-6 font-semibold tabular-nums text-white">{value}</span>
        {hint && <span className="text-[10px] text-zinc-600">{hint}</span>}
      </span>
    </div>
  );
}

/**
 * 推广面板：登录后是本页的主角，未登录时是「登录后能拿到什么」的占位。
 *
 * <p>数据全部来自服务端：邀请码是库里签发的，佣金是订单支付后真实入账的流水。
 * 页面不自己派生码、也不自己估算收益——两处口径各算一遍，迟早对不上。
 */
export default function InvitePanel({
  profile,
  commissions,
  payouts,
  loading,
  error,
  onRefresh,
}: {
  profile: PartnerProfile | null;
  commissions: PartnerCommission[];
  payouts: PartnerPayout[];
  loading: boolean;
  error: string;
  onRefresh: () => void;
}) {
  const auth = useAuth();
  const router = useRouter();
  const [qrOpen, setQrOpen] = useState(false);
  const [shareLabel, setShareLabel] = useState("分享给好友");
  const shareTimer = useRef<number | null>(null);

  const [payoutOpen, setPayoutOpen] = useState(false);
  const [payoutAmount, setPayoutAmount] = useState("");
  const [payoutType, setPayoutType] = useState<PartnerPayout["accountType"]>("alipay");
  const [payoutName, setPayoutName] = useState("");
  const [payoutAccount, setPayoutAccount] = useState("");
  const [payoutNote, setPayoutNote] = useState("");
  const [payoutBusy, setPayoutBusy] = useState(false);
  const [payoutError, setPayoutError] = useState("");

  useEffect(
    () => () => {
      if (shareTimer.current != null) window.clearTimeout(shareTimer.current);
    },
    [],
  );

  const hasPendingPayout = payouts.some((item) => item.status === "pending");
  const canPayout =
    Number(profile?.availableAmount ?? 0) >= Number(profile?.minPayout ?? 20) && !hasPendingPayout;

  const code = auth ? profile?.inviteCode ?? null : null;
  const link = code ? inviteLinkFor(code) : null;

  const openPayout = () => {
    setPayoutAmount(profile ? Number(profile.availableAmount).toFixed(2) : "");
    setPayoutError("");
    setPayoutOpen(true);
  };

  const submitPayout = async () => {
    const amount = Number(payoutAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setPayoutError("请填写提现金额");
      return;
    }
    setPayoutBusy(true);
    setPayoutError("");
    try {
      await requestPartnerPayout({
        amount,
        accountType: payoutType,
        accountName: payoutName.trim(),
        accountNo: payoutAccount.trim(),
        note: payoutNote.trim() || undefined,
      });
      setPayoutOpen(false);
      setPayoutNote("");
      onRefresh();
    } catch (cause) {
      setPayoutError(cause instanceof Error ? cause.message : "提现申请失败");
    } finally {
      setPayoutBusy(false);
    }
  };

  const goLogin = () => {
    rememberReturnTo("/agent");
    router.push("/login");
  };

  const share = async () => {
    if (!link) return;
    if (navigator.share) {
      try {
        await navigator.share({
          title: "Lynvora · AI 求职助手",
          text: "用我的邀请链接注册 Lynvora，岗位匹配、简历修改、投递进度都有人替你盯着。",
          url: link,
        });
        return;
      } catch (cause) {
        // 用户点了取消：不当作失败，也不顺手复制
        if ((cause as DOMException)?.name === "AbortError") return;
      }
    }
    if (await writeClipboard(link)) {
      setShareLabel("链接已复制");
      if (shareTimer.current != null) window.clearTimeout(shareTimer.current);
      shareTimer.current = window.setTimeout(() => setShareLabel("分享给好友"), 1600);
    }
  };

  return (
    <div id="invite-panel" className="scroll-mt-4">
      <Panel className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-5 py-4">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-medium text-white">我的推广面板</h2>
            <span className="rounded-full border border-sky-300/25 bg-sky-300/10 px-2 py-0.5 text-[10px] text-sky-200/90">
              实时统计
            </span>
          </div>
          <p className="text-[11px] text-zinc-500">
            {auth ? "邀请码与账号绑定，长期有效" : "登录后自动生成，不必申请"}
          </p>
        </div>

        {auth && code && link ? (
          <>
            <div className="grid gap-6 p-5 lg:grid-cols-[minmax(0,1fr)_268px] lg:gap-8">
              <div className="min-w-0">
                <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4">
                  <p className={LABEL}>专属邀请码</p>
                  <div className="mt-2 flex items-center justify-between gap-3">
                    <p className="font-mono text-2xl leading-8 tracking-[0.3em] text-white">
                      {code}
                    </p>
                    <CopyButton value={code} className={`${BTN_GHOST} px-3 py-1.5`}>
                      复制
                    </CopyButton>
                  </div>
                  <p className="mt-1.5 text-[11px] text-zinc-500">
                    口头分享时报这 6 位就够；好友在注册时填写后同样归到你名下。
                  </p>
                </div>

                <div className="mt-4">
                  <p className={LABEL}>专属邀请链接</p>
                  <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                    <input
                      readOnly
                      value={link}
                      aria-label="专属邀请链接"
                      onClick={(event) => event.currentTarget.select()}
                      className="min-w-0 flex-1 truncate rounded-lg border border-white/10 bg-zinc-950/50 px-3 py-2 text-[13px] text-zinc-300 outline-none focus:border-white/25"
                    />
                    <CopyButton value={link} className={`${BTN_PRIMARY} px-4 py-2`}>
                      复制链接
                    </CopyButton>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button type="button" onClick={() => void share()} className={BTN_GHOST}>
                    <Share2 size={14} />
                    {shareLabel}
                  </button>
                  <button
                    type="button"
                    onClick={() => setQrOpen((open) => !open)}
                    aria-expanded={qrOpen}
                    className={BTN_GHOST}
                  >
                    <QrCodeIcon size={14} />
                    {qrOpen ? "收起二维码" : "二维码"}
                  </button>
                </div>

                {qrOpen && (
                  <div className="mt-4 flex flex-col items-start gap-4 rounded-xl border border-white/10 bg-white/[0.03] p-4 sm:flex-row sm:items-center">
                    <div className="rounded-lg bg-white p-2">
                      <QrCode value={link} size={124} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[13px] text-zinc-200">扫码打开你的邀请链接</p>
                      <p className="mt-1 text-[11px] leading-5 text-zinc-500">
                        适合宣讲会、社团招新、线下海报等场景。二维码里的链接与上方一致，
                        好友扫码后照常浏览岗位并注册。
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <aside className="rounded-xl border border-white/10 bg-zinc-950/40 p-4">
                <p className={LABEL}>伙伴等级</p>
                <div className="mt-1.5 flex items-baseline justify-between gap-2">
                  <span className="text-sm font-medium text-white">
                    {profile?.levelName ?? "推广达人"}
                  </span>
                  <span className="text-[11px] text-sky-200">
                    {Math.round((profile?.rate ?? 0.2) * 100)}% 返佣
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-zinc-500">
                  {profile && profile.nextLevelInvites > 0
                    ? `再邀请 ${profile.nextLevelInvites} 位升级，返佣随之提高`
                    : "已是最高等级"}
                </p>

                <div className="mt-3 border-t border-white/[0.06] pt-2">
                  <StatRow label="累计邀请" value={String(profile?.inviteCount ?? 0)} hint="人" />
                  <StatRow label="待结算" value={yuan(profile?.pendingAmount)} />
                  <StatRow label="已结算" value={yuan(profile?.settledAmount)} />
                  <StatRow label="可提现" value={yuan(profile?.availableAmount)} />
                </div>
                <button
                  type="button"
                  onClick={openPayout}
                  disabled={!canPayout}
                  className="mt-3 w-full rounded-full border border-white/15 px-3 py-1.5 text-[12px] text-zinc-200 transition-colors hover:border-white/30 hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {hasPendingPayout
                    ? "有一笔提现待打款"
                    : Number(profile?.availableAmount ?? 0) < Number(profile?.minPayout ?? 20)
                      ? `满 ${yuan(profile?.minPayout ?? 20)} 可提现`
                      : "申请提现"}
                </button>
                <p className="mt-3 border-t border-white/[0.06] pt-3 text-[11px] leading-5 text-zinc-500">
                  会员订单支付后佣金进入待结算，按月结算；结算后可提现，订单退款会冲正对应佣金。
                </p>
              </aside>
            </div>

            <div className="border-t border-white/[0.07] px-5 py-4">
              <div className="flex items-center justify-between gap-3">
                <p className={LABEL}>最近佣金</p>
                <p className="text-[11px] text-zinc-500">累计 {yuan(profile?.totalAmount)}</p>
              </div>
              {commissions.length === 0 ? (
                <p className="mt-2 text-[12px] leading-5 text-zinc-500">
                  {loading
                    ? "读取中…"
                    : error
                      ? error
                      : "好友通过你的链接开通会员后，佣金会显示在这里。"}
                </p>
              ) : (
                <ul className="mt-1 divide-y divide-white/[0.06]">
                  {commissions.slice(0, 5).map((item) => (
                    <li key={item.id} className="flex items-center justify-between gap-3 py-2.5">
                      <div className="min-w-0">
                        <p className="truncate text-[12px] text-zinc-200">
                          订单 {item.orderNo.slice(-6)} ·{" "}
                          {item.orderKind === "membership" ? "会员" : "额度"}
                        </p>
                        <p className="mt-0.5 text-[11px] tabular-nums text-zinc-500">
                          {shortDate(item.createTime)} · 订单 {yuan(item.orderAmount)} ×{" "}
                          {Math.round(Number(item.rate) * 100)}%
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-[13px] font-medium tabular-nums text-white">
                          {yuan(item.amount)}
                        </p>
                        <p className={`mt-0.5 text-[10px] ${STATUS_TONE[item.status]}`}>
                          {STATUS_LABEL[item.status]}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="border-t border-white/[0.07] px-5 py-4">
              <div className="flex items-center justify-between gap-3">
                <p className={LABEL}>提现记录</p>
                <p className="text-[11px] text-zinc-500">
                  已打款 {yuan(profile?.withdrawnAmount)}
                </p>
              </div>
              {payouts.length === 0 ? (
                <p className="mt-2 text-[12px] leading-5 text-zinc-500">
                  结算后的佣金可以提现，单笔满 {yuan(profile?.minPayout ?? 20)} 起提。
                </p>
              ) : (
                <ul className="mt-1 divide-y divide-white/[0.06]">
                  {payouts.map((item) => (
                    <li key={item.payoutNo} className="flex items-center justify-between gap-3 py-2.5">
                      <div className="min-w-0">
                        <p className="truncate text-[12px] text-zinc-200">
                          {ACCOUNT_LABEL[item.accountType]} · {item.accountMasked}
                        </p>
                        <p className="mt-0.5 text-[11px] tabular-nums text-zinc-500">
                          {shortDate(item.createTime)} 申请
                          {item.rejectReason ? ` · ${item.rejectReason}` : ""}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-[13px] font-medium tabular-nums text-white">
                          {yuan(item.amount)}
                        </p>
                        <p className={`mt-0.5 text-[10px] ${PAYOUT_TONE[item.status]}`}>
                          {PAYOUT_LABEL[item.status]}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </>
        ) : auth ? (
          <div className="p-6 text-[13px] leading-6 text-zinc-400">
            {loading
              ? "正在生成你的专属邀请链接…"
              : error || "推广面板读取失败，请刷新重试。"}
          </div>
        ) : (
          <div className="grid gap-6 p-5 lg:grid-cols-[minmax(0,1fr)_264px] lg:items-center lg:gap-8">
            <div>
              <h3 className="text-lg leading-7 font-semibold text-white sm:text-xl">
                登录后领取你的专属邀请链接
              </h3>
              <p className="mt-2 max-w-lg text-[13px] leading-6 text-zinc-400">
                {"邀请码与推广链接跟账号绑定。登录回到这一页，就能看到自己的邀请码、可一键复制的链接和二维码，转发给同学、同事或求职群。"}
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button type="button" onClick={goLogin} className={BTN_PRIMARY}>
                  登录并获取链接
                  <ArrowRight size={14} />
                </button>
                <span className="text-[11px] text-zinc-500">
                  支持微信 / 支付宝 / 邮箱 / 手机验证码
                </span>
              </div>
            </div>

            <div
              aria-hidden
              className="rounded-xl border border-dashed border-white/15 bg-white/[0.02] p-4"
            >
              <p className={LABEL}>你的邀请码</p>
              <p className="mt-2 font-mono text-xl leading-7 tracking-[0.3em] text-zinc-600">
                LYN••••
              </p>
              <p className={`${LABEL} mt-4`}>专属链接</p>
              <div className="mt-2 flex items-center gap-2 rounded-lg border border-white/10 px-2.5 py-2 text-[11px] text-zinc-600">
                <Lock size={12} className="shrink-0" />
                <span className="truncate">https://…/?ref=••••••</span>
              </div>
              <p className="mt-4 flex items-center gap-1.5 text-[11px] text-zinc-500">
                <Lock size={12} />
                登录后自动生成
              </p>
            </div>
          </div>
        )}
      </Panel>

      {payoutOpen && typeof document !== "undefined" && createPortal(
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-zinc-950/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-zinc-900 p-5 shadow-2xl">
            <h3 className="text-sm font-medium text-white">申请提现</h3>
            <p className="mt-1 text-[11px] leading-5 text-zinc-500">
              可提现 {yuan(profile?.availableAmount)}，单笔最低 {yuan(profile?.minPayout ?? 20)}。
              提交后由运营人工转账，到账后状态变为「已打款」。
            </p>

            <div className="mt-4 flex flex-col gap-2.5">
              <label className="text-[11px] text-zinc-500" htmlFor="payout-amount">
                提现金额（元）
              </label>
              <input
                id="payout-amount"
                type="number"
                min="0"
                step="0.01"
                value={payoutAmount}
                onChange={(event) => setPayoutAmount(event.target.value)}
                className={INPUT}
                placeholder="0.00"
              />

              <div className="flex gap-1.5">
                {(["alipay", "wechat", "bank"] as const).map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setPayoutType(type)}
                    className={`flex-1 rounded-lg border px-2 py-1.5 text-[12px] transition-colors ${
                      payoutType === type
                        ? "border-white/40 bg-white/10 text-white"
                        : "border-white/10 text-zinc-400 hover:text-white"
                    }`}
                  >
                    {ACCOUNT_LABEL[type]}
                  </button>
                ))}
              </div>

              <input
                value={payoutName}
                onChange={(event) => setPayoutName(event.target.value)}
                className={INPUT}
                maxLength={32}
                placeholder="收款人姓名（与账号实名一致）"
              />
              <input
                value={payoutAccount}
                onChange={(event) => setPayoutAccount(event.target.value)}
                className={INPUT}
                maxLength={64}
                placeholder={
                  payoutType === "bank"
                    ? "银行卡号"
                    : payoutType === "wechat"
                      ? "微信号"
                      : "支付宝账号"
                }
              />
              <input
                value={payoutNote}
                onChange={(event) => setPayoutNote(event.target.value)}
                className={INPUT}
                maxLength={100}
                placeholder="备注（选填）"
              />
            </div>

            {payoutError && <p className="mt-2 text-[11px] text-rose-300">{payoutError}</p>}

            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPayoutOpen(false)}
                className="rounded-full border border-white/15 px-4 py-1.5 text-[12px] text-zinc-300 transition-colors hover:border-white/30"
              >
                取消
              </button>
              <button
                type="button"
                onClick={() => void submitPayout()}
                disabled={payoutBusy}
                className="rounded-full bg-white px-4 py-1.5 text-[12px] font-medium text-zinc-900 transition-colors hover:bg-zinc-200 disabled:opacity-50"
              >
                {payoutBusy ? "提交中…" : "提交申请"}
              </button>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}
