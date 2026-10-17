"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  DEFAULT_FILTERS,
  type Job,
  type JobFilters,
  type JobLock,
  type JobResult,
  type JobStats,
} from "@/lib/types/jobs";
import { useAppliedJobIds } from "./use-applied-jobs";
import { useJobEntitlement } from "./use-job-entitlement";

const PAGE_SIZE = 24;

// 数据层就位前的空结果：/jobs 接口接上后，把两处 Promise.resolve 换成真实查询即可，
// 分页、竞态丢弃、锁提示这些逻辑原样保留
const EMPTY_RESULT: JobResult = {
  items: [],
  total: 0,
  stats: { available: 0, upcoming: 0 },
};

export function useJobs() {
  const [filters, setFilters] = useState<JobFilters>(DEFAULT_FILTERS);
  const [items, setItems] = useState<Job[]>([]);
  const [total, setTotal] = useState(0);
  const [stats, setStats] = useState<JobStats>({ available: 0, upcoming: 0 });
  const [lock, setLock] = useState<JobLock | undefined>();
  const [loading, setLoading] = useState(true);
  const appliedIds = useAppliedJobIds();
  const applied = useMemo(() => appliedIds.size, [appliedIds]);
  const { ready, entitlement, lockReason, member } = useJobEntitlement();

  const page = useRef(1);
  const requestId = useRef(0);
  const fetchingMore = useRef(false);

  useEffect(() => {
    // 登录态没读出来之前不查：否则已登录会员会先闪一帧「只有 20 条」的匿名视图
    if (!ready) return;
    const id = (requestId.current += 1);
    let cancelled = false;

    Promise.resolve(EMPTY_RESULT).then((result) => {
      if (cancelled || id !== requestId.current) return;
      page.current = 1;
      setItems(result.items);
      setTotal(result.total);
      setStats(result.stats);
      setLock(result.lock);
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [filters, ready, entitlement]);

  const patch = useCallback((next: Partial<JobFilters>) => {
    setFilters((prev) => {
      const changed = (Object.keys(next) as (keyof JobFilters)[]).some((key) => {
        const before = prev[key];
        const after = next[key];
        // 多选维度每次都会给新数组，按内容比才认得出"其实没变"（比如已经不限时再点一次不限）
        if (Array.isArray(before) && Array.isArray(after)) {
          return (
            before.length !== after.length ||
            before.some((item, index) => item !== after[index])
          );
        }
        return before !== after;
      });
      // 值没变就返回原对象，避免无意义的重新查询
      return changed ? { ...prev, ...next } : prev;
    });
  }, []);

  const loadMore = useCallback(() => {
    if (loading || fetchingMore.current || page.current * PAGE_SIZE >= total) return;
    const id = requestId.current;
    const next = page.current + 1;
    fetchingMore.current = true;

    Promise.resolve(EMPTY_RESULT).then((result) => {
      fetchingMore.current = false;
      // 筛选条件在请求期间变了就丢掉这一页，否则会把旧查询的结果追加进新列表
      if (id !== requestId.current || next !== page.current + 1) return;
      page.current = next;
      setItems((prev) => [...prev, ...result.items]);
    });
  }, [filters, loading, total, entitlement]);

  return {
    filters,
    patch,
    items,
    total,
    stats,
    applied,
    loading,
    lock,
    lockReason,
    member,
    ended: items.length >= total,
    loadMore,
  };
}
