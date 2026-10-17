import { jobProgress, listedToday, type Job } from "@/lib/types/jobs";

const TONE = {
  fresh: { text: "今日新增", cls: "border-accent/40 bg-accent/15 text-[#8fbaff]" },
  closing: { text: "即将截止", cls: "border-red-500/40 bg-red-500/15 text-red-300" },
  closed: { text: "已截止", cls: "border-white/10 bg-white/5 text-zinc-500" },
};

export default function JobBadge({ job }: { job: Job }) {
  const progress = jobProgress(job);
  const tone =
    progress === "closed"
      ? TONE.closed
      : progress === "closing"
        ? TONE.closing
        : listedToday(job)
          ? TONE.fresh
          : null;

  if (!tone) return null;

  return (
    <span
      className={`shrink-0 rounded-md border px-1.5 py-0.5 text-[10px] whitespace-nowrap ${tone.cls}`}
    >
      {tone.text}
    </span>
  );
}
