"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  Bell,
  Briefcase,
  ClipboardList,
  FileText,
  LayoutDashboard,
  LogOut,
  Megaphone,
  MessageSquare,
  Settings,
  Sparkles,
  UserRound,
  X,
} from "lucide-react";
import { signOut, useCurrentUser } from "@/lib/services/auth";
import UserAvatar from "./user-avatar";

/**
 * 移动端底部导航。
 *
 * <p>手机上一屏只放得下四五个入口：把「每天都要点」的四个放标签栏，
 * 其余的（个人信息、求职进展、通知、权益、账号）收进「我的」底部弹层。
 * 桌面端（lg 以上）仍用侧栏，本组件整体隐藏。
 */

const TABS = [
  { href: "/dashboard", label: "首页", icon: LayoutDashboard },
  { href: "/chat", label: "会话", icon: MessageSquare },
  { href: "/jobs", label: "岗位", icon: Briefcase },
  { href: "/resume", label: "简历", icon: FileText },
];

const MORE = [
  { href: "/account/profile", label: "个人信息", hint: "学历、经历、技能", icon: UserRound },
  { href: "/progress", label: "求职进展", hint: "投递记录与面试排期", icon: ClipboardList },
  { href: "/notifications", label: "通知", hint: "面试提醒与系统消息", icon: Bell },
  { href: "/benefits", label: "权益与额度", hint: "会员与 Credits", icon: Sparkles },
  { href: "/agent", label: "推广计划", hint: "专属邀请链接与奖励", icon: Megaphone },
  { href: "/account", label: "账号设置", hint: "绑定、密码与注销", icon: Settings },
];

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function MobileTabBar() {
  const pathname = usePathname();
  const router = useRouter();
  const user = useCurrentUser();
  const [sheetOpen, setSheetOpen] = useState(false);

  // 切页就收起弹层：从「我的」里点了某一项，弹层还留在原地会很怪
  useEffect(() => {
    void (async () => {
      setSheetOpen(false);
    })();
  }, [pathname]);

  // 弹层打开时锁背景滚动，并允许 Esc 关闭
  useEffect(() => {
    if (!sheetOpen) {
      return;
    }
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSheetOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [sheetOpen]);

  const leave = useCallback(async () => {
    await signOut();
    router.replace("/login");
  }, [router]);

  const moreActive =
    sheetOpen || MORE.some((item) => isActive(pathname, item.href)) || pathname === "/account";

  return (
    <>
      <nav
        aria-label="主导航"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-zinc-950/85 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden"
      >
        <div className="mx-auto flex h-14 max-w-lg items-stretch">
          {TABS.map((tab) => {
            const active = isActive(pathname, tab.href);
            const Icon = tab.icon;
            return (
              <Link
                key={tab.href}
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={`flex flex-1 flex-col items-center justify-center gap-1 text-[10px] transition-colors ${
                  active ? "text-white" : "text-zinc-500 active:text-zinc-300"
                }`}
              >
                <Icon size={21} strokeWidth={active ? 2 : 1.8} />
                <span className={active ? "font-medium" : undefined}>{tab.label}</span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            aria-expanded={sheetOpen}
            className={`flex flex-1 flex-col items-center justify-center gap-1 text-[10px] transition-colors ${
              moreActive ? "text-white" : "text-zinc-500 active:text-zinc-300"
            }`}
          >
            <UserRound size={21} strokeWidth={moreActive ? 2 : 1.8} />
            <span className={moreActive ? "font-medium" : undefined}>我的</span>
          </button>
        </div>
      </nav>

      {sheetOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="我的">
          <button
            type="button"
            aria-label="关闭"
            onClick={() => setSheetOpen(false)}
            className="absolute inset-0 h-full w-full bg-black/60 backdrop-blur-[2px]"
          />
          <div className="sheet-panel absolute inset-x-0 bottom-0 rounded-t-3xl border-t border-white/10 bg-zinc-900/95 pb-[calc(env(safe-area-inset-bottom)+12px)] shadow-[0_-8px_40px_rgba(0,0,0,0.5)]">
            <div aria-hidden className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-white/20" />
            <div className="flex items-center gap-3 px-5 pt-4 pb-3">
              <UserAvatar className="h-11 w-11" iconSize={20} />
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium text-white">
                  {user?.nickname ?? user?.username ?? "未登录"}
                </div>
                <div className="mt-0.5 text-[11px] text-zinc-500">
                  {user ? "Lynvora 会员账号" : "登录后可同步投递与简历"}
                </div>
              </div>
              <button
                type="button"
                aria-label="关闭"
                onClick={() => setSheetOpen(false)}
                className="press hit-area rounded-full p-2 text-zinc-500 active:bg-white/10"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-1 border-t border-white/5">
              {MORE.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="flex items-center gap-3 px-5 py-3.5 active:bg-white/[0.04]"
                  >
                    <Icon size={18} className="shrink-0 text-zinc-400" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm text-zinc-100">{item.label}</span>
                      <span className="mt-0.5 block truncate text-[11px] text-zinc-500">
                        {item.hint}
                      </span>
                    </span>
                  </Link>
                );
              })}
            </div>

            <div className="mt-2 border-t border-white/5 pt-2">
              <button
                type="button"
                onClick={() => void leave()}
                className="flex w-full items-center gap-3 px-5 py-3.5 text-sm text-rose-300 active:bg-white/[0.04]"
              >
                <LogOut size={18} />
                退出登录
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
