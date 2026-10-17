import { Suspense } from "react";
import AntdDark from "@/components/antd-dark";
import AuthGuard from "@/components/auth-guard";
import ContentCard from "@/components/content-card";
import GlassBackground from "@/components/GlassBackground";
import ConsoleSidebar from "./components/console-sidebar";

// 后台与前台同一套壳：磨砂背景 + 侧栏 + 内容卡，只差导航项和登录页位置。
// 整组留到客户端流式渲染：后台页未登录进不来、进来就要发请求，静态 HTML 没有价值，
// 而 antd 控件一旦进预渲染就会因为读时钟当场报错。
export default function ConsoleLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard loginPath="/console/login">
      <AntdDark>
        <GlassBackground className="pointer-events-none fixed inset-0 -z-10" />
        <div className="flex h-dvh gap-3 p-3">
          <ConsoleSidebar />
          <main className="min-w-0 flex-1 overflow-y-auto">
            <ContentCard>
              <Suspense fallback={null}>{children}</Suspense>
            </ContentCard>
          </main>
        </div>
      </AntdDark>
    </AuthGuard>
  );
}
