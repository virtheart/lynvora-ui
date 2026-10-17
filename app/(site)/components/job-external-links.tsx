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
 * 公告地址与投递地址是岗位自带的两个外网入口，列表、卡片、详情页共用这一份。
 *
 * <p>两个值由服务端按会员身份裁剪：非会员拿到的就是 null，不是"公告没写"。
 * 所以这里不再自己判断要不要往下传值，只决定点击后往哪走：
 * 没登录去登录，登录了弹会员说明。
 */
export default function JobExternalLinks({
  company,
  announcementUrl,
  applyUrl,
  size = "sm",
}: {
  company: string;
  announcementUrl?: string | null;
  applyUrl?: string | null;
  size?: "sm" | "lg";
}) {
  const { loggedIn, member } = useJobEntitlement();
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  const chip = size === "lg" ? CHIP_LG : CHIP;

  const gate = () => {
    if (!loggedIn) router.push("/login");
    else setAsking(true);
  };

  const entry = (label: string, url: string | null | undefined, icon: React.ReactNode) => {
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
      // 会员也拿不到链接：公告确实没给，别把门控样式套在数据缺失上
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
      {entry("公告地址", announcementUrl, <Megaphone size={12} />)}
      {entry("投递地址", applyUrl, <Send size={12} />)}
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
            免费可见最新 20 条岗位；全量职位库、公告原文与网申入口属于会员权益。
          </p>
        </Modal>
      )}
    </div>
  );
}
