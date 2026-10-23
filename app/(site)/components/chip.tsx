export default function Chip({
  active,
  label,
  count,
  onClick,
}: {
  active: boolean;
  label: string;
  count?: number;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      // 数字与中文标签直接拼接会被读成「未通过2」，给无障碍名留个分隔
      aria-label={count === undefined ? label : `${label} ${count} 条`}
      onClick={onClick}
      className={`press rounded-md border px-2.5 py-1 text-xs whitespace-nowrap transition-colors ${
        active
          ? "border-accent bg-accent/15 text-white"
          : "border-white/10 bg-white/[0.02] text-zinc-400 hover:border-white/25 hover:text-white"
      }`}
    >
      {label}
      {count !== undefined && (
        <span className="ml-1.5 tabular-nums text-zinc-500">{count}</span>
      )}
    </button>
  );
}
