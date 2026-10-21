"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { fetchDict } from "@/lib/services/dict";
import { fetchResumeTemplates } from "@/lib/services/resume";
import type { DictNode } from "@/lib/types/dict";
import {
  RESUME_TEMPLATE_CATEGORY,
  type ResumeTemplateCard,
} from "@/lib/types/resume";

export type TierFilter = "all" | "free" | "member";

/** 模板库的读取与本地筛选。模板总量由后台控制，一次拿全再筛即可。 */
export function useResumeLibrary() {
  const [templates, setTemplates] = useState<ResumeTemplateCard[]>([]);
  const [categories, setCategories] = useState<DictNode[]>([]);
  const [category, setCategory] = useState<string | undefined>();
  const [tier, setTier] = useState<TierFilter>("all");
  const [recommendedOnly, setRecommendedOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const [list, dict] = await Promise.all([
        fetchResumeTemplates(),
        fetchDict(RESUME_TEMPLATE_CATEGORY),
      ]);
      setTemplates(list);
      setCategories(dict);
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "读取模板库失败。");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void (async () => {
      await load();
    })();
  }, [load]);

  const visible = useMemo(
    () =>
      templates.filter((item) => {
        if (category && item.categoryCode !== category) return false;
        if (tier !== "all" && item.tier !== tier) return false;
        if (recommendedOnly && !item.recommended) return false;
        return true;
      }),
    [templates, category, tier, recommendedOnly],
  );

  return {
    templates,
    visible,
    categories,
    category,
    setCategory,
    tier,
    setTier,
    recommendedOnly,
    setRecommendedOnly,
    loading,
    error,
  };
}
