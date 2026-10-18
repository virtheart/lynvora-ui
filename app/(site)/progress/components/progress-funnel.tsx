import { Fragment } from "react";
import Panel from "@/components/panel";
import type { FunnelStep } from "@/lib/types/progress";

function Cell({
  label,
  value,
  share,
  tone = "text-white",
}: {
  label: string;
  value: number;
  share: number | null;
  tone?: string;
}) {
  return (
    <div className="px-1 text-center">
      <p className="text-[11px] whitespace-nowrap text-zinc-500">{label}</p>
      <p className={`mt-1 text-xl leading-6 font-semibold tabular-nums ${tone}`}>
        {value}
      </p>
      {/* 首段没有底数可比，占位保住一行高度，几格才齐平 */}
      <p
        className={`mt-0.5 text-[10px] tabular-nums whitespace-nowrap text-zinc-500 ${
          share === null ? "invisible" : ""
        }`}
      >
        {share === null ? "—" : `占投递 ${Math.round(share * 100)}%`}
      </p>
    </div>
  );
}

// 漏斗坐在页头右侧那块面板里。占比统一用「到达过投递」做底数：
// 公司流程长短不一，段间转化率会算出大于 100%，同一个底数才不会自相矛盾
export default function ProgressFunnel({
  steps,
  closed,
}: {
  steps: FunnelStep[];
  closed: number;
}) {
  return (
    <Panel className="relative px-5 py-3">
      <span
        aria-hidden
        className="absolute top-3 left-3 h-1.5 w-1.5 rounded-full bg-accent"
      />
      <div className="grid grid-cols-3 gap-x-2 gap-y-3 sm:flex sm:items-center sm:gap-3">
        {steps.map((step, index) => (
          <Fragment key={step.stage}>
            {index > 0 && (
              <span aria-hidden className="hidden h-9 w-px shrink-0 bg-white/10 sm:block" />
            )}
            <Cell
              label={step.label}
              value={step.count}
              share={index === 0 ? null : step.share}
            />
          </Fragment>
        ))}
        <span aria-hidden className="hidden h-9 w-px shrink-0 bg-white/10 sm:block" />
        <Cell label="终止" value={closed} share={null} tone="text-rose-200" />
      </div>
    </Panel>
  );
}
