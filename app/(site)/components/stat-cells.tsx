import Panel from "@/components/panel";

export type StatCell = { value: number; label: string };

// 页头右侧那组数字格：Jobs、通知都用它，别各写一份带分割线的 Panel
export default function StatCells({ cells }: { cells: StatCell[] }) {
  return (
    // 手机上一行搞定：数字与标签并排、去掉分割线，省掉近 50px 纵向空间；
    // 字号被系统放大到一行放不下时按格换行，不把页面撑宽
    <Panel className="relative min-w-0 max-w-full px-3 py-2 sm:px-5 sm:py-3">
      <span
        aria-hidden
        className="absolute top-2.5 left-3 h-1.5 w-1.5 rounded-full bg-accent sm:top-3"
      />
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 pl-4 sm:justify-start sm:gap-x-4 sm:pl-1">
        {cells.map((cell, index) => (
          <div key={cell.label} className="flex shrink-0 items-center gap-3">
            {index > 0 && (
              <span aria-hidden className="hidden h-8 w-px shrink-0 bg-white/10 sm:block" />
            )}
            <div className="flex items-baseline gap-1.5 sm:block sm:px-1 sm:text-center">
              <p className="text-base leading-5 font-semibold tabular-nums text-white sm:text-xl sm:leading-6">
                {cell.value.toLocaleString("en-US")}
              </p>
              <p className="text-[10px] whitespace-nowrap text-zinc-500 sm:mt-1 sm:text-[11px]">
                {cell.label}
              </p>
            </div>
          </div>
        ))}
      </div>
    </Panel>
  );
}
