/**
 * 逐日柱状图，自绘 SVG，不引图表库。
 *
 * <p>为什么不引 recharts/echarts：这里只需要"一排柱子 + 日期刻度"，
 * 而引入一个图表库要连带它的主题、响应式容器和 SSR 兼容问题；项目里连二维码都是手写的，
 * 这条线上没必要多一个运行时依赖。
 *
 * <p>刻意不做双 Y 轴：新增用户和金额共用一根时间轴、分两行画。
 * 双轴图里"谁在上谁在下"完全取决于两个量纲怎么缩放，很容易读出并不存在的相关性。
 */
export default function TrendBars({
  values,
  labels,
  color,
  format,
  ariaLabel,
}: {
  values: number[];
  labels: string[];
  color: string;
  format: (value: number) => string;
  ariaLabel: string;
}) {
  const width = 660;
  const height = 104;
  const padX = 4;
  const padTop = 8;
  const padBottom = 16;
  const plotHeight = height - padTop - padBottom;
  const count = values.length;
  const slot = (width - padX * 2) / Math.max(count, 1);
  const barWidth = Math.max(3, Math.min(46, slot * 0.62));
  const max = Math.max(...values, 1);
  // 30 天时每 5 天标一次，否则日期标签会叠在一起
  const tickEvery = count > 14 ? 5 : 1;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
      {[0.25, 0.5, 0.75].map((ratio) => (
        <line
          key={ratio}
          x1={0}
          x2={width}
          y1={padTop + plotHeight * ratio}
          y2={padTop + plotHeight * ratio}
          stroke="rgba(255,255,255,.05)"
          strokeDasharray="3 4"
        />
      ))}
      {values.map((value, index) => {
        const barHeight = Math.max(value > 0 ? 2 : 0, (value / max) * plotHeight);
        const x = padX + slot * index + (slot - barWidth) / 2;
        const y = padTop + plotHeight - barHeight;
        const latest = index === count - 1;
        return (
          <rect
            key={`${labels[index]}-${index}`}
            x={x}
            y={y}
            width={barWidth}
            height={barHeight}
            rx={2}
            fill={color}
            opacity={latest ? 1 : 0.42}
          >
            <title>{`${labels[index]} · ${format(value)}`}</title>
          </rect>
        );
      })}
      {labels.map((label, index) => {
        if (index % tickEvery !== 0 && index !== count - 1) return null;
        return (
          <text
            key={`${label}-${index}`}
            x={padX + slot * index + slot / 2}
            y={height - 3}
            textAnchor="middle"
            fontSize={9.5}
            fill="#66666f"
          >
            {label}
          </text>
        );
      })}
    </svg>
  );
}
