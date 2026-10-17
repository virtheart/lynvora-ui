"use client";

import { useEffect, useSyncExternalStore } from "react";
import { fetchDict, fetchRegions } from "@/lib/services/dict";
import { DICT_INDUSTRY, type DictNode, type RegionNode } from "@/lib/types/dict";

/**
 * 字典与行政区划的全局缓存。
 *
 * <p>筛选面板、发布表单、详情页都要读同一份可选值；各拉一遍就是几百 KB 的重复请求。
 * 这里沿用 auth / billing 那套外部 store：拉一次、全站共用。
 *
 * <p>这两份是公开参考数据，与用户无关，所以不绑 ownerId，也不随登录态失效——
 * 退出登录后照样能用（岗位库本来就是匿名可看的）。
 */

export type DictState = {
  industries: DictNode[];
  regions: RegionNode[];
  status: "idle" | "loading" | "ready" | "error";
  error: string | null;
};

/** 服务端渲染只能拿到空表：字典是客户端取回来的，SSR 阶段没有数据也不会错 */
const EMPTY: DictState = { industries: [], regions: [], status: "idle", error: null };

let state: DictState = EMPTY;
let inflight: Promise<void> | null = null;
const listeners = new Set<() => void>();

function emit(next: DictState) {
  state = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useDictionaries(): DictState {
  const snapshot = useSyncExternalStore(subscribe, () => state, () => EMPTY);

  // 首个读它的组件负责触发加载；后面进来的直接吃缓存或搭上同一趟请求
  useEffect(() => {
    void loadDictionaries();
  }, []);

  return snapshot;
}

/**
 * 拉一次字典与行政区划。并发调用会合到同一个 Promise（筛选面板 + 表单同时挂载时只发一轮请求）。
 *
 * <p>失败后不自动重试：把状态置成 error，由界面给一个重试入口——
 * 静默重试会在断网时变成一串无用请求。
 */
export function loadDictionaries(): Promise<void> {
  if (state.status === "ready") return Promise.resolve();
  if (inflight) return inflight;

  emit({ ...state, status: "loading", error: null });
  inflight = Promise.all([fetchDict(DICT_INDUSTRY), fetchRegions()])
    .then(([industries, regions]) => {
      emit({ industries, regions, status: "ready", error: null });
    })
    .catch((cause: unknown) => {
      emit({
        ...state,
        status: "error",
        error: cause instanceof Error ? cause.message : "可选值加载失败",
      });
    })
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

/** 失败后的重试入口；成功后所有读它的组件自动重渲染 */
export function retryDictionaries(): Promise<void> {
  if (state.status === "error") {
    state = EMPTY;
  }
  return loadDictionaries();
}
