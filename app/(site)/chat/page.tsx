import { Suspense } from "react";
import FadeContent from "@/components/FadeContent";
import ChatPanel from "./components/chat-panel";

export default function Page() {
  return (
    <FadeContent blur duration={800} className="h-full w-full">
      <Suspense fallback={null}>
        <ChatPanel />
      </Suspense>
    </FadeContent>
  );
}
