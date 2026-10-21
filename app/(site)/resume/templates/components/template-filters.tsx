"use client";

import { Switch } from "antd";
import Chip from "../../../components/chip";
import type { DictNode } from "@/lib/types/dict";
import type { TierFilter } from "../hooks/use-resume-library";

/** 模板库筛选：分类、免费/会员、推荐。全部是本地筛选，切换不打断浏览。 */
export default function TemplateFilters({
  categories,
  category,
  onCategory,
  tier,
  onTier,
  recommendedOnly,
  onRecommendedOnly,
  total,
}: {
  categories: DictNode[];
  category: string | undefined;
  onCategory: (value: string | undefined) => void;
  tier: TierFilter;
  onTier: (value: TierFilter) => void;
  recommendedOnly: boolean;
  onRecommendedOnly: (value: boolean) => void;
  total: number;
}) {
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex flex-wrap items-center gap-1.5">
        <Chip active={!category} label="全部" onClick={() => onCategory(undefined)} />
        {categories.map((node) => (
          <Chip
            key={node.code}
            active={category === node.code}
            label={node.name}
            onClick={() => onCategory(category === node.code ? undefined : node.code)}
          />
        ))}
        <span className="ml-auto text-[11px] text-zinc-500">{total} 套模板</span>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1.5">
          <Chip active={tier === "all"} label="全部模板" onClick={() => onTier("all")} />
          <Chip active={tier === "free"} label="免费" onClick={() => onTier("free")} />
          <Chip active={tier === "member"} label="会员" onClick={() => onTier("member")} />
        </div>
        <label className="flex items-center gap-2 text-[11px] text-zinc-500">
          <Switch
            size="small"
            checked={recommendedOnly}
            onChange={onRecommendedOnly}
          />
          只看推荐
        </label>
      </div>
    </div>
  );
}
