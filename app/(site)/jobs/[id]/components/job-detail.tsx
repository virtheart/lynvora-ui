import CompanyFacts from "./company-facts";
import DetailList from "./detail-list";
import DetailSection from "./detail-section";
import JobConditions from "./job-conditions";
import JobDetailHeader from "./job-detail-header";
import KeyInfo from "./key-info";
import RelatedJobs from "./related-jobs";
import type { Job } from "@/lib/types/jobs";

// 正文走单列宽栏：应聘条件、公司档案这类多字段块需要横向铺开，塞进 300px 侧栏会挤成窄条。
// 侧栏只放一眼要扫到的短值——岗位本身的关键信息与同公司在招。
// 详情页上的「记录进展」块属于投递数据层的写入入口，数据层就位后加回（弹窗随它一起）。
export default function JobDetail({
  job,
  related,
}: {
  job: Job;
  related: Job[];
}) {
  return (
    <div className="h-full overflow-y-auto rounded-2xl">
      <div className="flex flex-col gap-4 p-6">
        <JobDetailHeader job={job} />

        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_280px]">
          <div className="flex min-w-0 flex-col gap-4">
            <DetailSection title="岗位职责">
              <DetailList items={job.duties} />
            </DetailSection>
            <DetailSection title="任职要求">
              <DetailList items={job.requirements} />
            </DetailSection>
            <DetailSection title="应聘条件">
              <JobConditions job={job} />
            </DetailSection>
            <DetailSection title="关于公司">
              <CompanyFacts job={job} />
            </DetailSection>
          </div>

          <div className="flex flex-col gap-4">
            <DetailSection title="关键信息">
              <KeyInfo job={job} />
            </DetailSection>
            <DetailSection title="同公司其它在招">
              <RelatedJobs jobs={related} />
            </DetailSection>
          </div>
        </div>
      </div>
    </div>
  );
}
