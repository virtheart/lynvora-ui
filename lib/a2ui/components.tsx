"use client";

import { Button, Divider, Tag } from "antd";
import * as Sentry from "@sentry/nextjs";
import type { ComponentType, CSSProperties, ReactNode } from "react";

/**
 * 目录组件的实现表，交给官方 XCard.Box 的 components 属性。
 *
 * <p>XCard 会把数据绑定解析后的字面值作为 props 传入，并注入
 * {@code onAction(name, context)}；组件只负责在用户操作时决定事件名与
 * 运行时上下文，配置里声明的 context 由 XCard 负责合并。
 */

type ActionConfig = {
  event?: { name?: string; context?: Record<string, unknown> };
};

type NodeProps = {
  visible?: boolean;
  action?: ActionConfig;
  onAction?: (name: string, context: Record<string, unknown>) => void;
  children?: ReactNode;
  [key: string]: unknown;
};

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

const TAG_COLORS = new Set(["blue", "purple", "orange", "green", "red", "cyan", "gold"]);

const asText = (value: unknown): string => {
  if (value == null) return "";
  return typeof value === "string" ? value : String(value);
};

const Card: ComponentType<NodeProps> = ({ title, subtitle, children, visible }) => {
  if (visible === false) return null;
  const heading = asText(title);
  const hint = asText(subtitle);
  return (
    <div className="a2ui-card">
      {heading || hint ? (
        <div className="mb-3">
          {heading ? <div className="text-sm font-medium text-zinc-100">{heading}</div> : null}
          {hint ? <div className="mt-0.5 text-[11.5px] text-zinc-500">{hint}</div> : null}
        </div>
      ) : null}
      {children}
    </div>
  );
};

const Column: ComponentType<NodeProps> = ({ gap, children, visible }) => {
  if (visible === false) return null;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: Number(gap ?? 8) }}>
      {children}
    </div>
  );
};

const Row: ComponentType<NodeProps> = ({ gap, justify, align, wrap, children, visible }) => {
  if (visible === false) return null;
  return (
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
};

const Text: ComponentType<NodeProps> = ({ text, variant, weight, color, visible }) => {
  if (visible === false) return null;
  return (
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
};

const TagNode: ComponentType<NodeProps> = ({ text, color, visible }) => {
  if (visible === false) return null;
  const label = asText(text);
  // 数据绑定可能解析出空值（比如岗位没填城市）：宁可不画，也不要一个空标签
  if (!label) return null;
  const preset = asText(color);
  return (
    <span style={{ alignSelf: "flex-start" }}>
      <Tag
        variant="filled"
        color={TAG_COLORS.has(preset) ? preset : undefined}
        style={{ marginInlineEnd: 0, fontSize: 11, lineHeight: "18px" }}
      >
        {label}
      </Tag>
    </span>
  );
};

const ButtonNode: ComponentType<NodeProps> = ({
  label,
  variant,
  size,
  disabled,
  danger,
  action,
  onAction,
  visible,
}) => {
  if (visible === false) return null;
  const style = asText(variant);
  const eventName = action?.event?.name;
  return (
    <Button
      size={asText(size) === "middle" ? "middle" : "small"}
      type={style === "primary" ? "primary" : style === "text" ? "text" : "default"}
      danger={danger === true}
      disabled={disabled === true}
      style={style === "text" ? { paddingInline: 2, color: "#a78bfa" } : undefined}
      onClick={() => {
        if (!eventName) {
          // 事件名为空 = 点了没反应（旧版双层 action 的典型症状），留一条可检索的日志
          Sentry.logger.warn("A2UI 按钮缺少事件名，点击被忽略");
          return;
        }
        if (!onAction) return;
        onAction(eventName, {});
      }}
    >
      {asText(label)}
    </Button>
  );
};

const DividerNode: ComponentType<NodeProps> = ({ visible }) => {
  if (visible === false) return null;
  return <Divider style={{ margin: "2px 0", borderColor: "rgba(255,255,255,0.08)" }} />;
};

const ImageNode: ComponentType<NodeProps> = ({ url, alt, width, height, visible }) => {
  if (visible === false) return null;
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

const LinkNode: ComponentType<NodeProps> = ({ text, url, visible }) => {
  if (visible === false) return null;
  return (
    <a href={asText(url)} target="_blank" rel="noreferrer" className="text-[13px] text-violet-300">
      {asText(text)}
    </a>
  );
};

/** 组件名 → 实现，键必须与 catalog.ts 里登记的组件名一致 */
export const CATALOG_COMPONENTS: Record<string, ComponentType<NodeProps>> = {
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
