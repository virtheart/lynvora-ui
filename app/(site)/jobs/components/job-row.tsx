import { memo } from "react";
import Link from "next/link";
import type { Job } from "@/lib/types/jobs";
import { formatCities } from "@/lib/types/jobs-fields";
import JobActions from "../../components/job-actions";
import JobBadge from "./job-badge";
import JobMeta from "./job-meta";
import JobTags from "./job-tags";

export default memo(function JobRow({ job }: { job: Job }) {
  return (
    <article className="relative flex items-center gap-4 rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3 transition-colors hover:border-white/25 hover:bg-white/[0.05]">
      <h3 className="w-56 shrink-0 truncate text-sm font-semibold text-white">
        <Link href={`/jobs/${job.id}`} className="after:absolute after:inset-0">
          {job.title}
        </Link>
      </h3>
      <p className="min-w-0 flex-1 truncate text-xs text-zinc-400">
        {job.company}
        <span className="text-zinc-600"> · {formatCities(job.cities)}</span>
      </p>
      <div className="hidden w-56 shrink-0 lg:block">
        <JobTags job={job} />
      </div>
      <div className="hidden w-20 shrink-0 text-right sm:block">
        <JobBadge job={job} />
      </div>
      <div className="shrink-0">
        <JobActions job={job} />
      </div>
      <div className="w-28 shrink-0">
        <JobMeta job={job} />
      </div>
    </article>
  );
});
