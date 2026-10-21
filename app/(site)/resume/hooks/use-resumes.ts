"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  duplicateResume as duplicateResumeRequest,
  fetchResumes,
  removeResume as removeResumeRequest,
} from "@/lib/services/resume";
import type { ResumeList, ResumeListItem } from "@/lib/types/resume";

export type ResumeSort = "updated" | "created" | "title";

export const RESUME_SORTS: { value: ResumeSort; label: string }[] = [
  { value: "updated", label: "最近更新" },
  { value: "created", label: "创建时间" },
  { value: "title", label: "标题" },
];

/**
 * 我的简历列表的唯一状态容器。搜索与排序在本地做——单个用户最多 20 份，
 * 为它再发一轮分页请求只会让输入框和结果对不上。
 */
export function useResumes() {
  const [list, setList] = useState<ResumeList | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [keyword, setKeyword] = useState("");
  const [sort, setSort] = useState<ResumeSort>("updated");

  const load = useCallback(async () => {
    try {
      const data = await fetchResumes();
      setList(data);
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "读取简历列表失败。");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void (async () => {
      await load();
    })();
  }, [load]);

  const resumes = useMemo(() => {
    const source = list?.resumes ?? [];
    const query = keyword.trim().toLowerCase();
    const filtered = query
      ? source.filter(
          (item) =>
            item.title.toLowerCase().includes(query)
            || (item.targetPositionLabel ?? "").toLowerCase().includes(query),
        )
      : source;
    return [...filtered].sort((left, right) => {
      if (sort === "title") return left.title.localeCompare(right.title, "zh-CN");
      if (sort === "created") {
        return new Date(right.createTime).getTime() - new Date(left.createTime).getTime();
      }
      return new Date(right.updateTime).getTime() - new Date(left.updateTime).getTime();
    });
  }, [list, keyword, sort]);

  const remove = useCallback(
    async (item: ResumeListItem) => {
      await removeResumeRequest(item.id);
      await load();
    },
    [load],
  );

  const duplicate = useCallback(
    async (item: ResumeListItem) => {
      await duplicateResumeRequest(item.id);
      await load();
    },
    [load],
  );

  return {
    quota: list?.quota ?? null,
    resumes,
    total: list?.resumes.length ?? 0,
    loading,
    error,
    keyword,
    setKeyword,
    sort,
    setSort,
    refresh: load,
    remove,
    duplicate,
  };
}
