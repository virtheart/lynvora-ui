"use client";

import { Suspense } from "react";
import ResumePrintView from "./components/resume-print-view";

export default function ResumePreviewPage() {
  return (
    <Suspense fallback={<p className="p-10 text-center text-xs text-zinc-400">读取简历…</p>}>
      <ResumePrintView />
    </Suspense>
  );
}
