"use client";

import { useCallback, useEffect, useState } from "react";
import { Button, Table } from "antd";
import Panel from "@/components/panel";
import { api } from "@/lib/http";

/** 短信发送记录行（后端 VhSmsLog 直出） */
type SmsLogRow = {
  id: string;
  phone: string;
  scene: string;
  templateCode: string;
  ip: string | null;
  success: number;
  errorMsg: string | null;
  createTime: string;
};

const SCENE_LABEL: Record<string, string> = {
  login: "登录",
  bind: "绑定",
  unbind: "解绑",
  password_reset: "密码重置",
};

/** 短信发送记录：每封短信无论成败都留痕，可按手机号查 */
export default function SmsLogsPage() {
  const [rows, setRows] = useState<SmsLogRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const query = new URLSearchParams({ pageNum: String(page), pageSize: "20" });
      if (phone.trim()) query.set("phone", phone.trim());
      const data = await api<{ records: SmsLogRow[]; total: number }>(`/sms/log?${query}`);
      setRows(data.records);
      setTotal(data.total);
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "读不到短信记录。");
    } finally {
      setLoading(false);
    }
  }, [page, phone]);

  useEffect(() => {
    // 异步入口：effect 体内直接调用会同步触发 setState，触发级联渲染。
    void (async () => {
      await load();
    })();
  }, [load]);

  return (
    <div className="flex h-full flex-col gap-4 p-4 lg:p-6">
      <Panel className="p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm font-medium text-white">短信发送记录</h2>
        <div className="flex items-center gap-2">
          <input
            value={phone}
            onChange={(event) => {
              setPhone(event.target.value);
              setPage(1);
            }}
            placeholder="按手机号查询"
            className="w-48 rounded-lg border border-white/15 bg-white/[0.04] px-2.5 py-1.5 text-sm text-white outline-none placeholder:text-zinc-600"
          />
          <Button onClick={() => void load()}>刷新</Button>
        </div>
      </div>
      {error && <p className="mt-2 text-xs text-rose-300">{error}</p>}
      <Table
        className="mt-4"
        rowKey="id"
        loading={loading}
        dataSource={rows}
        pagination={{ current: page, total, pageSize: 20, onChange: setPage, showSizeChanger: false }}
        columns={[
          { title: "时间", dataIndex: "createTime", width: 160, render: (v: string) => new Date(v).toLocaleString("zh-CN") },
          { title: "手机号", dataIndex: "phone", width: 130 },
          { title: "场景", dataIndex: "scene", width: 100, render: (v: string) => SCENE_LABEL[v] ?? v },
          { title: "模板", dataIndex: "templateCode", width: 150 },
          { title: "IP", dataIndex: "ip", width: 140 },
          { title: "结果", dataIndex: "success", width: 90, render: (v: number) => (v === 1 ? "成功" : "失败") },
          { title: "失败原因", dataIndex: "errorMsg" },
        ]}
        scroll={{ x: 800 }}
      />
      </Panel>
    </div>
  );
}
