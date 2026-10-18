import JobExternalLinks from "./job-external-links";
import type { Job } from "@/lib/types/jobs";

// 岗位上的动作：公告地址、投递地址是岗位自带的两个外网入口。
// 两个值由服务端按会员身份下发（非会员拿到 null），这里的门控只负责"点了往哪走"。
// 「记录进展」属于求职进展数据层的写入入口，数据层就位后加回这一格。
export default function JobActions({
  job,
  size = "sm",
}: {
  job: Job;
  size?: "sm" | "lg";
}) {
  return (
    <div
      className={
        size === "lg"
          ? "flex flex-wrap items-center gap-2 sm:flex-col sm:items-end sm:gap-2.5"
          : "flex flex-wrap items-center gap-1.5"
      }
    >
      <JobExternalLinks
        company={job.company}
        announcementUrl={job.sourceUrl}
        applyUrl={job.applyUrl}
        size={size}
      />
    </div>
  );
}
