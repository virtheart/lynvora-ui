"use client";

import { useEffect } from "react";
import { claimTicketHandoff } from "@/lib/services/auth";

/**
 * 微信扫码回调的落点处理：地址上带一次性 ticket 时就地换成 token 并摘掉参数，
 * 不拦页面渲染——受保护页面的守卫会等这次交接完成再接见（useAuthReady）。
 * 挂在根布局上，任何页面落地都能接住这一跳。
 */
export default function TicketHandoff() {
  useEffect(() => {
    void claimTicketHandoff();
  }, []);
  return null;
}
