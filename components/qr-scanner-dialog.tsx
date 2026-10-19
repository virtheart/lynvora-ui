"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Camera, ScanLine, X } from "lucide-react";

/** BarcodeDetector 还没进 TS 的 DOM 类型库，按用到的形状声明 */
interface BarcodeDetectorLike {
  detect(source: HTMLVideoElement): Promise<{ rawValue: string }[]>;
}
declare global {
  interface Window {
    BarcodeDetector?: new (options: { formats: string[] }) => BarcodeDetectorLike;
  }
}

/**
 * 扫一扫：调用设备摄像头扫二维码（浏览器原生的 BarcodeDetector，零依赖）。
 *
 * <p>只覆盖「本页支持扫码」这一件事：桌面/安卓 Chrome、Safari 17+ 能用；
 * 不支持的浏览器（如 Firefox）给出明确提示，让用户改用微信/系统相机扫页面上的码——
 * 这不是功能缺失，是平台没给 API。
 *
 * <p>安全上下文是硬前提：getUserMedia 只在 https/localhost 下存在，http 页面直接进降级提示。
 */
export default function QrScannerDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState("");
  const [result, setResult] = useState<string | null>(null);

  // 能力检测放渲染期：这是纯读 window/navigator 的派生事实，不该塞进 effect 再 setState
  const supported = useMemo(
    () =>
      typeof window !== "undefined" &&
      typeof window.BarcodeDetector === "function" &&
      !!navigator.mediaDevices?.getUserMedia,
    [],
  );

  const stop = useCallback((stream: MediaStream | null) => {
    stream?.getTracks().forEach((track) => track.stop());
  }, []);

  useEffect(() => {
    if (!open || !supported) return undefined;
    let stream: MediaStream | null = null;
    let timer: number | undefined;
    let alive = true;

    const detector = new window.BarcodeDetector!({ formats: ["qr_code"] });
    void (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
        });
        if (!alive) {
          stop(stream);
          return;
        }
        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        await video.play();
        // 250ms 一帧：识别是异步的，刷太频只会互相踩
        timer = window.setInterval(() => {
          void detector
            .detect(video)
            .then((codes) => {
              if (!alive || codes.length === 0) return;
              setResult(codes[0].rawValue);
              navigator.vibrate?.(100);
              stop(stream);
            })
            .catch(() => undefined); // 单帧识别失败就跳过，相机继续取景
        }, 250);
      } catch (cause) {
        if (!alive) return;
        const name = cause instanceof DOMException ? cause.name : "";
        setError(
          name === "NotAllowedError"
            ? "相机权限被拒绝，请在浏览器设置里允许后重试"
            : name === "NotFoundError"
              ? "没有找到可用摄像头"
              : "相机启动失败，请稍后重试",
        );
      }
    })();

    return () => {
      alive = false;
      if (timer) window.clearInterval(timer);
      stop(stream);
    };
  }, [open, stop, supported]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-zinc-900 p-5">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-sm font-medium text-white">
            <ScanLine size={16} />
            扫一扫
          </h2>
          <button
            type="button"
            aria-label="关闭"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-white"
          >
            <X size={16} />
          </button>
        </div>

        {!supported ? (
          <p className="mt-4 text-xs leading-5 text-amber-300">
            当前浏览器不支持相机扫码，请用微信或手机相机扫描页面上的二维码
          </p>
        ) : (
          <>
            <div className="relative mt-4 aspect-square overflow-hidden rounded-xl bg-black">
              <video ref={videoRef} className="h-full w-full object-cover" playsInline muted />
              {/* 取景框：纯粹是视觉引导，识别不依赖它 */}
              <div className="pointer-events-none absolute inset-8 rounded-xl border-2 border-white/40" />
            </div>

            {error && <p className="mt-3 text-xs leading-5 text-amber-300">{error}</p>}

            {result && (
              <div className="mt-3 rounded-xl border border-white/10 bg-white/[0.04] p-3">
                <p className="text-[11px] text-zinc-500">扫描结果</p>
                <p className="mt-1 break-all text-xs text-white">{result}</p>
                <div className="mt-2 flex gap-2">
                  {/^https?:\/\//i.test(result) && (
                    <a
                      href={result}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-lg bg-accent px-3 py-1.5 text-[11px] text-white"
                    >
                      打开链接
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => void navigator.clipboard?.writeText(result)}
                    className="rounded-lg border border-white/15 px-3 py-1.5 text-[11px] text-zinc-300 transition-colors hover:bg-white/[0.06]"
                  >
                    复制
                  </button>
                </div>
              </div>
            )}

            {!error && !result && (
              <p className="mt-3 flex items-center gap-1.5 text-[11px] text-zinc-500">
                <Camera size={12} />
                将二维码放入框内即可自动识别
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}
