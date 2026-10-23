"use client";

import Link from "next/link";
import { ArrowRight, MessageSquare } from "lucide-react";
import FadeContent from "@/components/FadeContent";
import Panel from "@/components/panel";
import StageBadge from "../../components/stage-badge";
import StatCells from "../../components/stat-cells";
import PageHeader from "../../components/page-header";
import { useCurrentUser } from "@/lib/services/auth";
import { batchLabel, jobProgress } from "@/lib/types/jobs";
import type { Job } from "@/lib/types/jobs";
import type { UserProfile } from "@/lib/services/profile";
import type { FunnelStep } from "@/lib/types/progress";
import { STAGE_DOT } from "../../components/stage-badge";
import type { RecentEvent } from "../hooks/use-dashboard";
import { useDashboard } from "../hooks/use-dashboard";

function greeting(now: Date): string {
  const hour = now.getHours();
  if (hour < 5) return "夜深了";
  if (hour < 12) return "早上好";
  if (hour < 18) return "下午好";
  return "晚上好";
}

function SectionHead({ title, more }: { title: string; more?: { href: string; label: string } }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 className="min-w-0 break-words text-sm font-medium text-white">{title}</h2>
      {more && (
        <Link
          href={more.href}
          className="flex shrink-0 items-center gap-1 whitespace-nowrap text-[11px] text-zinc-500 transition-colors hover:text-zinc-300"
        >
          {more.label}
          <ArrowRight size={12} />
        </Link>
      )}
    </div>
  );
}

/** 求职进展：五段计数 + 最近动态。没有记录时给一个去投递的出口，不摆空表格 */
function ProgressPanel({
  funnel,
  events,
  loading,
  error,
}: {
  funnel: FunnelStep[];
  events: RecentEvent[];
  loading: boolean;
  error: string;
}) {
  return (
    <Panel className="p-5">
      <SectionHead title="求职进展" more={{ href: "/progress", label: "查看全部" }} />

      <div className="mt-4 grid grid-cols-5 gap-2 text-center">
        {funnel.map((step) => (
          <div key={step.stage} className="min-w-0">
            <span
              aria-hidden
              className={`mx-auto block h-1.5 w-1.5 rounded-full border ${STAGE_DOT[step.stage]} bg-transparent`}
            />
            <p className="mt-1.5 text-lg leading-6 font-semibold tabular-nums text-white">
              {step.count}
            </p>
            <p className="mt-0.5 text-[10px] leading-4 text-balance break-words text-zinc-500">{step.label}</p>
          </div>
        ))}
      </div>

      <div className="mt-4 border-t border-white/[0.06] pt-3">
        {error && <p className="text-xs text-rose-300">{error}</p>}
        {!error && loading && <p className="py-2 text-xs text-zinc-500">读取中…</p>}
        {!error && !loading && events.length === 0 && (
          <p className="py-2 text-xs leading-5 text-zinc-500">
            还没有投递记录。投出第一份简历后，这里会按阶段记录每一步进展。
            <Link href="/jobs" className="ml-1 text-zinc-300 underline underline-offset-2">
              去岗位市场看看
            </Link>
          </p>
        )}
        {events.length > 0 && (
          <ul className="divide-y divide-white/[0.06]">
            {events.map((event) => (
              <li key={event.key} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-[13px] text-zinc-200">
                    {event.company} · {event.role}
                  </p>
                  <p className="mt-0.5 text-[11px] tabular-nums text-zinc-500">
                    {event.pending ? "待进行 · " : ""}
                    {event.at}
                  </p>
                </div>
                <StageBadge stage={event.stage as never} step={event.step} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </Panel>
  );
}

/** 资料完整度：环形进度 + 缺失清单。数字用后端的 completeness，前端不算口径 */
function ProfilePanel({
  profile,
  error,
}: {
  profile: UserProfile | null;
  error: string;
}) {
  const completeness = profile?.completeness ?? 0;
  // 周长按 r=26 算好，progress 直接用百分比乘上去
  const circumference = 2 * Math.PI * 26;

  return (
    <Panel className="p-5">
      <SectionHead title="资料完整度" more={{ href: "/account/profile", label: "去完善" }} />

      {error && <p className="mt-4 text-xs text-rose-300">{error}</p>}
      {!error && !profile && <p className="mt-4 py-2 text-xs text-zinc-500">读取中…</p>}

      {profile && (
        <>
          <div className="mt-4 flex items-center gap-4">
            <svg viewBox="0 0 64 64" className="h-16 w-16 shrink-0" aria-hidden>
              <circle cx="32" cy="32" r="26" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="6" />
              <circle
                cx="32"
                cy="32"
                r="26"
                fill="none"
                stroke="var(--accent, #6366f1)"
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={`${(completeness / 100) * circumference} ${circumference}`}
                transform="rotate(-90 32 32)"
              />
              <text
                x="32"
                y="36"
                textAnchor="middle"
                className="fill-white text-[14px] font-semibold tabular-nums"
              >
                {completeness}%
              </text>
            </svg>
            <div className="min-w-0">
              {profile.missing.length === 0 ? (
                <p className="text-xs leading-5 text-zinc-400">
                  资料已齐全。岗位推荐和简历建议都会更准。
                </p>
              ) : (
                <>
                  <p className="text-xs leading-5 text-zinc-400">还缺这几块：</p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {profile.missing.map((item) => (
                      <span
                        key={item}
                        className="rounded-full border border-amber-400/25 bg-amber-400/10 px-2 py-0.5 text-[11px] text-amber-200"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </>
      )}
    </Panel>
  );
}

/** AI 助手：额度余量 + 入口。额度读不到时只藏数字，入口照常 */
function AssistantPanel({ balance }: { balance: number | null }) {
  return (
    <Panel className="p-5">
      <SectionHead title="AI 求职助手" more={{ href: "/chat", label: "去提问" }} />
      <div className="mt-4 flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent/15 text-accent">
          <MessageSquare size={16} />
        </span>
        <div className="min-w-0 text-xs leading-5 break-words text-zinc-400">
          <p>
            剩余额度
            <span className="ml-1 text-base font-semibold tabular-nums text-white">
              {balance === null ? "—" : balance.toLocaleString("en-US")}
            </span>
            点
          </p>
          <p className="mt-1">查岗位匹配、改简历、记录投递进展，都可以直接说。</p>
        </div>
      </div>
    </Panel>
  );
}

/** 最新岗位：列表版，信息密度优先。行内只放看得完的四个字段 */
function LatestJobsPanel({
  jobs,
  available,
  error,
}: {
  jobs: Job[];
  available: number | null;
  error: string;
}) {
  return (
    <Panel className="p-5">
      <SectionHead title="最新收录" more={{ href: "/jobs", label: "去岗位市场" }} />
      <p className="mt-1 text-[11px] text-zinc-500">
        {available === null ? "岗位库读取中" : `当前可投递 ${available} 个岗位`}
      </p>

      <div className="mt-4">
        {error && <p className="text-xs text-rose-300">{error}</p>}
        {!error && jobs.length === 0 && (
          <p className="py-2 text-xs text-zinc-500">暂时没有收录的岗位。</p>
        )}
        {jobs.length > 0 && (
          <ul className="divide-y divide-white/[0.06]">
            {jobs.map((job) => {
              const progress = jobProgress(job);
              const batch = batchLabel(job);
              return (
                <li key={job.id}>
                  <Link
                    href={`/jobs/${job.id}`}
                    className="group -mx-2 flex items-center justify-between gap-3 rounded-lg px-2 py-2.5 transition-colors hover:bg-white/[0.04]"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[13px] text-zinc-200 group-hover:text-white">
                        {job.title}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-zinc-500">
                        {[job.company, job.city, batch].filter(Boolean).join(" · ")}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 text-[11px] whitespace-nowrap ${
                        progress === "closing"
                          ? "text-amber-300"
                          : progress === "closed"
                            ? "text-rose-300/80"
                            : "text-zinc-500"
                      }`}
                    >
                      {job.deadline ? (progress === "closed" ? "已截止" : `${job.deadline} 截止`) : "未注明"}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Panel>
  );
}

export default function DashboardView() {
  const {
    applications,
    counts,
    funnel,
    recentEvents,
    progressError,
    jobs,
    jobsAvailable,
    jobsError,
    profile,
    profileError,
    creditBalance,
  } = useDashboard();
  const user = useCurrentUser();

  const inFlight = counts.applied + counts.assessment + counts.interview + counts.intent + counts.offer;

  return (
    <FadeContent blur duration={800} className="h-full">
      <div className="h-full overflow-x-hidden overflow-y-auto rounded-2xl">
        <div className="flex flex-col gap-4 p-4 lg:p-6">
          <PageHeader
            eyebrow="Career / Overview"
            title={`${greeting(new Date())}${user?.nickname ? `，${user.nickname}` : ""}`}
            description={
              new Intl.DateTimeFormat("zh-CN", {
                month: "long",
                day: "numeric",
                weekday: "long",
              }).format(new Date())
            }
            aside={
              <StatCells
                cells={[
                  { value: applications.length, label: "投递记录" },
                  { value: inFlight, label: "进行中" },
                  { value: jobsAvailable ?? 0, label: "可投岗位" },
                ]}
              />
            }
          />

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="min-w-0 lg:col-span-2">
              <ProgressPanel
                funnel={funnel}
                events={recentEvents}
                loading={!progressError && applications.length === 0 && recentEvents.length === 0}
                error={progressError}
              />
            </div>
            <div className="flex min-w-0 flex-col gap-4">
              {/* 已满且不缺东西就不占位置：完整度卡是催办位，办完就撤 */}
              {(!profile || profileError || profile.completeness < 100 || profile.missing.length > 0) && (
                <ProfilePanel profile={profile} error={profileError} />
              )}
              <AssistantPanel balance={creditBalance} />
            </div>
          </div>

          <LatestJobsPanel jobs={jobs} available={jobsAvailable} error={jobsError} />
        </div>
      </div>
    </FadeContent>
  );
}
