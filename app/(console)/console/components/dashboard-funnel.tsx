/**
 * 转化漏斗。每一段的人数与"相对上一段"的转化率并排——
 * 只看宽度会误判：5 段都画成同一个宽度基准时，视觉上的落差远比真实转化率夸张。
 *
 * <p>宽度以第一段为 100%，所以第 5 段再短也能看出还剩多少人；
 * 右列给的则是相邻两段的比值，两个读法各回答一个问题。
 */
export default function DashboardFunnel({
  steps,
}: {
  steps: { label: string; count: number }[];
}) {
  const base = steps[0]?.count ?? 0;

  return (
    <div className="mt-3 flex flex-col gap-2.5">
      {steps.map((step, index) => {
        const share = base > 0 ? (step.count / base) * 100 : 0;
        const previous = index === 0 ? step.count : steps[index - 1].count;
        const conversion = index === 0
          ? base > 0 ? "100%" : "—"
          : previous > 0
            ? `${((step.count / previous) * 100).toFixed(1)}%`
            : "—";
        return (
          <div key={step.label} className="grid grid-cols-[72px_minmax(0,1fr)_44px] items-center gap-2.5">
            <span className="text-[11px] text-zinc-400">{step.label}</span>
            <div className="h-[22px] overflow-hidden rounded-md bg-white/[0.035]">
              <div
                className="flex h-full items-center rounded-md pl-2"
                style={{
                  width: `${Math.max(share, step.count > 0 ? 4 : 0)}%`,
                  background: "linear-gradient(90deg, rgba(22,119,255,.85), rgba(109,94,252,.72))",
                }}
              >
                <span className="text-[11px] font-semibold tabular-nums text-white">
                  {step.count.toLocaleString("en-US")}
                </span>
              </div>
            </div>
            <span className="text-right text-[10.5px] tabular-nums text-zinc-500">{conversion}</span>
          </div>
        );
      })}
    </div>
  );
}
