import type { Job } from "@/lib/types/jobs";

export default function JobTags({ job }: { job: Job }) {
  // 社招没有届，筛掉 undefined 而不是渲染出一个空标签
  const tags = [job.batch, job.ownership, job.audience, job.industry].filter(
    (tag): tag is string => Boolean(tag),
  );

  return (
    <div className="flex flex-wrap gap-1.5">
      {tags.map((tag) => (
        <span
          key={tag}
          className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] text-zinc-300"
        >
          {tag}
        </span>
      ))}
    </div>
  );
}
