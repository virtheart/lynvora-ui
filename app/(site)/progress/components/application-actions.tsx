"use client";

import Link from "next/link";
import { Info, Pencil } from "lucide-react";
import JobExternalLinks from "../../components/job-external-links";
import type { Application } from "@/lib/types/progress";

const PRIMARY =
  "rounded-md border border-accent/45 bg-accent/15 px-2.5 py-1 text-xs whitespace-nowrap text-white transition-colors hover:bg-accent/25";
const ICON =
  "flex h-6 w-6 items-center justify-center rounded-md border border-white/10 text-zinc-400 transition-colors hover:border-white/25 hover:text-white";

export default function ApplicationActions({
  app,
  onRecord,
  onEdit,
}: {
  app: Application;
  onRecord: (id: string) => void;
  onEdit: (app: Application) => void;
}) {
  return (
    <div className="flex shrink-0 items-center gap-1.5">
      <button
        type="button"
        onClick={() => onRecord(app.id)}
        className={PRIMARY}
      >
        记录进展
      </button>
      {/* 按钮一律给，会员与否只决定点了是跳转还是弹提示——藏按钮等于把权益藏起来 */}
      <JobExternalLinks
        company={app.company}
        jobId={app.jobId}
        fallback={{
          announcementUrl: app.announcementUrl,
          applyUrl: app.applyUrl,
        }}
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
      <button
        type="button"
        aria-label={`编辑 ${app.company} 的时间线`}
        onClick={() => onEdit(app)}
        className={ICON}
      >
        <Pencil size={13} />
      </button>
    </div>
  );
}
