import Panel from "@/components/panel";

export type StatCell = { value: number; label: string };

// 页头右侧那组数字格：Jobs、通知都用它，别各写一份带分割线的 Panel
export default function StatCells({ cells }: { cells: StatCell[] }) {
  return (
    <Panel className="relative px-5 py-3">
      <span
        aria-hidden
        className="absolute top-3 left-3 h-1.5 w-1.5 rounded-full bg-accent"
      />
      <div className="flex items-center gap-4">
        {cells.map((cell, index) => (
          <div key={cell.label} className="flex items-center gap-4">
            {index > 0 && (
              <span aria-hidden className="h-8 w-px shrink-0 bg-white/10" />
            )}
            <div className="px-1 text-center">
              <p className="text-xl leading-6 font-semibold tabular-nums text-white">
                {cell.value.toLocaleString("en-US")}
              </p>
              <p className="mt-1 text-[11px] whitespace-nowrap text-zinc-500">
                {cell.label}
              </p>
            </div>
          </div>
        ))}
      </div>
    </Panel>
  );
}
