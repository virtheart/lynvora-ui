"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Drawer } from "antd";
import { Menu, X } from "lucide-react";
import {
  BellRing,
  Bot,
  BookMarked,
  Briefcase,
  Building2,
  FileText,
  LayoutDashboard,
  LogOut,
  Mail,
  MapPin,
  Megaphone,
  CreditCard,
  QrCode,
  ReceiptText,
  Settings,
  ShieldHalf,
  Smartphone,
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
      { href: "/console/resume-templates", label: "简历模板", icon: FileText },
      { href: "/console/users", label: "用户管理", icon: Users },
      { href: "/console/roles", label: "角色管理", icon: ShieldHalf },
    ],
  },
  {
    title: "交易与推广",
    items: [
      { href: "/console/orders", label: "订单管理", icon: ReceiptText },
      { href: "/console/partners", label: "推广伙伴", icon: Megaphone },
    ],
  },
  {
    title: "运营配置",
    items: [
      { href: "/console/miniprogram-qr", label: "小程序码", icon: QrCode },
      { href: "/console/app-versions", label: "App 版本", icon: Smartphone },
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

// 导航列表抽出来：桌面侧栏与移动端抽屉渲染的是同一份菜单，不维护两套
function NavList({ pathname, onNavigate }: { pathname: string; onNavigate?: () => void }) {
  return (
    <nav className="flex flex-col gap-3">
      {NAV_GROUPS.map((group) => (
        <div key={group.title} className="flex flex-col gap-1">
          <div className="px-3 pt-1 text-[11px] font-medium tracking-wider text-zinc-500 uppercase">
            {group.title}
          </div>
          {group.items.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              style={{ color: pathname === item.href ? "#fff" : undefined }}
              className={`${ROW} ${rowClass(pathname === item.href)}`}
            >
              <item.icon size={16} />
              {item.label}
            </Link>
          ))}
        </div>
      ))}
    </nav>
  );
}

/**
 * 移动端后台入口：顶上一条窄栏（logo + 当前页 + 菜单按钮），点开是左侧抽屉。
 * 后台有十来个页面，塞进底部标签栏必然要再套一层「更多」，不如一个抽屉直接列全。
 */
export function ConsoleMobileBar() {
  const pathname = usePathname();
  const router = useRouter();
  const auth = useAuth();
  const [open, setOpen] = useState(false);
  const leave = async () => {
    await signOut();
    router.replace("/console/login");
  };
  const current = NAV_GROUPS.flatMap((group) => group.items)
    .find((item) => pathname === item.href);

  return (
    <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-2 backdrop-blur-xl lg:hidden">
      <button
        type="button"
        aria-label="打开菜单"
        onClick={() => setOpen(true)}
        className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/[0.06] text-zinc-200 active:bg-white/[0.12]"
      >
        <Menu size={18} />
      </button>
      <div className="min-w-0 flex-1">
        <div className="text-[10px] tracking-[0.18em] text-zinc-500 uppercase">Lynvora 后台</div>
        <div className="truncate text-sm font-medium text-white">{current?.label ?? "后台"}</div>
      </div>
      <Link
        href="/dashboard"
        className="rounded-lg px-2.5 py-1.5 text-[11px] text-zinc-400 active:bg-white/[0.06]"
      >
        返回前台
      </Link>

      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        placement="left"
        size={272}
        closable={false}
        styles={{ body: { padding: 16 }, header: { display: "none" } }}
      >
        <div className="mb-3 flex items-center justify-between">
          <Link href="/console" onClick={() => setOpen(false)} className="flex items-center gap-2.5">
            <Image src="/logo.png" alt="Lynvora" width={24} height={24} />
            <span className="text-sm font-semibold tracking-tight text-white">Lynvora 后台</span>
          </Link>
          <button
            type="button"
            aria-label="关闭菜单"
            onClick={() => setOpen(false)}
            className="rounded-lg p-2 text-zinc-400 active:bg-white/10"
          >
            <X size={16} />
          </button>
        </div>
        <NavList pathname={pathname} onNavigate={() => setOpen(false)} />
        <div className="mt-4 border-t border-white/[0.08] pt-3">
          <div className="flex items-center gap-2.5 px-1">
            <UserAvatar className="h-8 w-8" iconSize={16} />
            <span className="min-w-0 flex-1 truncate text-xs text-zinc-300">
              {auth?.user.nickname ?? "未登录"}
            </span>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                void leave();
              }}
              className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] text-rose-300 active:bg-white/10"
            >
              <LogOut size={13} />
              退出
            </button>
          </div>
        </div>
      </Drawer>
    </div>
  );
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
    <aside className="hidden w-56 shrink-0 flex-col gap-2 rounded-2xl border border-white/10 bg-white/[0.03] p-3 backdrop-blur-xl lg:flex">
      <Link href="/console" className="flex items-center gap-2.5 px-1 py-2">
        <Image src="/logo.png" alt="Lynvora" width={24} height={24} priority />
        <span className="text-sm font-semibold tracking-tight text-white">Lynvora 后台</span>
      </Link>

      {/* 侧栏高度由视口锁死：菜单超出时只滚这一块，logo 与账号行始终在位上 */}
      <div className="min-h-0 flex-1 overflow-y-auto [scrollbar-color:rgba(255,255,255,0.16)_transparent] [scrollbar-width:thin]">
        <NavList pathname={pathname} />
      </div>

      <div className="border-t border-white/[0.06] pt-3">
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
