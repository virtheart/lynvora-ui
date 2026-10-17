import { Button, Empty, Skeleton } from "antd";
import { Lock } from "lucide-react";
import { useEffect, useRef } from "react";
import type { Job, JobLock } from "@/lib/types/jobs";
import JobCard from "./job-card";
import JobRow from "./job-row";
import type { JobsView } from "./jobs-toolbar";

const GRID = "grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-3";
const LIST = "flex flex-col gap-2";

function CardSkeleton() {
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
      <Skeleton active title={{ width: "55%" }} paragraph={{ rows: 2 }} />
    </div>
  );
}

export default function JobList({
  jobs,
  view,
  loading,
  ended,
  lock,
  onUnlock,
  onLoadMore,
  onResetFilters,
}: {
  jobs: Job[];
  view: JobsView;
  loading: boolean;
  ended: boolean;
  lock?: JobLock;
  onUnlock: () => void;
  onLoadMore: () => void;
  onResetFilters: () => void;
}) {
  const sentinel = useRef<HTMLDivElement>(null);
  const inView = useRef(false);
  const layout = view === "grid" ? GRID : LIST;

  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        inView.current = entries.some((entry) => entry.isIntersecting);
        if (inView.current) onLoadMore();
      },
      { rootMargin: "320px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [onLoadMore]);

  // IntersectionObserver 只在相交状态变化时回调；若追加一页后哨兵仍在视口里
  // （大屏、短页），就永远不会再触发，这里手动补一次直到哨兵被顶出去
  useEffect(() => {
    if (inView.current) onLoadMore();
  }, [jobs.length, onLoadMore]);

  if (loading) {
    return (
      <div className={layout}>
        {Array.from({ length: 12 }, (_, index) => (
          <CardSkeleton key={index} />
        ))}
      </div>
    );
  }

  if (!jobs.length) {
    // 空结果不能是死路：筛出来的空和库里没有是两回事，先给一条能走回去的路
    return (
      <div className="flex flex-col items-center gap-3 py-20">
        <Empty description="没有符合这些条件的岗位" />
        <Button size="small" onClick={onResetFilters}>
          清空筛选条件
        </Button>
      </div>
    );
  }

  return (
    <>
      <div className={layout}>
        {jobs.map((job) =>
          view === "grid" ? (
            <JobCard key={job.id} job={job} />
          ) : (
            <JobRow key={job.id} job={job} />
          ),
        )}
      </div>
      <div ref={sentinel} aria-hidden className="h-px" />
      {lock && lock.hidden > 0 ? (
        // 被权益挡住的条数要报出来：用户得知道库里还有货，而不是"翻完了"
        <div className="mt-4 flex flex-col items-center gap-3 rounded-xl border border-dashed border-white/15 bg-white/[0.02] px-6 py-8 text-center">
          <Lock size={16} className="text-zinc-500" />
          <p className="text-sm text-zinc-300">
            还有 {lock.hidden} 条岗位
            {lock.reason === "membership" ? "与全部公告、投递地址" : ""}
            {lock.reason === "membership" ? "为会员权益" : "需要登录后查看"}
          </p>
          <Button type="primary" size="small" onClick={onUnlock}>
            {lock.reason === "membership" ? "开通会员" : "登录查看"}
          </Button>
        </div>
      ) : (
        ended && (
          <p className="py-3 text-center text-xs text-zinc-600">
            没有更多岗位了
          </p>
        )
      )}
    </>
  );
}
