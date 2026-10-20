"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { takeReturnTo, useAuthReady } from "@/lib/services/auth";

/**
 * 登录页的门：已经有会话就送去他该去的地方，换身份必须先退出。
 *
 * sa-token 的 is-concurrent=false 会让"已登录的人再登录一次"顶掉旧 token，另一个标签页就表现为
 * 莫名掉线，所以这页对已登录的人没有意义。前后台共用一份 token，因此这条规则两边都成立。
 *
 * <p>honorReturnTo：密码 / 验证码这类在本页完成的登录，登录成功后不会离开页面，
 * 只能由这里的跳转把人送回原处（比如「登录后领取专属邀请链接」）。扫码登录不需要，
 * 后端回调已经直接 302 回去了。后台登录页不传，避免前台的旧路径把管理员带去错的地方。
 */
export default function GuestGuard({
  children,
  homePath,
  honorReturnTo = false,
}: {
  children: React.ReactNode;
  homePath: string;
  honorReturnTo?: boolean;
}) {
  const router = useRouter();
  const { ready, auth } = useAuthReady();

  useEffect(() => {
    if (!ready || !auth) return;
    router.replace(honorReturnTo ? takeReturnTo(homePath) : homePath);
  }, [ready, auth, homePath, honorReturnTo, router]);

  return <>{children}</>;
}
