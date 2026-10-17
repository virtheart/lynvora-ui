"use client";

import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import Panel from "@/components/panel";
import { useCurrentUser } from "@/lib/services/auth";
import { fetchPlans, purchaseCredits, subscribePlan } from "@/lib/services/billing";
import { applyMembership, reloadBilling, useBilling } from "@/lib/services/billing-store";
import { creditsFor, MIN_PURCHASE_YUAN, type Plan } from "@/lib/types/billing";

const KIND_LABEL: Record<string, string> = {
  welcome: "新人赠送",
  purchase: "购买",
  consume: "消耗",
};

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
 * 权益中心：套餐、当前会员与 Agent 额度。
 *
 * <p>三块数据都来自后端：套餐是货架（价格由库里决定），会员与额度是"我的"，
 * 通过 billing store 与账号弹窗共用同一份——这里买完，弹窗里的余额同时变。
 */
export default function BenefitsView() {
  const user = useCurrentUser();
  const { membership, credits } = useBilling();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [amount, setAmount] = useState<number | null>(10);
  const [busy, setBusy] = useState<"" | "plan" | "credits">("");
  const [error, setError] = useState("");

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

  const buyPlan = async (plan: Plan) => {
    setBusy("plan");
    setError("");
    try {
      applyMembership(await subscribePlan(plan.id));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "开通失败，请稍后重试。");
    } finally {
      setBusy("");
    }
  };

  const buyCredits = async () => {
    if (amount == null || amount < MIN_PURCHASE_YUAN) return;
    setBusy("credits");
    setError("");
    try {
      await purchaseCredits(amount);
      // 购买只返回余额，流水要重新拉一次才完整
      if (user) await reloadBilling(user.id);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "购买失败，请稍后重试。");
    } finally {
      setBusy("");
    }
  };

  const estimate = amount == null ? 0 : creditsFor(amount);

  return (
    <>
      {error && <p className="text-xs text-rose-300">{error}</p>}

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
                disabled={busy !== ""}
                onClick={() => buyPlan(plan)}
                className="mt-4 w-full rounded-full bg-white px-3 py-1.5 text-xs font-medium text-zinc-900 transition-colors hover:bg-zinc-200 disabled:opacity-50"
              >
                {busy === "plan"
                  ? "处理中…"
                  : membership?.active
                    ? `续费 ¥${plan.price}`
                    : `开通 ¥${plan.price}`}
              </button>
              <p className="mt-2 text-[11px] text-zinc-500">
                尚未接入支付网关，点击即生效（测试环境行为）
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
              disabled={busy !== "" || estimate === 0}
              onClick={buyCredits}
              className="mb-0.5 rounded-full bg-white px-4 py-1.5 text-xs font-medium text-zinc-900 transition-colors hover:bg-zinc-200 disabled:opacity-50"
            >
              {busy === "credits" ? "处理中…" : "购买"}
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
