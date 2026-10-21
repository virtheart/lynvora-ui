"use client";

import Link from "next/link";
import { Info, Link2, Sparkles } from "lucide-react";
import JobExternalLinks from "../../components/job-external-links";
import type { Application } from "@/lib/types/progress";

const PRIMARY =
  "rounded-md border border-accent/45 bg-accent/15 px-2.5 py-1 text-xs whitespace-nowrap text-white transition-colors hover:bg-accent/25";
const SUBTLE =
  "rounded-md border border-white/10 px-2.5 py-1 text-xs whitespace-nowrap text-zinc-300 transition-colors hover:border-white/25 hover:text-white";
const ICON =
  "flex h-6 w-6 items-center justify-center rounded-md border border-white/10 text-zinc-400 transition-colors hover:border-white/25 hover:text-white";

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
  const chatQuery: Record<string, string> = {
    page: "progress",
    applicationId: app.id,
    prompt:
      `针对「${app.company} · ${app.role}」这条投递（applicationId=${app.id}）帮我定制一份简历：`
      + "先看我的个人信息和现有简历，再决定新建还是改写，最后关联到这条投递。",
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
      <button
        type="button"
        onClick={() => onBind(app.id)}
        aria-label={`关联简历到 ${app.company} 的投递`}
        className={`${SUBTLE} inline-flex items-center gap-1`}
      >
        <Link2 size={12} />
        关联简历
      </button>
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
