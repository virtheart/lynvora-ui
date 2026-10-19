"use client";

import Image from "next/image";
import Link from "next/link";
import UserAvatar from "@/app/(site)/components/user-avatar";
import { useAuth } from "@/lib/services/auth";

/**
 * 首页头部。登录态读 auth store（localStorage，服务端拿不到）：
 * 未登录展示「登录」，已登录换成头像与昵称入口——营销页不该给已登录的人再递一个登录链接。
 */
export default function SiteHeader() {
  const auth = useAuth();

  return (
    <header className="flex items-center justify-between px-8 py-6">
      <div className="flex items-center gap-3">
        <Image src="/logo.png" alt="Lynvora" width={28} height={28} priority />
        <span className="text-lg font-semibold tracking-tight">Lynvora</span>
      </div>
      <nav className="flex items-center gap-6 text-sm text-zinc-300">
        <Link href="/chat" className="transition-colors hover:text-white">
          进入应用
        </Link>
        {auth ? (
          <Link
            href="/account"
            className="flex items-center gap-2 transition-colors hover:text-white"
          >
            <UserAvatar className="h-7 w-7" iconSize={14} />
            <span className="max-w-24 truncate text-white">{auth.user.nickname}</span>
          </Link>
        ) : (
          <Link href="/login" className="transition-colors hover:text-white">
            登录
          </Link>
        )}
      </nav>
    </header>
  );
}
