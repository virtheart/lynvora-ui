"use client";

import { useCallback, useState } from "react";
import {
  DEFAULT_FILTERS,
  type Application,
  type FunnelStep,
  type ProgressFilters,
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

/**
 * 求职进展查询。数据层就位前返回空集：/applications 接口接上后把空结果换成
 * 真实查询，筛选、刷新与漏斗逻辑原样保留。
 */
export function useProgress() {
  const [filters, setFilters] = useState<ProgressFilters>(DEFAULT_FILTERS);
  const items: Application[] = [];
  const funnel: FunnelStep[] = [];
  const loading = false;

  // 数据层就位前没有可重查的内容；接口接上后改成触发一次新查询
  const refresh = useCallback(() => {}, []);

  const patch = useCallback((next: Partial<ProgressFilters>) => {
    setFilters((prev) => {
      const changed = (Object.keys(next) as (keyof ProgressFilters)[]).some(
        (key) => prev[key] !== next[key],
      );
      // 值没变就返回原对象，避免无意义的重新查询
      return changed ? { ...prev, ...next } : prev;
    });
  }, []);

  return { filters, patch, items, counts: EMPTY_COUNTS, funnel, loading, refresh };
}
