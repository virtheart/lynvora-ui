import type { JobStats } from "@/lib/types/jobs";
import PageHeader from "../../components/page-header";
import StatCells from "../../components/stat-cells";

export default function JobsHeader({
  stats,
  applied,
}: {
  stats: JobStats;
  applied: number;
}) {
  return (
    <PageHeader
      eyebrow="Career / Opportunities"
      title="Jobs"
      description="发现适合你的校招与社招机会"
      aside={
        <StatCells
          cells={[
            { value: stats.available, label: "当前可投递" },
            { value: stats.upcoming, label: "待开放" },
            { value: applied, label: "已投递" },
          ]}
        />
      }
    />
  );
}
