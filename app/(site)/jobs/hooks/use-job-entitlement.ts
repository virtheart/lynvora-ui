"use client";

import { useMemo } from "react";
import { useAuthReady } from "@/lib/services/auth";
import type { JobEntitlement, JobLock } from "@/lib/types/jobs";

/**
 * 岗位库的权益判定，全站唯一一处。
 *
 * 会员档位等后端在会话里下发真实 tier；在那之前一律按未开通处理——
 * 匿名与未开通会员共用同一套数据边界：最新 20 条、不带公告/投递链接。
 * 后端就位后只改 member 这一个表达式，分支与出参形状都不用动。
 */
export function useJobEntitlement() {
  const { ready, auth } = useAuthReady();
  const loggedIn = auth != null;
  const member = false;

  // 身份没变就给同一个对象：查询的依赖里带着它，不能每次渲染都换引用
  const entitlement = useMemo<JobEntitlement>(
    () => ({ loggedIn, member }),
    [loggedIn, member],
  );
  const lockReason: JobLock["reason"] = loggedIn ? "membership" : "login";

  return { ready, loggedIn, member, entitlement, lockReason };
}
