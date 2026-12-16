"use client";

import { useEffect } from "react";
import ErrorScreen from "@/components/error-screen";
import { captureOnce } from "@/lib/sentry-capture";

/**
 * 根布局本身出错时的最后一道边界。
 *
 * <p>此时页面在根布局之外渲染，必须自己带 html/body；样式也只能内联，
 * 所以兜底页不使用 Tailwind 与 antd，避免依赖已经失效的样式层。
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    captureOnce(error, { tags: { "error.boundary": "global" } });
  }, [error]);

  return (
    <html lang="zh-CN">
      <body>
        <ErrorScreen error={error} reset={reset} />
      </body>
    </html>
  );
}
