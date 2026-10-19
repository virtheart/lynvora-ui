"use client";

import { useEffect, useState } from "react";
import { Modal } from "antd";
import type { AccountUser } from "@/lib/types/account";
import type { RoleRow } from "@/lib/types/console";

/**
 * 角色授予弹窗：只管"选中了哪些角色"，真正的授予与撤销由容器去调接口。
 *
 * 打开时按当前持有角色回填勾选；每次打开都重算，所以不依赖组件自己记得上次的状态。
 */
export default function UserRolesDialog({
  user,
  roles,
  ownedCodes,
  busy,
  onClose,
  onSave,
}: {
  user: AccountUser | null;
  roles: RoleRow[];
  ownedCodes: string[];
  busy: boolean;
  onClose: () => void;
  onSave: (userId: string, nextRoleIds: string[]) => void;
}) {
  const [selected, setSelected] = useState<string[]>([]);

  // 打开或保存后按当前持有角色回填勾选
  useEffect(() => {
    if (!user) return;
    void (async () => {
      setSelected(roles.filter((role) => ownedCodes.includes(role.code)).map((role) => role.id));
    })();
  }, [user, roles, ownedCodes]);

  const toggle = (roleId: string) => {
    setSelected((prev) => (prev.includes(roleId) ? prev.filter((id) => id !== roleId) : [...prev, roleId]));
  };

  return (
    <Modal
      open={user != null}
      title={user ? `授予角色：${user.nickname}` : ""}
      okText="保存"
      cancelText="关闭"
      confirmLoading={busy}
      onCancel={onClose}
      onOk={() => user && onSave(user.id, selected)}
    >
      <div className="flex flex-col gap-2 py-2">
        {roles.map((role) => (
          <label key={role.id} className="flex cursor-pointer items-center gap-2.5 text-sm text-zinc-200">
            <input
              type="checkbox"
              checked={selected.includes(role.id)}
              onChange={() => toggle(role.id)}
              className="h-4 w-4 accent-blue-500"
            />
            {role.name}
            <span className="font-mono text-xs text-zinc-500">{role.code}</span>
            {role.status !== 1 && <span className="text-xs text-amber-200/80">已禁用</span>}
          </label>
        ))}
        {roles.length === 0 && <p className="text-sm text-zinc-500">还没有角色，请先到角色管理新建。</p>}
      </div>
    </Modal>
  );
}
