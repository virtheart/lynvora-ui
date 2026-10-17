import JobExternalLinks from "./job-external-links";
import type { Job } from "@/lib/types/jobs";

// 岗位上的动作：公告地址、投递地址是岗位自带的两个外网入口（含登录/会员门控）。
// 「记录进展」属于求职进展数据层的写入入口，数据层就位后加回这一格。
// 两种尺寸只是排版差异，门控逻辑在 JobExternalLinks 里只有一份。
export default function JobActions({
  job,
  size = "sm",
}: {
  job: Job;
  size?: "sm" | "lg";
}) {
  if (size === "lg") {
    return (
      <div className="flex flex-col items-end gap-2.5">
        <JobExternalLinks company={job.company} jobId={job.id} size="lg" />
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <JobExternalLinks company={job.company} jobId={job.id} />
    </div>
  );
}
