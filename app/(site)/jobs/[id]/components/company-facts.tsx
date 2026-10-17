import { formatCapital } from "@/lib/types/jobs-fields";
import type { Job } from "@/lib/types/jobs";

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1 border-b border-white/[0.06] py-2.5">
      <span className="text-[11px] text-zinc-500">{label}</span>
      <span className="text-sm leading-6 text-zinc-200">{value}</span>
    </div>
  );
}

/** 公司档案：工商口径的客观信息，和岗位本身无关，所以单独一块，不混进关键信息里 */
export default function CompanyFacts({ job }: { job: Job }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-x-8 md:grid-cols-2 xl:grid-cols-3">
        <Fact label="公司简称" value={job.company} />
        <Fact label="工商全称" value={job.companyFullName} />
        <Fact label="所属行业" value={job.industry} />
        <Fact label="企业性质" value={job.ownership} />
        <Fact label="公司规模" value={job.scale} />
        <Fact label="注册资本" value={formatCapital(job.registeredCapital)} />
      </div>
      <p className="text-sm leading-6 text-zinc-300">{job.about}</p>
    </div>
  );
}
