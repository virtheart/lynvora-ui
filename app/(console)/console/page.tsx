"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import ConsoleStatCell from "./components/console-stat-cell";
import StatusTag from "../components/status-tag";
import EntryQrCards from "@/components/entry-qr-cards";
import Panel from "@/components/panel";
import type { RoleRow } from "@/lib/types/console";
import { fetchRoles, fetchUsers } from "@/lib/services/console";

// 一期仪表盘只统计后端已经答得出来的两件事：账号数、角色数。
// 没有的（今日新增、活跃、AI 用量）不猜也不放演示数字——那会被当成真指标读。
export default function ConsoleDashboardPage() {
  const [userTotal, setUserTotal] = useState<string>("…");
  const [roles, setRoles] = useState<RoleRow[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    Promise.all([fetchUsers("", 1, 1), fetchRoles()])
      .then(([page, list]) => {
        if (!alive) return;
        setUserTotal(page.total.toLocaleString("en-US"));
        setRoles(list);
      })
      .catch((cause: unknown) => {
        if (alive) setError(cause instanceof Error ? cause.message : "读不到后台数据。");
      });
    return () => {
      alive = false;
    };
  }, []);

  return (
    <div className="flex h-full flex-col gap-4 p-4 lg:p-6">
      <div>
        <h1 className="text-lg font-semibold text-white">仪表盘</h1>
        <p className="mt-1 text-xs text-zinc-500">账号与角色的当前总量。</p>
      </div>

      {error && <p className="text-xs text-rose-300">{error}</p>}

      <div className="flex flex-wrap gap-3">
        <ConsoleStatCell label="账号总数" value={userTotal} hint="含被禁用，不含已删除" />
        <ConsoleStatCell label="角色数" value={String(roles.length)} hint="内置 admin、user 加自建" />
      </div>

      <Panel className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-medium text-white">扫码入口</h2>
            <p className="mt-1 text-[11px] text-zinc-500">
              首页「扫码使用 Lynvora」模块的同款内容，这里看的就是用户扫到的。
            </p>
          </div>
          <Link
            href="/console/miniprogram-qr"
            className="text-[11px] text-zinc-500 transition-colors hover:text-zinc-300"
          >
            管理小程序码与 iOS 地址 →
          </Link>
        </div>
        <div className="mt-4">
          <EntryQrCards compact />
        </div>
      </Panel>

      <Panel className="p-5">
        <h2 className="text-sm font-medium text-white">角色清单</h2>
        <table className="mt-4 w-full text-xs">
          <caption className="sr-only">角色清单</caption>
          <thead>
            <tr className="text-left text-zinc-500">
              <th scope="col" className="pb-2 font-normal">标识</th>
              <th scope="col" className="pb-2 font-normal">名称</th>
              <th scope="col" className="pb-2 font-normal">状态</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06]">
            {roles.map((role) => (
              <tr key={role.id}>
                <td className="py-2.5 font-mono text-zinc-300">{role.code}</td>
                <td className="py-2.5 text-white">{role.name}</td>
                <td className="py-2.5"><StatusTag status={role.status} /></td>
              </tr>
            ))}
            {roles.length === 0 && (
              <tr>
                <td colSpan={3} className="py-3 text-zinc-500">
                  {error ? "读取失败" : "还没有角色"}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Panel>
    </div>
  );
}
