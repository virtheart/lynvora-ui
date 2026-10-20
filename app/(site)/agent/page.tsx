import type { Metadata } from "next";
import AgentView from "./components/agent-view";

export const metadata: Metadata = {
  title: "推广伙伴计划 - Lynvora",
  description:
    "生成专属邀请码与邀请链接，把 Lynvora 分享给正在找工作的人，累积推广记录并获得会员返佣。",
};

// 匿名可读：宣传页不进 site-auth-guard 的受保护前缀，登录墙只出现在「领取专属链接」之后
export default function Page() {
  return <AgentView />;
}
