"use client";

import { useEffect, useSyncExternalStore, useState } from "react";
import { ScanLine } from "lucide-react";
import QrCode from "./qr-code";
import QrScannerDialog from "./qr-scanner-dialog";
import { fetchAppEntry, type AppEntry } from "@/lib/services/app";

/**
 * 首页「扫码入口」模块，后台仪表盘也嵌同一块（compact 模式）。
 *
 * <p>三张码：微信小程序码与抖音小程序码是后台上传的图片（现签链接），
 * App 下载码前端生成——编码 /download 落地页地址，落地页再按 iOS / 安卓分流。
 * 读不到后端时降级：App 码照常生成（它不依赖后端），小程序码显示占位。
 */
export default function EntryQrCards({ compact = false }: { compact?: boolean }) {
  const [entry, setEntry] = useState<AppEntry | null>(null);
  const [scanOpen, setScanOpen] = useState(false);

  useEffect(() => {
    // 异步入口：effect 体内直接调用会同步触发 setState，触发级联渲染
    let alive = true;
    void (async () => {
      try {
        const data = await fetchAppEntry();
        if (alive) setEntry(data);
      } catch {
        // 读不到就保持 null：小程序码走占位，App 码不依赖它
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  // 下载落地页地址：站点地址优先用构建期配置（二维码要指向正式域名，而不是恰好浏览它的
  // 那个域名）；没配（本地开发）才退回当前 origin。origin 只在浏览器有，用
  // useSyncExternalStore 读——SSR 快照给空串，挂载后换成真值，不产 hydration 警告
  const downloadUrl = useSyncExternalStore(
    () => () => undefined,
    () => `${(process.env.NEXT_PUBLIC_SITE_URL || window.location.origin).replace(/\/$/, "")}/download`,
    () => "",
  );

  const qrSize = compact ? 120 : 148;

  const cards = [
    {
      key: "wechat",
      title: "微信小程序",
      desc: "微信扫一扫，进入 Lynvora 小程序",
      image: entry?.wechatQrUrl ?? null,
      placeholder: "暂未上传小程序码",
    },
    {
      key: "douyin",
      title: "抖音小程序",
      desc: "抖音扫一扫，进入 Lynvora 小程序",
      image: entry?.douyinQrUrl ?? null,
      placeholder: "暂未上传小程序码",
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-3 sm:grid-cols-3">
        {cards.map((card) => (
          <div
            key={card.key}
            className="rounded-xl border border-white/10 bg-white/[0.03] p-4 text-center"
          >
            <div
              className={`mx-auto flex items-center justify-center overflow-hidden rounded-lg bg-white ${
                card.image ? "" : "border border-dashed border-zinc-300"
              }`}
              style={{ width: qrSize, height: qrSize }}
            >
              {card.image ? (
                // 对象存储现签链接：签名 host 不固定，配不进 next/image 的 remotePatterns
                // eslint-disable-next-line @next/next/no-img-element
                <img src={card.image} alt={card.title} className="h-full w-full object-contain" />
              ) : (
                <span className="px-2 text-[11px] leading-4 text-zinc-500">{card.placeholder}</span>
              )}
            </div>
            <p className="mt-3 text-sm font-medium text-white">{card.title}</p>
            <p className="mt-1 text-[11px] leading-4 text-zinc-500">{card.desc}</p>
          </div>
        ))}

        <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 text-center">
          <div className="mx-auto" style={{ width: qrSize, height: qrSize }}>
            {downloadUrl ? (
              <QrCode value={downloadUrl} size={qrSize} className="rounded-lg" />
            ) : (
              <div className="h-full w-full rounded-lg bg-white" />
            )}
          </div>
          <p className="mt-3 text-sm font-medium text-white">App 下载</p>
          <p className="mt-1 text-[11px] leading-4 text-zinc-500">
            扫码下载 App，支持 iOS 与安卓
          </p>
        </div>
      </div>

      <div className="flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => setScanOpen(true)}
          className="flex items-center gap-1.5 rounded-full border border-white/25 px-4 py-2 text-xs text-white transition-colors hover:bg-white/10"
        >
          <ScanLine size={14} />
          扫一扫
        </button>
        {!compact && (
          <span className="text-[11px] text-zinc-500">也可用手机相机直接扫描上方二维码</span>
        )}
      </div>

      {/* key 随开合变化：每次打开都是全新状态，关掉时的残留（报错/结果）不会留在下次 */}
      <QrScannerDialog key={String(scanOpen)} open={scanOpen} onClose={() => setScanOpen(false)} />
    </div>
  );
}
