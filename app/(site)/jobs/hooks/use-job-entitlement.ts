"use client";

import { useEffect, useMemo } from "react";
import { useAuthReady } from "@/lib/services/auth";
import { loadBilling, useBilling } from "@/lib/services/billing-store";
import type { JobLock } from "@/lib/types/jobs";

/**
 * 岗位库的权益判定，全站唯一一处。
 *
 * <p>「是不是会员」以后端会员表为准：这里读全局 billing store 里的 membership.active，
 * 与权益页、账号弹窗同一份数据，开通后不用刷新页面就解锁。
 *
 * <p>真正的数据边界在服务端（非会员只下发最新 20 条、不带公告与投递链接）。
 * 这里的 member 只用于决定界面长什么样：给「登录查看」还是「开通会员」。
 */
export function useJobEntitlement() {
  const { ready, auth } = useAuthReady();
  const loggedIn = auth != null;
  const { membership } = useBilling();

  // 直接进岗位库的人不会路过账号弹窗，这里负责把会员态拉起来
  const userId = auth?.user.id;
  useEffect(() => {
    if (!userId) return;
    void loadBilling(userId).catch(() => {});
  }, [userId]);

  const member = membership?.active ?? false;

  // 身份没变就给同一个对象：查询的依赖里带着它，不能每次渲染都换引用
  const entitlement = useMemo(() => ({ loggedIn, member }), [loggedIn, member]);
  const lockReason: JobLock["reason"] = loggedIn ? "membership" : "login";

  return { ready, loggedIn, member, entitlement, lockReason };
}
