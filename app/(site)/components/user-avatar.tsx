"use client";

import { useState } from "react";
import { UserRound } from "lucide-react";
import { useCurrentUser } from "@/lib/services/auth";
import { avatar as avatarSkin } from "@/lib/types/entitlements";

/**
 * 侧栏那颗头像、账号弹窗、个人中心、后台侧栏用的是同一张脸——都从这里取，
 * 取的是全局登录态（services/auth 的 store）：一处 updateUser，四处同时换。
 *
 * 有头像地址就显示头像；没有（未登录、微信没给、加载失败）才落兜底图标。
 * 头像地址是后端按对象名现签的临时 URL，过期或对象被删都会 404，
 * 所以 onError 也要能退回兜底，不能留一张破图在那儿。
 *
 * 用原生 <img> 而不是 next/image：签名 URL 的域名由 OSS endpoint 决定，
 * 是部署变量，写死 remotePatterns 等于给每个环境配一遍；一张小头像也不值得优化。
 */
export default function UserAvatar({
  className = "h-9 w-9",
  iconSize = 18,
}: {
  className?: string;
  iconSize?: number;
}) {
  const user = useCurrentUser();
  const [broken, setBroken] = useState(false);
  const src = user?.avatarUrl;

  if (src && !broken) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- 见文件头注释：签名 URL 域名是部署变量，小头像不值得 next/image
      <img
        src={src}
        alt=""
        onError={() => setBroken(true)}
        className={`img-outline shrink-0 rounded-full object-cover ${className}`}
      />
    );
  }

  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full ${className}`}
      style={{ backgroundColor: avatarSkin.bg, color: avatarSkin.fg }}
    >
      <UserRound size={iconSize} strokeWidth={2} />
    </span>
  );
}
