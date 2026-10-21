"use client";

import { useCallback, useEffect, useState } from "react";
import { Button, Input } from "antd";
import Panel from "@/components/panel";
import BenefitGrantDialog, {
  type BenefitGrantPayload,
} from "./components/benefit-grant-dialog";
import UserRolesDialog from "./components/user-roles-dialog";
import UsersTable from "./components/users-table";
import type { AccountUser } from "@/lib/types/account";
import type { RoleRow } from "@/lib/types/console";
import type { Plan } from "@/lib/types/billing";
import { fetchPlans } from "@/lib/services/billing";
import { fetchRoles, fetchUserRoles, fetchUsers, grantUserRole, revokeUserRole, setUserEnabled } from "@/lib/services/console";
import {
  grantGiftOrder,
  grantManualOrder,
  type GiftGrantInput,
  type ManualGrantInput,
} from "@/lib/services/orders";

const PAGE_SIZE = 20;

/**
 * 用户管理：单一状态容器。表格与弹窗都是展示件，接口调用只在这一层。
 */
export default function ConsoleUsersPage() {
  const [keyword, setKeyword] = useState("");
  const [rows, setRows] = useState<AccountUser[]>([]);
  const [roles, setRoles] = useState<RoleRow[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [total, setTotal] = useState(0);
  const [pageNum, setPageNum] = useState(1);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [editing, setEditing] = useState<AccountUser | null>(null);
  const [ownedCodes, setOwnedCodes] = useState<string[]>([]);
  const [granting, setGranting] = useState<AccountUser | null>(null);
  const [grantSeq, setGrantSeq] = useState(0);
  const [grantBusy, setGrantBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [page, list, planList] = await Promise.all([
        fetchUsers(keyword, pageNum, PAGE_SIZE),
        fetchRoles(),
        fetchPlans(),
      ]);
      setRows(page.records);
      setTotal(page.total);
      setRoles(list);
      setPlans(planList);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "读不到账号列表。");
    } finally {
      setLoading(false);
    }
  }, [keyword, pageNum]);

  useEffect(() => {
    // 异步入口：effect 体内直接调用会同步触发 setState，触发级联渲染。
    void (async () => {
      await load();
    })();
  }, [load]);

  const toggle = async (user: AccountUser) => {
    setBusy(true);
    try {
      await setUserEnabled(user.id, user.status !== 1);
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "状态改不了。");
    } finally {
      setBusy(false);
    }
  };

  const openRoles = async (user: AccountUser) => {
    setEditing(user);
    setError("");
    try {
      setOwnedCodes(await fetchUserRoles(user.id));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "读不到该账号的角色。");
      setOwnedCodes([]);
    }
  };

  const openGrant = (user: AccountUser) => {
    // 每次打开都换 key：赠送弹窗里的 requestId 只在一次打开内保持不变
    setGrantSeq((seq) => seq + 1);
    setGranting(user);
    setError("");
    setNotice("");
  };

  const submitGrant = async (payload: BenefitGrantPayload) => {
    if (!granting) return;
    const { mode, ...input } = payload;
    setGrantBusy(true);
    setError("");
    setNotice("");
    try {
      const order =
        mode === "manual"
          ? await grantManualOrder(input as ManualGrantInput)
          : await grantGiftOrder(input as GiftGrantInput);
      setGranting(null);
      setNotice(
        `${mode === "manual" ? "线下收款已登记" : "赠送已发放"}：${order.orderNo}` +
          (order.kind === "membership" ? ` · ${order.planName ?? "会员"}` : ` · ${order.credits ?? 0} Credits`),
      );
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "发放失败。");
    } finally {
      setGrantBusy(false);
    }
  };

  // 保存就是算差集：只发要多授的和要撤销的那几条，整表重插会撞唯一键
  const saveRoles = async (userId: string, nextRoleIds: string[]) => {
    const ownedIds = roles.filter((role) => ownedCodes.includes(role.code)).map((role) => role.id);
    const toGrant = nextRoleIds.filter((id) => !ownedIds.includes(id));
    const toRevoke = ownedIds.filter((id) => !nextRoleIds.includes(id));
    setBusy(true);
    setError("");
    try {
      for (const roleId of toGrant) await grantUserRole(userId, roleId);
      for (const roleId of toRevoke) await revokeUserRole(userId, roleId);
      setEditing(null);
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "角色保存失败，列表可能只改了一半。");
    } finally {
      setBusy(false);
    }
  };

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  // 角色码 → 中文名：这一页本来就为了授予弹窗把角色清单拉全了，不用再查一次
  const roleNames = Object.fromEntries(roles.map((role) => [role.code, role.name]));

  return (
    <div className="flex h-full flex-col gap-4 p-4 lg:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-white">用户管理</h1>
          <p className="mt-1 text-xs text-zinc-500">启停账号、授予角色，登记线下收款或赠送权益。</p>
        </div>
        <div className="flex items-center gap-2">
          <Input
            allowClear
            placeholder="昵称、登录名或手机号"
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
            onPressEnter={() => {
              setPageNum(1);
              void load();
            }}
            className="w-56"
          />
          <Button onClick={() => { setPageNum(1); void load(); }}>搜索</Button>
        </div>
      </div>

      {notice && <p className="text-xs text-emerald-300">{notice}</p>}
      {error && <p className="text-xs text-rose-300">{error}</p>}

      <Panel className="min-h-0 flex-1 overflow-auto p-5">
        <UsersTable
          rows={rows}
          roleNames={roleNames}
          busy={loading || busy}
          onToggle={toggle}
          onManageRoles={openRoles}
          onGrant={openGrant}
        />
      </Panel>

      <div className="flex items-center gap-3 text-xs text-zinc-500">
        <span className="tabular-nums">共 {total.toLocaleString("en-US")} 个账号</span>
        <Button size="small" disabled={pageNum <= 1 || loading} onClick={() => setPageNum(pageNum - 1)}>
          上一页
        </Button>
        <span className="tabular-nums">
          {pageNum} / {pages}
        </span>
        <Button size="small" disabled={pageNum >= pages || loading} onClick={() => setPageNum(pageNum + 1)}>
          下一页
        </Button>
      </div>

      <UserRolesDialog
        user={editing}
        roles={roles}
        ownedCodes={ownedCodes}
        busy={busy}
        onClose={() => setEditing(null)}
        onSave={saveRoles}
      />

      <BenefitGrantDialog
        key={`${granting?.id ?? "closed"}-${grantSeq}`}
        user={granting}
        plans={plans}
        busy={grantBusy}
        onClose={() => setGranting(null)}
        onSubmit={submitGrant}
      />
    </div>
  );
}
