"use client";

import Chip from "../../components/chip";
import Panel from "@/components/panel";
import { KINDS } from "@/lib/types/notifications";

export default function NotificationFilters({
  kind,
  counts,
  total,
  onlyUnread,
  unread,
  onKind,
  onOnlyUnread,
  onMarkAll,
}: {
  kind: string;
  counts: Record<string, number>;
  total: number;
  onlyUnread: boolean;
  unread: number;
  onKind: (next: string) => void;
  onOnlyUnread: (next: boolean) => void;
  onMarkAll: () => void;
}) {
  return (
    <Panel className="flex flex-wrap items-center gap-2 px-3 py-2.5">
      <Chip active={kind === "all"} count={total} label="全部" onClick={() => onKind("all")} />
      {KINDS.map((item) => (
        <Chip
          key={item.value}
          active={kind === item.value}
          count={counts[item.value] ?? 0}
          label={item.label}
          onClick={() => onKind(item.value)}
        />
      ))}

      <span aria-hidden className="mx-1 h-5 w-px bg-white/10" />

      <Chip
        active={onlyUnread}
        label="只看未读"
        onClick={() => onOnlyUnread(!onlyUnread)}
      />

      <button
        type="button"
        onClick={onMarkAll}
        disabled={unread === 0}
        className="press ml-auto rounded-md px-2.5 py-1 text-xs text-zinc-400 transition-colors enabled:hover:text-white disabled:opacity-40"
      >
        全部标为已读
      </button>
    </Panel>
  );
}
