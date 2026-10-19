"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Check, X } from "lucide-react";
import { QRCode } from "antd";
import Panel from "@/components/panel";
import { useCurrentUser } from "@/lib/services/auth";
import {
  createOrder,
  fetchOrder,
  fetchPayChannels,
  fetchPlans,
  setAutoRenew,
  type Order,
  type OrderScene,
  type PayChannel,
} from "@/lib/services/billing";
import { reloadBilling, useBilling } from "@/lib/services/billing-store";
import { creditsFor, MIN_PURCHASE_YUAN, type Plan } from "@/lib/types/billing";

const KIND_LABEL: Record<string, string> = {
  welcome: "新人赠送",
  purchase: "购买",
  consume: "消耗",
};

/**
 * 轮询间隔与上限。扫码支付从掏手机到付完可能要一两分钟，给 5 分钟；
 * 超时不清状态只提示，订单页仍可继续查询。
 */
const POLL_INTERVAL_MS = 2500;
const POLL_TIMEOUT_MS = 300_000;

/** 跨页支付（H5 跳微信再回来）时暂存订单号：回站后据此恢复轮询 */
const PENDING_ORDER_KEY = "lynvora:pending-order";

function displayDate(value: string | null | undefined): string {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("zh-CN");
}

function displayTime(value: string): string {
  return new Date(value).toLocaleString("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function isMobileBrowser(): boolean {
  if (typeof navigator === "undefined") return false;
  return /mobile|android|iphone|ipad/i.test(navigator.userAgent);
}

/**
 * 把支付表单 HTML 渲染进页面并自动提交。
 *
 * <p>支付宝返回的是一段自动提交的 `<form>`（含签名参数），**不是 URL**——
 * 拿它当地址跳转只会看到一串 query 参数。必须塞进 DOM 再 submit。
 */
function submitPaymentForm(html: string): void {
  const container = document.createElement("div");
  container.innerHTML = html;
  container.style.position = "fixed";
  container.style.inset = "0";
  container.style.zIndex = "9999";
  container.style.background = "rgba(9,9,11,0.72)";
  container.style.display = "flex";
  container.style.alignItems = "center";
  container.style.justifyContent = "center";
  const note = document.createElement("p");
  note.textContent = "正在跳转支付宝…";
  note.style.cssText = "position:absolute;top:24px;color:#a1a1aa;font-size:13px;";
  container.appendChild(note);
  document.body.appendChild(container);
  const form = container.querySelector("form");
  if (form) {
    form.submit();
    return;
  }
  // 没有表单说明渠道侧出了问题：别把用户留在遮罩上
  container.remove();
}

/** 渠道选择：只有一个渠道时直接用它，不摆单选；两个都启用才让用户选 */
function ChannelPicker({
  channels,
  value,
  onChange,
}: {
  channels: PayChannel[];
  value: string;
  onChange: (channel: string) => void;
}) {
  if (channels.length < 2) return null;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-[11px] text-zinc-500">支付方式</span>
      {channels.map((item) => (
        <button
          key={item.channel}
          type="button"
          onClick={() => onChange(item.channel)}
          aria-pressed={value === item.channel}
          className={`rounded-full border px-3 py-1 text-xs transition-colors ${
            value === item.channel
              ? "border-accent/60 bg-accent/15 text-white"
              : "border-white/10 bg-white/[0.03] text-zinc-400 hover:text-white"
          }`}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}

/** 开通确认弹窗的骨架：遮罩 + 居中卡片 */
function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-zinc-900 p-5 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-sm font-medium text-white">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-white"
          >
            <X size={15} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/**
 * 权益中心：套餐、当前会员与 Agent 额度。
 *
 * <p>开通交互：点「开通会员」先弹窗确认（套餐信息 + 默认勾选到期自动续订 + 选支付方式），
 * 确认后才下单跳支付。开通后卡片直接展示会员状态；续费按钮只在
 * 「已开通且未开启自动续订」时出现——开了自动续订的用户到期自动备单，不需要手动续。
 */
export default function BenefitsView() {
  const user = useCurrentUser();
  const { membership, credits } = useBilling();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [channels, setChannels] = useState<PayChannel[]>([]);
  const [channel, setChannel] = useState("alipay");
  const [amount, setAmount] = useState<number | null>(10);
  const [busy, setBusy] = useState<"" | "plan" | "credits" | "renew">("");
  const [error, setError] = useState("");
  const [waitingOrder, setWaitingOrder] = useState<string | null>(null);
  const [waitingHint, setWaitingHint] = useState("");

  // 开通确认弹窗
  const [buyingPlan, setBuyingPlan] = useState<Plan | null>(null);
  const [confirmAutoRenew, setConfirmAutoRenew] = useState(true);
  const [dialogChannel, setDialogChannel] = useState("alipay");

  // 微信扫码支付弹窗
  const [qrOrder, setQrOrder] = useState<{ orderNo: string; codeUrl: string } | null>(null);

  const pollTimer = useRef<number | null>(null);

  // 抽成标量：effect 只关心「是谁的账号」，登录态跳变时重新拉一次
  const userId = user?.id;

  useEffect(() => {
    fetchPlans()
      .then(setPlans)
      .catch((cause: unknown) =>
        setError(cause instanceof Error ? cause.message : "读不到套餐。"),
      );
    fetchPayChannels()
      .then((list) => {
        setChannels(list);
        // 只启用一个渠道时不必让用户选，直接用那一个
        if (list.length > 0) {
          setChannel(list[0].channel);
          setDialogChannel(list[0].channel);
        }
      })
      .catch(() => {
        // 渠道读不到不阻塞页面：下单时后端会给出明确提示
      });
    if (!userId) return;
    void reloadBilling(userId).catch((cause: unknown) =>
      setError(cause instanceof Error ? cause.message : "读不到会员与额度。"),
    );
  }, [userId]);

  /** 下单成功后开始轮询；跨页支付（H5）用 sessionStorage 暂存订单号 */
  const startPolling = useCallback(
    (orderNo: string, hint: string) => {
      setWaitingOrder(orderNo);
      setWaitingHint(hint);
      const startedAt = Date.now();
      const stop = () => {
        if (pollTimer.current != null) {
          window.clearInterval(pollTimer.current);
          pollTimer.current = null;
        }
        setWaitingOrder(null);
        setWaitingHint("");
        window.sessionStorage.removeItem(PENDING_ORDER_KEY);
      };
      pollTimer.current = window.setInterval(() => {
        if (Date.now() - startedAt > POLL_TIMEOUT_MS) {
          stop();
          setError("支付结果确认超时，如已扣款请稍后刷新查看，或联系客服");
          return;
        }
        fetchOrder(orderNo)
          .then((order: Order) => {
            if (order.status === "closed") {
              stop();
              setError("订单已关闭，如已扣款请联系客服");
              return;
            }
            if (order.status !== "paid") return;
            stop();
            setQrOrder(null);
            if (user) void reloadBilling(user.id);
            setError("");
          })
          .catch(() => {
            // 轮询失败不打断：下一轮再试，超时兜底
          });
      }, POLL_INTERVAL_MS);
    },
    [user],
  );

  // 从支付宝同步回跳：渠道会在 return_url 上附加 out_trade_no
  useEffect(() => {
    void (async () => {
      const returned = new URLSearchParams(window.location.search).get("out_trade_no");
      if (returned) {
        startPolling(returned, "确认支付结果…");
        window.history.replaceState(null, "", window.location.pathname);
        return;
      }
      // 微信 H5 跳转离开过页面：回来后凭暂存的订单号恢复轮询
      const pending = window.sessionStorage.getItem(PENDING_ORDER_KEY);
      if (pending) {
        startPolling(pending, "确认支付结果…（从微信返回后自动检查）");
      }
    })();
  }, [startPolling]);

  useEffect(
    () => () => {
      if (pollTimer.current != null) window.clearInterval(pollTimer.current);
    },
    [],
  );

  /**
   * 下单并按渠道拉起支付：
   * - alipay：渲染表单提交跳收银台
   * - wechat + 手机：整串跳 h5_url（官方只允许 redirect_url，禁止拼别的参数）
   * - wechat + PC：code_url 转二维码展示，弹窗内轮询
   */
  const pay = useCallback(
    async (input: {
      kind: "membership" | "credit";
      planId?: string;
      yuan?: number;
      autoRenew?: boolean;
      payChannel: string;
    }) => {
      const scene: OrderScene = isMobileBrowser() ? "wap" : "pc";
      setError("");
      try {
        const created = await createOrder({
          kind: input.kind,
          planId: input.planId,
          amountYuan: input.yuan,
          scene,
          autoRenew: input.autoRenew,
          channel: input.payChannel as "alipay" | "wechat",
        });
        window.sessionStorage.setItem(PENDING_ORDER_KEY, created.order.orderNo);

        if (created.h5Url) {
          startPolling(created.order.orderNo, "已跳转微信支付，支付完成后回来自动确认…");
          window.location.href = created.h5Url;
          return;
        }
        if (created.codeUrl) {
          setQrOrder({ orderNo: created.order.orderNo, codeUrl: created.codeUrl });
          startPolling(created.order.orderNo, "等待扫码支付…");
          return;
        }
        if (created.paymentHtml) {
          submitPaymentForm(created.paymentHtml);
          startPolling(created.order.orderNo, "等待支付结果…");
          return;
        }
        setError("渠道未返回支付凭据，请稍后重试。");
      } catch (cause) {
        window.sessionStorage.removeItem(PENDING_ORDER_KEY);
        setError(cause instanceof Error ? cause.message : "下单失败，请稍后重试。");
      }
    },
    [startPolling],
  );

  const confirmBuyPlan = async () => {
    if (!buyingPlan) return;
    const plan = buyingPlan;
    setBusy("plan");
    try {
      await pay({ kind: "membership", planId: plan.id, autoRenew: confirmAutoRenew, payChannel: dialogChannel });
      setBuyingPlan(null);
    } finally {
      setBusy("");
    }
  };

  const buyCredits = async () => {
    if (amount == null || amount < MIN_PURCHASE_YUAN) return;
    setBusy("credits");
    try {
      await pay({ kind: "credit", yuan: amount, payChannel: channel });
    } finally {
      setBusy("");
    }
  };

  const toggleAutoRenew = async () => {
    if (!membership) return;
    setBusy("renew");
    setError("");
    try {
      await setAutoRenew(!membership.autoRenew);
      if (user) await reloadBilling(user.id);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "修改失败，请稍后重试。");
    } finally {
      setBusy("");
    }
  };

  const estimate = amount == null ? 0 : creditsFor(amount);

  return (
    <>
      {error && <p className="text-xs text-rose-300">{error}</p>}
      {waitingOrder && (
        <p className="text-xs text-zinc-400">
          订单 {waitingOrder}：{waitingHint || "等待支付确认…"}
        </p>
      )}

      <Panel className="px-5 py-4">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="text-sm font-medium text-white">会员套餐</h2>
          <p className="text-[11px] text-zinc-500">
            {membership?.active
              ? `当前：${membership.planName ?? "会员"}，有效期至 ${displayDate(membership.endTime)}`
              : "当前未开通"}
          </p>
        </div>

        {/* 我的会员卡片：开通后在这里展示状态；手动续费按钮只在没开自动续订时出现 */}
        {membership?.active ? (
          <div className="mt-3 rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium text-white">{membership.planName ?? "会员"}</p>
                  <span className="rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2 py-0.5 text-[10px] text-emerald-300">
                    生效中
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-zinc-500">
                  有效期至 {displayDate(membership.endTime)}
                  {membership.autoRenew ? " · 到期自动续订已开启" : " · 到期后回到免费版"}
                </p>
              </div>
              <div className="flex items-center gap-3">
                {!membership.autoRenew && (
                  <button
                    type="button"
                    disabled={busy !== "" || waitingOrder !== null}
                    onClick={() => {
                      const current = plans.find((plan) => plan.id === membership.planId) ?? plans[0];
                      if (current) {
                        setConfirmAutoRenew(false);
                        setBuyingPlan(current);
                      }
                    }}
                    className="rounded-full bg-white px-4 py-1.5 text-xs font-medium text-zinc-900 transition-colors hover:bg-zinc-200 disabled:opacity-50"
                  >
                    续费
                  </button>
                )}
                <button
                  type="button"
                  disabled={busy !== ""}
                  onClick={toggleAutoRenew}
                  className="text-xs text-accent transition-colors hover:underline disabled:opacity-50"
                >
                  {busy === "renew" ? "处理中…" : membership.autoRenew ? "关闭自动续订" : "开启自动续订"}
                </button>
              </div>
            </div>
          </div>
        ) : null}

        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {plans.map((plan) => {
            // 已开自动续订就不再提供手动续费入口：到期系统自动备单，重复买只会造成困惑
            const noRenewNeeded = Boolean(membership?.active && membership.autoRenew);
            const isCurrentPlan = membership?.planId === plan.id;
            return (
            <div key={plan.id} className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
              <div className="flex items-baseline justify-between gap-3">
                <p className="text-sm font-medium text-white">{plan.name}</p>
                <p className="text-sm text-white">
                  ¥{plan.price}
                  <span className="ml-1 text-[11px] text-zinc-500">
                    / {plan.periodMonths >= 12 ? `${plan.periodMonths / 12} 年` : `${plan.periodMonths} 个月`}
                  </span>
                </p>
              </div>
              {plan.description && <p className="mt-1 text-xs text-zinc-500">{plan.description}</p>}

              <ul className="mt-3 flex flex-col gap-2">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2 text-xs">
                    <Check size={14} className="mt-0.5 shrink-0 text-zinc-600" />
                    <span className="text-zinc-300">{feature}</span>
                  </li>
                ))}
              </ul>

              <button
                type="button"
                disabled={busy !== "" || waitingOrder !== null || noRenewNeeded}
                onClick={() => {
                  // 默认勾选到期自动续订：随时可关，默认对用户省心的一档；
                  // 已是会员再点（手动续费场景）默认不勾，尊重他关掉续订的选择
                  setConfirmAutoRenew(!membership?.active);
                  setDialogChannel(channel);
                  setBuyingPlan(plan);
                }}
                className="mt-4 w-full rounded-full bg-white px-3 py-1.5 text-xs font-medium text-zinc-900 transition-colors hover:bg-zinc-200 disabled:opacity-50"
              >
                {noRenewNeeded ? "自动续订中" : membership?.active ? `续费 ¥${plan.price}` : "开通会员"}
              </button>
              <p className="mt-2 text-[11px] text-zinc-500">
                {noRenewNeeded
                  ? isCurrentPlan
                    ? "当前套餐，到期自动备单，无需手动续费；想手动续可先在上方关闭自动续订"
                    : "已开启自动续订，无需手动续费；换套餐请先关闭自动续订"
                  : "点击后跳转支付完成付款，支付成功后权益自动到账"}
              </p>
            </div>
            );
          })}
          {plans.length === 0 && (
            <p className="text-sm text-zinc-500">还没有上架的套餐。</p>
          )}
        </div>
      </Panel>

      <Panel className="px-5 py-4">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="text-sm font-medium text-white">Agent 额度</h2>
          <p className="text-[11px] text-zinc-500">10 元 = 1000 Credits，最低 1 元</p>
        </div>

        <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-2xl font-medium tabular-nums text-white">
              {(credits?.balance ?? 0).toLocaleString("en-US")}
            </p>
            <p className="mt-0.5 text-[11px] text-zinc-500">当前可用 Credits</p>
            {/* 赠送说明跟着后台开关走：关了就不展示，不让界面替运营承诺 */}
            {credits?.welcome.enabled && credits.welcome.amount > 0 && (
              <p className="mt-1.5 text-[11px] text-zinc-500">
                新人注册即送{" "}
                <span className="tabular-nums text-zinc-300">
                  {credits.welcome.amount.toLocaleString("en-US")}
                </span>{" "}
                Credits
              </p>
            )}
          </div>

          <div className="flex flex-col items-end gap-2">
            <ChannelPicker channels={channels} value={channel} onChange={setChannel} />
            <div className="flex items-end gap-2">
              <label className="flex flex-col gap-1">
                <span className="text-[11px] text-zinc-500">购买金额（元）</span>
                <input
                  type="number"
                  min={MIN_PURCHASE_YUAN}
                  step={1}
                  value={amount ?? ""}
                  onChange={(event) =>
                    setAmount(event.target.value === "" ? null : Number(event.target.value))
                  }
                  className="w-28 rounded-lg border border-white/15 bg-white/[0.04] px-2.5 py-1.5 text-sm tabular-nums text-white outline-none focus:border-white/30"
                />
              </label>
              <p className="pb-1.5 text-xs text-zinc-500">
                ≈{" "}
                <span className="tabular-nums text-zinc-300">
                  {estimate.toLocaleString("en-US")}
                </span>{" "}
                Credits
              </p>
              <button
                type="button"
                disabled={busy !== "" || estimate === 0 || waitingOrder !== null}
                onClick={buyCredits}
                className="mb-0.5 rounded-full bg-white px-4 py-1.5 text-xs font-medium text-zinc-900 transition-colors hover:bg-zinc-200 disabled:opacity-50"
              >
                {busy === "credits" ? "下单中…" : "购买"}
              </button>
            </div>
          </div>
        </div>

        <table className="mt-5 w-full text-xs">
          <caption className="sr-only">额度流水</caption>
          <thead>
            <tr className="text-left text-zinc-500">
              <th scope="col" className="pb-2 font-normal">时间</th>
              <th scope="col" className="w-24 pb-2 font-normal">类型</th>
              <th scope="col" className="w-24 pb-2 text-right font-normal">变动</th>
              <th scope="col" className="pb-2 pl-6 font-normal">备注</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06]">
            {(credits?.ledger ?? []).map((entry) => (
              <tr key={entry.id}>
                <td className="py-2.5 whitespace-nowrap tabular-nums text-zinc-400">
                  {displayTime(entry.createTime)}
                </td>
                <td className="py-2.5 text-zinc-300">{KIND_LABEL[entry.kind] ?? entry.kind}</td>
                <td
                  className={`py-2.5 text-right tabular-nums ${
                    entry.changeCredits >= 0 ? "text-emerald-300" : "text-rose-300"
                  }`}
                >
                  {entry.changeCredits > 0 ? "+" : ""}
                  {entry.changeCredits.toLocaleString("en-US")}
                </td>
                <td className="py-2.5 pl-6 text-zinc-500">{entry.remark ?? "—"}</td>
              </tr>
            ))}
            {(credits?.ledger ?? []).length === 0 && (
              <tr>
                <td colSpan={4} className="py-3 text-zinc-500">
                  还没有额度记录。
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Panel>

      {/* 开通确认：先看清楚买的是什么、怎么续，再决定付钱 */}
      {buyingPlan && (
        <Modal title="开通会员" onClose={() => setBuyingPlan(null)}>
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <div className="flex items-baseline justify-between gap-3">
              <p className="text-sm font-medium text-white">{buyingPlan.name}</p>
              <p className="text-lg font-medium text-white">
                ¥{buyingPlan.price}
                <span className="ml-1 text-[11px] font-normal text-zinc-500">
                  / {buyingPlan.periodMonths >= 12
                    ? `${buyingPlan.periodMonths / 12} 年`
                    : `${buyingPlan.periodMonths} 个月`}
                </span>
              </p>
            </div>
            {buyingPlan.description && (
              <p className="mt-1 text-xs text-zinc-500">{buyingPlan.description}</p>
            )}
            <ul className="mt-3 flex flex-col gap-1.5">
              {buyingPlan.features.map((feature) => (
                <li key={feature} className="flex items-start gap-2 text-xs">
                  <Check size={13} className="mt-0.5 shrink-0 text-zinc-600" />
                  <span className="text-zinc-300">{feature}</span>
                </li>
              ))}
            </ul>
          </div>

          <label className="mt-4 flex cursor-pointer items-start gap-2.5 rounded-xl border border-white/10 bg-white/[0.02] p-3">
            <input
              type="checkbox"
              checked={confirmAutoRenew}
              onChange={(event) => setConfirmAutoRenew(event.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[var(--accent,#6366f1)]"
            />
            <span className="text-xs">
              <span className="text-zinc-200">到期自动续订（默认勾选，可随时关闭）</span>
              <span className="mt-0.5 block text-zinc-500">
                到期前 7 天邮件提醒，并为你备好续费订单，一键支付即可无缝续期。
              </span>
            </span>
          </label>

          <div className="mt-3">
            <ChannelPicker channels={channels} value={dialogChannel} onChange={setDialogChannel} />
          </div>

          <button
            type="button"
            disabled={busy !== ""}
            onClick={confirmBuyPlan}
            className="mt-4 w-full rounded-full bg-white px-3 py-2 text-xs font-medium text-zinc-900 transition-colors hover:bg-zinc-200 disabled:opacity-50"
          >
            {busy === "plan" ? "下单中…" : `确认并支付 ¥${buyingPlan.price}`}
          </button>
          <p className="mt-2 text-center text-[11px] text-zinc-600">
            支付由渠道收银台完成，支付成功后权益自动到账
          </p>
        </Modal>
      )}

      {/* 微信扫码：PC 端 Native 支付，code_url 转二维码；支付成功由轮询自动关单 */}
      {qrOrder && (
        <Modal title="微信扫码支付" onClose={() => setQrOrder(null)}>
          <div className="flex flex-col items-center gap-3">
            <div className="rounded-xl bg-white p-3">
              <QRCode value={qrOrder.codeUrl} size={200} bordered={false} />
            </div>
            <p className="text-xs text-zinc-400">请使用微信扫一扫完成支付</p>
            <p className="text-[11px] text-zinc-600">
              二维码 2 小时内有效 · 支付成功后本页自动确认到账
            </p>
          </div>
        </Modal>
      )}
    </>
  );
}
