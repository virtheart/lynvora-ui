"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { rememberReturnTo, useAuthReady } from "@/lib/services/auth";
import { isAdminAccount } from "@/lib/types/account";

/**
 * 受保护区域的门：没会话送去登录页；要求管理员时，非管理员一律挡在门外。
 *
 * <p>前端不担任服务端角色（浏览器直连接口），所以这道门只能在客户端做；真正的边界是后端每个接口
 * 自己验 token 与角色。判定与回源都在 useAuthReady 里，各页不再各写一遍。
 *
 * <p>关键点是**未授权时不下发 children**：以前这里无条件下发，非管理员会先看到整页后台骨架、
 * 再去撞接口 403——页面明明进去了，只是数据报没权限，等于把后台结构暴露给了一个不该看的人。
 */
export default function AuthGuard({
  children,
  loginPath = "/login",
  requireAdmin = false,
  forbiddenPath = "/dashboard",
}: {
  children: React.ReactNode;
  loginPath?: string;
  /** 要求管理员角色：非管理员会被送走，且一个字节都不渲染 */
  requireAdmin?: boolean;
  /** 已登录但没权限时去哪儿：默认前台首页；后台传自己的登录页，好给一句说明 */
  forbiddenPath?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { ready, auth } = useAuthReady();

  const admin = auth ? isAdminAccount(auth.user) : false;
  const denied = requireAdmin && auth != null && !admin;

  useEffect(() => {
    if (!ready) return;
    if (!auth) {
      rememberReturnTo(pathname);
      // 新用户扫码回跳带的是 pending_ticket，选「绑定 / 注册」的弹窗在登录页：换 URL 时别把它丢掉
      const pending = new URLSearchParams(window.location.search).get("pending_ticket");
      router.replace(pending ? `${loginPath}?pending_ticket=${encodeURIComponent(pending)}` : loginPath);
      return;
    }
    if (requireAdmin && !admin) {
      router.replace(forbiddenPath);
    }
  }, [ready, auth, admin, requireAdmin, loginPath, forbiddenPath, pathname, router]);

  // 登录态没确认、没登录、或没权限：一律不渲染，避免闪一帧不该看的内容
  if (!ready || !auth || denied) return null;

  return <>{children}</>;
}
