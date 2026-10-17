import { Tag } from "antd";
import StatusTag from "../../../components/status-tag";
import { formatDeadline } from "@/lib/types/jobs-fields";
import type { PositionRow } from "@/lib/types/console";

function displayTime(value: string | null) {
  return value ? value.slice(0, 10) : "—";
}

/**
 * 岗位表格。只给运营做判断要用的列，duties/requirements 这类长文本不进表格——
 * 它们在详情里看，塞进来只会让一行高过屏幕。
 */
export default function PositionsTable({
  rows,
  busy,
  onEdit,
  onToggle,
  onRemove,
}: {
  rows: PositionRow[];
  busy: boolean;
  onEdit: (row: PositionRow) => void;
  onToggle: (row: PositionRow) => void;
  onRemove: (row: PositionRow) => void;
}) {
  const cell = "py-3 pr-4";
  const quiet = "text-zinc-500";

  return (
    <table className="w-full min-w-[1180px] text-xs">
      <caption className="sr-only">岗位列表</caption>
      <thead>
        <tr className="text-left text-zinc-500">
          <th scope="col" className="w-14 pb-2 font-normal">ID</th>
          <th scope="col" className="w-56 pb-2 font-normal">职位</th>
          <th scope="col" className="w-40 pb-2 font-normal">公司</th>
          <th scope="col" className="w-32 pb-2 font-normal">城市</th>
          <th scope="col" className="w-20 pb-2 font-normal">批次</th>
          <th scope="col" className="w-24 pb-2 font-normal">面向</th>
          <th scope="col" className="w-16 pb-2 font-normal">类型</th>
          <th scope="col" className="w-16 pb-2 text-right font-normal">人数</th>
          <th scope="col" className="w-16 pb-2 font-normal">学历</th>
          <th scope="col" className="w-24 pb-2 font-normal">截止</th>
          <th scope="col" className="w-16 pb-2 font-normal">状态</th>
          <th scope="col" className="w-24 pb-2 font-normal">更新</th>
          <th scope="col" className="w-32 pb-2 font-normal">操作</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-white/[0.06]">
        {rows.map((row) => (
          <tr key={row.id}>
            <td className={`${cell} tabular-nums ${quiet}`}>{row.id}</td>
            <td className={`${cell} text-white`}>{row.title}</td>
            <td className={`${cell} text-zinc-300`}>{row.company ?? "主体缺失"}</td>
            <td className={`${cell} text-zinc-400`}>{row.cities?.join(" / ") ?? "—"}</td>
            <td className={`${cell} ${row.batch ? "text-zinc-300" : quiet}`}>
              {row.batch ?? "社招"}
            </td>
            <td className={`${cell} text-zinc-400`}>{row.audience}</td>
            <td className={cell}>
              <Tag bordered={false} className="!me-0">
                {row.workType}
              </Tag>
            </td>
            <td className={`${cell} text-right tabular-nums ${row.headcount == null ? quiet : "text-zinc-300"}`}>
              {row.headcount ?? "未注明"}
            </td>
            <td className={`${cell} ${row.educationFloor ? "text-zinc-300" : quiet}`}>
              {row.educationFloor ?? "未注明"}
            </td>
            <td className={`${cell} whitespace-nowrap tabular-nums text-zinc-400`}>
              {formatDeadline(row.deadline ?? undefined, row.rolling === 1)}
            </td>
            <td className={cell}>
              <StatusTag status={row.status} />
            </td>
            <td className={`${cell} whitespace-nowrap tabular-nums text-zinc-400`}>
              {displayTime(row.updatedAt)}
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
                {row.status === 1 ? "下架" : "上架"}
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
            <td colSpan={13} className="py-4 text-zinc-500">
              {busy ? "读取中…" : "还没有岗位，先录主体再录岗位"}
            </td>
          </tr>
        )}
      </tbody>
    </table>
  );
}
