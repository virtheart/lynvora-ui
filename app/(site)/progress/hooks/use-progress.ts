"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ALL,
  DEFAULT_FILTERS,
  FUNNEL_STAGES,
  stageLabel,
  stageOf,
  type Application,
  type FunnelStep,
  type ProgressFilters,
  type Stage,
  type StageCounts,
} from "@/lib/types/progress";
import { fetchApplications } from "@/lib/services/progress";

const EMPTY_COUNTS: StageCounts = {
  applied: 0,
  assessment: 0,
  interview: 0,
  intent: 0,
  offer: 0,
  closed: 0,
};

/**
 * 求职进展查询。
 *
 * <p>阶段不存库：当前阶段由前端按事件算（最后一条已发生事件），
 * 所以「排了一条未来面试」不会被算成已经面过。计数与漏斗都在这里一次算完，
 * 展示件只负责画。
 */
export function useProgress() {
  const [filters, setFilters] = useState<ProgressFilters>(DEFAULT_FILTERS);
  const [all, setAll] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let alive = true;
    void (async () => {
      setLoading(true);
      try {
        const data = await fetchApplications();
        if (!alive) return;
        setAll(data);
        setError("");
      } catch (cause: unknown) {
        if (!alive) return;
        setAll([]);
        setError(cause instanceof Error ? cause.message : "进展加载失败");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [version]);

  /** 变更后重查：事件追加会改变阶段与漏斗，局部改内存容易和库里的顺序不一致 */
  const refresh = useCallback(() => setVersion((value) => value + 1), []);

  const counts = useMemo(() => {
    const next: StageCounts = { ...EMPTY_COUNTS };
    for (const app of all) {
      next[stageOf(app)] += 1;
    }
    return next;
  }, [all]);

  const funnel = useMemo<FunnelStep[]>(() => {
    const base = counts.applied;
    return FUNNEL_STAGES.map((stage: Stage) => ({
      stage,
      label: stageLabel(stage),
      count: counts[stage],
      // 跳步是真实存在的，段间转化率会算出大于 100%，所以统一用「到达过投递」作底数
      share: base > 0 ? counts[stage] / base : 0,
    }));
  }, [counts]);

  const items = useMemo(
    () => (filters.stage === ALL ? all : all.filter((app) => stageOf(app) === filters.stage)),
    [all, filters.stage],
  );

  const patch = useCallback((next: Partial<ProgressFilters>) => {
    setFilters((prev) => {
      const changed = (Object.keys(next) as (keyof ProgressFilters)[]).some(
        (key) => prev[key] !== next[key],
      );
      // 值没变就返回原对象，避免无意义的重新渲染
      return changed ? { ...prev, ...next } : prev;
    });
  }, []);

  return { filters, patch, items, counts, funnel, loading, error, refresh };
}
