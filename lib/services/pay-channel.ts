"use client";

import { api } from "@/lib/http";

/** 支付渠道参数管理（管理员）。密钥只上报是否已配置，永不回显原值 */

export type PayChannelKey = "alipay" | "wechat";

export type PayChannelItem = {
  cfgKey: string;
  label: string;
  description: string | null;
  valueType: "string" | "number" | "boolean" | "secret";
  sort: number;
  /** secret 类型：是否已配置过值 */
  configured: boolean;
  /** 非 secret 类型的当前值；secret 一律为 null */
  value: string | null;
};

export function fetchChannelParams(channel: PayChannelKey) {
  return api<PayChannelItem[]>(`/pay/channel/${channel}`);
}

/**
 * 批量更新渠道参数。
 *
 * <p>secret 传空串表示「不修改」——打开页面再保存不该把密钥洗掉。
 */
export function updateChannelParams(
  channel: PayChannelKey,
  items: { cfgKey: string; cfgValue: string }[],
) {
  return api<void>(`/pay/channel/${channel}`, {
    method: "PUT",
    body: JSON.stringify(items),
  });
}
