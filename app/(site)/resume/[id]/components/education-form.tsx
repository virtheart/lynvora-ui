"use client";

import { Input } from "antd";
import type { ResumeEducation } from "@/lib/types/resume";
import EntryActions from "./entry-actions";
import FormField from "./form-field";

/** 教育经历：条目可增删、可上下移动；空条目在保存时由服务端丢弃。 */
export default function EducationForm({
  rows,
  disabled,
  onChange,
  onMove,
  onRemove,
}: {
  rows: ResumeEducation[];
  disabled: boolean;
  onChange: (index: number, patch: Partial<ResumeEducation>) => void;
  onMove: (index: number, direction: -1 | 1) => void;
  onRemove: (index: number) => void;
}) {
  return (
    <>
      {rows.length === 0 && <p className="text-[11px] text-zinc-600">还没有教育经历，点右上角添加。</p>}
      {rows.map((row, index) => (
        <div key={index} className="rounded-lg border border-white/[0.07] bg-black/10 p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[11px] text-zinc-500">教育经历 {index + 1}</span>
            <EntryActions
              index={index}
              total={rows.length}
              disabled={disabled}
              label="教育经历"
              onMove={(direction) => onMove(index, direction)}
              onRemove={() => onRemove(index)}
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField label="学校">
              <Input
                value={row.school}
                disabled={disabled}
                maxLength={80}
                onChange={(event) => onChange(index, { school: event.target.value })}
                placeholder="浙江大学"
              />
            </FormField>
            <FormField label="专业">
              <Input
                value={row.major}
                disabled={disabled}
                maxLength={80}
                onChange={(event) => onChange(index, { major: event.target.value })}
                placeholder="信息管理与信息系统"
              />
            </FormField>
            <FormField label="学历">
              <Input
                value={row.degree}
                disabled={disabled}
                maxLength={20}
                onChange={(event) => onChange(index, { degree: event.target.value })}
                placeholder="本科"
              />
            </FormField>
            <FormField label="GPA">
              <Input
                value={row.gpa}
                disabled={disabled}
                maxLength={20}
                onChange={(event) => onChange(index, { gpa: event.target.value })}
                placeholder="3.8 / 4.0"
              />
            </FormField>
            <FormField label="开始时间">
              <Input
                value={row.start}
                disabled={disabled}
                maxLength={10}
                onChange={(event) => onChange(index, { start: event.target.value })}
                placeholder="2018-09"
              />
            </FormField>
            <FormField label="结束时间">
              <Input
                value={row.end}
                disabled={disabled}
                maxLength={10}
                onChange={(event) => onChange(index, { end: event.target.value })}
                placeholder="2022-06"
              />
            </FormField>
            <FormField label="补充说明" className="sm:col-span-2">
              <Input.TextArea
                value={row.detail}
                disabled={disabled}
                onChange={(event) => onChange(index, { detail: event.target.value })}
                autoSize={{ minRows: 2, maxRows: 5 }}
                maxLength={300}
                placeholder="主修课程、排名、校园经历等"
              />
            </FormField>
          </div>
        </div>
      ))}
    </>
  );
}
