import { Suspense } from "react";
import JobsView from "./components/jobs-view";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <JobsView />
    </Suspense>
  );
}
