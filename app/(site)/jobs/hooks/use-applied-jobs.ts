"use client";

import { useMemo } from "react";

/**
 * 职位库只关心「哪些岗位我已经发起过投递」。那份事实在求职进展里，
 * 数据层就位前没有来源，先给空表——接口接上后换成对进展数据的真实订阅。
 */
export function useAppliedJobIds(): Set<string> {
  return useMemo(() => new Set<string>(), []);
}
