"use client";

import { useEffect } from "react";
import { claimTicketHandoff } from "@/lib/services/auth";

/**
 * 微信扫码回调的落点处理：地址上带一次性 ticket 时就地换成 token 并摘掉参数，
 * 不拦页面渲染——受保护页面的守卫会等这次交接完成再接见（useAuthReady）。
 * 挂在根布局上，任何页面落地都能接住这一跳。
 *
 * <p>新用户扫码回来带的是 pending_ticket 而不是 ticket：选「绑定 / 注册」的弹窗只在登录页，
 * 所以先把它转交到登录页。回跳目标已经由守卫记进 RETURN_KEY，注册成功后 GuestGuard 会送回去。
 */
export default function TicketHandoff() {
  useEffect(() => {
    const url = new URL(window.location.href);
    const pending = url.searchParams.get("pending_ticket");
    if (pending && url.pathname !== "/login") {
      window.location.replace(`/login?pending_ticket=${encodeURIComponent(pending)}`);
      return;
    }
    void claimTicketHandoff();
  }, []);
  return null;
}
