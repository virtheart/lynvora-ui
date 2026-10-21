"use client";

import type { ReactNode } from "react";

/** 表单字段的统一外框：标签、必填提示与说明都走这一层，避免每个输入各写一遍间距。 */
export default function FormField({
  label,
  hint,
  className = "",
  children,
}: {
  label: string;
  hint?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <label className={`flex min-w-0 flex-col gap-1 ${className}`}>
      <span className="text-[11px] text-zinc-400">{label}</span>
      {children}
      {hint && <span className="text-[10.5px] leading-4 text-zinc-600">{hint}</span>}
    </label>
  );
}
