"use client";

import { Input } from "antd";
import type { ResumeData } from "@/lib/types/resume";
import FormField from "./form-field";

/** 个人简介：纯文本，建议 3–5 行；换行在纸面上保留。 */
export default function SummaryForm({
  data,
  disabled,
  onChange,
}: {
  data: ResumeData;
  disabled: boolean;
  onChange: (patch: Partial<ResumeData>) => void;
}) {
  return (
    <FormField label="简介内容" hint="写清楚年限、方向、最拿得出手的成果；3–5 行最合适。">
      <Input.TextArea
        value={data.summary}
        disabled={disabled}
        onChange={(event) => onChange({ summary: event.target.value })}
        autoSize={{ minRows: 4, maxRows: 10 }}
        maxLength={1200}
        showCount
        placeholder="5 年 B 端产品经验，主导过两条从 0 到 1 的业务线……"
      />
    </FormField>
  );
}
