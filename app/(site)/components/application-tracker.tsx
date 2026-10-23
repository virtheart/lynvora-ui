"use client";

import { Pencil, Plus } from "lucide-react";
import ApplicationTimeline from "./application-timeline";
import Panel from "@/components/panel";
import StageBadge from "./stage-badge";
import {
  latestStep,
  stageLabel,
  stageOf,
  updatedAtOf,
  type Application,
} from "@/lib/types/progress";

const ACTION =
  "press flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs whitespace-nowrap transition-colors";

// 一条投递的完整进展块：阶段、时间线、以及就地记录/编辑的入口。
// 纯展示件，弹窗与撤销由外层容器持有，所以 /progress 之外也能摆这一块。
export default function ApplicationTracker({
  app,
  onRecord,
  onEdit,
}: {
  app: Application;
  onRecord: (id: string) => void;
  onEdit: (app: Application) => void;
}) {
  const stage = stageOf(app);

  return (
    <Panel className="px-5 py-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <h2 className="text-sm font-medium text-white">我的求职进展</h2>
          <StageBadge stage={stage} step={latestStep(app)} />
          <span className="text-xs tabular-nums text-zinc-500">
            更新于 {updatedAtOf(app)}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => onRecord(app.id)}
            className={`${ACTION} border-accent/45 bg-accent/15 text-white hover:bg-accent/25`}
          >
            <Plus size={13} />
            记录进展
          </button>
          <button
            type="button"
            aria-label={`编辑 ${app.company} 的时间线`}
            onClick={() => onEdit(app)}
            className={`${ACTION} border-white/10 text-zinc-300 hover:border-white/25 hover:text-white`}
          >
            <Pencil size={13} />
            编辑
          </button>
        </div>
      </div>

      <p className="mt-2 text-xs text-zinc-500">
        {app.company} · {app.role}｜当前「{stageLabel(stage)}」
      </p>

      <ApplicationTimeline app={app} />
    </Panel>
  );
}
