"use client";

import { useEffect, useState } from "react";
import { Apple, Smartphone } from "lucide-react";
import { fetchAppEntry, type AppEntry } from "@/lib/services/app";

/**
 * App 下载落地页：首页「App 下载」二维码指向这里（公开页，不走登录）。
 *
 * <p>一张二维码服务两个平台：按 UA 分流——iPhone 去应用商店（地址后台配，
 * 不做版本管理），安卓拿当前启用版本的 APK 下载。桌面上两边都摆出来，
 * 并用「对方平台」的入口兜底（安卓机上想装 iOS 版是不可能的，但给个说明不亏）。
 */
export default function DownloadPage() {
  const [entry, setEntry] = useState<AppEntry | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    fetchAppEntry()
      .then((data) => {
        if (alive) setEntry(data);
      })
      .catch((cause: unknown) => {
        if (alive) setError(cause instanceof Error ? cause.message : "读不到版本信息");
      });
    return () => {
      alive = false;
    };
  }, []);

  const ua = typeof navigator === "undefined" ? "" : navigator.userAgent;
  // iPadOS 桌面模式 UA 里没有 iPad，靠多点触控识别
  const isIOS =
    /iphone|ipad|ipod/i.test(ua) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const isAndroid = /android/i.test(ua);

  const android = entry?.android ?? null;
  const iosUrl = entry?.iosStoreUrl ?? null;

  return (
    <div
      className="flex min-h-dvh flex-col items-center justify-center px-6 py-16 text-white"
      style={{ background: "linear-gradient(180deg, #1f1f1f 0%, #000000 100%)" }}
    >
      <div className="w-full max-w-md">
        <div className="text-center">
          <h1 className="text-2xl font-semibold tracking-tight">下载 Lynvora App</h1>
          <p className="mt-2 text-sm text-zinc-400">
            {isIOS ? "检测到你在使用 iPhone" : isAndroid ? "检测到你在使用安卓手机" : "选择你的平台"}
          </p>
        </div>

        {error && <p className="mt-6 text-center text-xs text-rose-300">{error}</p>}
        {!entry && !error && <p className="mt-6 text-center text-xs text-zinc-500">读取中…</p>}

        <div className="mt-6 flex flex-col gap-3">
          {/* 安卓：当前版本直接下；没有启用版本就给说明 */}
          {(isAndroid || (!isIOS && android)) && (
            <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent/15 text-accent">
                  <Smartphone size={16} />
                </span>
                <div>
                  <p className="text-sm font-medium text-white">安卓版</p>
                  {android && (
                    <p className="text-[11px] text-zinc-500">
                      当前版本 v{android.versionName} · {formatSize(android.fileSize)}
                    </p>
                  )}
                </div>
              </div>
              {android ? (
                <>
                  {android.releaseNotes && (
                    <p className="mt-3 whitespace-pre-line text-[11px] leading-5 text-zinc-400">
                      {android.releaseNotes}
                    </p>
                  )}
                  <a
                    href={android.downloadUrl}
                    className="mt-4 block rounded-xl bg-accent py-2.5 text-center text-sm font-medium text-white transition-opacity hover:opacity-90"
                  >
                    下载 APK（v{android.versionName}）
                  </a>
                  <p className="mt-2 text-[11px] leading-4 text-zinc-500">
                    下载链接 1 天内有效，过期请重新打开本页
                  </p>
                </>
              ) : (
                <p className="mt-3 text-[11px] leading-5 text-zinc-500">
                  暂无可下载的安卓版本，请稍后再试或联系客服。
                </p>
              )}
            </section>
          )}

          {/* iOS：只给应用商店入口，版本管理在商店里 */}
          {(isIOS || (!isAndroid && (iosUrl || !android))) && (
            <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent/15 text-accent">
                  <Apple size={16} />
                </span>
                <div>
                  <p className="text-sm font-medium text-white">iOS 版</p>
                  <p className="text-[11px] text-zinc-500">通过 App Store 下载</p>
                </div>
              </div>
              {iosUrl ? (
                <a
                  href={iosUrl}
                  className="mt-4 block rounded-xl bg-accent py-2.5 text-center text-sm font-medium text-white transition-opacity hover:opacity-90"
                >
                  在 App Store 下载
                </a>
              ) : (
                <p className="mt-3 text-[11px] leading-5 text-zinc-500">
                  iOS 版本正在审核中，敬请期待。
                </p>
              )}
            </section>
          )}
        </div>

        <p className="mt-8 text-center text-[11px] text-zinc-600">
          在微信里看到的朋友，也可以长按识别首页的小程序码
        </p>
      </div>
    </div>
  );
}

function formatSize(bytes: number): string {
  if (!bytes) return "—";
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  return `${Math.round(bytes / 1024)} KB`;
}
