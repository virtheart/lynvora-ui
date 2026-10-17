"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useSyncExternalStore } from "react";

const BACK_LABELS: Record<string, string> = {
  "/jobs": "返回职位列表",
  "/progress": "返回求职进展",
};

// 详情页是整页预渲染的，用 useSearchParams 会把它推成 PPR（壳静态、内容流式补），
// 所以这里自己读地址栏：服务端没有 location，给空串，hydration 后换成真值。
const subscribeToLocation = (onChange: () => void) => {
  window.addEventListener("popstate", onChange);
  return () => window.removeEventListener("popstate", onChange);
};

function readSearch() {
  return window.location.search;
}

const readEmptySearch = () => "";

// from 只认这张白名单，不拿它直接拼 href：否则外链能把返回地址指到任意站点。
export default function DetailBackLink() {
  const search = useSyncExternalStore(
    subscribeToLocation,
    readSearch,
    readEmptySearch,
  );
  const from = new URLSearchParams(search).get("from") ?? "";
  const label = BACK_LABELS[from];

  return (
    <Link
      href={label ? from : "/jobs"}
      className="flex w-fit items-center gap-1.5 text-xs text-zinc-400 transition-colors hover:text-white"
    >
      <ArrowLeft size={14} />
      {label ?? "返回职位列表"}
    </Link>
  );
}
