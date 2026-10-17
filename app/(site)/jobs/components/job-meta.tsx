import { Clock } from "lucide-react";
import { formatDeadline } from "@/lib/types/jobs-fields";
import type { Job } from "@/lib/types/jobs";

export default function JobMeta({ job }: { job: Job }) {
  // 三态三种日期：没开看开放时间，开了看截止时间，收完就只报收录时间
  const label =
    job.progress === "upcoming"
      ? `${job.openDate} 开放`
      : job.progress === "open"
        ? job.rolling
          ? "招满即止"
          : `${job.listedAt} 收录`
        : `${formatDeadline(job.deadline, job.rolling)} 截止`;
  const tone =
    job.progress === "closing" || job.progress === "closed"
      ? "text-red-300/80"
      : "text-zinc-500";

  return (
    <p
      className={`flex items-center gap-1.5 text-[11px] tabular-nums ${tone}`}
    >
      <Clock size={12} />
      {label.replaceAll("-", ".")}
    </p>
  );
}
