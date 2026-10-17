import {
  MAJOR_RESTRICTION_LABEL,
  NOT_SPECIFIED,
  display,
} from "@/lib/types/jobs-fields";
import TagList from "./tag-list";
import type { Job } from "@/lib/types/jobs";

function Item({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1 border-b border-white/[0.06] py-2.5">
      <span className="text-[11px] text-zinc-500">{label}</span>
      <span className="text-sm leading-6 text-zinc-200">{value}</span>
    </div>
  );
}

// 应聘条件：将来做岗位匹配时真正被消费的字段。
// 公告写了的才占格子；没写的一律收进末尾一行暗字——九个等权的「未注明」会把真条件淹掉。
export default function JobConditions({ job }: { job: Job }) {
  const restriction = job.majorRestriction
    ? MAJOR_RESTRICTION_LABEL[job.majorRestriction]
    : "";
  const major =
    job.majors.length > 0
      ? restriction && job.majorRestriction !== "unlimited"
        ? `${restriction}：${job.majors.join(" / ")}`
        : job.majors.join(" / ")
      : restriction || NOT_SPECIFIED;

  const fields: { label: string; value: string }[] = [
    { label: "学历要求", value: display(job.educationFloor) },
    { label: "学位要求", value: display(job.degreeRequirement) },
    { label: "专业要求", value: major },
    { label: "工作经验", value: display(job.experienceRequirement) },
    { label: "语言要求", value: display(job.languageRequirement) },
    { label: "资格证书", value: display(job.certRequirement) },
    { label: "年龄限制", value: display(job.ageRequirement) },
    { label: "政治面貌", value: display(job.politicalRequirement) },
    { label: "户籍 / 生源", value: display(job.householdRequirement) },
  ];

  const known = fields.filter((field) => field.value !== NOT_SPECIFIED);
  const unknown = fields
    .filter((field) => field.value === NOT_SPECIFIED)
    .map((field) => field.label);

  return (
    <div className="flex flex-col">
      {known.length > 0 && (
        <div className="grid gap-x-8 md:grid-cols-2 xl:grid-cols-3">
          {known.map((field) => (
            <Item key={field.label} label={field.label} value={field.value} />
          ))}
        </div>
      )}
      {unknown.length > 0 && (
        <p className="pt-3 text-[11px] leading-5 text-zinc-600">
          公告未注明：{unknown.join("、")}
        </p>
      )}

      <div className="flex flex-col gap-2 pt-4">
        <span className="text-[11px] text-zinc-500">技能与方向</span>
        <TagList items={job.skills} />
      </div>
    </div>
  );
}
