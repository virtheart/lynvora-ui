"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthReady } from "@/lib/services/auth";

/**
 * 登录页的门：已经有会话就送去他该去的地方，换身份必须先退出。
 *
 * sa-token 的 is-concurrent=false 会让"已登录的人再登录一次"顶掉旧 token，另一个标签页就表现为
 * 莫名掉线，所以这页对已登录的人没有意义。前后台共用一份 token，因此这条规则两边都成立。
 */
export default function GuestGuard({
  children,
  homePath,
}: {
  children: React.ReactNode;
  homePath: string;
}) {
  const router = useRouter();
  const { ready, auth } = useAuthReady();

  useEffect(() => {
    if (ready && auth) router.replace(homePath);
  }, [ready, auth, homePath, router]);

  return <>{children}</>;
}
