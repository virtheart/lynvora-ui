"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { ChevronRight, LogIn, LogOut } from "lucide-react";
import MembershipBadge from "./membership-badge";
import UserAvatar from "./user-avatar";
import { signOut, useAuth } from "@/lib/services/auth";
import { loadBilling, useBilling } from "@/lib/services/billing-store";

const MENU_ROW =
  "flex w-full items-center justify-between px-4 py-2.5 text-left text-sm text-zinc-200 transition-colors hover:bg-white/10";

// 会员与 Agent 额度分两段写：前者管功能可用性，后者管 AI 用量，混在一行会让人以为余额是会员给的。
// 数据来自 billing store，与权益页共用一份：那边买完，这里立刻是新值。
export default function AccountPopover() {
  const router = useRouter();
  const auth = useAuth();
  const { membership, credits } = useBilling();

  // 挂在侧栏上，全站每个页面都会实例化一次；store 自己有 loaded 判断，重复挂载也只打一次接口
  const userId = auth?.user.id;
  useEffect(() => {
    if (!userId) return;
    void loadBilling(userId).catch(() => {
      // 401 由 http 层清登录态；网络抖动不该在弹窗里弹错误，下一次打开会自己重试
    });
  }, [userId]);

  const leave = () => {
    signOut();
    router.push("/login");
  };

  if (!auth) {
    return (
      <div className="divide-y divide-white/10">
        <div className="flex items-center gap-3 px-4 py-3.5">
          <UserAvatar className="h-10 w-10 opacity-60" iconSize={20} />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-white">未登录</p>
            <p className="mt-0.5 text-xs text-zinc-500">登录后可同步职位与求职进展</p>
          </div>
        </div>
        <div className="py-1">
          <Link href="/login" className={`${MENU_ROW} text-accent`}>
            登录
            <LogIn size={16} />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="divide-y divide-white/10">
      <div className="px-4 py-3.5">
        <div className="flex items-center gap-3">
          <UserAvatar className="h-10 w-10" iconSize={20} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-white">{auth.user.nickname}</p>
            <p className="mt-0.5 truncate text-xs text-zinc-500">
              {auth.user.phone ?? "未绑定手机号"}
            </p>
          </div>
          <MembershipBadge
            tier={membership?.active ? "premium" : "basic"}
            label={membership?.active ? (membership.planName ?? "会员") : "未开通"}
          />
        </div>

        <div className="mt-3">
          <Link
            href="/benefits"
            className="rounded-full bg-white px-3 py-1 text-xs font-medium text-zinc-900 transition-colors hover:bg-zinc-200"
          >
            {membership?.active ? "续费会员" : "升级会员"}
          </Link>
        </div>
      </div>

      <div className="px-4 py-3.5">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-xs font-medium text-white">Agent 额度</p>
          <Link
            href="/benefits"
            className="text-[11px] whitespace-nowrap text-accent hover:underline"
          >
            购买额度
          </Link>
        </div>
        <div className="mt-2.5 flex items-baseline justify-between gap-3">
          <p className="text-[11px] text-zinc-500">可用 Credits</p>
          <p className="text-sm tabular-nums text-white">
            {(credits?.balance ?? 0).toLocaleString("en-US")}
          </p>
        </div>
        <p className="mt-2 text-[11px] text-zinc-500">10 元 = 1000 Credits，最低 1 元</p>
      </div>

      <div className="py-1">
        <Link href="/account" className={MENU_ROW}>
          个人中心
          <ChevronRight size={16} className="text-zinc-500" />
        </Link>
        <Link href="/benefits" className={MENU_ROW}>
          权益中心
          <ChevronRight size={16} className="text-zinc-500" />
        </Link>
        <button type="button" onClick={leave} className={`press ${MENU_ROW} text-rose-200`}>
          退出登录
          <LogOut size={16} className="text-zinc-500" />
        </button>
      </div>
    </div>
  );
}
