"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { rememberReturnTo, useAuthReady } from "@/lib/services/auth";

/**
 * 受保护区域的门：确认没有会话就送去登录页。
 *
 * 前端不担任服务端角色（浏览器直连接口），所以这道门只能在客户端做；真正的边界是后端每个接口
 * 自己验 token。判定与回源都在 useAuthReady 里，各页不再各写一遍。
 */
export default function AuthGuard({
  children,
  loginPath = "/login",
}: {
  children: React.ReactNode;
  loginPath?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { ready, auth } = useAuthReady();

  useEffect(() => {
    if (!ready || auth) return;
    rememberReturnTo(pathname);
    router.replace(loginPath);
  }, [ready, auth, loginPath, pathname, router]);

  return <>{children}</>;
}
