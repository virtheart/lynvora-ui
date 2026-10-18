"use client";

import { Button, Divider, Tag } from "antd";
import type { CSSProperties, ReactNode } from "react";
import type { A2UICommand } from "./protocol";

/**
 * Catalog 组件实现表：目录里登记的名字 → React 组件。
 *
 * <p>渲染器只负责把组件树拍平成节点、解析数据绑定，具体长什么样交给这张表。
 * 新增组件 = 在 catalog.ts 加 schema + 在这里加一行，不用改渲染流程。
 */

/** 组件拿到的 props：数据绑定已解析成字面量 */
export type NodeProps = {
  [key: string]: unknown;
};

export type NodeContext = {
  /** 子节点（已渲染） */
  children: ReactNode;
  /** 触发 action：只传 name 与 context，surfaceId/数据快照由渲染器补 */
  emit: (action: { name: string; context?: Record<string, unknown> }) => void;
};

export type CatalogComponentImpl = (props: NodeProps & NodeContext) => ReactNode;

const TEXT_VARIANTS: Record<string, CSSProperties> = {
  h3: { fontSize: 16, fontWeight: 600, color: "#f4f4f5", lineHeight: 1.4 },
  h4: { fontSize: 14, fontWeight: 600, color: "#f4f4f5", lineHeight: 1.5 },
  body: { fontSize: 13, color: "#d4d4d8", lineHeight: 1.65 },
  caption: { fontSize: 11.5, color: "#a1a1aa", lineHeight: 1.5 },
};

const TEXT_WEIGHTS: Record<string, number> = {
  regular: 400,
  medium: 500,
  semibold: 600,
};

const TEXT_COLORS: Record<string, string> = {
  default: "#d4d4d8",
  secondary: "#a1a1aa",
  success: "#86efac",
  warning: "#fcd34d",
  danger: "#fca5a5",
};

const TAG_COLORS = new Set([
  "blue",
  "purple",
  "orange",
  "green",
  "red",
  "cyan",
  "gold",
]);

const asText = (value: unknown): string => {
  if (value == null) return "";
  return typeof value === "string" ? value : String(value);
};

const Card: CatalogComponentImpl = ({ title, subtitle, children }) => {
  const hasHeader = asText(title) || asText(subtitle);
  return (
    <div className="a2ui-card">
      {hasHeader ? (
        <div className="mb-3">
          {asText(title) && <div className="text-sm font-medium text-zinc-100">{asText(title)}</div>}
          {asText(subtitle) && (
            <div className="mt-0.5 text-[11.5px] text-zinc-500">{asText(subtitle)}</div>
          )}
        </div>
      ) : null}
      {children}
    </div>
  );
};

const Column: CatalogComponentImpl = ({ gap, children }) => (
  <div style={{ display: "flex", flexDirection: "column", gap: Number(gap ?? 8) }}>{children}</div>
);

const Row: CatalogComponentImpl = ({ gap, justify, align, wrap, children }) => (
  <div
    style={{
      display: "flex",
      gap: Number(gap ?? 8),
      justifyContent: asText(justify) || "flex-start",
      alignItems: asText(align) || "center",
      flexWrap: wrap ? "wrap" : "nowrap",
    }}
  >
    {children}
  </div>
);

const Text: CatalogComponentImpl = ({ text, variant, weight, color }) => (
  <span
    style={{
      ...(TEXT_VARIANTS[asText(variant)] ?? TEXT_VARIANTS.body),
      ...(weight ? { fontWeight: TEXT_WEIGHTS[asText(weight)] ?? 400 } : {}),
      ...(color ? { color: TEXT_COLORS[asText(color)] ?? undefined } : {}),
    }}
  >
    {asText(text)}
  </span>
);

const TagNode: CatalogComponentImpl = ({ text, color }) => {
  // 数据绑定可能解析出空值（比如岗位没填城市）：宁可不画，也不要一个空标签
  if (!asText(text)) return null;
  const preset = asText(color);
  // 包一层 inline-flex：Column 的默认 stretch 会把 Tag 拉成整条，很难看
  return (
    <span style={{ alignSelf: "flex-start" }}>
      <Tag
        bordered={false}
        color={TAG_COLORS.has(preset) ? preset : undefined}
        style={{ marginInlineEnd: 0, fontSize: 11, lineHeight: "18px" }}
      >
        {asText(text)}
      </Tag>
    </span>
  );
};

const ButtonNode: CatalogComponentImpl = ({ label, variant, size, disabled, action, emit }) => {
  const style = asText(variant);
  const payload = (action ?? {}) as { name?: string; context?: Record<string, unknown> };
  return (
    <Button
      size={asText(size) === "middle" ? "middle" : "small"}
      type={style === "primary" ? "primary" : style === "text" ? "text" : "default"}
      disabled={disabled === true}
      style={style === "text" ? { paddingInline: 2, color: "#a78bfa" } : undefined}
      onClick={() => {
        if (!payload.name) return;
        emit({ name: payload.name, context: payload.context });
      }}
    >
      {asText(label)}
    </Button>
  );
};

const DividerNode: CatalogComponentImpl = () => (
  <Divider style={{ margin: "2px 0", borderColor: "rgba(255,255,255,0.08)" }} />
);

const ImageNode: CatalogComponentImpl = ({ url, alt, width, height }) => {
  const src = asText(url);
  if (!src) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={asText(alt)}
      style={{
        width: width ? Number(width) : 20,
        height: height ? Number(height) : 20,
        borderRadius: 4,
        objectFit: "contain",
      }}
    />
  );
};

const LinkNode: CatalogComponentImpl = ({ text, url }) => (
  <a href={asText(url)} target="_blank" rel="noreferrer" className="text-[13px] text-violet-300">
    {asText(text)}
  </a>
);

/** 组件名 → 实现。名字必须与 catalog.ts 里的键一致 */
export const CATALOG_COMPONENTS: Record<string, CatalogComponentImpl> = {
  Card,
  Column,
  Row,
  Text,
  Tag: TagNode,
  Button: ButtonNode,
  Divider: DividerNode,
  Image: ImageNode,
  Link: LinkNode,
};

export type { A2UICommand };
