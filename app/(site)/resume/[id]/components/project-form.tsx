"use client";

import { Input } from "antd";
import type { ResumeProject } from "@/lib/types/resume";
import EntryActions from "./entry-actions";
import FormField from "./form-field";
import HighlightEditor from "./highlight-editor";

/** 项目经历：项目名、角色、起止与要点。 */
export default function ProjectForm({
  rows,
  disabled,
  onChange,
  onMove,
  onRemove,
}: {
  rows: ResumeProject[];
  disabled: boolean;
  onChange: (index: number, patch: Partial<ResumeProject>) => void;
  onMove: (index: number, direction: -1 | 1) => void;
  onRemove: (index: number) => void;
}) {
  return (
    <>
      {rows.length === 0 && <p className="text-[11px] text-zinc-600">还没有项目经历，点右上角添加。</p>}
      {rows.map((row, index) => (
        <div key={index} className="rounded-lg border border-white/[0.07] bg-black/10 p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[11px] text-zinc-500">项目 {index + 1}</span>
            <EntryActions
              index={index}
              total={rows.length}
              disabled={disabled}
              label="项目"
              onMove={(direction) => onMove(index, direction)}
              onRemove={() => onRemove(index)}
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField label="项目名称">
              <Input
                value={row.name}
                disabled={disabled}
                maxLength={80}
                onChange={(event) => onChange(index, { name: event.target.value })}
                placeholder="企业协同平台重构"
              />
            </FormField>
            <FormField label="担任角色">
              <Input
                value={row.role}
                disabled={disabled}
                maxLength={60}
                onChange={(event) => onChange(index, { role: event.target.value })}
                placeholder="产品负责人"
              />
            </FormField>
            <FormField label="开始时间">
              <Input
                value={row.start}
                disabled={disabled}
                maxLength={10}
                onChange={(event) => onChange(index, { start: event.target.value })}
                placeholder="2023-03"
              />
            </FormField>
            <FormField label="结束时间">
              <Input
                value={row.end}
                disabled={disabled}
                maxLength={10}
                onChange={(event) => onChange(index, { end: event.target.value })}
                placeholder="2023-09"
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
