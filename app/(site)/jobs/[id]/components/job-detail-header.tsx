import JobActions from "../../../components/job-actions";
import DetailBackLink from "./detail-back-link";
import JobBadge from "../../components/job-badge";
import { display, formatDeadline } from "@/lib/types/jobs-fields";
import type { Job } from "@/lib/types/jobs";

const CHIP =
  "rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] whitespace-nowrap text-zinc-300";

export default function JobDetailHeader({ job }: { job: Job }) {
  return (
    <div className="flex flex-col gap-4">
      <DetailBackLink />

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          {/* 中文没有大小写，uppercase 在这里是纯装饰，去掉 */}
          <p className="text-[11px] font-medium tracking-[0.22em] text-zinc-500">
            {job.industry} · {job.ownership}
          </p>
          <h1 className="mt-2 text-2xl leading-8 font-semibold tracking-tight text-white sm:text-4xl sm:leading-10">
            {job.title}
          </h1>
          <p className="mt-2 text-sm text-zinc-400">{job.company}</p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className={CHIP}>
              {job.batch ? `${job.batch}校招` : "社会招聘"}
            </span>
            <span className={CHIP}>{job.cities.join(" / ")}</span>
            <span className={CHIP}>{job.audience}</span>
            <span className={CHIP}>{job.workType}</span>
            <span className={CHIP}>学历 {display(job.educationFloor)}</span>
            <JobBadge job={job} />
          </div>
        </div>

        <div className="flex shrink-0 flex-col items-end gap-2">
          <JobActions job={job} size="lg" />
          {/* 页头只留最要紧的那个时间；开放、收录、更新、来源都在侧栏「关键信息」里，不在这里排两遍 */}
          <p className="text-[11px] tabular-nums text-zinc-500">
            {job.rolling
              ? "招满即止"
              : `${formatDeadline(job.deadline, job.rolling)} 截止`}
          </p>
        </div>
      </div>
    </div>
  );
}
