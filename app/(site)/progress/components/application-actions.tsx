"use client";

import Link from "next/link";
import { FilePen, Info, Link2, Sparkles } from "lucide-react";
import JobExternalLinks from "../../components/job-external-links";
import type { Application } from "@/lib/types/progress";

const PRIMARY =
  "press rounded-md border border-accent/45 bg-accent/15 px-2.5 py-1 text-xs whitespace-nowrap text-white transition-colors hover:bg-accent/25";
const SUBTLE =
  "press rounded-md hairline-lift px-2.5 py-1 text-xs whitespace-nowrap text-zinc-300 transition-colors hover:text-white";
const ICON =
  "press hit-area-sm flex h-6 w-6 items-center justify-center rounded-md hairline-lift text-zinc-400 transition-colors hover:text-white";

export default function ApplicationActions({
  app,
  onRecord,
  onBind,
  className = "",
}: {
  app: Application;
  onRecord: (id: string) => void;
  onBind: (id: string) => void;
  className?: string;
}) {
  // 一条投递只认一份简历：已关联时 AI 只改这一份，入口也直接落到编辑器；
  // 原简历被删（resumeAvailable=false）才允许重新关联或新建。
  const resumeAvailable = Boolean(app.resumeId) && app.resumeAvailable !== false;
  const chatQuery: Record<string, string> = {
    page: "progress",
    applicationId: app.id,
    prompt: resumeAvailable
      ? `针对「${app.company} · ${app.role}」这条投递（applicationId=${app.id}）帮我优化已关联的这份简历`
        + `（resumeId=${app.resumeId}）：先看我的个人信息和这份简历，再按岗位要求修改；`
        + "这条投递只能有这一份简历，不要新建、复制或关联其他简历。"
      : `针对「${app.company} · ${app.role}」这条投递（applicationId=${app.id}）帮我准备一份简历：`
        + "先看我的个人信息和现有简历，再决定新建还是选一份已有的，最后关联到这条投递。",
  };
  if (app.jobId) chatQuery.positionId = app.jobId;

  return (
    <div className={`flex shrink-0 flex-wrap items-center gap-1.5 ${className}`}>
      <button
        type="button"
        onClick={() => onRecord(app.id)}
        className={PRIMARY}
      >
        记录进展
      </button>
      <Link
        href={{ pathname: "/chat", query: chatQuery }}
        aria-label={`用 AI 为 ${app.company} 的投递定制简历`}
        className={`${PRIMARY} inline-flex items-center gap-1`}
      >
        <Sparkles size={12} />
        定制简历
      </Link>
      {resumeAvailable ? (
        <Link
          href={`/resume/${app.resumeId}`}
          aria-label={`编辑 ${app.company} 的投递所关联的简历`}
          className={`${SUBTLE} inline-flex items-center gap-1`}
        >
          <FilePen size={12} />
          编辑简历
        </Link>
      ) : (
        <button
          type="button"
          onClick={() => onBind(app.id)}
          aria-label={`关联简历到 ${app.company} 的投递`}
          className={`${SUBTLE} inline-flex items-center gap-1`}
        >
          <Link2 size={12} />
          关联简历
        </button>
      )}
      {/* 按钮一律给，会员与否只决定点了是跳转还是弹提示——藏按钮等于把权益藏起来 */}
      <JobExternalLinks
        company={app.company}
        announcementUrl={app.announcementUrl}
        applyUrl={app.applyUrl}
      />
      {app.jobId && (
        <Link
          href={{ pathname: `/jobs/${app.jobId}`, query: { from: "/progress" } }}
          aria-label={`查看 ${app.company} 的职位详情`}
          className={ICON}
        >
          <Info size={13} />
        </Link>
      )}
    </div>
  );
}
