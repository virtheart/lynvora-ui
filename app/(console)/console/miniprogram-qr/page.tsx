"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "antd";
import { QrCode, Trash2, Upload } from "lucide-react";
import Panel from "@/components/panel";
import {
  fetchAppEntry,
  removeMiniprogramQr,
  updateAppEntry,
  uploadMiniprogramQr,
  type AppEntry,
  type MiniProgramPlatform,
} from "@/lib/services/app";

const INPUT =
  "w-full rounded-lg border border-white/15 bg-white/[0.04] px-2.5 py-1.5 text-sm text-white outline-none placeholder:text-zinc-600";

/**
 * 小程序码管理：微信与抖音各一张上传位 + iOS 应用商店地址。
 *
 * <p>码图不是这里生成的——微信/抖音的小程序码在各自开放平台后台下载，
 * 原样上传即可（只收图片）。上传即替换：旧图的对象会一并删掉，不积孤儿。
 *
 * <p>预览用的就是首页那条现签链接（1 天有效），看到的就是用户扫到的。
 */
export default function ConsoleMiniprogramQrPage() {
  const [entry, setEntry] = useState<AppEntry | null>(null);
  const [busy, setBusy] = useState<MiniProgramPlatform | "">("");
  const [error, setError] = useState("");
  const [iosUrl, setIosUrl] = useState("");
  const [iosSaving, setIosSaving] = useState(false);
  const fileRefs = useRef<Partial<Record<MiniProgramPlatform, HTMLInputElement | null>>>({});

  const load = useCallback(async () => {
    try {
      const data = await fetchAppEntry();
      setEntry(data);
      setIosUrl(data.iosStoreUrl ?? "");
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "读不到小程序码");
    }
  }, []);

  useEffect(() => {
    // 异步入口：effect 体内直接调用会同步触发 setState，触发级联渲染
    void (async () => {
      await load();
    })();
  }, [load]);

  const onUpload = async (platform: MiniProgramPlatform, file: File | undefined) => {
    if (!file) return;
    setBusy(platform);
    try {
      await uploadMiniprogramQr(platform, file);
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "上传失败");
    } finally {
      setBusy("");
      if (fileRefs.current[platform]) fileRefs.current[platform]!.value = "";
    }
  };

  const onRemove = async (platform: MiniProgramPlatform) => {
    setBusy(platform);
    try {
      await removeMiniprogramQr(platform);
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "删除失败");
    } finally {
      setBusy("");
    }
  };

  const slots: { platform: MiniProgramPlatform; title: string; hint: string; url: string | null }[] = [
    {
      platform: "wechat",
      title: "微信小程序码",
      hint: "微信公众平台 → 小程序管理 → 工具 → 生成小程序码，下载后上传",
      url: entry?.wechatQrUrl ?? null,
    },
    {
      platform: "douyin",
      title: "抖音小程序码",
      hint: "抖音开放平台 → 小程序管理 → 下载小程序码，下载后上传",
      url: entry?.douyinQrUrl ?? null,
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-lg font-semibold text-white">小程序码</h1>
        <p className="mt-1 text-xs text-zinc-500">
          首页扫码模块展示的两张小程序码。支持 png / jpg / webp，建议不低于 280×280。
        </p>
      </div>

      {error && <p className="text-xs text-rose-300">{error}</p>}

      <div className="grid gap-4 lg:grid-cols-2">
        {slots.map((slot) => (
          <Panel key={slot.platform} className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 text-sm font-medium text-white">
                  <QrCode size={15} />
                  {slot.title}
                </h2>
                <p className="mt-1 text-[11px] leading-4 text-zinc-500">{slot.hint}</p>
              </div>
              {slot.url && (
                <span className="shrink-0 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2 py-0.5 text-[10px] text-emerald-300">
                  已上传
                </span>
              )}
            </div>

            <div
              className={`mx-auto mt-4 flex items-center justify-center overflow-hidden rounded-xl bg-white ${
                slot.url ? "" : "border border-dashed border-zinc-300"
              }`}
              style={{ width: 200, height: 200 }}
            >
              {slot.url ? (
                // 对象存储现签链接：签名 host 不固定，配不进 next/image 的 remotePatterns
                // eslint-disable-next-line @next/next/no-img-element
                <img src={slot.url} alt={slot.title} className="h-full w-full object-contain" />
              ) : (
                <span className="text-xs text-zinc-500">尚未上传</span>
              )}
            </div>

            <div className="mt-4 flex items-center justify-center gap-2">
              <Button
                icon={<Upload size={13} />}
                loading={busy === slot.platform}
                onClick={() => fileRefs.current[slot.platform]?.click()}
              >
                {slot.url ? "替换" : "上传"}
              </Button>
              {slot.url && (
                <Button
                  danger
                  icon={<Trash2 size={13} />}
                  loading={busy === slot.platform}
                  onClick={() => void onRemove(slot.platform)}
                >
                  删除
                </Button>
              )}
              <input
                ref={(el) => {
                  fileRefs.current[slot.platform] = el;
                }}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => void onUpload(slot.platform, e.target.files?.[0])}
              />
            </div>
          </Panel>
        ))}
      </div>

      <Panel className="p-5">
        <h2 className="text-sm font-medium text-white">iOS 应用商店地址</h2>
        <p className="mt-1 text-[11px] leading-4 text-zinc-500">
          iOS 不做版本管理：扫码落地页把 iPhone 用户导去应用商店。地址留空时，
          落地页提示「审核中」。安卓版本在「App 版本」页管理。
        </p>
        <div className="mt-3 flex items-center gap-2">
          <input
            className={INPUT}
            placeholder="https://apps.apple.com/cn/app/..."
            value={iosUrl}
            onChange={(e) => setIosUrl(e.target.value)}
          />
          <Button
            type="primary"
            loading={iosSaving}
            onClick={() => {
              setIosSaving(true);
              updateAppEntry(iosUrl.trim())
                .then(load)
                .catch((cause: unknown) =>
                  setError(cause instanceof Error ? cause.message : "保存失败"),
                )
                .finally(() => setIosSaving(false));
            }}
          >
            保存
          </Button>
        </div>
      </Panel>
    </div>
  );
}
