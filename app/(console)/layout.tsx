import { Suspense } from "react";
import AntdDark from "@/components/antd-dark";
import AuthGuard from "@/components/auth-guard";
import ContentCard from "@/components/content-card";
import GlassBackground from "@/components/GlassBackground";
import ConsoleSidebar, { ConsoleMobileBar } from "./components/console-sidebar";

// 后台与前台同一套壳：磨砂背景 + 侧栏 + 内容卡，只差导航项和登录页位置。
// 整组留到客户端流式渲染：后台页未登录进不来、进来就要发请求，静态 HTML 没有价值，
// 而 antd 控件一旦进预渲染就会因为读时钟当场报错。
//
// requireAdmin 是硬门：非管理员一个字节都拿不到，直接退回后台登录页去看说明——
// 不是"进去了但数据 403"。后端每个接口另有 @SaCheckRole(admin)，这道门只负责别让人白看骨架。
export default function ConsoleLayout({ children }: { children: React.ReactNode }) {
  return (
    // AuthGuard 与侧栏都读 usePathname：动态路由（如模板编辑）预渲染时拿不到它，
    // 包一层 Suspense 让这段留到请求时流式渲染，静态路径的外壳不受影响。
    <Suspense fallback={null}>
      <AuthGuard loginPath="/console/login" requireAdmin forbiddenPath="/console/login">
        <AntdDark>
          <GlassBackground className="pointer-events-none fixed inset-0 -z-10" />
          {/* 移动端：顶部一条菜单栏 + 扁平内容区；桌面端恢复侧栏与卡片 */}
          <div className="flex h-dvh flex-col gap-2 p-2 lg:flex-row lg:gap-3 lg:p-3">
            <ConsoleMobileBar />
            <ConsoleSidebar />
            <main className="min-h-0 min-w-0 flex-1 overflow-y-auto">
              <ContentCard>
                <Suspense fallback={null}>{children}</Suspense>
              </ContentCard>
            </main>
          </div>
        </AntdDark>
      </AuthGuard>
    </Suspense>
  );
}
