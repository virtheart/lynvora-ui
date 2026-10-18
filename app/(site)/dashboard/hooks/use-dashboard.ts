"use client";

import { useEffect, useMemo, useState } from "react";
import { fetchApplications } from "@/lib/services/progress";
import { fetchJobs } from "@/lib/services/jobs";
import { fetchProfile, type UserProfile } from "@/lib/services/profile";
import { fetchMyCredits } from "@/lib/services/billing";
import { DEFAULT_FILTERS } from "@/lib/types/jobs";
import type { Job } from "@/lib/types/jobs";
import {
  FUNNEL_STAGES,
  stageLabel,
  stageOf,
  type Application,
  type StageCounts,
} from "@/lib/types/progress";

const EMPTY_COUNTS: StageCounts = {
  applied: 0,
  assessment: 0,
  interview: 0,
  intent: 0,
  offer: 0,
  closed: 0,
};

/** 一条「最近动态」：某个投递的某条事件，带投递的归属信息 */
export type RecentEvent = {
  key: string;
  applicationId: string;
  company: string;
  role: string;
  stage: string;
  step?: string;
  at: string;
  /** 排期（日期在未来）不算进展，展示时单独标注 */
  pending: boolean;
};

/**
 * 仪表盘数据：四个来源各拉各的、各错各的。
 *
 * <p>岗位库挂了不该把投递进展也抹掉，所以不合并成一个 loading/error，
 * 每块展示件只看自己那份状态。所有数字都来自真实接口，缺什么显示什么，
 * 不放演示数据——仪表盘上的假数字会被当成真指标读。
 */
export function useDashboard() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [progressError, setProgressError] = useState("");

  const [jobs, setJobs] = useState<Job[]>([]);
  const [jobsAvailable, setJobsAvailable] = useState<number | null>(null);
  const [jobsError, setJobsError] = useState("");

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileError, setProfileError] = useState("");

  const [creditBalance, setCreditBalance] = useState<number | null>(null);

  useEffect(() => {
    let alive = true;
    fetchApplications()
      .then((data) => alive && setApplications(data))
      .catch((cause: unknown) => {
        if (alive) {
          setProgressError(cause instanceof Error ? cause.message : "进展加载失败");
        }
      });

    fetchJobs(DEFAULT_FILTERS, 1, 6)
      .then((result) => {
        if (!alive) return;
        setJobs(result.items);
        setJobsAvailable(result.available);
      })
      .catch((cause: unknown) => {
        if (alive) {
          setJobsError(cause instanceof Error ? cause.message : "岗位加载失败");
        }
      });

    fetchProfile()
      .then((data) => alive && setProfile(data))
      .catch((cause: unknown) => {
        if (alive) {
          setProfileError(cause instanceof Error ? cause.message : "资料加载失败");
        }
      });

    // 额度只影响 AI 卡片上的一个数字，失败就静默留空，不值得占一块错误位
    fetchMyCredits()
      .then((credit) => alive && setCreditBalance(credit.balance))
      .catch(() => undefined);

    return () => {
      alive = false;
    };
  }, []);

  /** 当前阶段计数：与求职进展页同一套算法（最后一条已发生事件） */
  const counts = useMemo(() => {
    const next: StageCounts = { ...EMPTY_COUNTS };
    for (const app of applications) {
      next[stageOf(app)] += 1;
    }
    return next;
  }, [applications]);

  const funnel = useMemo(
    () =>
      FUNNEL_STAGES.map((stage) => ({
        stage,
        label: stageLabel(stage),
        count: counts[stage],
        // 仪表盘只展示计数；share 是进展页漏斗的口径，这里用不上
        share: 0,
      })),
    [counts],
  );

  /** 最近动态：所有事件拍平按日期倒序，排期与已发生的混排但各自标注 */
  const recentEvents = useMemo<RecentEvent[]>(() => {
    const today = new Date();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");
    const todayStr = `${today.getFullYear()}-${month}-${day}`;
    return applications
      .flatMap((app) =>
        app.events.map((event, index) => ({
          key: `${app.id}-${index}`,
          applicationId: app.id,
          company: app.company,
          role: app.role,
          stage: event.stage,
          step: event.step,
          at: event.at,
          pending: event.at > todayStr,
        })),
      )
      .sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0))
      .slice(0, 4);
  }, [applications]);

  return {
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
  };
}
