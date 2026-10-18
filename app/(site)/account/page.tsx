import PageHeader from "../components/page-header";
import AccountPanels from "./components/account-panels";

export default function Page() {
  return (
    <div className="flex flex-col gap-4 p-4 lg:p-6">
      <PageHeader
        eyebrow="Account / Profile"
        title="个人中心"
        description="账号资料、会员状态与常用入口"
      />
      <AccountPanels />
    </div>
  );
}
