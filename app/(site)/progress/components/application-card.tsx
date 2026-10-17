"use client";

import { memo } from "react";
import { ChevronDown } from "lucide-react";
import Panel from "@/components/panel";
import {
  latestStep,
  stageLabel,
  stageOf,
  updatedAtOf,
  type Application,
} from "@/lib/types/progress";
import ApplicationActions from "./application-actions";
import ApplicationTimeline from "../../components/application-timeline";
import StageBadge from "../../components/stage-badge";

function ApplicationCard({
  app,
  expanded,
  onToggle,
  onRecord,
  onEdit,
}: {
  app: Application;
  expanded: boolean;
  onToggle: (id: string) => void;
  onRecord: (id: string) => void;
  onEdit: (app: Application) => void;
}) {
  const stage = stageOf(app);

  return (
    <Panel className="px-4 py-3.5">
      <div className="flex items-start gap-3">
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => onToggle(app.id)}
          className="min-w-0 flex-1 text-left"
        >
          <span className="flex flex-wrap items-center gap-2">
            <span className="truncate text-sm font-medium text-white">
              {app.company}
            </span>
            <span aria-hidden className="text-zinc-600">/</span>
            <span className="truncate text-sm text-zinc-300">{app.role}</span>
            <StageBadge stage={stage} step={latestStep(app)} />
          </span>

          <span className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-500">
            <span>{app.city}</span>
            <span>{app.category}</span>
            <span>更新于 {updatedAtOf(app)}</span>
          </span>
        </button>

        <ApplicationActions
          app={app}
          onRecord={onRecord}
          onEdit={onEdit}
        />

        <button
          type="button"
          aria-label={`${expanded ? "收起" : "展开"} ${stageLabel(stage)}时间线`}
          aria-expanded={expanded}
          onClick={() => onToggle(app.id)}
          className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-white/10 hover:text-white"
        >
          <ChevronDown
            size={15}
            className={`transition-transform duration-200 ${
              expanded ? "rotate-180" : ""
            }`}
          />
        </button>
      </div>

      {expanded && <ApplicationTimeline app={app} />}
    </Panel>
  );
}

export default memo(ApplicationCard);
