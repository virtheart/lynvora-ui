"use client";

import { useCallback, useEffect, useId } from "react";
import { usePrefersReducedMotion } from "@/components/use-reduced-motion";

// 首屏就绪状态：AppLoader 写入，FadeContent 消费
const declaredRoots = new Set<string>();
const settledRoots = new Set<string>();
let gpuWaiters: (() => void)[] = [];
let readyWaiters: (() => void)[] = [];
let appReady = false;

export function declareShaderRoot(id: string) {
  declaredRoots.add(id);
}

export function settleShaderRoot(id: string) {
  settledRoots.add(id);
  if (allShaderRootsSettled()) {
    const waiters = gpuWaiters;
    gpuWaiters = [];
    waiters.forEach((notify) => notify());
  }
}

export function hasShaderRoots() {
  return declaredRoots.size > 0;
}

export function allShaderRootsSettled() {
  return declaredRoots.size > 0 && declaredRoots.size === settledRoots.size;
}

export function whenGpuReady() {
  if (allShaderRootsSettled()) return Promise.resolve();
  return new Promise<void>((resolve) => {
    gpuWaiters.push(resolve);
  });
}

export function isAppReady() {
  return appReady;
}

export function markAppReady() {
  if (appReady) return;
  appReady = true;
  const waiters = readyWaiters;
  readyWaiters = [];
  waiters.forEach((notify) => notify());
}

// 返回取消订阅函数；已经就绪时同步执行回调
export function whenAppReady(onReady: () => void) {
  if (appReady) {
    onReady();
    return () => {};
  }
  readyWaiters.push(onReady);
  return () => {
    readyWaiters = readyWaiters.filter((entry) => entry !== onReady);
  };
}

// 背景组件用：向闸门声明自己是个着色器根节点，首帧画完（或 GPU 不可用）后销账。
// 减少动效时压根不挂 WebGPU，因此也不登记，免得闸门等一个永远不会来的首帧。
export function useShaderReadiness() {
  const rootId = useId();
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    if (reduced) return;
    declareShaderRoot(rootId);
  }, [rootId, reduced]);

  const onReady = useCallback(() => {
    settleShaderRoot(rootId);
  }, [rootId]);

  const onUnavailable = useCallback(
    (reason: unknown) => {
      console.warn("[AppLoader] GPU 不可用，跳过着色器首帧等待:", reason);
      settleShaderRoot(rootId);
    },
    [rootId],
  );

  return { reduced, onReady, onUnavailable };
}
