import type { Metadata } from "next";
import { notFound } from "next/navigation";
import JobAccessGate from "./components/job-access-gate";
import JobDetail from "./components/job-detail";
import type { Job } from "@/lib/types/jobs";

/**
 * 职位详情的取数入口。数据层（GET /jobs/:id）就位前没有岗位可取，一律真 404；
 * 接口接上后把函数体换成真实查询即可，返回 undefined 的行为与下面的渲染不用动。
 */
async function loadJob(_id: string): Promise<Job | undefined> {
  return undefined;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const found = await loadJob(id);
  if (!found) return { title: "职位不存在" };
  // 公告/投递链接由客户端按会员态回库取（见 JobExternalLinks），出参不再在这里剥
  const job = found;

  const scope = job.batch ? `${job.batch}校园招聘` : "社会招聘";

  return {
    title: `${job.title}｜${job.company} ${scope} - Lynvora`,
    description: `${job.company}（${job.companyFullName}）${scope}「${job.title}」：base ${job.cities.join("、")}，面向${job.audience}，${job.workType}，${
      job.deadline ? `截止 ${job.deadline}` : job.rolling ? "招满即止" : "截止时间见公告"
    }。`,
    alternates: { canonical: `/jobs/${job.id}` },
  };
}

/** 只填我们真有的字段：没有依据就别写，搜索引擎会把编出来的值当误导。薪资一律不进结构化数据 */
function jobPostingJsonLd(job: Job) {
  return {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: job.title,
    description: [job.about, ...job.duties].join(" "),
    datePosted: job.listedAt,
    ...(job.deadline
      ? { validThrough: `${job.deadline}T23:59:59+08:00` }
      : {}),
    hiringOrganization: {
      "@type": "Organization",
      name: job.company,
      legalName: job.companyFullName,
    },
    occupationalCategory: job.industry,
    employmentType: job.workType === "实习" ? "INTERN" : "FULL_TIME",
    experienceLevel: "ENTRY_LEVEL",
    educationLevel: job.educationFloor,
    jobLocation: job.cities.map((city) => ({
      "@type": "Place",
      address: {
        "@type": "PostalAddress",
        addressLocality: city,
        addressCountry: "CN",
      },
    })),
    // 不输出 baseSalary 与 directUrl：薪资不由平台转述，网申链接是会员内容
  };
}

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const found = await loadJob(id);
  if (!found) notFound();
  const job = found;

  return (
    <>
      {/* 结构化数据是给他最初那个目标用的：搜索引擎读得出这是一条什么岗位。
          文案将来来自后端，所以把 < 转义掉，防止内容里出现 </script> 提前闭合标签 */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jobPostingJsonLd(job)).replace(/</g, "\\u003c"),
        }}
      />
      <JobAccessGate>
        <JobDetail job={job} related={[]} />
      </JobAccessGate>
    </>
  );
}
