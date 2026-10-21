import { Suspense } from "react";
import ResumeListView from "./components/resume-list-view";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <ResumeListView />
    </Suspense>
  );
}
