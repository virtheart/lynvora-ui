import Link from "next/link";
import { formatCities, formatDeadline } from "@/lib/types/jobs-fields";
import type { Job } from "@/lib/types/jobs";

// 同公司的其它岗位：给详情页一条不依赖返回按钮的去路，也是收录的内链来源
export default function RelatedJobs({ jobs }: { jobs: Job[] }) {
  if (jobs.length === 0) {
    return (
      <p className="py-2 text-xs text-zinc-500">这家公司暂时没有其它在招岗位</p>
    );
  }

  return (
    <ul className="divide-y divide-white/[0.06]">
      {jobs.map((job) => (
        <li key={job.id}>
          <Link
            href={`/jobs/${job.id}`}
            className="flex items-baseline justify-between gap-3 py-2.5 transition-colors hover:bg-white/[0.03]"
          >
            <span className="min-w-0 flex-1 truncate text-sm text-zinc-200">
              {job.title}
              <span className="text-zinc-500"> · {formatCities(job.cities)}</span>
            </span>
            <span className="shrink-0 text-[11px] tabular-nums text-zinc-500">
              {formatDeadline(job.deadline, job.rolling)}
              {job.deadline ? " 截止" : ""}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
