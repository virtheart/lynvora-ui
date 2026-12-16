"use client";

import type { A2UICommand, A2UIComponent } from "./protocol";

/**
 * 历史消息的卡片处理：
 *
 * <p>1. 旧版本落库的卡片使用扁平的 {@code action.name}，这里补成官方
 * {@code action.event} 结构，并按当时的数据模型把 context 解析成字面量，
 * 让历史会话里的按钮在新渲染器下仍然可用。
 * <p>2. 确认卡必须失效：挂起回合只活在服务端内存里，页面重开后窗口早没了，
 * 按钮再点只会拿到「确认已过期」。
 */

const CONFIRM_ACTIONS = new Set(["confirm_action", "cancel_action"]);

type A2UIEvent = { name?: string; context?: Record<string, unknown> };

type LegacyAction = {
  name?: unknown;
  context?: unknown;
  event?: A2UIEvent;
  action?: { event?: A2UIEvent };
};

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

function writePath(
  data: Record<string, unknown>,
  path: string,
  value: unknown,
): Record<string, unknown> {
  const keys = path.replace(/^\//, "").split("/").filter(Boolean);
  if (keys.length === 0) return (value ?? {}) as Record<string, unknown>;
  const [head, ...rest] = keys;
  const child = rest.length
    ? writePath((data[head] as Record<string, unknown>) ?? {}, `/${rest.join("/")}`, value)
    : value;
  if (Array.isArray(data)) {
    const next = [...data];
    next[Number(head)] = child;
    return next as unknown as Record<string, unknown>;
  }
  return { ...data, [head]: child };
}

const isPathValue = (value: unknown): value is { path: string } =>
  Boolean(value) && typeof value === "object" && typeof (value as { path?: unknown }).path === "string";

function resolveValue(value: unknown, data: Record<string, unknown>): unknown {
  if (isPathValue(value)) return readPath(data, value.path);
  if (Array.isArray(value)) return value.map((item) => resolveValue(item, data));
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

function surfaceData(commands: A2UICommand[]): Map<string, Record<string, unknown>> {
  const data = new Map<string, Record<string, unknown>>();
  for (const command of commands) {
    if ("createSurface" in command) {
      data.set(command.createSurface.surfaceId, {});
    } else if ("updateDataModel" in command) {
      const { surfaceId, path, value } = command.updateDataModel;
      data.set(surfaceId, writePath(data.get(surfaceId) ?? {}, path, value));
    } else if ("deleteSurface" in command) {
      data.delete(command.deleteSurface.surfaceId);
    }
  }
  return data;
}

/** 旧卡片：把扁平或误包一层的 action 还原成官方事件，并带上当时的完整数据快照 */
function normalizeLegacyAction(
  action: LegacyAction,
  data: Record<string, unknown>,
): A2UIComponent["action"] | null {
  if (action.event) return null;
  // 曾有一版把 action 包了两层，落库形状是 {action:{event:{...}}}；
  // 不摊平的话事件名为空，历史里的按钮点了没反应
  if (action.action) {
    return action.action.event ? { event: action.action.event } : null;
  }
  if (typeof action.name !== "string") return null;
  const resolved = resolveValue(action.context ?? {}, data) as Record<string, unknown>;
  return { event: { name: action.name, context: { ...data, ...resolved } } };
}

function normalizeCommands(commands: A2UICommand[]): A2UICommand[] {
  const data = surfaceData(commands);
  return commands.map((command) => {
    if (!("updateComponents" in command)) return command;
    const { surfaceId, components } = command.updateComponents;
    const surface = data.get(surfaceId) ?? {};
    return {
      ...command,
      updateComponents: {
        surfaceId,
        components: components.map((component: A2UIComponent) => {
          const action = component.action;
          if (!action) return component;
          const normalized = normalizeLegacyAction(action, surface);
          return normalized ? { ...component, action: normalized } : component;
        }),
      },
    };
  });
}

function confirmSurfaces(commands: A2UICommand[]): Set<string> {
  const surfaces = new Set<string>();
  for (const command of commands) {
    if (!("updateComponents" in command)) continue;
    const { surfaceId, components } = command.updateComponents;
    for (const component of components) {
      const action = component.action as
        | { event?: { name?: unknown } }
        | undefined;
      if (component.component === "Button" && typeof action?.event?.name === "string"
        && CONFIRM_ACTIONS.has(action.event.name)) {
        surfaces.add(surfaceId);
      }
    }
  }
  return surfaces;
}

export function freezeConfirmSurfaces(commands: A2UICommand[]): A2UICommand[] {
  const normalized = normalizeCommands(commands);
  const surfaces = confirmSurfaces(normalized);
  if (surfaces.size === 0) return normalized;
  const frozen: A2UICommand[] = [];
  for (const surfaceId of surfaces) {
    frozen.push({
      version: "v0.9",
      updateDataModel: { surfaceId, path: "/pending", value: false },
    });
    frozen.push({
      version: "v0.9",
      updateDataModel: { surfaceId, path: "/busy", value: true },
    });
    frozen.push({
      version: "v0.9",
      updateDataModel: {
        surfaceId,
        path: "/status",
        value: "历史记录，操作入口已失效",
      },
    });
  }
  return [...normalized, ...frozen];
}
