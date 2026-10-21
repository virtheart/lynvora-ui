"use client";

import { Input } from "antd";
import type { ResumeAward } from "@/lib/types/resume";
import EntryActions from "./entry-actions";
import FormField from "./form-field";

type DatedRow = Pick<ResumeAward, "name" | "date" | "detail">;

/** 荣誉奖项与证书共用同一条目形状：名称、时间、说明。 */
export default function DatedEntryForm({
  rows,
  disabled,
  nameLabel,
  placeholder,
  onChange,
  onMove,
  onRemove,
}: {
  rows: DatedRow[];
  disabled: boolean;
  nameLabel: string;
  placeholder: string;
  onChange: (index: number, patch: Partial<DatedRow>) => void;
  onMove: (index: number, direction: -1 | 1) => void;
  onRemove: (index: number) => void;
}) {
  return (
    <>
      {rows.length === 0 && <p className="text-[11px] text-zinc-600">还没有条目，点右上角添加。</p>}
      {rows.map((row, index) => (
        <div key={index} className="rounded-lg border border-white/[0.07] bg-black/10 p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[11px] text-zinc-500">条目 {index + 1}</span>
            <EntryActions
              index={index}
              total={rows.length}
              disabled={disabled}
              label="条目"
              onMove={(direction) => onMove(index, direction)}
              onRemove={() => onRemove(index)}
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <FormField label={nameLabel} className="sm:col-span-2">
              <Input
                value={row.name}
                disabled={disabled}
                maxLength={80}
                onChange={(event) => onChange(index, { name: event.target.value })}
                placeholder={placeholder}
              />
            </FormField>
            <FormField label="时间">
              <Input
                value={row.date}
                disabled={disabled}
                maxLength={10}
                onChange={(event) => onChange(index, { date: event.target.value })}
                placeholder="2024-06"
              />
            </FormField>
            <FormField label="说明" className="sm:col-span-3">
              <Input
                value={row.detail}
                disabled={disabled}
                maxLength={200}
                onChange={(event) => onChange(index, { detail: event.target.value })}
                placeholder="颁发机构、等级或补充说明（可选）"
              />
            </FormField>
          </div>
        </div>
      ))}
    </>
  );
}
