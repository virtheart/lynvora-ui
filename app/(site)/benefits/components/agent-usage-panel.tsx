import CreditMeter from "../../components/credit-meter";
import Panel from "@/components/panel";
import UsageHistoryTable from "./usage-history-table";

// Agent 用量随账号同步后展示；就位前按空额度渲染（total 为 0 时百分比算 0，不是 NaN）
export default function AgentUsagePanel() {
  return (
    <Panel className="px-5 py-4">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="text-sm font-medium text-white">Agent 套餐额度</h2>
        <p className="text-[11px] text-zinc-500">未开通</p>
      </div>

      <div className="mt-4 grid gap-6 md:grid-cols-2">
        <CreditMeter label="套餐内 Credits" quota={{ used: 0, total: 0 }} />
        <CreditMeter label="资源包" quota={{ used: 0, total: 0 }} />
      </div>

      <UsageHistoryTable history={[]} />
    </Panel>
  );
}
