import type { FunnelStep, StageCounts } from "@/lib/types/progress";
import PageHeader from "../../components/page-header";
import ProgressFunnel from "./progress-funnel";

export function totalOf(counts: StageCounts): number {
  return counts.applied + counts.assessment + counts.interview + counts.intent + counts.offer + counts.closed;
}

export default function ProgressHeader({
  funnel,
  counts,
}: {
  funnel: FunnelStep[];
  counts: StageCounts;
}) {
  return (
    <PageHeader
      eyebrow="Career / Progress"
      title="求职进展"
      description={`共 ${totalOf(counts)} 段流程，从投递到签约一条线看完`}
      aside={<ProgressFunnel steps={funnel} closed={counts.closed} />}
    />
  );
}
