import { Suspense } from "react";
import DashboardView from "./components/dashboard-view";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <DashboardView />
    </Suspense>
  );
}
