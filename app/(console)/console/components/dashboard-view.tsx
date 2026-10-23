"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import Panel from "@/components/panel";
import DashboardFunnel from "./dashboard-funnel";
import DashboardKpi from "./dashboard-kpi";
import DashboardTrend from "./dashboard-trend";
import type { DashboardAttention, DashboardOverview } from "@/lib/types/console";

/**
 * 仪表盘的展示层：只吃一份 DashboardOverview，不取数。
 *
 * <p>取数留在 page.tsx——展示件一旦自己发请求，就没法用一个固定数据快照做视觉验收，
 * 也会出现「同一屏里两张卡各查一次、时间窗还不同」的老问题。
 */

const money = (value: number) =>
  `¥${value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const int = (value: number) => value.toLocaleString("en-US");

/** 待办文案与跳转归前端：后端只给 key、数量与一句数据相关的补充说明 */
const ATTENTION_META: Record<string, { title: (count: number) => string; href?: string }> = {
  pendingOrders: { title: (count) => `${count} 笔订单待支付超 30 分钟` },
  closingPositions: { title: (count) => `${count} 个岗位 7 天内截止`, href: "/console/positions" },
  expiredPositions: { title: (count) => `${count} 个岗位已过期仍在架`, href: "/console/positions" },
  smsFailed: { title: (count) => `近 24h 短信失败 ${count} 条`, href: "/console/sms-logs" },
  expiringMembers: { title: (count) => `${count} 位会员 7 天内到期` },
};

const DOT: Record<DashboardAttention["level"], string> = {
  danger: "bg-rose-400 shadow-[0_0_0_3px_rgba(251,113,133,.12)]",
  warn: "bg-amber-400 shadow-[0_0_0_3px_rgba(251,191,36,.10)]",
  info: "bg-accent shadow-[0_0_0_3px_rgba(22,119,255,.12)]",
};

const ACTIVITY_TAG: Record<string, string> = {
  signup: "注册",
  payment: "支付",
  application: "投递",
};

function SectionHead({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 className="text-[12.5px] font-medium text-zinc-200">{title}</h2>
      {hint && <span className="text-[10.5px] text-zinc-500">{hint}</span>}
    </div>
  );
}

function Kv({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-l border-white/[0.06] pl-2.5 first:border-l-0 first:pl-0">
      <p className="text-[10.5px] text-zinc-500">{label}</p>
      <p className="mt-0.5 text-[17px] font-semibold tracking-tight tabular-nums text-white">{value}</p>
    </div>
  );
}

function ContentBox({ label, value, note, tone }: {
  label: string;
  value: number;
  note: string;
  tone?: "warn" | "danger";
}) {
  const color = tone === "danger" ? "text-rose-300" : tone === "warn" ? "text-amber-300" : "text-white";
  return (
    <div className="rounded-lg hairline-faint bg-white/[0.015] px-2.5 py-2">
      <p className="text-[10.5px] text-zinc-500">{label}</p>
      <p className={`mt-0.5 text-xl font-semibold tracking-tight tabular-nums ${value > 0 ? color : "text-zinc-500"}`}>
        {int(value)}
      </p>
      <p className="mt-0.5 text-[9.5px] text-zinc-600">{note}</p>
    </div>
  );
}

export default function DashboardView({
  data,
  loading = false,
}: {
  data: DashboardOverview;
  /** 切窗口/刷新时为 true：保留上一份数据并降透明度，不闪白也不清空 */
  loading?: boolean;
}) {
  const { kpi, funnel, ai, content, points } = data;
  const margin = ai.revenue > 0 ? `${((ai.profit / ai.revenue) * 100).toFixed(1)}%` : "—";
  const totalFlow = funnel.registered > 0
    ? ((funnel.paid / funnel.registered) * 100).toFixed(1) : "—";

  return (
    <div className={`flex flex-col gap-3 transition-opacity ${loading ? "opacity-60" : ""}`}>
      <section className="grid grid-cols-2 gap-2.5 xl:grid-cols-4">
        <DashboardKpi
          label="新增用户"
          value={int(kpi.newUsers)}
          unit="人"
          note={`今日 ${int(kpi.newUsersToday)} · 昨日 ${int(kpi.newUsersYesterday)}`}
          current={kpi.newUsers}
          previous={kpi.prevNewUsers}
          spark={points.map((point) => point.users)}
          color="#1677ff"
        />
        <DashboardKpi
          label="实收金额"
          value={money(kpi.paidAmount)}
          note={`${int(kpi.paidOrders)} 单 · 客单价 ${
            kpi.paidOrders > 0 ? money(kpi.paidAmount / kpi.paidOrders) : "—"
          }`}
          current={kpi.paidAmount}
          previous={kpi.prevPaidAmount}
          spark={points.map((point) => point.revenue)}
          color="#2dd4bf"
        />
        <DashboardKpi
          label="有效会员"
          value={int(kpi.activeMembers)}
          unit="人"
          note={`7 日内到期 ${int(kpi.membersExpiring7d)} · 到期提醒 ${int(kpi.renewRemindMembers)}`}
          spark={[]}
          color="#a78bfa"
        />
        <DashboardKpi
          label="AI 毛利"
          value={money(ai.profit)}
          note={`收入 ${money(ai.revenue)} − 成本 ${money(ai.cost)}`}
          spark={[]}
          color="#fbbf24"
        />
      </section>

      <div className="grid grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1.62fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-3">
          <Panel className="p-4">
            <SectionHead title="增长趋势" hint={`近 ${data.days} 天 · 按自然日`} />
            <div className="mt-3">
              <div className="flex items-baseline gap-2">
                <span className="text-[11px] text-zinc-400">新增用户</span>
                <b className="text-[15px] font-semibold tabular-nums text-white">{int(kpi.newUsers)}</b>
                <i className="text-[10.5px] tabular-nums text-zinc-500 not-italic">
                  日均 {(kpi.newUsers / Math.max(data.days, 1)).toFixed(1)}
                </i>
              </div>
              <DashboardTrend
                values={points.map((point) => point.users)}
                labels={points.map((point) => point.date)}
                color="#1677ff"
                format={(value) => `${int(value)} 人`}
                ariaLabel="逐日新增用户"
              />
            </div>
            <div className="mt-1">
              <div className="flex items-baseline gap-2">
                <span className="text-[11px] text-zinc-400">实收金额</span>
                <b className="text-[15px] font-semibold tabular-nums text-white">{money(kpi.paidAmount)}</b>
                <i className="text-[10.5px] text-zinc-500 not-italic">
                  日均 {money(kpi.paidAmount / Math.max(data.days, 1))}
                </i>
              </div>
              <DashboardTrend
                values={points.map((point) => point.revenue)}
                labels={points.map((point) => point.date)}
                color="#2dd4bf"
                format={money}
                ariaLabel="逐日实收金额"
              />
            </div>
          </Panel>

          <Panel className="p-4">
            <SectionHead title="转化漏斗" hint="注册 → 付费 · 同一批人" />
            <DashboardFunnel
              steps={[
                { label: "注册", count: funnel.registered },
                { label: "完善资料", count: funnel.profiled },
                { label: "首次对话", count: funnel.chatted },
                { label: "投递", count: funnel.applied },
                { label: "付费", count: funnel.paid },
              ]}
            />
            <p className="mt-2 text-[10.5px] text-zinc-500">
              全链路付费转化 {totalFlow}% · 付费 {int(funnel.paid)} / 注册 {int(funnel.registered)}
              {funnel.registered === 0 && " · 本窗口还没有新注册"}
            </p>
          </Panel>

          <Panel className="p-4">
            <SectionHead title="AI 用量与毛利" hint={`近 ${data.days} 天`} />
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Kv label="AI 回合" value={int(ai.turns)} />
              <Kv label="消耗 Credits" value={int(ai.credits)} />
              <Kv label="收入折算" value={money(ai.revenue)} />
              <Kv label="毛利率" value={margin} />
            </div>
            {ai.costEstimated && (
              <p className="mt-2 text-[10px] text-amber-300/80">
                含计价快照上线前的历史行，成本按当前价估算
              </p>
            )}
            {ai.models.length > 0 ? (
              <div className="mt-3 flex flex-col gap-1.5 border-t border-white/[0.06] pt-2.5">
                {ai.models.map((model) => {
                  const share = ai.credits > 0 ? (model.credits / ai.credits) * 100 : 0;
                  return (
                    <div key={model.code} className="grid grid-cols-[104px_minmax(0,1fr)_62px] items-center gap-2">
                      <span className="truncate font-mono text-[10.5px] text-zinc-400" title={model.code}>
                        {model.name}
                      </span>
                      <div className="h-[5px] overflow-hidden rounded bg-white/[0.05]">
                        <div
                          className="h-full rounded"
                          style={{
                            width: `${share}%`,
                            background: "linear-gradient(90deg, #1677ff, #6d5efc)",
                          }}
                        />
                      </div>
                      <span className="text-right text-[10.5px] tabular-nums text-zinc-500">
                        {int(model.turns)} 回合
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="mt-3 border-t border-white/[0.06] pt-2.5 text-[10.5px] text-zinc-500">
                近 {data.days} 天没有 AI 调用。
              </p>
            )}
          </Panel>
        </div>

        <div className="flex min-w-0 flex-col gap-3">
          <Panel className="p-4">
            <SectionHead title="需要处理" hint="按紧急度" />
            {data.attention.length === 0 ? (
              <p className="mt-3 text-[11px] text-zinc-500">没有异常，今天的活干完了。</p>
            ) : (
              <div className="mt-2 flex flex-col">
                {data.attention.map((item) => {
                  const meta = ATTENTION_META[item.key];
                  const body = (
                    <>
                      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${DOT[item.level]}`} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[11.5px] text-zinc-200">
                          {meta ? meta.title(item.count) : `${item.key} ${item.count}`}
                        </p>
                        {item.detail && (
                          <p className="mt-0.5 truncate text-[10px] text-zinc-500">{item.detail}</p>
                        )}
                      </div>
                    </>
                  );
                  const className = "flex items-center gap-2.5 rounded-lg px-2 py-2 transition-colors";
                  return meta?.href ? (
                    <Link key={item.key} href={meta.href} className={`${className} hover:bg-white/[0.04]`}>
                      {body}
                      <ArrowRight size={11} className="shrink-0 text-zinc-600" />
                    </Link>
                  ) : (
                    <div key={item.key} className={className}>{body}</div>
                  );
                })}
              </div>
            )}
          </Panel>

          <Panel className="p-4">
            <SectionHead title="最近动态" />
            {data.recent.length === 0 ? (
              <p className="mt-3 text-[11px] text-zinc-500">还没有动态。</p>
            ) : (
              <ul className="mt-1.5 divide-y divide-white/[0.05]">
                {data.recent.map((item, index) => (
                  <li key={`${item.type}-${item.at}-${index}`} className="flex gap-2.5 py-2">
                    <span className="w-9 shrink-0 pt-px text-[10.5px] tabular-nums text-zinc-500">
                      {item.at}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[11.5px] text-zinc-200">
                        {item.title}
                        <span className="ml-1.5 rounded bg-white/[0.06] px-1 py-px text-[9.5px] text-zinc-400">
                          {ACTIVITY_TAG[item.type] ?? item.type}
                        </span>
                      </p>
                      <p className="mt-0.5 truncate text-[10px] text-zinc-500">{item.detail}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel className="p-4">
            <SectionHead title="内容供给" hint="当前状态" />
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              <ContentBox
                label="在架岗位"
                value={content.positionsOnline}
                note={`本周新增 ${int(content.newPositions7d)}`}
              />
              <ContentBox
                label="7 日内截止"
                value={content.closing7d}
                note="需要补录新批次"
                tone="warn"
              />
              <ContentBox
                label="已过期未下架"
                value={content.expiredOnline}
                note="需要人工处理"
                tone="danger"
              />
              <ContentBox
                label="招录主体"
                value={content.companies}
                note={`覆盖 ${int(content.cities)} 个城市`}
              />
            </div>
          </Panel>
        </div>
      </div>

      <p className="max-w-4xl text-[10px] leading-relaxed text-zinc-600">
        口径：用户数含禁用、不含已注销（delete_at 非空单列）；金额按 paid_at 归入自然日（Asia/Shanghai），
        不含退款（暂无退款表）；有效会员 = status 有效且 end_time 未到期；AI 毛利 = 额度消耗折算收入
        （1 元 = 100 Credits）− 供应商成本快照，与实收 GMV 口径不同，不可相加。
      </p>
    </div>
  );
}
