import { Button, Input } from "antd";
import { Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";

const DEBOUNCE_MS = 250;

// 关键词草稿留在本组件：不然每敲一个字都会重渲染整棵筛选树和职位列表。
// 批次维度已经挪进筛选面板（届 + 招聘季两列），这里只留搜索框。
export default function JobsSearchBar({
  onKeyword,
}: {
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
        placeholder="搜索岗位或公司名称"
        value={keyword}
        onChange={(event) => setKeyword(event.target.value)}
        onPressEnter={submitNow}
      />
      <Button type="primary" className="shrink-0" onClick={submitNow}>
        搜索职位
      </Button>
    </div>
  );
}
