import { Clock } from "lucide-react";
import { jobProgress, type Job } from "@/lib/types/jobs";

export default function JobMeta({ job }: { job: Job }) {
  // 只报截止时间：收录日期对求职者没有决策价值，需要时详情页侧栏有
  const label = job.deadline
    ? `${job.deadline.replaceAll("-", ".")} 截止`
    : "截止时间见公告";
  const progress = jobProgress(job);
  const tone = progress === "open" ? "text-zinc-500" : "text-red-300/80";

  return (
    <p className={`flex items-center gap-1.5 text-[11px] tabular-nums ${tone}`}>
      <Clock size={12} />
      {label}
    </p>
  );
}
