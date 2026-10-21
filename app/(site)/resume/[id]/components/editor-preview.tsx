"use client";

import { useState } from "react";
import { Segmented } from "antd";
import { ScaledResumePaper } from "@/components/resume/resume-paper";
import type {
  ResumeData,
  ResumePresentation,
  ResumeTemplateSnapshot,
} from "@/lib/types/resume";

const ZOOMS = [0.5, 0.75, 1] as const;

/** 右侧实时纸面：缩放只改变显示，不改变 A4 排版本身。 */
export default function EditorPreview({
  data,
  presentation,
  snapshot,
  photoUrl,
}: {
  data: ResumeData;
  presentation: ResumePresentation;
  snapshot: ResumeTemplateSnapshot;
  photoUrl: string | null;
}) {
  const [zoom, setZoom] = useState<number>(0.75);

  return (
    <div className="rounded-xl border border-white/10 bg-zinc-900/40 p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-[10px] font-medium tracking-[0.18em] text-zinc-600 uppercase">A4 预览</span>
        <Segmented
          size="small"
          value={zoom}
          onChange={(value) => setZoom(value as number)}
          options={ZOOMS.map((value) => ({ label: `${value * 100}%`, value }))}
        />
      </div>
      <div className="max-h-[calc(100dvh-220px)] overflow-auto">
        <div className="mx-auto w-fit rounded-sm shadow-[0_12px_40px_rgba(0,0,0,0.45)]">
          <ScaledResumePaper
            scale={zoom}
            data={data}
            presentation={presentation}
            snapshot={snapshot}
            photoUrl={photoUrl}
          />
        </div>
      </div>
    </div>
  );
}
