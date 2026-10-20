"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import { Briefcase, ClipboardList, FileText, LayoutDashboard, Megaphone, MessageSquare, UserRound } from "lucide-react";
import { useCurrentUser } from "@/lib/services/auth";
import {
  loadNotifications,
  resetNotifications,
} from "@/lib/services/notifications-store";
import AccountPopover from "./account-popover";
import NotificationBell from "./notification-bell";
import NotificationPopover from "./notification-popover";
import UserAvatar from "./user-avatar";

// 分割线分组：概览 / 求职工具 / 求职进展。底部通知与账号是全局入口，不参与分组。
const NAV_GROUPS = [
  [{ href: "/dashboard", label: "仪表盘", icon: LayoutDashboard }],
  [
    { href: "/chat", label: "会话", icon: MessageSquare },
    { href: "/jobs", label: "岗位市场", icon: Briefcase },
    { href: "/resume", label: "简历制作", icon: FileText },
    { href: "/account/profile", label: "个人信息", icon: UserRound },
  ],
  [{ href: "/progress", label: "求职进展", icon: ClipboardList }],
  // 推广计划匿名可看：没有账号的人也能先了解规则，登录这一步只挡在领链接后面
  [{ href: "/agent", label: "推广计划", icon: Megaphone }],
];

const EASE = "ease-[cubic-bezier(0.22,1,0.36,1)]";

// 图标槽固定 56px 且从容器左边缘起算，两种宽度下图标中心都停在 x=28，展开时不会横向跳
const ICON_SLOT =
  "relative flex h-10 w-14 shrink-0 items-center justify-center";
const ROW = "relative flex h-10 w-full items-center text-left";
const LABEL_WRAP = "relative flex-1 overflow-hidden pr-3";

// 悬停宽限期：鼠标从触发行移进浮层要穿过行与浮层之间的空隙，一离开就立刻收，
// 会把正穿隙而过的人关在浮窗外。给 220ms 宽限，穿隙、手抖、绕路都不会掉。
// 浮层包裹层再用 padding 把空隙纳入 hover 区（见 RailPopover），双保险。
const HOVER_GRACE_MS = 220;

function labelClass(expanded: boolean) {
  return `text-sm font-medium whitespace-nowrap transition-[opacity,transform] duration-200 ${EASE} ${
    expanded ? "translate-x-0 opacity-100 delay-[80ms]" : "-translate-x-2 opacity-0"
  }`;
}

function highlightClass(active: boolean, expanded: boolean) {
  return `pointer-events-none absolute inset-y-0 left-2 right-2 transition-[background-color,border-radius] duration-[260ms] ${EASE} ${
    expanded ? "rounded-xl" : "rounded-[20px]"
  } ${active ? "bg-white" : "bg-transparent group-hover:bg-white/10"}`;
}

function RailTooltip({ label }: { label: string }) {
  return (
    <span
      role="tooltip"
      className="pointer-events-none absolute left-full top-1/2 z-50 ml-3 -translate-y-1/2 rounded-md bg-white px-2 py-1 text-xs whitespace-nowrap text-zinc-900 opacity-0 transition-opacity group-hover:opacity-100"
    >
      {label}
    </span>
  );
}

function RailDivider() {
  // 靠 stretch 取宽：收起态是轨道里的一小段，展开态自动通宽，跟着侧栏宽度一起过渡
  return <span aria-hidden className="mx-4 my-2 h-px bg-white/10" />;
}

// 收起态浮层从右侧弹出；展开后侧栏本身已有宽度，改成从触发行上方长出来。
// 空隙用容器自己的 padding 补（pl-5 / pt-2）而不是 margin：padding 算在包裹层内，
// 鼠标穿过空隙时仍算悬停着这棵子树，不会中途掉 hover。
function RailPopover({
  open,
  expanded,
  wide = false,
  children,
}: {
  open: boolean;
  expanded: boolean;
  wide?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`absolute z-40 transition-opacity duration-150 ${
        open ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
      } ${expanded ? "bottom-full left-2 right-2 pt-2" : "bottom-0 left-full pl-5"}`}
    >
      <div
        className={`overflow-hidden rounded-xl border border-white/10 bg-zinc-950/90 shadow-xl shadow-black/40 backdrop-blur-xl ${
          expanded ? "w-full" : wide ? "w-80" : "w-64"
        }`}
      >
        {children}
      </div>
    </div>
  );
}

function RailRow({
  expanded,
  icon,
  label,
  hint,
  active = false,
  highlighted = false,
  current,
  href,
  tooltip = true,
  onActivate,
  popover,
}: {
  expanded: boolean;
  icon: React.ReactNode;
  label: string;
  hint?: string;
  active?: boolean;
  highlighted?: boolean;
  current?: "page";
  href?: string;
  tooltip?: boolean;
  onActivate?: () => void;
  popover?: (open: boolean) => React.ReactNode;
}) {
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const grace = useRef<ReturnType<typeof setTimeout>>(undefined);

  const enter = useCallback(() => {
    window.clearTimeout(grace.current);
    setHover(true);
  }, []);
  const leave = useCallback(() => {
    window.clearTimeout(grace.current);
    grace.current = setTimeout(() => setHover(false), HOVER_GRACE_MS);
  }, []);
  // 行被卸载（切页面、侧栏重挂）时还没到的宽限定时器必须取消，否则对着已卸载的行 setState
  useEffect(() => () => window.clearTimeout(grace.current), []);

  // 悬停（带宽限）或键盘焦点在行内，浮层就开着；松手即走，不留残留。
  // 没有浮层的行（导航项）不挂这些监听：它的悬停反馈全靠 CSS，别为它引状态更新。
  const open = hover || focus;
  const hoverProps = popover
    ? { onMouseEnter: enter, onMouseLeave: leave }
    : {};
  const focusProps = popover
    ? { onFocus: () => setFocus(true), onBlur: () => setFocus(false) }
    : {};

  const body = (
    <>
      {(highlighted || active) && (
        <span aria-hidden className={highlightClass(active, expanded)} />
      )}
      <span className={ICON_SLOT}>{icon}</span>
      <span className={LABEL_WRAP}>
        <span className={labelClass(expanded)}>{label}</span>
      </span>
      {/* 带浮层的行不再叠一层 tooltip，两个提示会同框打架 */}
      {!expanded && tooltip && <RailTooltip label={hint ?? label} />}
    </>
  );

  // 非选中项直接白色；悬停反馈交给高亮药丸的底色，不再靠文字提亮
  const textTone = active ? "text-zinc-900" : "text-white";

  return (
    <div
      className="group relative w-full"
      {...hoverProps}
      {...focusProps}
    >
      {href ? (
        <Link
          href={href}
          aria-label={hint ?? label}
          aria-current={current}
          className={`${ROW} ${textTone}`}
        >
          {body}
        </Link>
      ) : (
        <button
          type="button"
          onClick={onActivate}
          aria-label={hint ?? label}
          aria-expanded={expanded}
          className={`${ROW} ${textTone}`}
        >
          {body}
        </button>
      )}
      {popover?.(open)}
    </div>
  );
}

export default function Sidebar() {
  const pathname = usePathname();
  const [expanded, setExpanded] = useState(true);
  const user = useCurrentUser();

  // 通知在侧栏层级拉一次：铃铛、弹窗、通知页共用同一份 store。
  // 退出（userId 变空）时清掉，换号才不会看到上一个人的红点。
  const userId = user?.id;
  useEffect(() => {
    if (userId) {
      void loadNotifications(userId);
      return;
    }
    resetNotifications();
  }, [userId]);


  return (
    <aside
      className={`glass-surface rail-collapsible relative z-20 hidden shrink-0 rounded-2xl transition-[width] duration-[260ms] lg:flex ${EASE} ${
        expanded ? "w-60" : "w-14"
      }`}
      onKeyDown={(event) => {
        if (event.key === "Escape" && expanded) setExpanded(false);
      }}
    >
      {/* aside 本身是横向 flex，内层必须显式 w-full 撑满：
          否则按内容收缩成最宽一行的宽度，收起态的高亮药丸会悬空凸出到内容区 */}
      <div className="flex h-full w-full flex-col gap-1 py-3">
        <RailRow
          expanded={expanded}
          label="Lynvora"
          hint={expanded ? "收起侧栏" : "展开侧栏"}
          onActivate={() => setExpanded((value) => !value)}
          icon={<Image src="/logo.png" alt="Lynvora" width={28} height={28} priority />}
        />

        <nav className="mt-2 flex flex-col gap-1">
          {NAV_GROUPS.map((group, index) => (
            <Fragment key={group[0].href}>
              {index > 0 && <RailDivider />}
              {group.map(({ href, label, icon: Icon }) => {
                const active =
                  pathname === href || pathname.startsWith(`${href}/`);
                return (
                  <RailRow
                    key={href}
                    href={href}
                    expanded={expanded}
                    label={label}
                    active={active}
                    highlighted
                    current={active ? "page" : undefined}
                    icon={<Icon size={18} strokeWidth={2} />}
                  />
                );
              })}
            </Fragment>
          ))}
        </nav>

        <div className="mt-auto flex flex-col gap-1">
          <RailRow
            expanded={expanded}
            href="/notifications"
            label="通知"
            highlighted
            tooltip={false}
            icon={<NotificationBell />}
            popover={(open) => (
              <RailPopover open={open} expanded={expanded}>
                <NotificationPopover />
              </RailPopover>
            )}
          />

          <RailRow
            expanded={expanded}
            href="/account"
            label="账号"
            highlighted
            tooltip={false}
            icon={<UserAvatar />}
            popover={(open) => (
              <RailPopover open={open} expanded={expanded} wide>
                <AccountPopover />
              </RailPopover>
            )}
          />
        </div>
      </div>
    </aside>
  );
}
