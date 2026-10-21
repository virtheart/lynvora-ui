import { Suspense } from "react";
import TemplateLibraryView from "./components/template-library-view";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <TemplateLibraryView />
    </Suspense>
  );
}
