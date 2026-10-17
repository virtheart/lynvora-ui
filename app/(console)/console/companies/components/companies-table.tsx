import { Tag } from "antd";
import StatusTag from "../../../components/status-tag";
import { formatCapital, formatCount } from "@/lib/types/jobs-fields";
import type { CompanyRow } from "@/lib/types/console";

function displayTime(value: string | null) {
  return value ? value.slice(0, 16).replace("T", " ") : "—";
}

/**
 * 主体表格。注册资本与在招岗位数都按运营看得懂的样子出，不给裸数字。
 *
 * @param busy 读取中或提交中，此时操作按钮禁用，避免连点发两遍
 */
export default function CompaniesTable({
  rows,
  busy,
  onEdit,
  onToggle,
  onRemove,
}: {
  rows: CompanyRow[];
  busy: boolean;
  onEdit: (row: CompanyRow) => void;
  onToggle: (row: CompanyRow) => void;
  onRemove: (row: CompanyRow) => void;
}) {
  const cell = "py-3 pr-4";
  const quiet = "text-zinc-500";

  return (
    <table className="w-full text-xs">
      <caption className="sr-only">招录主体列表</caption>
      <thead>
        <tr className="text-left text-zinc-500">
          <th scope="col" className="w-14 pb-2 font-normal">ID</th>
          <th scope="col" className="w-40 pb-2 font-normal">简称</th>
          <th scope="col" className="pb-2 font-normal">工商全称</th>
          <th scope="col" className="w-28 pb-2 font-normal">行业</th>
          <th scope="col" className="w-20 pb-2 font-normal">性质</th>
          <th scope="col" className="w-28 pb-2 font-normal">规模</th>
          <th scope="col" className="w-24 pb-2 text-right font-normal">注册资本</th>
          <th scope="col" className="w-20 pb-2 text-right font-normal">在招岗位</th>
          <th scope="col" className="w-16 pb-2 font-normal">状态</th>
          <th scope="col" className="w-36 pb-2 font-normal">更新</th>
          <th scope="col" className="w-32 pb-2 font-normal">操作</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-white/[0.06]">
        {rows.map((row) => (
          <tr key={row.id}>
            <td className={`${cell} tabular-nums ${quiet}`}>{row.id}</td>
            <td className={`${cell} text-white`}>{row.name}</td>
            <td className={`${cell} text-zinc-400`}>{row.fullName}</td>
            <td className={`${cell} text-zinc-300`}>{row.industry}</td>
            <td className={cell}>
              <Tag bordered={false} className="!me-0">
                {row.ownership}
              </Tag>
            </td>
            <td className={`${cell} ${row.scale ? "text-zinc-400" : quiet}`}>
              {row.scale ?? "未采集"}
            </td>
            <td className={`${cell} text-right tabular-nums ${row.registeredCapital == null ? quiet : "text-zinc-300"}`}>
              {formatCapital(row.registeredCapital)}
            </td>
            <td className={`${cell} text-right tabular-nums ${quiet}`}>
              {formatCount(row.positionCount)}
            </td>
            <td className={cell}>
              <StatusTag status={row.status} />
            </td>
            <td className={`${cell} whitespace-nowrap tabular-nums text-zinc-400`}>
              {displayTime(row.updateTime)}
            </td>
            <td className={`${cell} whitespace-nowrap`}>
              <button
                type="button"
                disabled={busy}
                onClick={() => onEdit(row)}
                className="mr-3 text-accent transition-opacity hover:opacity-80 disabled:opacity-40"
              >
                编辑
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => onToggle(row)}
                className="mr-3 text-zinc-400 transition-colors hover:text-white disabled:opacity-40"
              >
                {row.status === 1 ? "停用" : "启用"}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => onRemove(row)}
                className="text-zinc-500 transition-colors hover:text-rose-300 disabled:opacity-40"
              >
                删除
              </button>
            </td>
          </tr>
        ))}
        {rows.length === 0 && (
          <tr>
            <td colSpan={11} className="py-4 text-zinc-500">
              {busy ? "读取中…" : "还没有录入招录主体，先建一家再录岗位"}
            </td>
          </tr>
        )}
      </tbody>
    </table>
  );
}
