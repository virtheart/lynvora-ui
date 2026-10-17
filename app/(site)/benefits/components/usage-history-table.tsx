import type { CSSProperties } from "react";
import type { AgentPlan } from "@/lib/types/entitlements";

export default function UsageHistoryTable({
  history,
}: {
  history: AgentPlan["history"];
}) {
  const max = Math.max(...history.map((row) => row.credits), 1);

  return (
    <table className="mt-5 w-full text-xs">
      <caption className="sr-only">按月 Credits 用量</caption>
      <thead>
        <tr className="text-left text-zinc-500">
          <th scope="col" className="pb-2 font-normal">
            月份
          </th>
          <th scope="col" className="pb-2 font-normal">
            Credits
          </th>
          <th scope="col" className="pb-2 pl-4 font-normal">
            相对最高月
          </th>
        </tr>
      </thead>
      <tbody className="divide-y divide-white/[0.06]">
        {history.map((row) => (
          <tr key={row.period}>
            <td className="py-2.5 tabular-nums text-zinc-300">{row.period}</td>
            <td className="py-2.5 tabular-nums text-white">
              {row.credits.toLocaleString("en-US")}
            </td>
            <td className="py-2.5 pl-4">
              <span className="credit-meter block w-full" aria-hidden>
                <span className="credit-meter-track" />
                <span
                  className="credit-meter-fill"
                  style={
                    {
                      "--credit-fill": `${Math.round((row.credits / max) * 100)}%`,
                    } as CSSProperties
                  }
                />
              </span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
