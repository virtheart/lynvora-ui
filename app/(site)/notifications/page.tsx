import { Suspense } from "react";
import NotificationsView from "./components/notifications-view";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <NotificationsView />
    </Suspense>
  );
}
