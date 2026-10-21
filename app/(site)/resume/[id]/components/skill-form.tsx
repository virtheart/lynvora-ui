"use client";

import { Input, Select } from "antd";
import type { ResumeSkill } from "@/lib/types/resume";
import EntryActions from "./entry-actions";
import FormField from "./form-field";

const LEVELS = ["了解", "熟悉", "熟练", "精通"].map((value) => ({ value }));

/** 专业技能：名称 + 熟练度；纸面上渲染成标签。 */
export default function SkillForm({
  rows,
  disabled,
  onChange,
  onMove,
  onRemove,
}: {
  rows: ResumeSkill[];
  disabled: boolean;
  onChange: (index: number, patch: Partial<ResumeSkill>) => void;
  onMove: (index: number, direction: -1 | 1) => void;
  onRemove: (index: number) => void;
}) {
  return (
    <>
      {rows.length === 0 && <p className="text-[11px] text-zinc-600">还没有技能，点右上角添加。</p>}
      {rows.map((row, index) => (
        <div key={index} className="flex items-end gap-2 rounded-lg border border-white/[0.07] bg-black/10 p-3">
          <FormField label="技能" className="flex-1">
            <Input
              value={row.name}
              disabled={disabled}
              maxLength={40}
              onChange={(event) => onChange(index, { name: event.target.value })}
              placeholder="SQL"
            />
          </FormField>
          <FormField label="熟练度" className="w-32">
            <Select
              allowClear
              value={row.level || undefined}
              disabled={disabled}
              onChange={(value) => onChange(index, { level: value ?? "" })}
              options={LEVELS}
              placeholder="选择"
              className="w-full"
            />
          </FormField>
          <EntryActions
            index={index}
            total={rows.length}
            disabled={disabled}
            label="技能"
            onMove={(direction) => onMove(index, direction)}
            onRemove={() => onRemove(index)}
          />
        </div>
      ))}
    </>
  );
}
