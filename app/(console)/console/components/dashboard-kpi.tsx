/**
 * 仪表盘 KPI 卡。四张卡共用一份结构：标签 + 环比 + 主数字 + 一句口径说明 + 迷你趋势。
 *
 * <p>环比刻意用中性蓝而不是红绿：这是经营指标不是股价，颜色只表达涨跌方向，
 * 不暗示"好/坏"——新增下降不一定是坏事，可能是投放停了。
 */
function Sparkline({ values, color }: { values: number[]; color: string }) {
  if (values.length < 2) return null;
  const width = 84;
  const height = 26;
  const pad = 2;
  const max = Math.max(...values);
  const min = Math.min(...values);
  const span = max - min || 1;
  const step = (width - pad * 2) / (values.length - 1);
  const points = values.map((value, index) => {
    const x = pad + index * step;
    const y = height - pad - ((value - min) / span) * (height - pad * 2);
    return [x, y] as const;
  });
  const line = points
    .map(([x, y], index) => `${index === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`)
    .join(" ");
  const last = points[points.length - 1];
  const area = `${line} L${last[0].toFixed(1)} ${height} L${points[0][0].toFixed(1)} ${height} Z`;

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden className="hidden shrink-0 sm:block">
      <path d={area} fill={color} opacity={0.12} />
      <path d={line} fill="none" stroke={color} strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Delta({ current, previous }: { current: number; previous: number }) {
  if (previous <= 0) {
    // 上一周期是 0：算不出百分比，直接说"新增"，不要编一个 +∞ 或 +100%
    return current > 0
      ? <span className="rounded-full bg-accent/15 px-1.5 py-0.5 text-[10.5px] text-[#7aa9ff]">新增</span>
      : <span className="rounded-full bg-white/[0.06] px-1.5 py-0.5 text-[10.5px] text-zinc-500">持平</span>;
  }
  const change = ((current - previous) / previous) * 100;
  const up = change >= 0;
  return (
    <span
      className={`rounded-full px-1.5 py-0.5 text-[10.5px] tabular-nums ${
        up ? "bg-accent/15 text-[#7aa9ff]" : "bg-rose-400/15 text-rose-300"
      }`}
    >
      {up ? "↑" : "↓"} {Math.abs(change).toFixed(1)}%
    </span>
  );
}

export default function DashboardKpi({
  label,
  value,
  unit,
  note,
  current,
  previous,
  spark,
  color,
}: {
  label: string;
  value: string;
  unit?: string;
  note: string;
  /** 不传就不显示环比：会员数与 AI 毛利没有可比的上一周期，硬塞一个 0% 比不显示更糟 */
  current?: number;
  previous?: number;
  spark: number[];
  color: string;
}) {
  return (
    <article className="relative overflow-hidden rounded-xl border border-white/10 bg-gradient-to-b from-white/[0.045] to-white/[0.015] px-4 py-3.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11.5px] text-zinc-400">{label}</span>
        {current !== undefined && previous !== undefined && (
          <Delta current={current} previous={previous} />
        )}
      </div>
      <p className="mt-2 text-2xl leading-tight font-semibold tracking-tight tabular-nums text-white">
        {value}
        {unit && <span className="ml-0.5 text-[13px] font-medium text-zinc-500">{unit}</span>}
      </p>
      <div className="mt-2 flex items-end justify-between gap-2">
        <span className="text-[10.5px] leading-4 text-zinc-500">{note}</span>
        <Sparkline values={spark} color={color} />
      </div>
    </article>
  );
}
