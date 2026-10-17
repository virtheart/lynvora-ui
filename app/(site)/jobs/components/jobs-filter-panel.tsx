import { Select } from "antd";
import { ChevronDown } from "lucide-react";
import { useState } from "react";
import {
  AUDIENCES,
  BATCHES,
  CITIES,
  EDUCATION_FLOORS,
  INDUSTRIES,
  MAJORS,
  OWNERSHIP_OPTIONS,
  PROGRESSES,
  WORK_TYPES,
  type JobFilters,
} from "@/lib/types/jobs";
import FilterChipGroup from "./filter-chip-group";
import Panel from "@/components/panel";

function DimensionSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string[];
  options: { value: string; label: string }[];
  onChange: (next: string[]) => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-xs text-zinc-500">{label}</span>
      <Select
        className="w-44"
        size="small"
        mode="multiple"
        variant="filled"
        allowClear
        placeholder="不限"
        value={value}
        options={options}
        onChange={onChange}
      />
    </div>
  );
}

// 首屏只留高频维度：行业、城市、批次、面向、学历。剩下的收进「更多筛选」，
// 但收起来不等于不存在——折叠区里有生效条件时，按钮上必须报数字，否则用户会以为筛选没生效。
export default function JobsFilterPanel({
  filters,
  onPatch,
}: {
  filters: JobFilters;
  onPatch: (next: Partial<JobFilters>) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const hiddenActive =
    filters.ownership.length +
    filters.workType.length +
    filters.major.length +
    filters.progress.length;

  return (
    <Panel className="flex flex-col gap-3 p-4">
      <FilterChipGroup
        label="行业"
        options={INDUSTRIES}
        value={filters.industry}
        onChange={(industry) => onPatch({ industry })}
      />
      <FilterChipGroup
        label="城市"
        options={CITIES}
        value={filters.city}
        onChange={(city) => onPatch({ city })}
      />
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-1">
        <DimensionSelect
          label="批次"
          value={filters.batch}
          options={BATCHES.map((value) => ({ value, label: value }))}
          onChange={(batch) => onPatch({ batch })}
        />
        <DimensionSelect
          label="面向"
          value={filters.audience}
          options={AUDIENCES.map((value) => ({ value, label: value }))}
          onChange={(audience) => onPatch({ audience })}
        />
        <DimensionSelect
          label="学历可报"
          value={filters.education}
          options={EDUCATION_FLOORS.map((value) => ({ value, label: value }))}
          onChange={(education) => onPatch({ education })}
        />
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded((value) => !value)}
          className="flex items-center gap-1 text-xs text-zinc-500 transition-colors hover:text-white"
        >
          更多筛选
          {hiddenActive > 0 && (
            <span className="rounded-full bg-accent/20 px-1.5 text-[10px] text-[#8fbaff]">
              {hiddenActive}
            </span>
          )}
          <ChevronDown
            size={12}
            className={`transition-transform ${expanded ? "rotate-180" : ""}`}
          />
        </button>
      </div>

      {expanded && (
        <div className="flex flex-col gap-3 border-t border-white/[0.06] pt-3">
          <FilterChipGroup
            label="性质"
            options={OWNERSHIP_OPTIONS}
            value={filters.ownership}
            onChange={(ownership) => onPatch({ ownership })}
          />
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <DimensionSelect
              label="类型"
              value={filters.workType}
              options={WORK_TYPES.map((value) => ({ value, label: value }))}
              onChange={(workType) => onPatch({ workType })}
            />
            <DimensionSelect
              label="专业"
              value={filters.major}
              options={MAJORS.map((value) => ({ value, label: value }))}
              onChange={(major) => onPatch({ major })}
            />
            <DimensionSelect
              label="进度"
              value={filters.progress}
              options={PROGRESSES}
              onChange={(progress) => onPatch({ progress })}
            />
          </div>
        </div>
      )}
    </Panel>
  );
}
