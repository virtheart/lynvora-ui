import { Suspense } from "react";
import SiteAuthGuard from "./components/site-auth-guard";
import ContentCard from "@/components/content-card";
import GlassBackground from "@/components/GlassBackground";
import Sidebar from "./components/sidebar";
import MobileTabBar from "./components/mobile-tab-bar";

export default function SiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // 守卫只包账号相关的页面：岗位库是获客入口，匿名访客不该先撞登录墙。
  // Suspense 边界是 cacheComponents 的要求：守卫与侧栏都用 usePathname（URL 数据），
  // 动态路由（/jobs/[id]）的静态外壳解析不了它，包一层让它请求时再算；
  // 静态路径的页面内容是静态的，照常进外壳，不受这层影响。
  return (
    <Suspense fallback={null}>
      <SiteAuthGuard>
        <GlassBackground className="pointer-events-none fixed inset-0 -z-10" />
        {/* 移动端：整屏铺满（内容区自己带 16px 留白），底部留出标签栏与安全区；
            桌面端：原来的 p-3 + 侧栏 + 卡片。 */}
        <div className="flex h-dvh pb-[calc(3.5rem+env(safe-area-inset-bottom))] lg:gap-3 lg:p-3 lg:pb-3">
          <Sidebar />
          <main className="min-w-0 flex-1 overflow-y-auto">
            <ContentCard>{children}</ContentCard>
          </main>
          <MobileTabBar />
        </div>
      </SiteAuthGuard>
    </Suspense>
  );
}
