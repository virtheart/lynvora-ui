"use client";

import type { ReactNode } from "react";
import { Button } from "antd";
import { EyeOff, Plus } from "lucide-react";

/** 编辑器里的章节卡：一个章节一块，标题固定可定位，隐藏态只做提示不删内容。 */
export default function SectionCard({
  sectionKey,
  title,
  hint,
  hidden,
  addLabel,
  onAdd,
  disabled,
  children,
}: {
  sectionKey: string;
  title: string;
  hint?: string;
  hidden: boolean;
  addLabel?: string;
  onAdd?: () => void;
  disabled: boolean;
  children: ReactNode;
}) {
  return (
    <section
      id={`resume-section-${sectionKey}`}
      className={`scroll-mt-24 rounded-xl border p-4 transition-colors ${
        hidden ? "border-white/5 bg-white/[0.015] opacity-60" : "border-white/10 bg-white/[0.03]"
      }`}
    >
      <div className="flex flex-wrap items-start gap-2">
        <div className="min-w-0 flex-1">
          <h2 className="flex items-center gap-1.5 text-sm font-medium text-white">
            {title}
            {hidden && (
              <span className="inline-flex items-center gap-1 rounded bg-white/[0.06] px-1.5 py-0.5 text-[10px] font-normal text-zinc-500">
                <EyeOff size={10} />
                已隐藏
              </span>
            )}
          </h2>
          {hint && <p className="mt-0.5 text-[10.5px] leading-4 text-zinc-600">{hint}</p>}
        </div>
        {onAdd && addLabel && (
          <Button size="small" icon={<Plus size={13} />} disabled={disabled} onClick={onAdd}>
            {addLabel}
          </Button>
        )}
      </div>
      <div className="mt-3 flex flex-col gap-3">{children}</div>
    </section>
  );
}
