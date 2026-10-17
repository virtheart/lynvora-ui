import { Button, Input, Select } from "antd";
import { Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { BATCHES } from "@/lib/types/jobs";

const DEBOUNCE_MS = 250;

// 关键词草稿留在本组件：不然每敲一个字都会重渲染整棵筛选树和职位列表
export default function JobsSearchBar({
  batch,
  onBatchChange,
  onKeyword,
}: {
  batch: string[];
  onBatchChange: (value: string[]) => void;
  onKeyword: (value: string) => void;
}) {
  const [keyword, setKeyword] = useState("");
  const commit = useRef(onKeyword);
  const mounted = useRef(false);

  useEffect(() => {
    commit.current = onKeyword;
  });

  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    const timer = setTimeout(() => commit.current(keyword), DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [keyword]);

  const submitNow = () => commit.current(keyword);

  return (
    <div className="flex items-center gap-3">
      <Input
        id="jobs-keyword"
        className="min-w-0 flex-1"
        allowClear
        variant="filled"
        prefix={<Search size={16} className="text-zinc-500" />}
        placeholder="搜索公司、岗位或关键词"
        value={keyword}
        onChange={(event) => setKeyword(event.target.value)}
        onPressEnter={submitNow}
      />
      <Select
        className="w-44 shrink-0"
        mode="multiple"
        allowClear
        variant="filled"
        placeholder="批次"
        value={batch}
        options={BATCHES.map((value) => ({ value, label: value }))}
        onChange={onBatchChange}
      />
      <Button type="primary" className="shrink-0" onClick={submitNow}>
        搜索职位
      </Button>
    </div>
  );
}
