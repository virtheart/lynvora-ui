import type { A2UICatalog, CatalogComponent } from "./protocol";

/**
 * 会话卡片的组件目录（Catalog）。
 *
 * <p>按 A2UI v0.9 的 Catalog 结构声明：每个组件是一段 JSON Schema 子集，
 * 描述它能接收哪些属性、哪些必填。渲染器只认这里登记过的组件，
 * 服务端下发的组件名不在目录里就视为协议错误（开发期会打警告）。
 *
 * <p>加组件时改三处：这里的 schema、lib/a2ui/components.tsx 的实现、服务端组装时使用。
 * 不再往渲染器的 switch 里堆分支——那正是 Catalog 要解决的问题。
 */

const TEXT = {
  description: "文本，支持 {\"path\": \"/x\"} 形式的数据绑定",
  oneOf: [{ type: "string" }, { type: "object" }],
};

const CHILDREN = {
  description: "子组件 id 列表",
  type: "array",
  items: { type: "string" },
};

const CHILD = {
  description: "单个子组件 id",
  type: "string",
};

const ACTION = {
  description: "点击后回传的 action：name 由业务分发，context 支持 PathValue",
  type: "object",
  properties: {
    name: { type: "string" },
    context: { type: "object" },
  },
  required: ["name"],
};

export const LYNVORA_CATALOG_COMPONENTS: Record<string, CatalogComponent> = {
  Card: {
    type: "object",
    properties: {
      title: TEXT,
      subtitle: TEXT,
      child: CHILD,
      children: CHILDREN,
    },
  },
  Column: {
    type: "object",
    properties: {
      children: CHILDREN,
      gap: { type: "number", description: "子元素间距（px）" },
    },
    required: ["children"],
  },
  Row: {
    type: "object",
    properties: {
      children: CHILDREN,
      gap: { type: "number" },
      justify: {
        type: "string",
        enum: ["flex-start", "center", "flex-end", "space-between", "space-around"],
      },
      align: { type: "string", enum: ["flex-start", "center", "flex-end", "stretch"] },
      wrap: { type: "boolean" },
    },
    required: ["children"],
  },
  Text: {
    type: "object",
    properties: {
      text: TEXT,
      variant: { type: "string", enum: ["h3", "h4", "body", "caption"] },
      weight: { type: "string", enum: ["regular", "medium", "semibold"] },
      color: { type: "string", enum: ["default", "secondary", "success", "warning", "danger"] },
    },
    required: ["text"],
  },
  Tag: {
    type: "object",
    properties: {
      text: TEXT,
      color: {
        type: "string",
        enum: ["default", "blue", "purple", "orange", "green", "red", "cyan", "gold"],
      },
    },
    required: ["text"],
  },
  Button: {
    type: "object",
    properties: {
      label: TEXT,
      variant: { type: "string", enum: ["primary", "default", "text"] },
      size: { type: "string", enum: ["small", "middle"] },
      disabled: { type: "boolean" },
      action: ACTION,
    },
    required: ["label", "action"],
  },
  Divider: {
    type: "object",
    properties: {},
  },
  Image: {
    type: "object",
    properties: {
      url: TEXT,
      alt: { type: "string" },
      width: { type: "number" },
      height: { type: "number" },
    },
    required: ["url"],
  },
  Link: {
    type: "object",
    properties: {
      text: TEXT,
      url: TEXT,
    },
    required: ["text", "url"],
  },
};

// visible 是通用属性：绑定到数据模型里的布尔值，false 时整棵子树不渲染。
// 确认卡「点完按钮消失」就是靠它，而不是重建组件树。
for (const definition of Object.values(LYNVORA_CATALOG_COMPONENTS)) {
  definition.properties = {
    ...(definition.properties ?? {}),
    visible: {
      description: "是否渲染；支持 {\"path\": \"/xxx\"} 绑定布尔值",
      type: "boolean",
    },
  };
}

/** 会话卡片目录：catalogId 与服务端 createSurface 里给的值必须一致 */
export const LYnvoraCatalog: A2UICatalog = {
  $schema: "https://a2ui.dev/schemas/v0.9/catalog.json",
  $id: "lynvora.chat.v1",
  catalogId: "lynvora.chat.v1",
  title: "Lynvora 会话卡片目录",
  description: "岗位推荐等会话内富展示组件；基于 antd 实现",
  components: LYNVORA_CATALOG_COMPONENTS,
  functions: {},
};

const registry = new Map<string, A2UICatalog>();

/** 注册本地 catalog（官方 API：registerCatalog） */
export function registerCatalog(catalog: A2UICatalog): void {
  if (!catalog.catalogId) {
    throw new Error("catalog 缺少 catalogId");
  }
  registry.set(catalog.catalogId, catalog);
}

/**
 * 加载 catalog（官方 API：loadCatalog）。
 *
 * <p>规范允许传远程 URL；这里只支持本地已注册的标识——组件实现就在前端包内，
 * 让服务端下发一个远程 schema 并不能变出新组件。
 */
export async function loadCatalog(catalogId: string): Promise<A2UICatalog> {
  const catalog = registry.get(catalogId);
  if (!catalog) {
    throw new Error(`未注册的 catalog：${catalogId}`);
  }
  return catalog;
}

/**
 * 校验组件是否符合 catalog 定义（官方 API：validateComponent）。
 *
 * <p>只校验目录里声明了的部分：组件是否存在、必填属性是否给了、枚举值是否合法。
 * 允许属性值是 PathValue —— 数据绑定的合法性在运行时按 dataModel 解析后再判断。
 */
export function validateComponent(
  catalog: A2UICatalog,
  componentName: string,
  componentProps: Record<string, unknown>,
): boolean {
  const definition = catalog.components?.[componentName];
  if (!definition) {
    return false;
  }
  for (const key of definition.required ?? []) {
    const value = componentProps[key];
    if (value === undefined || value === null || value === "") {
      return false;
    }
  }
  for (const [key, schema] of Object.entries(definition.properties ?? {})) {
    const value = componentProps[key];
    if (value === undefined || value === null) {
      continue;
    }
    // PathValue 交给运行时解析，这里不做类型判断
    if (typeof value === "object" && !Array.isArray(value)) {
      continue;
    }
    const type = (schema as { type?: string }).type;
    if (type === "string" && typeof value !== "string") return false;
    if (type === "number" && typeof value !== "number") return false;
    if (type === "boolean" && typeof value !== "boolean") return false;
    const allowed = (schema as { enum?: unknown[] }).enum;
    if (allowed && !allowed.includes(value)) return false;
  }
  return true;
}

/** 清空 catalog 缓存（官方 API：clearCatalogCache） */
export function clearCatalogCache(): void {
  registry.clear();
}

registerCatalog(LYnvoraCatalog);
