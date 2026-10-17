import { stageLabel, type Stage } from "@/lib/types/progress";

const TONE: Record<Stage, string> = {
  applied: "border-white/15 bg-white/[0.06] text-zinc-300",
  assessment: "border-sky-400/30 bg-sky-400/10 text-sky-200",
  interview: "border-violet-400/30 bg-violet-400/10 text-violet-200",
  intent: "border-amber-400/30 bg-amber-400/10 text-amber-200",
  offer: "border-emerald-400/30 bg-emerald-400/10 text-emerald-200",
  closed: "border-rose-400/25 bg-rose-400/10 text-rose-200",
};

export const STAGE_DOT: Record<Stage, string> = {
  applied: "border-zinc-500",
  assessment: "border-sky-400",
  interview: "border-violet-400",
  intent: "border-amber-400",
  offer: "border-emerald-400",
  closed: "border-rose-400",
};

// 两级信息：阶段一定有，子步骤只有流程真的分轮次的公司才有
export default function StageBadge({
  stage,
  step,
}: {
  stage: Stage;
  step?: string;
}) {
  return (
    <span
      className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] whitespace-nowrap ${TONE[stage]}`}
    >
      {stageLabel(stage)}
      {step && <span className="ml-1 opacity-70">· {step}</span>}
    </span>
  );
}
