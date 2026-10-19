"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "antd";
import Panel from "@/components/panel";
import RoleCreateDialog from "./components/role-create-dialog";
import RolesTable from "./components/roles-table";
import type { RoleRow } from "@/lib/types/console";
import { createRole, fetchRoles } from "@/lib/services/console";

/** 角色管理：一期只有清单与新建——后端还没给改名、停用与删除的接口，前端不先摆按钮 */
export default function ConsoleRolesPage() {
  const [rows, setRows] = useState<RoleRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setRows(await fetchRoles());
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "读不到角色清单。");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // 异步入口：effect 体内直接调用会同步触发 setState，触发级联渲染。
    void (async () => {
      await load();
    })();
  }, [load]);

  const submit = async (body: { code: string; name: string; remark?: string }) => {
    setBusy(true);
    setError("");
    try {
      await createRole(body);
      setCreating(false);
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "角色创建失败。");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex h-full flex-col gap-4 p-4 lg:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-white">角色管理</h1>
          <p className="mt-1 text-xs text-zinc-500">权限判断只认标识，名称给界面看。</p>
        </div>
        <Button type="primary" onClick={() => setCreating(true)}>
          新建角色
        </Button>
      </div>

      {error && <p className="text-xs text-rose-300">{error}</p>}

      <Panel className="min-h-0 flex-1 overflow-auto p-5">
        <RolesTable rows={rows} loading={loading} />
      </Panel>

      <RoleCreateDialog open={creating} busy={busy} onClose={() => setCreating(false)} onCreate={submit} />
    </div>
  );
}
