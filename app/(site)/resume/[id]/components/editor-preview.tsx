"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Segmented } from "antd";
import ResumePaper, { FitPaperFrame, ScaledResumePaper } from "@/components/resume/resume-paper";
import type {
  ResumeData,
  ResumePresentation,
  ResumeTemplateSnapshot,
} from "@/lib/types/resume";

const ZOOMS = [0.5, 0.75, 1] as const;

/** 与 resume-paper 里 210mm → px 的换算保持一致：用它判断哪一档塞得进当前栏宽 */
const PAPER_WIDTH_PX = (210 * 96) / 25.4;

/** 服务端渲染时没有布局可量，退回 useEffect；客户端用 layout 版，赶在首帧绘制前定好档位 */
const useIsomorphicLayoutEffect =
  typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * 右侧实时纸面：缩放只改变显示，不改变 A4 排版本身。
 * fit 用于窄屏内嵌预览，按容器宽度整页缩放，不出现横向滚动。
 */
export default function EditorPreview({
  data,
  presentation,
  snapshot,
  photoUrl,
  fit = false,
}: {
  data: ResumeData;
  presentation: ResumePresentation;
  snapshot: ResumeTemplateSnapshot;
  photoUrl: string | null;
  fit?: boolean;
}) {
  const [zoom, setZoom] = useState<number>(ZOOMS[0]);
  // 手动选过档位就不再跟着栏宽自动改，否则一拉窗口就把人的选择吃掉
  const [pinned, setPinned] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  // 默认档位按栏宽挑「放得下的最大一档」：窄栏从 50% 起步不横滚，
  // 宽栏直接给 75%，省得每次进来都手动放大。
  // 用 layout effect 是为了赶在首帧绘制前量完，否则宽屏上会先闪一帧小纸面。
  useIsomorphicLayoutEffect(() => {
    if (fit || pinned) return;
    const box = boxRef.current;
    if (!box) return;

    const sync = () => {
      const usable = box.clientWidth;
      const best = [...ZOOMS].reverse().find((value) => PAPER_WIDTH_PX * value <= usable);
      setZoom(best ?? ZOOMS[0]);
    };

    sync();
    // 首帧量到的是没算滚动条之前的宽度，下一帧再校准一次
    const raf = requestAnimationFrame(sync);
    const observer = new ResizeObserver(sync);
    observer.observe(box);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
    };
  }, [fit, pinned]);

  return (
    <div className="rounded-xl hairline bg-zinc-900/40 p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-[10px] font-medium tracking-[0.18em] text-zinc-600 uppercase">A4 预览</span>
        {!fit && (
          <Segmented
            size="small"
            value={zoom}
            onChange={(value) => {
              setPinned(true);
              setZoom(value as number);
            }}
            options={ZOOMS.map((value) => ({ label: `${value * 100}%`, value }))}
          />
        )}
      </div>
      <div ref={boxRef} className="max-h-[calc(100dvh-220px)] overflow-auto">
        {fit ? (
          <FitPaperFrame boxClassName="rounded-sm shadow-[0_12px_40px_rgba(0,0,0,0.45)]">
            <ResumePaper
              data={data}
              presentation={presentation}
              snapshot={snapshot}
              photoUrl={photoUrl}
            />
          </FitPaperFrame>
        ) : (
          <div className="mx-auto w-fit rounded-sm shadow-[0_12px_40px_rgba(0,0,0,0.45)]">
            <ScaledResumePaper
              scale={zoom}
              data={data}
              presentation={presentation}
              snapshot={snapshot}
              photoUrl={photoUrl}
            />
          </div>
        )}
      </div>
    </div>
  );
}
