"use client";

import { X } from "lucide-react";
import { useEffect } from "react";

/**
 * 移动端底部弹层。手机上把「筛选」「我的」这类二级内容放进从下往上滑的面板，
 * 比侧边抽屉更容易单手够到，也不会把主内容挤成一条缝。
 *
 * <p>桌面端不渲染（父级用 lg:hidden 控制入口），弹层本身也只在 <1024 出现。
 */
export default function BottomSheet({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  // 打开时锁背景滚动，Esc 关闭
  useEffect(() => {
    if (!open) {
      return;
    }
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label={title}>
      <button
        type="button"
        aria-label="关闭"
        onClick={onClose}
        className="absolute inset-0 h-full w-full bg-black/60 backdrop-blur-[2px]"
      />
      <div className="sheet-panel absolute inset-x-0 bottom-0 flex max-h-[85dvh] flex-col rounded-t-3xl border-t border-white/10 bg-zinc-900/95 pb-[calc(env(safe-area-inset-bottom)+8px)] shadow-[0_-8px_40px_rgba(0,0,0,0.5)]">
        <div className="flex shrink-0 items-center justify-between border-b border-white/5 px-4 py-3">
          <span className="text-sm font-medium text-white">{title}</span>
          <button
            type="button"
            aria-label="关闭"
            onClick={onClose}
            className="press hit-area rounded-lg p-1.5 text-zinc-400 active:bg-white/10"
          >
            <X size={18} />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-3 py-3">{children}</div>
      </div>
    </div>
  );
}
