"use client";

import { Input, Select } from "antd";
import { Search } from "lucide-react";
import { RESUME_SORTS, type ResumeSort } from "../hooks/use-resumes";

/** 列表工具条：搜索标题/目标岗位，排序只在本地生效。 */
export default function ResumeToolbar({
  keyword,
  onKeyword,
  sort,
  onSort,
  total,
  shown,
}: {
  keyword: string;
  onKeyword: (value: string) => void;
  sort: ResumeSort;
  onSort: (value: ResumeSort) => void;
  total: number;
  shown: number;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Input
        allowClear
        value={keyword}
        onChange={(event) => onKeyword(event.target.value)}
        prefix={<Search size={14} className="text-zinc-500" />}
        placeholder="搜索标题或目标岗位"
        className="max-w-xs"
      />
      <Select
        value={sort}
        onChange={onSort}
        options={RESUME_SORTS}
        className="w-32"
        aria-label="排序方式"
      />
      <span className="ml-auto text-[11px] text-zinc-500">
        {keyword.trim() ? `${shown} / ${total} 份` : `共 ${total} 份`}
      </span>
    </div>
  );
}
