"use client";

import { useCallback, useEffect, useState } from "react";
import { Button, Popconfirm, Table } from "antd";
import Panel from "@/components/panel";
import { api } from "@/lib/http";

/** 黑名单行（后端 VhSmsBlacklist 直出） */
type BlacklistRow = {
  id: string;
  targetType: "phone" | "ip";
  target: string;
  reason: string | null;
  createdBy: string;
  expireAt: string;
  createTime: string;
};

/** 短信黑名单：风控自动拉黑与管理员手动拉黑都在这里，可手动解除 */
export default function SmsBlacklistPage() {
  const [rows, setRows] = useState<BlacklistRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ targetType: "phone", target: "", reason: "", hours: 24 });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api<{ records: BlacklistRow[]; total: number }>(
        `/sms/blacklist?pageNum=${page}&pageSize=20`,
      );
      setRows(data.records);
      setTotal(data.total);
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "读不到黑名单。");
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    // 异步入口：effect 体内直接调用会同步触发 setState，触发级联渲染。
    void (async () => {
      await load();
    })();
  }, [load]);

  const remove = async (id: string) => {
    try {
      await api<void>(`/sms/blacklist/${id}`, { method: "DELETE" });
      void load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "解除失败");
    }
  };

  const add = async () => {
    if (!form.target.trim()) return;
    try {
      await api<void>("/sms/blacklist", {
        method: "POST",
        body: JSON.stringify(form),
      });
      setForm({ targetType: form.targetType, target: "", reason: "", hours: 24 });
      setPage(1);
      void load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "拉黑失败");
    }
  };

  return (
    <div className="flex h-full flex-col gap-4 p-4 lg:p-6">
      <Panel className="p-5">
      <h2 className="text-sm font-medium text-white">短信黑名单</h2>
      <p className="mt-1 text-[11px] text-zinc-500">
        风控自动拉黑（auto）到期自动解封；用户申诉时可在这里手动解除。也可手动添加。
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <select
          value={form.targetType}
          onChange={(event) => setForm({ ...form, targetType: event.target.value })}
          className="rounded-lg border border-white/15 bg-white/[0.04] px-2.5 py-1.5 text-sm text-white"
        >
          <option value="phone">手机号</option>
          <option value="ip">IP</option>
        </select>
        <input
          value={form.target}
          onChange={(event) => setForm({ ...form, target: event.target.value })}
          placeholder="手机号或 IP"
          className="w-44 rounded-lg border border-white/15 bg-white/[0.04] px-2.5 py-1.5 text-sm text-white outline-none placeholder:text-zinc-600"
        />
        <input
          value={form.reason}
          onChange={(event) => setForm({ ...form, reason: event.target.value })}
          placeholder="原因（可选）"
          className="w-40 rounded-lg border border-white/15 bg-white/[0.04] px-2.5 py-1.5 text-sm text-white outline-none placeholder:text-zinc-600"
        />
        <input
          type="number"
          value={form.hours}
          onChange={(event) => setForm({ ...form, hours: Number(event.target.value) || 24 })}
          className="w-20 rounded-lg border border-white/15 bg-white/[0.04] px-2.5 py-1.5 text-sm text-white"
          title="拉黑时长（小时）"
        />
        <Button type="primary" onClick={() => void add()} disabled={!form.target.trim()}>
          拉黑
        </Button>
      </div>
      {error && <p className="mt-2 text-xs text-rose-300">{error}</p>}

      <Table
        className="mt-4"
        rowKey="id"
        loading={loading}
        dataSource={rows}
        pagination={{ current: page, total, pageSize: 20, onChange: setPage, showSizeChanger: false }}
        columns={[
          { title: "类型", dataIndex: "targetType", width: 80, render: (v: string) => (v === "phone" ? "手机号" : "IP") },
          { title: "目标", dataIndex: "target", width: 140 },
          { title: "原因", dataIndex: "reason" },
          { title: "来源", dataIndex: "createdBy", width: 80, render: (v: string) => (v === "admin" ? "手动" : "自动") },
          { title: "解封时间", dataIndex: "expireAt", width: 160, render: (v: string) => new Date(v).toLocaleString("zh-CN") },
          {
            title: "操作",
            width: 100,
            render: (_: unknown, row: BlacklistRow) => (
              <Popconfirm title="确认解除该黑名单？" onConfirm={() => void remove(row.id)}>
                <Button size="small" danger>
                  解除
                </Button>
              </Popconfirm>
            ),
          },
        ]}
        scroll={{ x: 760 }}
      />
      </Panel>
    </div>
  );
}
