import StatusTag from "../../../components/status-tag";
import type { RoleRow } from "@/lib/types/console";

export default function RolesTable({ rows, loading }: { rows: RoleRow[]; loading: boolean }) {
  const cell = "py-3 pr-4";

  return (
    <table className="w-full text-xs">
      <caption className="sr-only">角色清单</caption>
      <thead>
        <tr className="text-left text-zinc-500">
          <th scope="col" className="pb-2 font-normal">标识</th>
          <th scope="col" className="pb-2 font-normal">名称</th>
          <th scope="col" className="pb-2 font-normal">备注</th>
          <th scope="col" className="pb-2 font-normal">状态</th>
          <th scope="col" className="pb-2 font-normal">创建时间</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-white/[0.06]">
        {rows.map((role) => (
          <tr key={role.id}>
            <td className={`${cell} font-mono text-zinc-300`}>{role.code}</td>
            <td className={`${cell} text-white`}>{role.name}</td>
            <td className={`${cell} text-zinc-400`}>{role.remark ?? "—"}</td>
            <td className={cell}>
              <StatusTag status={role.status} />
            </td>
            <td className={`${cell} tabular-nums text-zinc-400`}>{role.createTime.slice(0, 16).replace("T", " ")}</td>
          </tr>
        ))}
        {rows.length === 0 && (
          <tr>
            <td colSpan={5} className="py-4 text-zinc-500">{loading ? "读取中…" : "还没有角色"}</td>
          </tr>
        )}
      </tbody>
    </table>
  );
}
