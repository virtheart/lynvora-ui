"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BellRing,
  Bot,
  BookMarked,
  Briefcase,
  Building2,
  LayoutDashboard,
  LogOut,
  Mail,
  MapPin,
  CreditCard,
  Settings,
  ShieldHalf,
  Users,
} from "lucide-react";
import UserAvatar from "@/app/(site)/components/user-avatar";
import { signOut, useAuth } from "@/lib/services/auth";

/** 后台菜单按「看什么 → 管什么 → 配什么」分三组，组内按使用频率排 */
const NAV_GROUPS: { title: string; items: { href: string; label: string; icon: typeof Users }[] }[] = [
  {
    title: "概览",
    items: [{ href: "/console", label: "仪表盘", icon: LayoutDashboard }],
  },
  {
    title: "业务管理",
    items: [
      { href: "/console/positions", label: "岗位管理", icon: Briefcase },
      { href: "/console/companies", label: "招录主体", icon: Building2 },
      { href: "/console/users", label: "用户管理", icon: Users },
      { href: "/console/roles", label: "角色管理", icon: ShieldHalf },
    ],
  },
  {
    title: "运营配置",
    items: [
      { href: "/console/dict", label: "字典管理", icon: BookMarked },
      { href: "/console/regions", label: "城市管理", icon: MapPin },
    ],
  },
  {
    title: "系统",
    items: [
      { href: "/console/pay-channels", label: "支付配置", icon: CreditCard },
      { href: "/console/llm-models", label: "模型管理", icon: Bot },
      { href: "/console/sms-logs", label: "短信记录", icon: BellRing },
      { href: "/console/sms-blacklist", label: "短信黑名单", icon: BellRing },
      { href: "/console/mail-templates", label: "邮件模板", icon: Mail },
      { href: "/console/settings", label: "系统配置", icon: Settings },
    ],
  },
];

const ROW =
  "flex h-10 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors";

// 当前项用品牌蓝实底而不是纯白：后台整片是深色，白块在这儿会变成视觉最大的一块，抢掉内容
function rowClass(active: boolean) {
  return active ? "bg-accent text-white" : "text-zinc-400 hover:bg-white/[0.06] hover:text-white";
}

// 后台侧栏沿用前台的视觉语言（白块=当前项、zinc 层级、图标+文字），但不搬展开折叠那套动画：
// 后台只有三项，收窄成图标栏不省什么，反而让"当前在哪"更难认
export default function ConsoleSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const auth = useAuth();

  const leave = async () => {
    await signOut();
    router.replace("/console/login");
  };

  return (
    <aside className="flex w-56 shrink-0 flex-col gap-2 rounded-2xl border border-white/10 bg-white/[0.03] p-3 backdrop-blur-xl">
      <Link href="/console" className="flex items-center gap-2.5 px-1 py-2">
        <Image src="/logo.png" alt="Lynvora" width={24} height={24} priority />
        <span className="text-sm font-semibold tracking-tight text-white">Lynvora 后台</span>
      </Link>

      <nav className="flex flex-col gap-3">
        {NAV_GROUPS.map((group) => (
          <div key={group.title} className="flex flex-col gap-1">
            <div className="px-3 pt-1 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
              {group.title}
            </div>
            {group.items.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`${ROW} ${rowClass(pathname === item.href)}`}
              >
                <item.icon size={16} />
                {item.label}
              </Link>
            ))}
          </div>
        ))}
      </nav>

      <div className="mt-auto border-t border-white/[0.06] pt-3">
        <div className="flex items-center gap-2.5 px-1">
          <UserAvatar className="h-8 w-8" iconSize={16} />
          <span className="min-w-0 flex-1 truncate text-xs text-zinc-300">
            {auth?.user.nickname ?? "未登录"}
          </span>
          <button
            type="button"
            onClick={leave}
            aria-label="退出登录"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-white"
          >
            <LogOut size={15} />
          </button>
        </div>
      </div>
    </aside>
  );
}
