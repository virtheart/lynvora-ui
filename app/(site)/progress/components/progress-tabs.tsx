"use client";

import Chip from "../../components/chip";
import Panel from "@/components/panel";
import { ALL, STAGES, type StageCounts } from "@/lib/types/progress";

export default function ProgressTabs({
  stage,
  counts,
  total,
  onChange,
}: {
  stage: string;
  counts: StageCounts;
  total: number;
  onChange: (next: string) => void;
}) {
  return (
    <Panel className="flex flex-wrap items-center gap-2 px-3 py-2.5">
      <Chip active={stage === ALL} count={total} label="全部" onClick={() => onChange(ALL)} />
      {STAGES.map((item) => (
        <Chip
          key={item.value}
          active={stage === item.value}
          count={counts[item.value]}
          label={item.label}
          onClick={() => onChange(item.value)}
        />
      ))}
    </Panel>
  );
}
