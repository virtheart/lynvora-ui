"use client";

import { Input, Select } from "antd";
import type { ResumeExperience } from "@/lib/types/resume";
import EntryActions from "./entry-actions";
import FormField from "./form-field";
import HighlightEditor from "./highlight-editor";

const TYPES = ["全职", "实习", "兼职", "校园"].map((value) => ({ value }));

/** 工作/实习经历：单位、岗位、类型、城市、起止与要点。 */
export default function ExperienceForm({
  rows,
  disabled,
  onChange,
  onMove,
  onRemove,
}: {
  rows: ResumeExperience[];
  disabled: boolean;
  onChange: (index: number, patch: Partial<ResumeExperience>) => void;
  onMove: (index: number, direction: -1 | 1) => void;
  onRemove: (index: number) => void;
}) {
  return (
    <>
      {rows.length === 0 && <p className="text-[11px] text-zinc-600">还没有工作或实习经历，点右上角添加。</p>}
      {rows.map((row, index) => (
        <div key={index} className="rounded-lg border border-white/[0.07] bg-black/10 p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[11px] text-zinc-500">经历 {index + 1}</span>
            <EntryActions
              index={index}
              total={rows.length}
              disabled={disabled}
              label="经历"
              onMove={(direction) => onMove(index, direction)}
              onRemove={() => onRemove(index)}
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField label="单位">
              <Input
                value={row.company}
                disabled={disabled}
                maxLength={80}
                onChange={(event) => onChange(index, { company: event.target.value })}
                placeholder="公司名称"
              />
            </FormField>
            <FormField label="岗位">
              <Input
                value={row.role}
                disabled={disabled}
                maxLength={60}
                onChange={(event) => onChange(index, { role: event.target.value })}
                placeholder="产品经理"
              />
            </FormField>
            <FormField label="类型">
              <Select
                allowClear
                value={row.type || undefined}
                disabled={disabled}
                onChange={(value) => onChange(index, { type: value ?? "" })}
                options={TYPES}
                placeholder="全职 / 实习"
                className="w-full"
              />
            </FormField>
            <FormField label="城市">
              <Input
                value={row.city}
                disabled={disabled}
                maxLength={40}
                onChange={(event) => onChange(index, { city: event.target.value })}
                placeholder="杭州"
              />
            </FormField>
            <FormField label="开始时间">
              <Input
                value={row.start}
                disabled={disabled}
                maxLength={10}
                onChange={(event) => onChange(index, { start: event.target.value })}
                placeholder="2022-07"
              />
            </FormField>
            <FormField label="结束时间">
              <Input
                value={row.end}
                disabled={disabled}
                maxLength={10}
                onChange={(event) => onChange(index, { end: event.target.value })}
                placeholder="至今"
              />
            </FormField>
          </div>
          <div className="mt-3">
            <HighlightEditor
              items={row.highlights}
              disabled={disabled}
              onChange={(highlights) => onChange(index, { highlights })}
            />
          </div>
        </div>
      ))}
    </>
  );
}
