import { Tag } from "antd";
import StatusTag from "../../../components/status-tag";
import type { AccountUser } from "@/lib/types/account";
import { ADMIN_ROLE_CODE, isAdminAccount } from "@/lib/types/console";

function displayTime(value: string | null) {
  return value ? value.slice(0, 16).replace("T", " ") : "—";
}

/**
 * 账号表格。角色用中文名展示（码给开发看、名给运营看），状态一律走 Tag。
 *
 * @param roleNames 角色码 → 中文名，由上层从角色清单一次带来；查不到的码原样显示，不猜
 */
export default function UsersTable({
  rows,
  roleNames,
  busy,
  onToggle,
  onManageRoles,
  onGrant,
}: {
  rows: AccountUser[];
  roleNames: Record<string, string>;
  busy: boolean;
  onToggle: (user: AccountUser) => void;
  onManageRoles: (user: AccountUser) => void;
  onGrant: (user: AccountUser) => void;
}) {
  const cell = "py-3 pr-4";
  const quiet = "text-zinc-500";

  return (
    <table className="w-full text-xs">
      <caption className="sr-only">账号列表</caption>
      <thead>
        <tr className="text-left text-zinc-500">
          <th scope="col" className="w-14 pb-2 font-normal">ID</th>
          <th scope="col" className="pb-2 font-normal">登录名</th>
          <th scope="col" className="pb-2 font-normal">昵称</th>
          <th scope="col" className="pb-2 font-normal">手机号</th>
          <th scope="col" className="pb-2 font-normal">邮箱</th>
          <th scope="col" className="w-24 pb-2 font-normal">微信</th>
          <th scope="col" className="pb-2 font-normal">角色</th>
          <th scope="col" className="whitespace-nowrap pb-2 font-normal">最近登录</th>
          <th scope="col" className="w-16 pb-2 font-normal">状态</th>
          <th scope="col" className="w-48 pb-2 font-normal">操作</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-white/[0.06]">
        {rows.map((user) => (
          <tr key={user.id}>
            <td className={`${cell} tabular-nums ${quiet}`}>{user.id}</td>
            <td className={`${cell} font-mono text-zinc-300`}>{user.username ?? "—"}</td>
            <td className={`${cell} text-white`}>{user.nickname}</td>
            <td className={`${cell} tabular-nums ${user.phone ? "text-zinc-400" : quiet}`}>
              {user.phone ?? "未绑定"}
            </td>
            <td className={`${cell} ${user.email ? "text-zinc-400" : quiet}`}>{user.email ?? "未绑定"}</td>
            <td className={cell}>
              {user.wechatBound ? (
                <Tag bordered={false} className="!me-0" color="green">
                  已绑定
                </Tag>
              ) : (
                <span className={quiet}>未绑定</span>
              )}
            </td>
            <td className={`${cell} space-x-1.5`}>
              {user.roles.length > 0 ? (
                user.roles.map((code) => (
                  <Tag key={code} bordered={false} className="!me-0" color={code === ADMIN_ROLE_CODE ? "blue" : undefined}>
                    {roleNames[code] ?? code}
                  </Tag>
                ))
              ) : (
                <span className={quiet}>无</span>
              )}
            </td>
            <td className={`${cell} whitespace-nowrap tabular-nums text-zinc-400`}>{displayTime(user.lastLoginTime)}</td>
            <td className={cell}>
              <StatusTag status={user.status} />
            </td>
            <td className={`${cell} whitespace-nowrap`}>
              <button
                type="button"
                disabled={busy}
                onClick={() => onGrant(user)}
                className="mr-3 text-accent transition-opacity hover:opacity-80 disabled:opacity-40"
              >
                开通/发放
              </button>
              {isAdminAccount(user) ? (
                // 管理员行不给这两个按钮：禁用或撤掉 admin 之后，能改回来的接口本身就要 admin 角色，
                // 等于把自己永久锁在外面。后端也拦（setEnabled 与 revokeRole），这里只是不摆必失败的按钮
                <span className={quiet}>内置管理员</span>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onManageRoles(user)}
                    className="mr-3 text-accent transition-opacity hover:opacity-80 disabled:opacity-40"
                  >
                    角色
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onToggle(user)}
                    className="text-zinc-400 transition-colors hover:text-white disabled:opacity-40"
                  >
                    {user.status === 1 ? "禁用" : "启用"}
                  </button>
                </>
              )}
            </td>
          </tr>
        ))}
        {rows.length === 0 && (
          <tr>
            <td colSpan={10} className="py-4 text-zinc-500">
              {busy ? "读取中…" : "没有符合条件的账号"}
            </td>
          </tr>
        )}
      </tbody>
    </table>
  );
}
