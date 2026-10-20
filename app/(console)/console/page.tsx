"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import Panel from "@/components/panel";
import DashboardView from "./components/dashboard-view";
import { fetchDashboard } from "@/lib/services/console";
import type { DashboardOverview } from "@/lib/types/console";

/**
 * 后台仪表盘。
 *
 * <p>只回答五个问题，多一个都不放：今天有没有人来、有没有人付钱、AI 是在赚钱还是烧钱、
 * 内容够不够新、有没有东西坏了。运营配置（小程序码、支付渠道）各归各的页面，
 * 不在这里重复一份——仪表盘一旦开始放"入口"，就会退化成第二个导航栏。
 *
 * <p>所有数字来自同一次快照（一个 /admin/dashboard 请求）。缺数据的格子显示「—」，
 * 不补 0 也不摆演示数字：运维会把任何数字当成真的读。
 *
 * <p>这一层只管窗口切换与请求；展示在 components/dashboard-view.tsx，
 * 这样视觉验收可以喂一份固定快照，不必造一个假登录态。
 */
export default function ConsoleDashboardPage() {
  const [days, setDays] = useState<7 | 30>(7);
  const [data, setData] = useState<DashboardOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setData(await fetchDashboard(days));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "读不到仪表盘数据。");
    } finally {
      setLoading(false);
    }
  }, [days]);

  useEffect(() => {
    // 异步入口：effect 体内直接调用会同步触发 setState，触发级联渲染
    void (async () => {
      await load();
    })();
  }, [load]);

  return (
    <div className="flex flex-col gap-4 p-4 lg:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] tracking-[0.16em] text-zinc-600 uppercase">概览</p>
          <h1 className="mt-1 text-lg font-semibold text-white">仪表盘</h1>
          <p className="mt-1 text-xs text-zinc-500">经营、内容与 AI 成本的一页总览</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border border-white/10 bg-white/[0.02] p-0.5">
            {([7, 30] as const).map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setDays(value)}
                className={`rounded-md px-2.5 py-1 text-[11.5px] transition-colors ${
                  days === value ? "bg-white/[0.09] text-white" : "text-zinc-500 hover:text-zinc-200"
                }`}
              >
                近 {value} 天
              </button>
            ))}
          </div>
          <button
            type="button"
            aria-label="刷新"
            onClick={() => void load()}
            className="grid h-[30px] w-[30px] place-items-center rounded-lg border border-white/10 bg-white/[0.02] text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-white"
          >
            <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
          </button>
          {data && (
            <span className="text-[10.5px] text-zinc-600">
              更新于 <span className="tabular-nums text-zinc-500">{data.generatedAt.slice(11)}</span>
            </span>
          )}
        </div>
      </div>

      {error && <p className="text-xs text-rose-300">{error}</p>}

      {!data && loading && <Panel className="p-6 text-xs text-zinc-500">正在汇总…</Panel>}

      {data && <DashboardView data={data} loading={loading} />}
    </div>
  );
}
