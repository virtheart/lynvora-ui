import { Suspense } from "react";
import ProgressView from "./components/progress-view";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <ProgressView />
    </Suspense>
  );
}
