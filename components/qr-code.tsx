"use client";

import { useMemo } from "react";
import { encodeQrMatrix } from "@/lib/qr-code";

/**
 * 二维码渲染：把 {@link encodeQrMatrix} 的模块矩阵画成 SVG（单 path，模块合并成笔画）。
 *
 * <p>静默区（4 模块）由这里补上——扫描规范要求亮边，页面上的二维码直接放在卡片里也不能省。
 * 白底黑码，不跟随主题：二维码的对比度是扫得出来为前提，深色模式下也必须是白底。
 */
export default function QrCode({
  value,
  size = 160,
  className,
}: {
  value: string;
  size?: number;
  className?: string;
}) {
  // 编码是纯函数，直接在渲染期算；失败（内容超长）降级成提示块
  const encoded = useMemo(() => {
    try {
      return { matrix: encodeQrMatrix(value, "M"), failed: false };
    } catch {
      return { matrix: null, failed: true };
    }
  }, [value]);

  if (encoded.failed) {
    return (
      <div
        className={`flex items-center justify-center rounded-lg bg-white text-xs text-zinc-500 ${className ?? ""}`}
        style={{ width: size, height: size }}
      >
        内容过长
      </div>
    );
  }
  const matrix = encoded.matrix!;

  const quiet = 4;
  const dim = matrix.length + quiet * 2;
  // 每个黑模块一笔 M x y h1 v1 h-1 z，比逐模块 <rect> 的节点数少一个量级
  let path = "";
  for (let y = 0; y < matrix.length; y++) {
    for (let x = 0; x < matrix.length; x++) {
      if (matrix[y][x]) path += `M${x + quiet} ${y + quiet}h1v1h-1z`;
    }
  }

  return (
    <svg
      viewBox={`0 0 ${dim} ${dim}`}
      width={size}
      height={size}
      shapeRendering="crispEdges"
      role="img"
      aria-label={`二维码：${value}`}
      className={className}
    >
      <rect width={dim} height={dim} rx={1.5} fill="#ffffff" />
      <path d={path} fill="#000000" />
    </svg>
  );
}
