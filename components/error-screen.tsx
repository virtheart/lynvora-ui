"use client";

import Link from "next/link";

/**
 * 路由错误边界的兜底页。
 *
 * <p>用内联样式：global-error 在根布局之外渲染，拿不到 globals.css 与字体变量。
 * 不展示异常原文与堆栈——内容可能带用户数据，定位靠 Sentry 事件与 digest。
 */
export default function ErrorScreen({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset?: () => void;
}) {
  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
        background: "#09090b",
        color: "#e4e4e7",
        fontFamily:
          'ui-sans-serif, system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif',
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 420,
          padding: 28,
          borderRadius: 16,
          border: "1px solid rgba(255,255,255,0.1)",
          background: "rgba(255,255,255,0.04)",
          textAlign: "center",
        }}
      >
        <p style={{ margin: 0, fontSize: 17, fontWeight: 600 }}>页面出了点问题</p>
        <p style={{ margin: "10px 0 0", fontSize: 13, lineHeight: 1.7, color: "#a1a1aa" }}>
          这次异常已经自动上报，可以重试；如果仍然打不开，刷新或回到首页。
        </p>
        {error.digest ? (
          <p style={{ margin: "10px 0 0", fontSize: 11, color: "#71717a" }}>
            错误编号：<code>{error.digest}</code>
          </p>
        ) : null}
        <div style={{ display: "flex", gap: 10, justifyContent: "center", marginTop: 22 }}>
          {reset ? (
            <button
              type="button"
              onClick={reset}
              style={{
                padding: "8px 18px",
                borderRadius: 999,
                border: "none",
                background: "#7c3aed",
                color: "#fff",
                fontSize: 13,
                cursor: "pointer",
              }}
            >
              重试
            </button>
          ) : null}
          <Link
            href="/"
            style={{
              padding: "8px 18px",
              borderRadius: 999,
              border: "1px solid rgba(255,255,255,0.16)",
              background: "transparent",
              color: "#e4e4e7",
              fontSize: 13,
              textDecoration: "none",
            }}
          >
            回到首页
          </Link>
        </div>
      </div>
    </div>
  );
}
