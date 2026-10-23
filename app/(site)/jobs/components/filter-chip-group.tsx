import { useState } from "react";

export function Chip({
  active = false,
  onClick,
  children,
}: {
  active?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`press rounded-md border px-2.5 py-1 text-xs whitespace-nowrap transition-colors ${
        active
          ? "border-accent bg-accent/15 text-white"
          : "border-white/10 bg-white/[0.02] text-zinc-400 hover:border-white/25 hover:text-white"
      }`}
    >
      {children}
    </button>
  );
}

// 一行「维度名 + 芯片组」，多选：点未选中的追加，点已选中的取消；超出 collapsedCount 的收进 … 里
export default function FilterChipGroup({
  label,
  options,
  value,
  onChange,
  collapsedCount,
}: {
  label: string;
  options: readonly string[];
  value: string[];
  onChange: (next: string[]) => void;
  collapsedCount?: number;
}) {
  const [expanded, setExpanded] = useState(false);
  const limit = collapsedCount ?? options.length;
  const visible = expanded ? options : options.slice(0, limit);

  const toggle = (option: string) =>
    onChange(
      value.includes(option)
        ? value.filter((item) => item !== option)
        : [...value, option],
    );

  return (
    <div className="flex items-start gap-3">
      <span className="w-8 shrink-0 pt-1.5 text-xs text-zinc-500">{label}</span>
      <div className="flex flex-wrap items-center gap-2">
        <Chip active={value.length === 0} onClick={() => onChange([])}>
          不限
        </Chip>
        {visible.map((option) => (
          <Chip key={option} active={value.includes(option)} onClick={() => toggle(option)}>
            {option}
          </Chip>
        ))}
        {!expanded && options.length > limit && (
          <Chip onClick={() => setExpanded(true)}>…</Chip>
        )}
      </div>
    </div>
  );
}
