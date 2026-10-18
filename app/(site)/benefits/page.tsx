import PageHeader from "../components/page-header";
import BenefitsView from "./components/benefits-view";

export default function Page() {
  return (
    <div className="flex flex-col gap-4 p-4 lg:p-6">
      <PageHeader
        eyebrow="Account / Benefits"
        title="权益中心"
        description="开通会员、查看 Agent 额度与购买记录"
      />

      <div className="flex flex-col gap-4">
        <BenefitsView />
      </div>
    </div>
  );
}
