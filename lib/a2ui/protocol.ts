/**
 * A2UI v0.9 协议类型（与服务端下发的命令一一对应）。
 *
 * <p>命令集来自官方规范：createSurface / updateComponents / updateDataModel /
 * deleteSurface。组件本身只有 id、component 两个必填字段，其余属性既可以是字面量，
 * 也可以是 {@link PathValue}（指向 surface 的 dataModel）。
 */

export type PathValue = { path: string };

export type BaseComponent = {
  id: string;
  component: string;
  child?: string;
  children?: string[];
  [prop: string]: unknown;
};

export type A2UICommand =
  | {
      version: "v0.9";
      createSurface: { surfaceId: string; catalogId: string };
    }
  | {
      version: "v0.9";
      updateComponents: { surfaceId: string; components: BaseComponent[] };
    }
  | {
      version: "v0.9";
      updateDataModel: { surfaceId: string; path: string; value: unknown };
    }
  | {
      version: "v0.9";
      deleteSurface: { surfaceId: string };
    };

export type A2UICommandPayload = { commands: A2UICommand[] };

/** Catalog 里的单个组件定义：JSON Schema 的子集，够表达 props 与必填项 */
export type CatalogComponent = {
  type: "object";
  properties?: Record<string, Record<string, unknown>>;
  required?: string[];
  [key: string]: unknown;
};

export type A2UICatalog = {
  $schema?: string;
  $id?: string;
  title?: string;
  description?: string;
  catalogId?: string;
  components?: Record<string, CatalogComponent>;
  functions?: Record<string, unknown>;
  $defs?: Record<string, unknown>;
};

/** action 事件结构：context 为触发时的数据模型快照（官方定义） */
export type ActionPayload = {
  name: string;
  surfaceId: string;
  context: Record<string, unknown>;
};

/** 单个 surface 的运行时状态 */
export type Surface = {
  surfaceId: string;
  catalogId: string;
  components: Map<string, BaseComponent>;
  data: Record<string, unknown>;
};
