import { Check } from "lucide-react";
import Panel from "@/components/panel";
import { plans } from "@/lib/types/entitlements";

// 档位目录对比。「当前档位」标记等会员体系同步后补：按账号真实 tier 判，不再有写死的当前态
export default function PlanComparePanel() {
  return (
    <Panel className="px-5 py-4">
      <h2 className="text-sm font-medium text-white">会员档位</h2>
      <p className="mt-1 text-xs text-zinc-500">
        会员只管功能可用性，AI 用量看下面的 Agent 套餐
      </p>

      <div className="mt-4 grid gap-3 md:grid-cols-2">
        {plans.map((plan) => (
          <div
            key={plan.tier}
            className="rounded-xl border border-white/10 bg-white/[0.02] p-4"
          >
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-medium text-white">{plan.label}</p>
            </div>
            <ul className="mt-3 flex flex-col gap-2">
              {plan.perks.map((perk) => (
                <li key={perk} className="flex items-start gap-2 text-xs">
                  <Check size={14} className="mt-0.5 shrink-0 text-zinc-600" />
                  <span className="text-zinc-300">{perk}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </Panel>
  );
}
