"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight, LogIn, LogOut } from "lucide-react";
import CreditMeter from "./credit-meter";
import MembershipBadge from "./membership-badge";
import UserAvatar from "./user-avatar";
import { signOut, useAuth } from "@/lib/services/auth";

const MENU_ROW =
  "flex w-full items-center justify-between px-4 py-2.5 text-left text-sm text-zinc-200 transition-colors hover:bg-white/10";

// 会员和 Agent 套餐分两段写：前者管功能可用性，后者管 AI 额度，混在一行会让人以为余额是会员给的。
// 两段的数据都等后端在会话里下发，就位前按「未开通 / 无用量」展示，结构不动。
export default function AccountPopover() {
  const router = useRouter();
  const auth = useAuth();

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
          <MembershipBadge tier="basic" label="未开通" />
        </div>

        <div className="mt-3">
          <Link
            href="/benefits"
            className="rounded-full bg-white px-3 py-1 text-xs font-medium text-zinc-900 transition-colors hover:bg-zinc-200"
          >
            升级会员
          </Link>
        </div>
      </div>

      <div className="px-4 py-3.5">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-xs font-medium text-white">Agent 套餐</p>
          <Link
            href="/benefits"
            className="text-[11px] whitespace-nowrap text-accent hover:underline"
          >
            查看额度详情
          </Link>
        </div>
        <div className="mt-3 flex flex-col gap-3.5">
          <CreditMeter label="套餐内 Credits" quota={{ used: 0, total: 0 }} />
          <CreditMeter label="资源包" quota={{ used: 0, total: 0 }} />
        </div>
        <p className="mt-2.5 text-[11px] text-zinc-500">用量数据随账号同步后展示</p>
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
        <button type="button" onClick={leave} className={`${MENU_ROW} text-rose-200`}>
          退出登录
          <LogOut size={16} className="text-zinc-500" />
        </button>
      </div>
    </div>
  );
}
