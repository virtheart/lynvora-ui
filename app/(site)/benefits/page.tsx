import PageHeader from "../components/page-header";
import AgentUsagePanel from "./components/agent-usage-panel";
import FeatureAccessPanel from "./components/feature-access-panel";
import PlanComparePanel from "./components/plan-compare-panel";

export default function Page() {
  return (
    <div className="flex flex-col gap-4 p-6">
      <PageHeader
        eyebrow="Account / Benefits"
        title="权益中心"
        description="会员能用什么、Agent 套餐还剩多少额度"
      />

      <div className="flex flex-col gap-4">
        <PlanComparePanel />
        <FeatureAccessPanel />
        <AgentUsagePanel />
      </div>
    </div>
  );
}
