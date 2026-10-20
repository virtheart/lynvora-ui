"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";

/**
 * 复制按钮：邀请码、邀请链接、分享文案都用它。
 *
 * <p>先走 Clipboard API；用内网穿透的 http 地址打开时浏览器不给这个 API，
 * 退回到「选中 + execCommand」的老路，否则手机上点复制会静默失败。
 * 成功后按钮就地变 1.6 秒「已复制」，不弹全局提示。
 */
export default function CopyButton({
  value,
  children,
  copiedLabel = "已复制",
  className = "",
  title,
  onCopied,
}: {
  value: string;
  children: React.ReactNode;
  copiedLabel?: string;
  className?: string;
  title?: string;
  onCopied?: () => void;
}) {
  const [done, setDone] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timer.current != null) window.clearTimeout(timer.current);
    },
    [],
  );

  const copy = useCallback(async () => {
    const ok = await writeClipboard(value);
    if (!ok) return;
    setDone(true);
    onCopied?.();
    if (timer.current != null) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setDone(false), 1600);
  }, [value, onCopied]);

  return (
    <button
      type="button"
      title={title}
      onClick={() => void copy()}
      aria-live="polite"
      className={`inline-flex shrink-0 items-center justify-center gap-1.5 transition-colors ${className}`}
    >
      {done ? <Check size={14} /> : <Copy size={14} />}
      {done ? copiedLabel : children}
    </button>
  );
}

/** 分享回退等场景也要写剪贴板，所以单独导出，别在页面里再抄一份 execCommand */
export async function writeClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // 非安全上下文或用户拒绝授权：落到下面的兜底
  }
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    // 不能 display:none：那样选不中，execCommand 复制到的是空串
    area.style.position = "fixed";
    area.style.top = "0";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  } catch {
    return false;
  }
}
