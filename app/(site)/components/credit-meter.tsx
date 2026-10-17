import type { CSSProperties } from "react";
import { remaining, usedPercent, type Quota } from "@/lib/types/entitlements";

export default function CreditMeter({
  label,
  quota,
}: {
  label: string;
  quota: Quota;
}) {
  const percent = usedPercent(quota);
  const fmt = (n: number) => n.toLocaleString("en-US");

  return (
    <div>
      <p className="text-xs font-medium text-zinc-300">{label}</p>

      <div className="credit-meter mt-2" aria-hidden>
        <span className="credit-meter-track" />
        <span
          className="credit-meter-fill"
          style={{ "--credit-fill": `${percent}%` } as CSSProperties}
        />
      </div>

      <div className="mt-1.5 flex items-baseline justify-between gap-3 text-xs">
        <p className="tabular-nums text-white">
          {fmt(quota.used)} / {fmt(quota.total)}
          <span className="ml-1 text-zinc-500">（已使用 {percent}%）</span>
        </p>
        <p className="shrink-0 text-zinc-500">
          剩余
          <span className="ml-1 font-medium tabular-nums text-white">
            {fmt(remaining(quota))}
          </span>
        </p>
      </div>
    </div>
  );
}
