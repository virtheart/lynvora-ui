import { Suspense } from "react";
import type { Metadata } from "next";
import GuestGuard from "@/components/guest-guard";
import LoginCard from "./components/login-card";

export const metadata: Metadata = {
  title: "登录 - Lynvora",
  description: "登录 Lynvora，把投递、笔试、面试和 Offer 收在同一条时间线上。",
};

// 卡里的倒计时用了 Date.now()，cacheComponents 下这种不稳定值必须留在 Suspense 里，不然预渲染直接报错
export default function Page() {
  return (
    <GuestGuard homePath="/jobs" honorReturnTo>
      <Suspense fallback={<div className="h-[500px] w-full max-w-[380px]" />}>
        <LoginCard />
      </Suspense>
    </GuestGuard>
  );
}
