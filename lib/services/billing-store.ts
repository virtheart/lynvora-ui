"use client";

import { useSyncExternalStore } from "react";
import { fetchMyCredits, fetchMyMembership } from "@/lib/services/billing";
import type { AgentCredit, Membership } from "@/lib/types/billing";

/**
 * 会员与额度的全局缓存。
 *
 * <p>账号弹窗挂在侧栏上、权益页在另一条路由，两处都要读同一份数据；各拉一遍不但多打两次接口，
 * 买完额度还会出现「弹窗里还是旧余额」。这里按 auth store 的同一套路（外部 store + 订阅）收口：
 * 拉一次、改一处，所有读它的组件一起更新。
 *
 * <p>缓存绑在用户 ID 上：退出后换一个账号登录，上一个人的余额不能还摆在弹窗里。
 * 不存 token，也不判断登录——没登录时调用会 401，http 层会顺手清掉登录态。
 */

export type BillingState = {
  ownerId: string | null;
  membership: Membership | null;
  credits: AgentCredit | null;
  loaded: boolean;
};

/** 服务端渲染只能用这份常量：模块级可变状态在 Node 上跨请求共享，绝不能把某个用户的数据 SSR 给别人 */
const EMPTY: BillingState = { ownerId: null, membership: null, credits: null, loaded: false };

let state: BillingState = EMPTY;
let inflight: Promise<void> | null = null;
const listeners = new Set<() => void>();

function emit(next: BillingState) {
  state = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useBilling(): BillingState {
  return useSyncExternalStore(subscribe, () => state, () => EMPTY);
}

/** 首次进入时拉一次；同一个人已有数据就不再打接口，除非显式 {@link reloadBilling} */
export function loadBilling(ownerId: string): Promise<void> {
  if (state.ownerId !== ownerId) {
    // 换人了：先清空，别让上一个人的会员与余额在新账号下显示
    emit({ ...EMPTY, ownerId });
  }
  if (state.loaded) return Promise.resolve();
  return reloadBilling(ownerId);
}

/** 强制回源。买完会员或额度后也用它，把权益页与账号弹窗一次刷新 */
export function reloadBilling(ownerId: string): Promise<void> {
  inflight ??= Promise.all([fetchMyMembership(), fetchMyCredits()])
    .then(([membership, credits]) => {
      // 请求在飞时换了人：结果属于上一个人，丢弃
      if (state.ownerId !== ownerId) return;
      emit({ ownerId, membership, credits, loaded: true });
    })
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

/** 订阅成功后把新会员就地写回，不必等下一次回源 */
export function applyMembership(membership: Membership): void {
  emit({ ...state, membership, loaded: true });
}
