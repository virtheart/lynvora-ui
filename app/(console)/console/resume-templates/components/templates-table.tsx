"use client";

import { Tag } from "antd";
import { Star } from "lucide-react";
import { ScaledResumePaper } from "@/components/resume/resume-paper";
import { RESUME_SAMPLE_DATA } from "@/lib/resume-sample";
import {
  RESUME_STATUS_LABELS,
  layoutLabel,
  presentationFromConfig,
  type ResumeTemplateAdminRow,
  type ResumeTemplateSnapshot,
} from "@/lib/types/resume";

/**
 * 模板列表。缩略图不是截图，而是用同一套 A4 渲染器现场画示例数据，
 * 后台改主题或章节时列表里看到的就是用户最终拿到的样子。
 */
export default function TemplatesTable({
  rows,
  busy,
  onEdit,
  onPublish,
  onOffline,
  onDuplicate,
  onRemove,
}: {
  rows: ResumeTemplateAdminRow[];
  busy: boolean;
  onEdit: (row: ResumeTemplateAdminRow) => void;
  onPublish: (row: ResumeTemplateAdminRow) => void;
  onOffline: (row: ResumeTemplateAdminRow) => void;
  onDuplicate: (row: ResumeTemplateAdminRow) => void;
  onRemove: (row: ResumeTemplateAdminRow) => void;
}) {
  const cell = "py-3 pr-4 align-top";
  const quiet = "text-zinc-500";

  return (
    <table className="w-full text-xs">
      <caption className="sr-only">简历模板列表</caption>
      <thead>
        <tr className="text-left text-zinc-500">
          <th scope="col" className="w-32 pb-2 font-normal">预览</th>
          <th scope="col" className="pb-2 font-normal">模板</th>
          <th scope="col" className="w-24 pb-2 font-normal">分类</th>
          <th scope="col" className="w-24 pb-2 font-normal">等级</th>
          <th scope="col" className="w-24 pb-2 font-normal">状态</th>
          <th scope="col" className="w-20 pb-2 text-right font-normal">排序</th>
          <th scope="col" className="w-24 pb-2 text-right font-normal">使用中</th>
          <th scope="col" className="w-36 pb-2 font-normal">更新</th>
          <th scope="col" className="w-40 pb-2 font-normal">操作</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-white/[0.06]">
        {rows.map((row) => {
          const snapshot: ResumeTemplateSnapshot = {
            templateId: row.id,
            code: row.code,
            name: row.name,
            version: row.version,
            config: row.config,
          };
          return (
            <tr key={row.id}>
              <td className={cell}>
                <div className="w-fit overflow-hidden rounded-md border border-white/10 bg-white shadow-[0_8px_20px_rgba(0,0,0,0.35)]">
                  <ScaledResumePaper
                    scale={0.13}
                    data={RESUME_SAMPLE_DATA}
                    presentation={presentationFromConfig(row.config)}
                    snapshot={snapshot}
                    placeholderPhoto
                  />
                </div>
              </td>
              <td className={cell}>
                <div className="flex items-center gap-2 text-white">
                  {row.name}
                  {row.recommended && (
                    <Tag bordered={false} color="gold" className="!me-0">
                      <Star size={10} className="mb-0.5 inline" /> 推荐
                    </Tag>
                  )}
                </div>
                <div className={`mt-0.5 font-mono ${quiet}`}>{row.code}</div>
                <div className="mt-1 max-w-md text-zinc-400">{row.description || "—"}</div>
                <div className={`mt-1 ${quiet}`}>
                  {layoutLabel(row.config.layout)} · v{row.version}
                </div>
              </td>
              <td className={`${cell} text-zinc-300`}>{row.categoryName ?? row.categoryCode}</td>
              <td className={cell}>
                <Tag bordered={false} color={row.tier === "free" ? "default" : "blue"} className="!me-0">
                  {row.tier === "free" ? "免费" : "会员"}
                </Tag>
              </td>
              <td className={cell}>
                <Tag
                  bordered={false}
                  color={row.status === 1 ? "success" : row.status === 2 ? "warning" : "default"}
                  className="!me-0"
                >
                  {RESUME_STATUS_LABELS[row.status] ?? row.status}
                </Tag>
                {row.draftPending && (
                  <div className="mt-1 text-[11px] text-amber-300">有未发布修改</div>
                )}
              </td>
              <td className={`${cell} text-right tabular-nums ${quiet}`}>{row.sort}</td>
              <td className={`${cell} text-right tabular-nums ${quiet}`}>
                {row.usageCount.toLocaleString("en-US")}
              </td>
              <td className={`${cell} whitespace-nowrap tabular-nums text-zinc-400`}>
                {row.updateTime ? row.updateTime.slice(0, 16).replace("T", " ") : "—"}
              </td>
              <td className={`${cell} whitespace-nowrap`}>
                <div className="flex flex-wrap gap-x-3 gap-y-1.5">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onEdit(row)}
                    className="text-accent transition-opacity hover:opacity-80 disabled:opacity-40"
                  >
                    编辑
                  </button>
                  {(row.status !== 1 || row.draftPending) && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onPublish(row)}
                      className="text-emerald-300 transition-colors hover:text-emerald-200 disabled:opacity-40"
                    >
                      发布
                    </button>
                  )}
                  {row.status === 1 && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onOffline(row)}
                      className="text-zinc-400 transition-colors hover:text-white disabled:opacity-40"
                    >
                      下架
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onDuplicate(row)}
                    className="text-zinc-400 transition-colors hover:text-white disabled:opacity-40"
                  >
                    复制
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onRemove(row)}
                    className="text-zinc-500 transition-colors hover:text-rose-300 disabled:opacity-40"
                  >
                    删除
                  </button>
                </div>
              </td>
            </tr>
          );
        })}
        {rows.length === 0 && (
          <tr>
            <td colSpan={9} className="py-4 text-zinc-500">
              {busy ? "读取中…" : "还没有模板，先新建一套"}
            </td>
          </tr>
        )}
      </tbody>
    </table>
  );
}
