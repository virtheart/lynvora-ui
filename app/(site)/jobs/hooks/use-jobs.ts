"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  DEFAULT_FILTERS,
  type Job,
  type JobFilters,
  type JobLock,
  type JobStats,
} from "@/lib/types/jobs";
import { fetchJobs } from "@/lib/services/jobs";
import { useAppliedJobIds } from "./use-applied-jobs";
import { useJobEntitlement } from "./use-job-entitlement";

/**
 * 岗位库的查询状态。
 *
 * <p>每次筛选变化都从头查第一页；翻页追加。两条路径都用同一个 requestId 丢弃过期响应——
 * 条件改得快时，先发的请求可能后到，不丢就会把旧结果盖在新列表上。
 *
 * <p>可见条数由服务端决定：非会员最多拿到最新 20 条，剩下的条数在 locked 里，
 * 界面据此给升级提示，而不是以为"翻完了"。
 */
export function useJobs() {
  const [filters, setFilters] = useState<JobFilters>(DEFAULT_FILTERS);
  const [items, setItems] = useState<Job[]>([]);
  const [total, setTotal] = useState(0);
  const [available, setAvailable] = useState(0);
  const [locked, setLocked] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const appliedIds = useAppliedJobIds();
  const applied = useMemo(() => appliedIds.size, [appliedIds]);
  const { ready, entitlement, lockReason, member } = useJobEntitlement();

  const page = useRef(1);
  const requestId = useRef(0);
  const fetchingMore = useRef(false);

  useEffect(() => {
    // 登录态没读出来之前不查：否则会员会先闪一帧「只有 20 条」的匿名视图
    if (!ready) return;
    const id = (requestId.current += 1);
    void (async () => {
      setLoading(true);
      try {
        const result = await fetchJobs(filters, 1);
        if (id !== requestId.current) return;
        page.current = 1;
        setItems(result.items);
        setTotal(result.total);
        setAvailable(result.available);
        setLocked(result.locked);
        setError("");
      } catch (cause: unknown) {
        if (id !== requestId.current) return;
        setItems([]);
        setTotal(0);
        setAvailable(0);
        setLocked(0);
        setError(cause instanceof Error ? cause.message : "岗位加载失败");
      } finally {
        if (id === requestId.current) setLoading(false);
      }
    })();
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
    if (loading || fetchingMore.current || items.length >= total) return;
    const id = requestId.current;
    const next = page.current + 1;
    fetchingMore.current = true;

    fetchJobs(filters, next)
      .then((result) => {
        // 筛选条件在请求期间变了就丢掉这一页，否则会把旧查询的结果追加进新列表
        if (id !== requestId.current) return;
        page.current = next;
        setItems((prev) => [...prev, ...result.items]);
        setTotal(result.total);
        setAvailable(result.available);
        setLocked(result.locked);
      })
      .catch(() => {
        // 追加失败不打断已看到的内容，用户继续滚动会自然重试
      })
      .finally(() => {
        fetchingMore.current = false;
      });
  }, [filters, loading, items.length, total]);

  const stats: JobStats = { available, total };
  const lock: JobLock | undefined =
    locked > 0 ? { reason: lockReason, hidden: locked } : undefined;

  return {
    filters,
    patch,
    items,
    total,
    stats,
    applied,
    loading,
    error,
    lock,
    lockReason,
    member,
    ended: items.length >= total,
    loadMore,
  };
}
