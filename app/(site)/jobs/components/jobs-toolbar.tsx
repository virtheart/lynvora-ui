import { Select, Switch } from "antd";
import { ArrowUpDown, LayoutGrid, List } from "lucide-react";
import { SORTS } from "@/lib/types/jobs";
import Panel from "@/components/panel";

export type JobsView = "grid" | "list";

function ViewButton({
  active,
  label,
  onClick,
  children,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={active}
      onClick={onClick}
      className={`flex h-7 w-7 items-center justify-center rounded-md border transition-colors ${
        active
          ? "border-accent bg-accent/15 text-white"
          : "border-white/10 text-zinc-500 hover:text-white"
      }`}
    >
      {children}
    </button>
  );
}

export default function JobsToolbar({
  sort,
  onSortChange,
  hideClosed,
  onHideClosedChange,
  view,
  onViewChange,
}: {
  sort: string;
  onSortChange: (next: string) => void;
  hideClosed: boolean;
  onHideClosedChange: (next: boolean) => void;
  view: JobsView;
  onViewChange: (next: JobsView) => void;
}) {
  return (
    <Panel className="flex flex-col gap-2 px-3 py-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-3">
      <Select
        className="w-full sm:w-44"
        variant="borderless"
        suffixIcon={null}
        value={sort}
        onChange={onSortChange}
        labelRender={(option) => (
          <span className="flex items-center gap-2 text-zinc-300">
            <ArrowUpDown size={14} className="text-zinc-500" />
            {option.label}
          </span>
        )}
        options={SORTS.map(({ value, label }) => ({ value, label }))}
      />

      <div className="flex items-center justify-between gap-4 sm:justify-end">
        <label className="flex items-center gap-2 text-xs text-zinc-400">
          <Switch size="small" checked={hideClosed} onChange={onHideClosedChange} />
          不看已截止
        </label>
        <div className="flex items-center gap-1">
          <ViewButton
            active={view === "grid"}
            label="网格视图"
            onClick={() => onViewChange("grid")}
          >
            <LayoutGrid size={14} />
          </ViewButton>
          <ViewButton
            active={view === "list"}
            label="列表视图"
            onClick={() => onViewChange("list")}
          >
            <List size={14} />
          </ViewButton>
        </div>
      </div>
    </Panel>
  );
}
