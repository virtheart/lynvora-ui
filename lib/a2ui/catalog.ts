import { registerCatalog, type Catalog, type CatalogComponent } from "@ant-design/x-card";

/**
 * 会话卡片目录，按 A2UI v0.9 的 Catalog 结构声明。
 *
 * <p>XCard 在 createSurface 时按 catalogId 加载目录，组件属性则来自
 * updateComponents；这里只描述组件允许接收哪些属性。属性 schema 不含
 * {@code required: ["component"]}：官方转换器会剥掉 component 字段，
 * 把结构字段写进必填只会让每次渲染都报一条假警告。
 */

export const LYNVORA_CATALOG_ID = "lynvora.chat.v1";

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
  description: "点击后回传的 action 事件，context 支持字面量与路径绑定",
  type: "object",
  properties: {
    event: {
      type: "object",
      properties: {
        name: { type: "string" },
        context: { type: "object" },
      },
      required: ["name"],
    },
  },
  required: ["event"],
};

const VISIBLE = {
  description: "是否渲染；绑定 false 时整棵子树不渲染",
  type: "boolean",
};

function define(name: string, properties: Record<string, unknown>): CatalogComponent {
  return {
    type: "object",
    properties: {
      component: { const: name },
      ...properties,
      visible: VISIBLE,
    },
    additionalProperties: true,
  };
}

export const LYnvoraCatalog: Catalog = {
  $schema: "https://json-schema.org/draft/2020-12/schema",
  $id: LYNVORA_CATALOG_ID,
  catalogId: LYNVORA_CATALOG_ID,
  title: "Lynvora 会话卡片目录",
  description: "岗位推荐、简历与会员相关的会话内富展示组件",
  components: {
    Card: define("Card", {
      title: TEXT,
      subtitle: TEXT,
      child: CHILD,
      children: CHILDREN,
    }),
    Column: define("Column", {
      children: CHILDREN,
      gap: { type: "number", description: "子元素间距（px）" },
    }),
    Row: define("Row", {
      children: CHILDREN,
      gap: { type: "number" },
      justify: {
        type: "string",
        enum: ["flex-start", "center", "flex-end", "space-between", "space-around"],
      },
      align: { type: "string", enum: ["flex-start", "center", "flex-end", "stretch"] },
      wrap: { type: "boolean" },
    }),
    Text: define("Text", {
      text: TEXT,
      variant: { type: "string", enum: ["h3", "h4", "body", "caption"] },
      weight: { type: "string", enum: ["regular", "medium", "semibold"] },
      color: { type: "string", enum: ["default", "secondary", "success", "warning", "danger"] },
    }),
    Tag: define("Tag", {
      text: TEXT,
      color: {
        type: "string",
        enum: ["default", "blue", "purple", "orange", "green", "red", "cyan", "gold"],
      },
    }),
    Button: define("Button", {
      label: TEXT,
      variant: { type: "string", enum: ["primary", "default", "text"] },
      size: { type: "string", enum: ["small", "middle"] },
      disabled: { type: "boolean" },
      danger: { type: "boolean" },
      action: ACTION,
    }),
    Divider: define("Divider", {}),
    Image: define("Image", {
      url: TEXT,
      alt: { type: "string" },
      width: { type: "number" },
      height: { type: "number" },
    }),
    Link: define("Link", {
      text: TEXT,
      url: TEXT,
    }),
  },
  functions: {},
};

registerCatalog(LYnvoraCatalog);
