import { Suspense } from "react";
import type { Metadata } from "next";
import AntdDark from "@/components/antd-dark";
import ConsoleLoginCard from "./components/console-login-card";

export const metadata: Metadata = {
  title: "后台登录 - Lynvora",
  description: "管理员账号密码登录入口。",
};

// 后台入口走 /console 前缀，与 C 端 /login 分开：普通用户只该看见扫码。
// antd 控件留在客户端渲染，暗色由这层壳统一给（卡片里不再各包一套）。
export default function ConsoleLoginPage() {
  return (
    <AntdDark>
      <Suspense fallback={<div className="h-[300px] w-full max-w-[380px]" />}>
        <ConsoleLoginCard />
      </Suspense>
    </AntdDark>
  );
}
