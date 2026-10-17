export default function ConsoleStatCell({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="min-w-0 flex-1 rounded-xl border border-white/10 bg-white/[0.03] px-5 py-4">
      <p className="text-xs text-zinc-500">{label}</p>
      <p className="mt-2 text-2xl font-semibold tabular-nums text-white">{value}</p>
      {hint && <p className="mt-1 truncate text-[11px] text-zinc-500">{hint}</p>}
    </div>
  );
}
