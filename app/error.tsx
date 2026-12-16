"use client";

import { useEffect } from "react";
import ErrorScreen from "@/components/error-screen";
import { captureOnce } from "@/lib/sentry-capture";

/**
 * 根布局之下的渲染异常都落在这里。
 *
 * <p>Next 只负责渲染，不会自动上报；不捕获的话，客户端白屏在 Sentry 里就是空白。
 */
export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    captureOnce(error, { tags: { "error.boundary": "route" } });
  }, [error]);

  return <ErrorScreen error={error} reset={reset} />;
}
