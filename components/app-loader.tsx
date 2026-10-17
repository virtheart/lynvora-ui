"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import {
  allShaderRootsSettled,
  hasShaderRoots,
  isAppReady,
  markAppReady,
  whenGpuReady,
} from "@/components/app-ready";

const MIN_VISIBLE_MS = 450;
const HARD_TIMEOUT_MS = 8000;
const DOM_QUIET_MS = 120;
const SIGNAL_TOTAL = 5;

function delay(ms: number) {
  return new Promise<void>((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

function nextFrame() {
  return new Promise<void>((resolve) => {
    requestAnimationFrame(() => resolve());
  });
}

function whenDocumentLoaded() {
  if (document.readyState === "complete") return Promise.resolve();
  return new Promise<void>((resolve) => {
    window.addEventListener("load", () => resolve(), { once: true });
  });
}

// link.sheet 在样式表被抓取并解析前一直是 null；dev 下 Turbopack 的 CSS 是 hydration 之后才挂上来的
function whenStyleSheetsApplied() {
  return whenDocumentLoaded().then(() => {
    const pending = Array.from(
      document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]'),
    ).filter((link) => link.sheet === null);
    if (!pending.length) return;
    return new Promise<void>((resolve) => {
      let left = pending.length;
      const settle = () => {
        left -= 1;
        if (left === 0) resolve();
      };
      pending.forEach((link) => {
        link.addEventListener("load", settle, { once: true });
        link.addEventListener("error", settle, { once: true });
      });
    });
  });
}

// 页面挂了 WebGPU 背景时才等它首帧；不支持 GPU 由背景组件自行 settle
async function whenGpuFirstFrame() {
  await nextFrame();
  await nextFrame();
  if (!hasShaderRoots() || allShaderRootsSettled()) return;
  await whenGpuReady();
}

// 资源到齐不等于布局稳定：antd 的 Sender 要等 hydration 后才定尺寸，实测位移会拖到 1.1s 之后。
// 这里等 DOM 连续 DOM_QUIET_MS 没有变更，再补一帧，确保揭幕时不会再看到布局跳动。
// 走 8s 兜底时这个 Promise 不会 settle，所以用 signal 让卸载能强制断开观察器。
function whenDomQuiets(signal: AbortSignal) {
  return new Promise<void>((resolve) => {
    let timer = 0;
    const observer = new MutationObserver(() => {
      window.clearTimeout(timer);
      timer = window.setTimeout(settle, DOM_QUIET_MS);
    });
    const settle = () => {
      observer.disconnect();
      window.clearTimeout(timer);
      nextFrame().then(resolve);
    };
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      characterData: true,
    });
    timer = window.setTimeout(settle, DOM_QUIET_MS);
    signal.addEventListener("abort", () => {
      observer.disconnect();
      window.clearTimeout(timer);
    }, { once: true });
  });
}

export default function AppLoader() {
  const coverRef = useRef<HTMLDivElement>(null);
  const [removed, setRemoved] = useState(false);
  const [signals, setSignals] = useState(0);

  useEffect(() => {
    const cover = coverRef.current;
    const controller = new AbortController();
    let cancelled = false;
    const count = () => {
      if (!cancelled) setSignals((n) => n + 1);
    };

    const run = async () => {
      await nextFrame();
      if (cancelled) return;
      if (isAppReady()) {
        setRemoved(true);
        return;
      }

      const startedAt = performance.now();
      let timedOut = false;
      const allSignals = async () => {
        await Promise.all([
          whenDocumentLoaded().then(count),
          whenStyleSheetsApplied().then(count),
          document.fonts.ready.then(count),
          whenGpuFirstFrame().then(count),
        ]);
        await whenDomQuiets(controller.signal).then(count);
      };
      try {
        await Promise.race([
          allSignals(),
          delay(HARD_TIMEOUT_MS).then(() => {
            timedOut = true;
          }),
        ]);
      } catch (error) {
        console.warn("[AppLoader] 就绪信号读取失败，直接揭幕:", error);
      }
      if (cancelled) return;
      if (timedOut) {
        console.warn(
          `[AppLoader] 就绪信号未在 ${HARD_TIMEOUT_MS}ms 内全部到达，直接揭幕`,
        );
      }

      await nextFrame();
      await nextFrame();
      const dwell = MIN_VISIBLE_MS - (performance.now() - startedAt);
      if (dwell > 0) await delay(dwell);
      if (cancelled) return;

      markAppReady();
      if (
        !cover ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        setRemoved(true);
        return;
      }
      gsap.to(cover, {
        autoAlpha: 0,
        duration: 0.45,
        ease: "power2.out",
        onComplete: () => {
          if (!cancelled) setRemoved(true);
        },
      });
    };

    void run();

    return () => {
      cancelled = true;
      controller.abort();
      if (cover) gsap.killTweensOf(cover);
    };
  }, []);

  if (removed) return null;

  const shown = Math.min(signals, SIGNAL_TOTAL);
  const percent = Math.round((shown / SIGNAL_TOTAL) * 100);

  return (
    <div
      ref={coverRef}
      role="status"
      aria-live="polite"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 50,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 18,
        backgroundColor: "#0a0a0a",
        color: "#ededed",
        fontFamily: "Arial, Helvetica, sans-serif",
      }}
    >
      <Image
        src="/logo.png"
        alt=""
        width={44}
        height={44}
        priority
        className="rounded-lg"
      />
      <span style={{ fontSize: 13, letterSpacing: "0.08em", opacity: 0.55 }}>
        正在加载
      </span>
      <span
        style={{
          width: 168,
          height: 2,
          borderRadius: 1,
          overflow: "hidden",
          backgroundColor: "rgba(255,255,255,0.12)",
        }}
      >
        <span
          style={{
            display: "block",
            width: `${percent}%`,
            height: "100%",
            backgroundColor: "#b39dff",
            transition: "width 220ms ease",
          }}
        />
      </span>
    </div>
  );
}
