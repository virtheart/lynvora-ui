"use client";

import AntdDark from "@/components/antd-dark";
import QrPanel from "./qr-panel";

// 只剩扫码一种方式，所以原来的 tab 层撤了：一个选项不构成选择。
// 管理员的账号密码登录在 /console/login，不在这个页面上露出，跨分组也不做入口链接。
// 扫码回来的 ticket 由根布局上的 TicketHandoff 就地换掉：浏览器被 302 直接送回用户
// 原来在看的那一页，中间没有专门的落地页。
export default function LoginCard() {
  return (
    <AntdDark>
      <div className="w-full max-w-[380px] rounded-2xl border border-white/10 bg-white/[0.03] p-6 shadow-2xl shadow-black/40 backdrop-blur-xl">
        <h2 className="text-xl font-semibold text-white">登录 Lynvora</h2>
        <p className="mt-1.5 text-xs text-zinc-500">
          登录后职位库、求职进展和 AI 会话按账号同步。
        </p>

        <div className="mt-5">
          <QrPanel />
        </div>

        <p className="mt-5 border-t border-white/[0.06] pt-4 text-[11px] leading-5 text-zinc-500">
          登录视为您已阅读并同意
          <span className="text-zinc-300">《云轻软求职服务条款》</span>和
          <span className="text-zinc-300">《隐私政策》</span>
        </p>
      </div>
    </AntdDark>
  );
}
