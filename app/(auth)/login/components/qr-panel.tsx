"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { RefreshCw } from "lucide-react";
import { fetchWechatQr, peekReturnTo } from "@/lib/services/auth";

type WxLoginParams = {
  self_redirect: boolean;
  id: string;
  appid: string;
  scope: string;
  redirect_uri: string;
  state: string;
  /**
   * 注入到微信页面里的 CSS 绝对地址，必须公网 https 可达；脚本原样拼接，不做编码。
   *
   * <p>不能再传 stylelite：微信脚本里 href 的注入条件是 `1 !== stylelite && ...`，
   * 两者互斥。所以版式走旧版模板（#tpl_old_iframe），标题与说明由这份 CSS 自己藏掉。
   */
  href?: string;
  /** iframe 里出内容了（二维码与快捷登录面板都算） */
  onReady?: (ready: boolean) => void;
};

declare global {
  interface Window {
    WxLogin?: new (params: WxLoginParams) => void;
  }
}

/** 微信官方的内嵌二维码脚本：码图由 open.weixin.qq.com 的 iframe 画，我们不复刻它 */
const WX_LOGIN_SRC = "https://res.wx.qq.com/connect/zh_CN/htmledition/js/wxLogin.js";

/**
 * 注入到微信页面里的 CSS 绝对地址，必须公网 https 可达；脚本原样拼接，不做编码。
 *
 * <p>不能再传 stylelite：微信脚本里 href 的注入条件是 `1 !== stylelite && ...`，
 * 两者互斥。所以版式走旧版模板（#tpl_old_iframe），标题与说明由这份 CSS 自己藏掉。
 *
 * <p>按当前页面的源同源推导：域名跟着部署走（本地、内网穿透、生产都是它），
 * 不用为它留一个构建期内联的参数。
 */
function wxLoginCssHref(): string {
  return `${window.location.origin}/wxlogin.css`;
}

/**
 * 两态（二维码 / 快捷登录）在 iframe 外无法区分：脚本只转发 wxReady 与 wxQRcodeReady，
 * 而快捷登录态下码图同样会生成、wxQRcodeReady 照样触发，跨源也读不到里面的 DOM。
 * 所以不做按状态切换的缩放裁切，改成把两态压成同一套视觉高度：
 * public/wxlogin.css 经 href 注入进微信页面管内容，窗口尺寸只在 globals.css 的 .wx-qr-window 写一处。
 */
const CONTAINER_ID = "wx-qr-container";

let scriptLoading: Promise<void> | null = null;

function loadWxLoginScript(): Promise<void> {
  if (window.WxLogin) return Promise.resolve();
  scriptLoading ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = WX_LOGIN_SRC;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      // 不清这一下，下次点刷新会一直等在一个必然失败的 promise 上
      scriptLoading = null;
      reject(new Error("微信登录脚本加载失败，请检查网络后重试"));
    };
    document.head.appendChild(script);
  });
  return scriptLoading;
}

type Phase =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; qr: { appid: string; scope: string; redirectUri: string; state: string }; deadline: number };

export default function QrPanel() {
  const [phase, setPhase] = useState<Phase>({ status: "loading" });
  const [shown, setShown] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const containerRef = useRef<HTMLDivElement>(null);

  const fetchQr = useCallback(() => {
    // 回跳路径随 state 存到后端：扫码成功后浏览器被 302 直接送回用户原来在看的那一页，
    // 不再有专门的中间页。看一眼就好，刷新二维码不销毁它
    fetchWechatQr(peekReturnTo())
      .then((qr) => setPhase({ status: "ready", qr, deadline: Date.now() + qr.expiresIn * 1000 }))
      .catch((error: unknown) =>
        setPhase({
          status: "error",
          message: error instanceof Error ? error.message : "二维码获取失败，请稍后重试",
        }),
      );
  }, []);

  /** 用户点「重新获取 / 刷新二维码」：先回到 loading 再拉，首屏不走这里（初始状态就是 loading） */
  const request = useCallback(() => {
    setShown(false);
    setPhase({ status: "loading" });
    fetchQr();
  }, [fetchQr]);

  useEffect(() => {
    fetchQr();
  }, [fetchQr]);

  useEffect(() => {
    if (phase.status !== "ready") return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [phase]);

  useEffect(() => {
    if (phase.status !== "ready") return;
    const host = containerRef.current;
    if (!host) return;
    let alive = true;
    loadWxLoginScript()
      .then(() => {
        // 脚本自己会清空容器再塞 iframe（wxLogin.js 里的 c.innerHTML = ""），这里不再重复清
        if (!alive || !window.WxLogin) return;
        new window.WxLogin({
          // 官方文档语义：false = 手机确认登录后 top window 整页跳转到 redirect_uri（我们要的，
          // 浏览器整页去后端回调，再由后端 302 送回用户原来在看的那页）；true 反而只在 iframe 里跳，页面不动
          self_redirect: false,
          id: CONTAINER_ID,
          appid: phase.qr.appid,
          scope: phase.qr.scope,
          // 官方文档要求 redirect_uri UrlEncode；wxLogin.js 原样拼接不进编码，少了这步必错
          redirect_uri: encodeURIComponent(phase.qr.redirectUri),
          state: phase.qr.state,
          href: wxLoginCssHref(),
          onReady: (ready) => {
            if (alive && ready) setShown(true);
          },
        });
      })
      .catch((error: unknown) => {
        if (alive) {
          setPhase({
            status: "error",
            message: error instanceof Error ? error.message : "微信登录脚本加载失败",
          });
        }
      });
    return () => {
      alive = false;
    };
  }, [phase]);

  const expired = phase.status === "ready" && now >= phase.deadline;
  const seconds = phase.status === "ready" ? Math.max(0, Math.ceil((phase.deadline - now) / 1000)) : 0;

  let scrim: string | null = null;
  let action: { label: string; run: () => void } | null = null;
  if (phase.status === "loading") scrim = "正在获取二维码…";
  else if (phase.status === "error") {
    scrim = phase.message;
    action = { label: "重新获取", run: request };
  } else if (expired) {
    scrim = "二维码已过期";
    action = { label: "刷新二维码", run: request };
  } else if (!shown) scrim = "正在渲染二维码…";

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="wx-qr-window relative overflow-hidden rounded-xl bg-white">
        <div ref={containerRef} id={CONTAINER_ID} className="mt-5 h-full w-full" />
        {scrim && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 bg-white/62 px-6 text-center backdrop-blur-[1px]">
            <p className="text-xs font-medium text-zinc-700">{scrim}</p>
            {action && (
              <button
                type="button"
                onClick={action.run}
                className="press flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-xs text-white transition-colors hover:bg-blue-500"
              >
                <RefreshCw size={12} />
                {action.label}
              </button>
            )}
          </div>
        )}
      </div>

      {/* 倒计时每秒变一次：等宽数字，否则 60→59→9 会把这一行左右拽动 */}
      <p className="text-[11px] tabular-nums text-zinc-500">
        {phase.status !== "ready" || expired
          ? "首次扫码可选择注册新账号或绑定已有账号。"
          : shown
            ? `${seconds} 秒内有效 · 扫码或在微信里确认`
            : "正在加载…"}
      </p>
    </div>
  );
}
