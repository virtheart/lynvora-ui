"use client";

import Panel from "@/components/panel";
import type { Application } from "@/lib/types/progress";
import ApplicationCard from "./application-card";

export default function ProgressList({
  items,
  loading,
  expandedId,
  onToggle,
  onRecord,
  onEdit,
}: {
  items: Application[];
  loading: boolean;
  expandedId: string | null;
  onToggle: (id: string) => void;
  onRecord: (id: string) => void;
  onEdit: (app: Application) => void;
}) {
  if (loading) {
    return (
      <div className="flex flex-col gap-3">
        {[0, 1, 2].map((key) => (
          <Panel key={key} className="h-[92px] bg-white/[0.02]" />
        ))}
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <Panel className="flex flex-col items-center gap-2 px-6 py-14 text-center">
        <p className="text-sm text-white">这个分组里还没有投递</p>
        <p className="text-xs text-zinc-500">换个阶段标签看看，或先去职位库投递几个岗位</p>
      </Panel>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {items.map((app) => (
        <ApplicationCard
          key={app.id}
          app={app}
          expanded={expandedId === app.id}
          onToggle={onToggle}
          onRecord={onRecord}
          onEdit={onEdit}
        />
      ))}
    </div>
  );
}
