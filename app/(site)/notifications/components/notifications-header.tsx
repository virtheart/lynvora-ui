import PageHeader from "../../components/page-header";
import StatCells from "../../components/stat-cells";

export default function NotificationsHeader({
  unread,
  total,
}: {
  unread: number;
  total: number;
}) {
  return (
    <PageHeader
      eyebrow="Account / Notifications"
      title="通知"
      description="投递截止、面试安排、AI 任务结果与额度提醒"
      aside={
        <StatCells
          cells={[
            { value: unread, label: "未读" },
            { value: total, label: "全部" },
          ]}
        />
      }
    />
  );
}
