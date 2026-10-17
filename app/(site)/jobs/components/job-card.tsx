import { memo } from "react";
import Link from "next/link";
import type { Job } from "@/lib/types/jobs";
import { formatCities } from "@/lib/types/jobs-fields";
import JobActions from "../../components/job-actions";
import JobBadge from "./job-badge";
import JobMeta from "./job-meta";
import JobTags from "./job-tags";

// 网格卡：职位、公司城市、门槛标签、时间，外加三个动作。
// 动作留在卡上——看到合适的岗位却要先进详情才能投，中间这一步就是流失。
// 不显示薪资：同一岗位因学校、评级、base 城市与谈薪结果差异极大，平台摆出数字就等于替它背书。
export default memo(function JobCard({ job }: { job: Job }) {
  return (
    <article className="relative flex h-full flex-col gap-3 rounded-xl border border-white/10 bg-white/[0.02] p-4 transition-colors hover:border-white/25 hover:bg-white/[0.05]">
      <div className="flex items-start justify-between gap-2">
        {/* 标题挂拉伸链接：整张卡可点，又不会把交互元素套进 <a> 里 */}
        <div className="min-w-0">
          <h3 className="truncate text-sm font-semibold text-white">
            <Link href={`/jobs/${job.id}`} className="after:absolute after:inset-0">
              {job.title}
            </Link>
          </h3>
          <p className="mt-1 truncate text-xs text-zinc-500">
            {job.company} · {formatCities(job.cities)}
          </p>
        </div>
        <JobBadge job={job} />
      </div>
      <JobTags job={job} />
      <div className="mt-auto flex flex-col gap-2">
        <JobMeta job={job} />
        <JobActions job={job} />
      </div>
    </article>
  );
});
