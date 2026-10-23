import type { ActionPayload, XAgentCommand_v0_9 } from "@ant-design/x-card";

/**
 * 会话卡片协议：直接沿用 @ant-design/x-card 的 A2UI v0.9 类型，
 * 不再维护一份形状相近的自建定义。
 */
export type A2UICommand = XAgentCommand_v0_9;

export type { ActionPayload };

export type A2UICommandPayload = { commands: A2UICommand[] };

/** updateComponents 里的单个节点；只用于历史数据的兼容处理 */
export type A2UIComponent = {
  id: string;
  component: string;
  child?: string;
  children?: string[];
  action?: {
    event?: { name?: string; context?: Record<string, unknown> };
    [key: string]: unknown;
  };
  [key: string]: unknown;
};
