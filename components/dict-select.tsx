"use client";

import { useMemo } from "react";
import { Select } from "antd";
import { retryDictionaries, useDictionaries } from "@/lib/services/dict-store";
import { cityGroups, industryGroups } from "@/lib/types/dict";

/**
 * 行业 / 城市选择器。
 *
 * <p>两个维度都有上百个可选项（行业 117 条、城市 388 条），所以不用芯片墙、也不用联动级联：
 * 一律「按上级分组 + 输入即搜 + 多选」。分组把可选项压到一眼能扫完的密度，
 * 搜索让人不必记住它在哪个省/哪个门类下面。
 */

type Props = {
  value: string[];
  onChange: (next: string[]) => void;
  className?: string;
  placeholder?: string;
};

function LoadingHint({ status }: { status: "idle" | "loading" | "ready" | "error" }) {
  if (status !== "error") return null;
  return (
    <button
      type="button"
      onClick={() => void retryDictionaries()}
      className="text-accent transition-opacity hover:opacity-80"
    >
      可选值加载失败，点此重试
    </button>
  );
}

/** 行业：门类作分组，组内第一项是「整类」，其余是大类 */
export function IndustrySelect({ value, onChange, className, placeholder }: Props) {
  const { industries, status } = useDictionaries();
  const options = useMemo(() => industryGroups(industries), [industries]);

  return (
    <Select
      className={className}
      mode="multiple"
      size="small"
      variant="filled"
      allowClear
      showSearch
      optionFilterProp="label"
      maxTagCount="responsive"
      loading={status === "loading"}
      placeholder={placeholder ?? "行业：可选整类，也可精确到子类"}
      value={value}
      options={options}
      onChange={onChange}
      notFoundContent={
        status === "error" ? (
          <div className="px-2 py-1 text-xs">
            <LoadingHint status={status} />
          </div>
        ) : status === "loading" ? (
          <div className="px-2 py-1 text-xs text-zinc-500">加载中…</div>
        ) : (
          <div className="px-2 py-1 text-xs text-zinc-500">没有匹配的行业</div>
        )
      }
    />
  );
}

/** 城市：省作分组，市可选；直辖市与港澳台单列一组 */
export function CitySelect({ value, onChange, className, placeholder }: Props) {
  const { regions, status } = useDictionaries();
  const options = useMemo(() => cityGroups(regions), [regions]);

  return (
    <Select
      className={className}
      mode="multiple"
      size="small"
      variant="filled"
      allowClear
      showSearch
      optionFilterProp="label"
      maxTagCount="responsive"
      loading={status === "loading"}
      placeholder={placeholder ?? "城市：输入省或市名搜索"}
      value={value}
      options={options}
      onChange={onChange}
      notFoundContent={
        status === "error" ? (
          <div className="px-2 py-1 text-xs">
            <LoadingHint status={status} />
          </div>
        ) : status === "loading" ? (
          <div className="px-2 py-1 text-xs text-zinc-500">加载中…</div>
        ) : (
          <div className="px-2 py-1 text-xs text-zinc-500">没有匹配的城市</div>
        )
      }
    />
  );
}
