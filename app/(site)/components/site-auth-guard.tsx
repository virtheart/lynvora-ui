"use client";

import { usePathname } from "next/navigation";
import AuthGuard from "@/components/auth-guard";

/**
 * 只有「属于某个账号」的页面才进登录墙：求职进展、简历、会话这些离开账号就没有意义。
 * 岗位库与会员页对匿名访客开放——它们是获客入口，先让人看到价值再谈登录。
 * 这份前缀清单是全站唯一一处，别在别处再抄一份。
 */
const PROTECTED_PREFIXES = [
  "/progress",
  "/account",
  "/dashboard",
  "/chat",
  "/notifications",
  "/resume",
];

export default function SiteAuthGuard({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const guarded = PROTECTED_PREFIXES.some((prefix) =>
    pathname.startsWith(prefix),
  );

  if (!guarded) return <>{children}</>;
  return <AuthGuard loginPath="/login">{children}</AuthGuard>;
}
