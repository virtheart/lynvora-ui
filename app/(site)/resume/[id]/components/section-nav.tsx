"use client";

import { Switch } from "antd";
import { ChevronDown, ChevronUp } from "lucide-react";
import { RESUME_SECTION_LABELS, type ResumePresentation, type ResumeSectionKey } from "@/lib/types/resume";

/** 左侧章节导航：定位、显示/隐藏与排序。隐藏只影响纸面，不删内容。 */
export default function SectionNav({
  presentation,
  disabled,
  onToggle,
  onMove,
}: {
  presentation: ResumePresentation;
  disabled: boolean;
  onToggle: (key: ResumeSectionKey) => void;
  onMove: (index: number, direction: -1 | 1) => void;
}) {
  return (
    <nav aria-label="简历章节" className="flex flex-col gap-2">
      <p className="text-[10px] font-medium tracking-[0.18em] text-zinc-600 uppercase">章节</p>
      <ul className="flex flex-col gap-0.5">
        {presentation.sections.map((section, index) => (
          <li key={section.key} className="group flex items-center gap-1 rounded-md px-1 hover:bg-white/[0.04]">
            <button
              type="button"
              onClick={() =>
                document
                  .getElementById(`resume-section-${section.key}`)
                  ?.scrollIntoView({ behavior: "smooth", block: "start" })
              }
              className={`min-w-0 flex-1 truncate py-1.5 text-left text-xs transition-colors ${
                section.visible ? "text-zinc-300 hover:text-white" : "text-zinc-600 line-through"
              }`}
            >
              {RESUME_SECTION_LABELS[section.key]}
            </button>
            <div className="flex items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
              <button
                type="button"
                aria-label="上移章节"
                disabled={disabled || index === 0}
                onClick={() => onMove(index, -1)}
                className="rounded p-0.5 text-zinc-600 hover:text-zinc-200 disabled:opacity-30"
              >
                <ChevronUp size={12} />
              </button>
              <button
                type="button"
                aria-label="下移章节"
                disabled={disabled || index === presentation.sections.length - 1}
                onClick={() => onMove(index, 1)}
                className="rounded p-0.5 text-zinc-600 hover:text-zinc-200 disabled:opacity-30"
              >
                <ChevronDown size={12} />
              </button>
            </div>
            <Switch
              size="small"
              checked={section.visible}
              disabled={disabled}
              onChange={() => onToggle(section.key)}
              aria-label={`显示${RESUME_SECTION_LABELS[section.key]}`}
            />
          </li>
        ))}
      </ul>
    </nav>
  );
}
