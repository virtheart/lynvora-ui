import Link from "next/link";
import { Sparkles } from "lucide-react";
import Panel from "@/components/panel";
import { NOT_SPECIFIED } from "@/lib/types/jobs-fields";
import { batchLabel, jobProgress, type Job } from "@/lib/types/jobs";
import JobActions from "../../../components/job-actions";
import RecordApplicationButton from "./record-application-button";
import JobBadge from "../../components/job-badge";

const CHIP =
  "rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] whitespace-nowrap text-zinc-300";

/** 日期只到日：库里存 23:59:59 是为了排序，界面上没有时分秒这层信息 */
function formatDate(value?: string | null): string {
  return value ? value.slice(0, 10).replaceAll("-", ".") : NOT_SPECIFIED;
}

/** 公告原文按行拆成条目；没有列表符号的段落也保留成一行一条 */
function toLines(text?: string | null): string[] {
  return (text ?? "")
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*[-•·]\s*/, "").trim())
    .filter(Boolean);
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Panel className="px-5 py-4">
      <h2 className="text-sm font-medium text-white">{title}</h2>
      <div className="mt-3">{children}</div>
    </Panel>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1 border-b border-white/[0.06] py-2.5">
      <span className="text-[11px] text-zinc-500">{label}</span>
      <span className="text-sm leading-6 text-zinc-200">{value}</span>
    </div>
  );
}

function SideRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-2">
      <dt className="shrink-0 text-xs text-zinc-500">{label}</dt>
      {/* 侧栏只有 280px，值可能是一长句，这里不截断，截了就等于没说 */}
      <dd className="min-w-0 text-right text-sm break-words text-zinc-200">{value}</dd>
    </div>
  );
}

/**
 * 岗位详情。
 *
 * <p>只渲染 vh_position / vh_company 里真有的字段。面象对象、用工类型、专业清单、技能这些
 * 表里没有列，硬摆出来就是九个「未注明」——公告没写和平台没采集是两件事，不能混。
 */
export default function JobDetail({ job }: { job: Job }) {
  const requirements = toLines(job.requirements);
  const progress = jobProgress(job);
  const batch = batchLabel(job);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[11px] font-medium tracking-[0.22em] text-zinc-500">
            {[job.industry, job.ownership].filter(Boolean).join(" · ")}
          </p>
          <h1 className="mt-2 text-2xl leading-8 font-semibold tracking-tight text-white sm:text-4xl sm:leading-10">
            {job.title}
          </h1>
          <p className="mt-2 text-sm text-zinc-400">{job.company}</p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {batch && <span className={CHIP}>{batch}</span>}
            <span className={CHIP}>{job.city ?? "城市未注明"}</span>
            <span className={CHIP}>学历 {job.educationFloor ?? NOT_SPECIFIED}</span>
            <JobBadge job={job} />
          </div>
        </div>

        <div className="flex w-full flex-col items-start gap-2 sm:w-auto sm:shrink-0 sm:items-end">
          <div className="flex flex-wrap items-center gap-2">
            <JobActions job={job} size="lg" />
            <Link
              href={{
                pathname: "/chat",
                query: {
                  page: "job-detail",
                  positionId: job.id,
                  prompt: `针对「${job.company} · ${job.title}」（positionId=${job.id}）帮我定制一份简历：先看我的个人信息和现有简历，没记过投递就先加入求职进展，再决定新建还是改写。`,
                },
              }}
              className="inline-flex items-center gap-1.5 rounded-md border border-accent/45 bg-accent/15 px-2.5 py-1 text-xs whitespace-nowrap text-white transition-colors hover:bg-accent/25"
            >
              <Sparkles size={13} />
              AI 定制简历
            </Link>
            <RecordApplicationButton positionId={job.id} />
          </div>
          <p className="text-[11px] tabular-nums text-zinc-500">
            {job.deadline ? `${formatDate(job.deadline)} 截止` : "截止时间见公告"}
          </p>
        </div>
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="flex min-w-0 flex-col gap-4">
          <Section title="岗位要求">
            {requirements.length > 0 ? (
              <ul className="flex flex-col gap-2">
                {requirements.map((item) => (
                  <li
                    key={item}
                    className="flex gap-2.5 text-sm leading-6 text-zinc-300"
                  >
                    <span
                      aria-hidden
                      className="mt-[10px] h-1 w-1 shrink-0 rounded-full bg-zinc-500"
                    />
                    {item}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-zinc-600 italic">公告未注明岗位要求</p>
            )}
          </Section>

          <Section title="应聘条件">
            <div className="grid gap-x-8 md:grid-cols-2 xl:grid-cols-3">
              <Field label="学历要求" value={job.educationFloor ?? NOT_SPECIFIED} />
              <Field label="工作经验" value={job.experienceRequirement ?? NOT_SPECIFIED} />
              <Field label="年龄限制" value={job.ageRequirement ?? NOT_SPECIFIED} />
              <Field
                label="截止时间"
                value={
                  job.deadline
                    ? `${formatDate(job.deadline)}${progress === "closed" ? "（已截止）" : ""}`
                    : NOT_SPECIFIED
                }
              />
            </div>
          </Section>

          <Section title="关于公司">
            <div className="grid gap-x-8 md:grid-cols-2 xl:grid-cols-3">
              <Field label="公司简称" value={job.company} />
              <Field label="工商全称" value={job.companyFullName} />
              <Field label="所属行业" value={job.industry ?? job.industryCode} />
              <Field label="企业性质" value={job.ownership} />
            </div>
            {job.companyAbout && (
              <p className="mt-3 text-sm leading-6 text-zinc-300">{job.companyAbout}</p>
            )}
          </Section>
        </div>

        <div className="flex flex-col gap-4">
          <Section title="关键信息">
            <dl className="divide-y divide-white/[0.06]">
              <SideRow label="公司" value={job.company} />
              <SideRow label="招聘批次" value={batch ?? "不适用"} />
              <SideRow label="工作城市" value={job.city ?? NOT_SPECIFIED} />
              <SideRow label="学历要求" value={job.educationFloor ?? NOT_SPECIFIED} />
              <SideRow
                label="截止时间"
                value={job.deadline ? formatDate(job.deadline) : NOT_SPECIFIED}
              />
              <SideRow label="收录时间" value={formatDate(job.createTime)} />
              <SideRow label="最近更新" value={formatDate(job.updateTime)} />
            </dl>
          </Section>

          <Section title="同公司其它在招">
            {job.related && job.related.length > 0 ? (
              <ul className="divide-y divide-white/[0.06]">
                {job.related.map((item) => (
                  <li key={item.id}>
                    <Link
                      href={`/jobs/${item.id}`}
                      className="flex items-baseline justify-between gap-3 py-2.5 transition-colors hover:bg-white/[0.03]"
                    >
                      <span className="min-w-0 flex-1 truncate text-sm text-zinc-200">
                        {item.title}
                        <span className="text-zinc-500"> · {item.city ?? "城市未注明"}</span>
                      </span>
                      <span className="shrink-0 text-[11px] tabular-nums text-zinc-500">
                        {item.deadline ? formatDate(item.deadline) : "见公告"}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="py-2 text-xs text-zinc-500">这家公司暂时没有其它在招岗位</p>
            )}
          </Section>
        </div>
      </div>
    </div>
  );
}
