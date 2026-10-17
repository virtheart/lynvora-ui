"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import Panel from "@/components/panel";
import { useCurrentUser } from "@/lib/services/auth";
import { fetchPlans, type Order, type OrderScene, createOrder, fetchOrder } from "@/lib/services/billing";
import { reloadBilling, useBilling } from "@/lib/services/billing-store";
import { creditsFor, MIN_PURCHASE_YUAN, type Plan } from "@/lib/types/billing";

const KIND_LABEL: Record<string, string> = {
  welcome: "新人赠送",
  purchase: "购买",
  consume: "消耗",
};

/** 轮询间隔与上限：支付宝回调通常几秒内到，给 60 秒足够；超时让用户自己查订单 */
const POLL_INTERVAL_MS = 2500;
const POLL_TIMEOUT_MS = 60000;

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

/**
 * 权益中心：套餐、当前会员与 Agent 额度。
 *
 * <p>三块数据都来自后端：套餐是货架（价格由库里决定），会员与额度是"我的"，
 * 通过 billing store 与账号弹窗共用同一份——这里买完，弹窗里的余额同时变。
 *
 * <p>支付走「下单 → 支付宝收银台 → 回调发货」，前台同步跳转只作通知，
 * 真正认账的是异步回调（以及轮询时的主动查询兜底）。
 */
export default function BenefitsView() {
  const user = useCurrentUser();
  const { membership, credits } = useBilling();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [amount, setAmount] = useState<number | null>(10);
  const [busy, setBusy] = useState<"" | "plan" | "credits">("");
  const [error, setError] = useState("");
  const [waitingOrder, setWaitingOrder] = useState<string | null>(null);
  const pollTimer = useRef<number | null>(null);

  useEffect(() => {
    fetchPlans()
      .then(setPlans)
      .catch((cause: unknown) =>
        setError(cause instanceof Error ? cause.message : "读不到套餐。"),
      );
    if (!user) return;
    void reloadBilling(user.id).catch((cause: unknown) =>
      setError(cause instanceof Error ? cause.message : "读不到会员与额度。"),
    );
  }, [user?.id]);

  /** 下单成功后：提交表单跳支付宝，回来按订单号轮询 */
  const startPolling = useCallback(
    (orderNo: string) => {
      setWaitingOrder(orderNo);
      const startedAt = Date.now();
      const stop = () => {
        if (pollTimer.current != null) {
          window.clearInterval(pollTimer.current);
          pollTimer.current = null;
        }
        setWaitingOrder(null);
      };
      pollTimer.current = window.setInterval(() => {
        if (Date.now() - startedAt > POLL_TIMEOUT_MS) {
          stop();
          setError("支付结果确认超时，如已扣款请稍后刷新查看，或联系客服");
          return;
        }
        fetchOrder(orderNo)
          .then((order: Order) => {
            if (order.status !== "paid") return;
            stop();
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

  // 从支付宝同步回跳时，渠道会在 return_url 上附加 out_trade_no。
  // 异步通知多数情况已到，这个轮询是兜底：通知丢了也要让用户看到结果。
  useEffect(() => {
    const returned = new URLSearchParams(window.location.search).get("out_trade_no");
    if (!returned) return;
    startPolling(returned);
    // 摘掉参数，刷新页面不会重复轮询
    window.history.replaceState(null, "", window.location.pathname);
  }, [startPolling]);

  useEffect(
    () => () => {
      if (pollTimer.current != null) window.clearInterval(pollTimer.current);
    },
    [],
  );

  const pay = async (kind: "membership" | "credit", planId?: string, yuan?: number, scene: OrderScene = "pc") => {
    setBusy(kind === "membership" ? "plan" : "credits");
    setError("");
    try {
      const created = await createOrder({ kind, planId, amountYuan: yuan, scene });
      submitPaymentForm(created.paymentHtml);
      startPolling(created.order.orderNo);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "下单失败，请稍后重试。");
    } finally {
      setBusy("");
    }
  };

  const buyPlan = (plan: Plan) => pay("membership", plan.id);
  const buyCredits = () => {
    if (amount == null || amount < MIN_PURCHASE_YUAN) return;
    pay("credit", undefined, amount);
  };

  const estimate = amount == null ? 0 : creditsFor(amount);

  return (
    <>
      {error && <p className="text-xs text-rose-300">{error}</p>}
      {waitingOrder && (
        <p className="text-xs text-zinc-400">
          订单 {waitingOrder} 等待支付确认…（付完款请稍候，到账后自动刷新）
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

        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {plans.map((plan) => (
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
                disabled={busy !== "" || waitingOrder !== null}
                onClick={() => buyPlan(plan)}
                className="mt-4 w-full rounded-full bg-white px-3 py-1.5 text-xs font-medium text-zinc-900 transition-colors hover:bg-zinc-200 disabled:opacity-50"
              >
                {busy === "plan"
                  ? "下单中…"
                  : membership?.active
                    ? `续费 ¥${plan.price}`
                    : `开通 ¥${plan.price}`}
              </button>
              <p className="mt-2 text-[11px] text-zinc-500">
                点击后跳转支付宝完成支付，支付成功后权益自动到账
              </p>
            </div>
          ))}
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
          </div>

          <div className="flex items-end gap-2">
            <label className="flex flex-col gap-1">
              <span className="text-[11px] text-zinc-500">购买金额（元）</span>
              <input
                type="number"
                min={MIN_PURCHASE_YUAN}
                step={1}
                value={amount ?? ""}
                onChange={(event) => setAmount(event.target.value === "" ? null : Number(event.target.value))}
                className="w-28 rounded-lg border border-white/15 bg-white/[0.04] px-2.5 py-1.5 text-sm tabular-nums text-white outline-none focus:border-white/30"
              />
            </label>
            <p className="pb-1.5 text-xs text-zinc-500">
              ≈ <span className="tabular-nums text-zinc-300">{estimate.toLocaleString("en-US")}</span> Credits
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
    </>
  );
}
