import Panel from "@/components/panel";

// 功能可用性按账号的会员档位列出；会员体系同步后这里接真实数据
export default function FeatureAccessPanel() {
  return (
    <Panel className="px-5 py-4">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="text-sm font-medium text-white">功能可用性</h2>
      </div>

      <p className="mt-3 text-sm text-zinc-500">
        会员体系同步后，这里按你的档位列出各项功能是否可用。
      </p>
    </Panel>
  );
}
