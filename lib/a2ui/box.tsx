"use client";

import { useMemo, type ReactNode } from "react";
import { LYnvoraCatalog, validateComponent } from "./catalog";
import { CATALOG_COMPONENTS, type CatalogComponentImpl } from "./components";
import type {
  A2UICommand,
  ActionPayload,
  BaseComponent,
  PathValue,
  Surface,
} from "./protocol";

/**
 * A2UI v0.9 渲染入口（对应官方 Box / Card）。
 *
 * <p>Box 吃一串命令（createSurface / updateComponents / updateDataModel / deleteSurface），
 * 折叠出每个 surface 的组件表与数据模型，再逐个渲染成 Card。组件实现来自 catalog 注册表，
 * 而不是写死的 switch —— 新增组件只要改 catalog + components 映射。
 *
 * <p>数据绑定：属性值里的 {@code {path:"/x"}} 在渲染时按该 surface 的 dataModel 解析；
 * 数组索引也支持（{@code /jobs/0/name}）。
 */

type BoxProps = {
  /** 一批命令，按顺序折叠；同一 surface 的后续命令覆盖前面的 */
  commands?: A2UICommand[];
  /** 组件实现表，默认用内置 catalog 的实现 */
  components?: Record<string, CatalogComponentImpl>;
  onAction?: (payload: ActionPayload) => void;
};

const isPathValue = (value: unknown): value is PathValue =>
  Boolean(value) && typeof value === "object" && typeof (value as PathValue).path === "string";

function readPath(data: Record<string, unknown>, path: string): unknown {
  return path
    .replace(/^\//, "")
    .split("/")
    .filter(Boolean)
    .reduce<unknown>((acc, key) => {
      if (acc == null) return undefined;
      if (Array.isArray(acc)) return acc[Number(key)];
      if (typeof acc === "object") return (acc as Record<string, unknown>)[key];
      return undefined;
    }, data);
}

/** 深写数据模型，保持不可变（surface 是渲染状态，不能就地改） */
function writePath(
  data: Record<string, unknown>,
  path: string,
  value: unknown,
): Record<string, unknown> {
  const keys = path.replace(/^\//, "").split("/").filter(Boolean);
  if (keys.length === 0) {
    return (value ?? {}) as Record<string, unknown>;
  }
  const [head, ...rest] = keys;
  const child = rest.length
    ? writePath(
        (data[head] as Record<string, unknown>) ?? {},
        `/${rest.join("/")}`,
        value,
      )
    : value;
  if (Array.isArray(data)) {
    const next = [...data];
    next[Number(head)] = child;
    return next as unknown as Record<string, unknown>;
  }
  return { ...data, [head]: child };
}

/** 命令折叠：一条命令只改它声明的那部分，其余保持原样 */
function applyCommands(
  surfaces: Record<string, Surface>,
  commands: A2UICommand[],
): Record<string, Surface> {
  let next = surfaces;
  for (const command of commands) {
    if ("createSurface" in command) {
      const { surfaceId, catalogId } = command.createSurface;
      next = {
        ...next,
        [surfaceId]: { surfaceId, catalogId, components: new Map(), data: {} },
      };
    } else if ("updateComponents" in command) {
      const { surfaceId, components } = command.updateComponents;
      const current = next[surfaceId];
      if (!current) continue;
      const merged = new Map(current.components);
      for (const item of components as BaseComponent[]) {
        merged.set(item.id, item);
      }
      next = { ...next, [surfaceId]: { ...current, components: merged } };
    } else if ("updateDataModel" in command) {
      const { surfaceId, path, value } = command.updateDataModel;
      const current = next[surfaceId];
      if (!current) continue;
      next = {
        ...next,
        [surfaceId]: { ...current, data: writePath(current.data, path, value) },
      };
    } else if ("deleteSurface" in command) {
      const { surfaceId } = command.deleteSurface;
      const copy = { ...next };
      delete copy[surfaceId];
      next = copy;
    }
  }
  return next;
}

/** 属性解析：PathValue 取数据模型，action.context 里的绑定也一并解开 */
function resolveValue(value: unknown, data: Record<string, unknown>): unknown {
  if (isPathValue(value)) {
    return readPath(data, value.path);
  }
  if (Array.isArray(value)) {
    return value.map((item) => resolveValue(item, data));
  }
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([key, item]) => [
        key,
        resolveValue(item, data),
      ]),
    );
  }
  return value;
}

const warned = new Set<string>();

function renderSurface(
  surface: Surface,
  components: Record<string, CatalogComponentImpl>,
  onAction?: (payload: ActionPayload) => void,
): ReactNode {
  const render = (id: string, depth: number): ReactNode => {
    if (depth > 24) return null;
    const node = surface.components.get(id);
    if (!node) return null;

    const implementation = components[node.component];
    if (!implementation) {
      if (!warned.has(node.component)) {
        warned.add(node.component);
        console.warn(`[a2ui] 组件未在 catalog 实现表中登记：${node.component}`);
      }
      return null;
    }

    const props = Object.fromEntries(
      Object.entries(node)
        .filter(([key]) => !["id", "component", "child", "children"].includes(key))
        .map(([key, value]) => [key, resolveValue(value, surface.data)]),
    );

    // visible 绑到 false 时整棵子树不渲染（确认卡点完按钮就该消失）
    if ((props as { visible?: unknown }).visible === false) {
      return null;
    }

    if (!validateComponent(LYnvoraCatalog, node.component, props)) {
      if (!warned.has(`invalid:${node.component}`)) {
        warned.add(`invalid:${node.component}`);
        console.warn(`[a2ui] 组件不满足 catalog 定义：${node.component}`, props);
      }
    }

    const childIds = node.children ?? (node.child ? [node.child] : []);
    const children = childIds.map((childId) => (
      <span key={childId} className="contents">
        {render(childId, depth + 1)}
      </span>
    ));

    return implementation({
      ...props,
      children,
      emit: (action) => {
        if (!onAction) return;
        onAction({
          name: action.name,
          surfaceId: surface.surfaceId,
          context: { ...surface.data, ...(action.context ?? {}) },
        });
      },
    });
  };

  // v0.9 没有 beginRendering：以 id="root" 的组件为根，缺省取第一个组件
  const rootId = surface.components.has("root")
    ? "root"
    : surface.components.keys().next().value;
  return rootId ? render(rootId, 0) : null;
}

export default function A2uiBox({
  commands,
  components = CATALOG_COMPONENTS,
  onAction,
}: BoxProps) {
  const surfaces = useMemo(() => applyCommands({}, commands ?? []), [commands]);

  return (
    <>
      {Object.values(surfaces).map((surface) => (
        <div key={surface.surfaceId} className="a2ui-surface">
          {renderSurface(surface, components, onAction)}
        </div>
      ))}
    </>
  );
}
