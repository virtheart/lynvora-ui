import PartnersView from "./components/partners-view";

// 纯客户端数据页：静态外壳里没有可预渲染内容，Next 会把该段判为「被丢弃」。
// 明确关掉 instant 校验，避免开发态一直挂一条无意义的告警。
export const instant = false;

export default function Page() {
  return <PartnersView />;
}
