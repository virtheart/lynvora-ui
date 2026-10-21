"use client";

import { Input, Select } from "antd";
import type { ResumeData } from "@/lib/types/resume";
import FormField from "./form-field";

const JOB_STATUS = ["在职", "离职", "在校", "应届", "实习中"].map((value) => ({ value }));

/** 求职意向：目标岗位、城市、薪资、状态与毕业年份。 */
export default function IntentForm({
  data,
  disabled,
  onChange,
}: {
  data: ResumeData;
  disabled: boolean;
  onChange: (patch: Partial<ResumeData>) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <FormField label="目标岗位">
        <Input
          value={data.targetRole}
          maxLength={60}
          disabled={disabled}
          onChange={(event) => onChange({ targetRole: event.target.value })}
          placeholder="产品经理"
        />
      </FormField>
      <FormField label="目标城市">
        <Input
          value={data.targetCity}
          maxLength={60}
          disabled={disabled}
          onChange={(event) => onChange({ targetCity: event.target.value })}
          placeholder="杭州 / 上海"
        />
      </FormField>
      <FormField label="期望薪资">
        <Input
          value={data.expectedSalary}
          maxLength={40}
          disabled={disabled}
          onChange={(event) => onChange({ expectedSalary: event.target.value })}
          placeholder="20–30K"
        />
      </FormField>
      <FormField label="求职状态">
        <Select
          allowClear
          value={data.jobStatus || undefined}
          disabled={disabled}
          onChange={(value) => onChange({ jobStatus: value ?? "" })}
          options={JOB_STATUS}
          placeholder="选择当前状态"
          className="w-full"
        />
      </FormField>
      <FormField label="毕业年份">
        <Input
          value={data.graduationYear}
          maxLength={10}
          disabled={disabled}
          onChange={(event) => onChange({ graduationYear: event.target.value })}
          placeholder="2026"
        />
      </FormField>
    </div>
  );
}
