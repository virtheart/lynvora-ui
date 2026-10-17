"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Bell, ChevronRight, LogIn, LogOut, Wallet } from "lucide-react";
import Panel from "@/components/panel";
import UserAvatar from "../../components/user-avatar";
import MembershipBadge from "../../components/membership-badge";
import { signOut, useAuth } from "@/lib/services/auth";
import { loadBilling, useBilling } from "@/lib/services/billing-store";

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-6 py-2.5">
      <dt className="shrink-0 text-xs text-zinc-500">{label}</dt>
      <dd className="min-w-0 truncate text-sm text-white">{value}</dd>
    </div>
  );
}

function Shortcut({
  href,
  icon,
  title,
  description,
}: {
  href: string;
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <Link
      href={href}
      className="flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-white/[0.04]"
    >
      <span className="text-zinc-400">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm text-white">{title}</span>
        <span className="mt-0.5 block truncate text-xs text-zinc-500">
          {description}
        </span>
      </span>
      <ChevronRight size={16} className="shrink-0 text-zinc-600" />
    </Link>
  );
}

const AUTH_ROW =
  "flex shrink-0 items-center gap-1.5 rounded-full border border-white/15 px-3 py-1.5 text-xs text-zinc-300 transition-colors hover:border-rose-300/40 hover:text-rose-200";

// 会员状态与 Agent 额度来自 billing store（与账号弹窗、权益页同一份），买完会员这里立刻变
export default function AccountPanels() {
  const router = useRouter();
  const auth = useAuth();
  const { membership } = useBilling();

  useEffect(() => {
    if (!auth) return;
    void loadBilling(auth.user.id).catch(() => {});
  }, [auth?.user.id]);

  const membershipLabel = membership?.active
    ? `${membership.planName ?? "会员"}（有效期至 ${new Date(membership.endTime).toLocaleDateString("zh-CN")}）`
    : "未开通";

  const leave = async () => {
    await signOut();
    router.push("/login");
  };

  return (
    <div className="flex flex-col gap-4">
      <Panel className="px-5 py-4">
        <div className="flex items-center gap-4">
          <UserAvatar
            className={`h-14 w-14 ${auth ? "" : "opacity-60"}`}
            iconSize={26}
          />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate text-lg font-semibold text-white">
                {auth?.user.nickname ?? "未登录"}
              </h2>
              {auth && (
                <MembershipBadge
                  tier={membership?.active ? "premium" : "basic"}
                  label={membership?.active ? (membership.planName ?? "会员") : "未开通"}
                />
              )}
            </div>
            <p className="mt-1 truncate text-xs text-zinc-500">
              {auth
                ? (auth.user.username ?? auth.user.nickname)
                : "登录后职位库与求职进展按账号同步"}
            </p>
          </div>
          {auth ? (
            <button type="button" onClick={leave} className={AUTH_ROW}>
              <LogOut size={14} />
              退出登录
            </button>
          ) : (
            <Link href="/login" className={AUTH_ROW}>
              <LogIn size={14} />
              去登录
            </Link>
          )}
        </div>

        <dl className="mt-4 divide-y divide-white/[0.06]">
          <Field label="邮箱" value={auth?.user.email ?? "未绑定"} />
          <Field label="手机号" value={auth?.user.phone ?? "未绑定"} />
          <Field
            label="微信"
            value={auth ? (auth.user.wechatBound ? "已绑定" : "未绑定") : "—"}
          />
          <Field label="会员" value={membershipLabel} />
        </dl>
      </Panel>

      <Panel className="divide-y divide-white/[0.06]">
        <Shortcut
          href="/benefits"
          icon={<Wallet size={18} />}
          title="权益中心"
          description="会员权益、功能可用性与 Agent 套餐额度"
        />
        <Shortcut
          href="/notifications"
          icon={<Bell size={18} />}
          title="通知"
          description="投递截止、面试提醒与 AI 任务结果"
        />
      </Panel>
    </div>
  );
}
