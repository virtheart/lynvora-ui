"use client";

import Link from "next/link";
import { Modal } from "antd";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Megaphone, Send } from "lucide-react";
import { useJobEntitlement } from "../jobs/hooks/use-job-entitlement";

const CHIP =
  "relative z-10 flex items-center gap-1 rounded-md border border-white/10 px-2 py-0.5 text-[11px] whitespace-nowrap text-zinc-300 transition-colors hover:border-white/25 hover:text-white";

const CHIP_LG =
  "relative z-10 flex items-center gap-1 text-xs whitespace-nowrap transition-colors";

/**
 * 公告地址与投递地址是岗位自带的两个外网链接，列表、卡片、进展页共用这一份。
 * 标签用字段本名，不叫「官网」：站内那个「记录进展」才是我们的动作，两个入口别撞名。
 *
 * 权益边界在这里收口：链接不靠调用方往下传真值，会员才回库取——
 * 静态产物与匿名响应里根本没有这两个值，点了才分叉：没登录去登录，登录了弹会员提示。
 */
export default function JobExternalLinks({
  company,
  jobId,
  fallback,
  size = "sm",
}: {
  company: string;
  /** 岗位库里的 id；进展页的记录可能没有，这时退到 fallback */
  jobId?: string;
  fallback?: { announcementUrl?: string; applyUrl?: string };
  size?: "sm" | "lg";
}) {
  const { loggedIn, member } = useJobEntitlement();
  // 公告/投递链接由数据层按会员态回库取（jobLinks），就位前只有调用方给的 fallback
  const links = member ? { ...fallback } : {};
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  const chip = size === "lg" ? CHIP_LG : CHIP;

  const gate = () => {
    if (!loggedIn) router.push("/login");
    else setAsking(true);
  };

  const entry = (
    label: string,
    url: string | undefined,
    icon: React.ReactNode,
  ) => {
    if (member && url) {
      return (
        <Link
          key={label}
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${company} ${label}`}
          className={`${chip} ${size === "lg" ? "text-accent hover:text-blue-400" : ""}`}
        >
          {icon}
          {label}
        </Link>
      );
    }
    if (member) {
      // 会员也拿不到链接：公告真没给，别把门控的样式套在数据缺失上
      return (
        <span key={label} className={`${chip} cursor-default text-zinc-600`}>
          {icon}
          {label} 未注明
        </span>
      );
    }
    return (
      <button
        key={label}
        type="button"
        aria-label={`${company} ${label}（需登录或会员）`}
        onClick={gate}
        className={`${chip} ${size === "lg" ? "text-zinc-400 hover:text-white" : ""}`}
      >
        {icon}
        {label}
      </button>
    );
  };

  return (
    <div className={`flex items-center ${size === "lg" ? "gap-4" : "gap-1.5"}`}>
      {entry("公告地址", links.announcementUrl, <Megaphone size={12} />)}
      {entry("投递地址", links.applyUrl, <Send size={12} />)}
      {/* antd Modal 内部读时间，预渲染时是 unstable value：只在真要弹的时候挂载 */}
      {asking && (
        <Modal
          open
          title="公告与投递地址为会员权益"
          okText="去开通会员"
          cancelText="再看看"
          onOk={() => {
            setAsking(false);
            router.push("/benefits");
          }}
          onCancel={() => setAsking(false)}
        >
          <p className="text-sm leading-6">
            免费可见最新 20 条岗位与全部岗位详情；公告原文、网申入口和全量职位库属于会员权益。
          </p>
        </Modal>
      )}
    </div>
  );
}
