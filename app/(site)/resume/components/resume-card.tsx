"use client";

import Link from "next/link";
import { Button, Dropdown, Tag, Tooltip } from "antd";
import type { MenuProps } from "antd";
import { Copy, History, Lock, MoreHorizontal, PenLine, Printer, Sparkles, Trash2 } from "lucide-react";
import { ScaledResumePaper } from "@/components/resume/resume-paper";
import { formatResumeTime, targetLabel } from "@/lib/resume-format";
import type { ResumeListItem } from "@/lib/types/resume";

/** 简历卡：A4 现场渲染成缩略图；操作区与入口分开，避免点按钮时误进编辑器。 */
export default function ResumeCard({
  item,
  busy,
  onVersions,
  onDuplicate,
  onDelete,
}: {
  item: ResumeListItem;
  busy: boolean;
  onVersions: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}) {
  const menu: MenuProps["items"] = [
    { key: "duplicate", label: "复制简历", icon: <Copy size={13} /> },
    { type: "divider" },
    { key: "delete", label: "删除", icon: <Trash2 size={13} />, danger: true },
  ];

  const onMenu: MenuProps["onClick"] = ({ key, domEvent }) => {
    domEvent.stopPropagation();
    if (key === "duplicate") onDuplicate();
    if (key === "delete") onDelete();
  };

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl hairline-lift bg-white/[0.03] transition-colors ">
      <Link
        href={`/resume/${item.id}`}
        className="flex justify-center bg-zinc-900/40 px-4 pt-4 pb-3"
        aria-label={`编辑简历：${item.title}`}
      >
        <div className="overflow-hidden rounded-sm shadow-[0_8px_24px_rgba(0,0,0,0.35)] transition-transform duration-300 group-hover:-translate-y-0.5">
          <ScaledResumePaper
            scale={0.2}
            data={item.data}
            presentation={item.presentation}
            snapshot={item.templateSnapshot}
            photoUrl={item.photoUrl}
          />
        </div>
      </Link>

      <div className="flex min-h-0 flex-1 flex-col gap-2 p-3">
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <Link
              href={`/resume/${item.id}`}
              className="line-clamp-1 text-sm font-medium text-white hover:text-accent"
            >
              {item.title}
            </Link>
            <p className="mt-1 line-clamp-1 text-[11px] text-zinc-500">
              {targetLabel(item.targetPositionLabel)}
            </p>
          </div>
          {!item.editable && (
            <Tooltip title="会员到期后，这份简历只读">
              <span className="mt-0.5 text-zinc-500">
                <Lock size={13} />
              </span>
            </Tooltip>
          )}
          <Dropdown
            menu={{ items: menu, onClick: onMenu }}
            trigger={["click"]}
            disabled={busy}
          >
            <Button
              size="small"
              type="text"
              aria-label="更多操作"
              className="hit-area-sm"
              icon={<MoreHorizontal size={15} />}
            />
          </Dropdown>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] text-zinc-500">
          <Tag variant="filled" className="!m-0 !bg-white/[0.04] !px-1.5 !text-[10px] !text-zinc-400">
            {item.templateName}
          </Tag>
          <span>v{item.versionCount}</span>
          <span aria-hidden>·</span>
          <span>{formatResumeTime(item.updateTime)}</span>
          {item.draftDirty && (
            <span className="rounded bg-amber-400/10 px-1.5 py-0.5 text-[10px] text-amber-300">
              草稿未存版本
            </span>
          )}
        </div>

        <div className="mt-auto flex items-center gap-1 border-t border-white/[0.06] pt-2">
          <Link
            href={`/resume/${item.id}`}
            className="press inline-flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-md px-2 py-1 text-xs text-zinc-300 transition-colors hover:bg-white/[0.06] hover:text-white"
          >
            <PenLine size={13} />
            编辑
          </Link>
          <Tooltip title="让 AI 修改">
            <Link
              href={{
                pathname: "/chat",
                query: {
                  page: "resume-editor",
                  resumeId: item.id,
                  versionNo: String(item.versionCount),
                  prompt: `继续帮我优化《${item.title}》（resumeId=${item.id}）：先读简历现状，再按最值得改的地方直接改并生成新版本。`,
                },
              }}
              aria-label="让 AI 修改"
              className="press hit-area-sm flex h-6 w-6 items-center justify-center rounded-md text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-white"
            >
              <Sparkles size={13} />
            </Link>
          </Tooltip>
          <Tooltip title="打开打印预览">
            <Button
              size="small"
              type="text"
              aria-label="预览"
              className="hit-area-sm"
              icon={<Printer size={13} />}
              onClick={() => window.open(`/resume/${item.id}/preview`, "_blank", "noopener")}
            />
          </Tooltip>
          <Tooltip title="版本历史">
            <Button
              size="small"
              type="text"
              aria-label="版本历史"
              className="hit-area-sm"
              icon={<History size={13} />}
              onClick={onVersions}
            />
          </Tooltip>
        </div>
      </div>
    </article>
  );
}
