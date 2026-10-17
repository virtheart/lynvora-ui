"use client";

import { Input, Select } from "antd";
import {
  STAGES,
  STEP_GROUPS,
  type ProgressEvent,
  type Stage,
} from "@/lib/types/progress";

export const DATE = /^\d{4}-\d{2}-\d{2}$/;

const STAGE_OPTIONS = STAGES.map(({ value, label }) => ({ value, label }));

// 一份通用子步骤列表，分组只是标题；allowClear 让「不分子步骤」成为默认状态
const STEP_OPTIONS = STEP_GROUPS.map((group) => ({
  label: group.title,
  options: group.steps.map((step) => ({ value: step, label: step })),
}));

export function eventValid(event: ProgressEvent): boolean {
  return DATE.test(event.at);
}

// 记录弹窗与编辑弹窗共用这一组字段，区别只在排版密度
export default function EventFields({
  value,
  onChange,
  compact = false,
}: {
  value: ProgressEvent;
  onChange: (next: ProgressEvent) => void;
  compact?: boolean;
}) {
  const set = (patch: Partial<ProgressEvent>) => onChange({ ...value, ...patch });
  const size = compact ? "small" : "middle";

  return (
    <div className={compact ? "flex items-center gap-2" : "grid grid-cols-2 gap-3"}>
      <div className={compact ? "w-28 shrink-0" : "min-w-0"}>
        <Select
          size={size}
          className="w-full"
          value={value.stage}
          options={STAGE_OPTIONS}
          onChange={(stage: Stage) => set({ stage })}
        />
      </div>

      <div className={compact ? "w-28 shrink-0" : "min-w-0"}>
        <Select
          size={size}
          className="w-full"
          allowClear
          showSearch
          placeholder="子步骤（可选）"
          value={value.step || undefined}
          options={STEP_OPTIONS}
          onChange={(step?: string) => set({ step: step ?? "" })}
        />
      </div>

      <div className={compact ? "w-28 shrink-0" : "min-w-0"}>
        <Input
          size={size}
          value={value.at}
          placeholder="2026-10-15"
          status={DATE.test(value.at) ? undefined : "error"}
          onChange={(e) => set({ at: e.target.value })}
        />
      </div>

      <div className={compact ? "min-w-0 flex-1" : "min-w-0"}>
        <Input
          size={size}
          value={value.note ?? ""}
          placeholder="备注（可选）"
          onChange={(e) => set({ note: e.target.value })}
        />
      </div>
    </div>
  );
}
