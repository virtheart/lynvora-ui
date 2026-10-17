import { batchLabel, type Job } from "@/lib/types/jobs";

export default function JobTags({ job }: { job: Job }) {
  // 社招没有届，batchLabel 会返回「社会招聘」而不是空串；再滤掉字典里查不到行业名的空位
  const tags = [batchLabel(job), job.ownership, job.industry].filter(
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
