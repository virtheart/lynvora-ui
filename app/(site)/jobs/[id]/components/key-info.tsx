import { formatDeadline, formatHeadcount } from "@/lib/types/jobs-fields";
import type { Job } from "@/lib/types/jobs";

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-2">
      <dt className="shrink-0 text-xs text-zinc-500">{label}</dt>
      {/* 侧栏只有 280px，值可能是一长句（来源站点、招满即止），这里不截断，截了就等于没说 */}
      <dd className="min-w-0 text-right text-sm break-words text-zinc-200">
        {value}
      </dd>
    </div>
  );
}

/**
 * 侧栏只放头部没有的：薪资、城市、职位名已经在页头出现过，同一屏再列一遍只是占地方。
 * 公司档案（全称、规模、注册资本）在正文「关于公司」那块。
 */
export default function KeyInfo({ job }: { job: Job }) {
  return (
    <dl className="divide-y divide-white/[0.06]">
      <Row label="公司" value={job.company} />
      <Row label="招聘批次" value={job.batch ?? NOT_APPLICABLE} />
      <Row label="面向对象" value={job.audience} />
      <Row label="用工类型" value={job.workType} />
      <Row label="招聘人数" value={formatHeadcount(job.headcount)} />
      <Row label="网申开放" value={job.openDate} />
      <Row label="截止时间" value={formatDeadline(job.deadline, job.rolling)} />
      <Row label="最近更新" value={job.updatedAt} />
      <Row label="信息来源" value={job.announcementSource} />
    </dl>
  );
}

/** 社招没有"届"这个概念，说「未注明」像是公告漏写了 */
const NOT_APPLICABLE = "不适用";
