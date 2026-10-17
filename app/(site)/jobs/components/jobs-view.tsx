"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import AntdDark from "@/components/antd-dark";
import FadeContent from "@/components/FadeContent";
import JobList from "./job-list";
import JobsFilterPanel from "./jobs-filter-panel";
import JobsHeader from "./jobs-header";
import JobsSearchBar from "./jobs-search-bar";
import JobsToolbar, { type JobsView as JobsViewMode } from "./jobs-toolbar";
import Panel from "@/components/panel";
import { useJobs } from "../hooks/use-jobs";
import { DEFAULT_FILTERS } from "@/lib/types/jobs";

// 页面容器：只有这一个组件持有交互状态，其余都是无状态展示件
export default function JobsView() {
  const {
    filters,
    patch,
    items,
    stats,
    applied,
    loading,
    lock,
    lockReason,
    ended,
    loadMore,
  } = useJobs();
  const [view, setView] = useState<JobsViewMode>("grid");
  const router = useRouter();

  // 被权益挡住时的唯一出口：没登录去登录，登录了去开通页
  const unlock = () =>
    router.push(lockReason === "membership" ? "/benefits" : "/login");

  return (
    <FadeContent blur duration={800} className="h-full">
      <AntdDark>
        <div className="h-full overflow-y-auto rounded-2xl">
          <div className="flex flex-col gap-4 p-6">
            <JobsHeader stats={stats} applied={applied} />

            <Panel className="p-3">
              <JobsSearchBar
                batch={filters.batch}
                onBatchChange={(batch) => patch({ batch })}
                onKeyword={(keyword) => patch({ keyword })}
              />
            </Panel>

            <JobsFilterPanel filters={filters} onPatch={patch} />

            <JobsToolbar
              sort={filters.sort}
              onSortChange={(sort) => patch({ sort })}
              hideClosed={filters.hideClosed}
              onHideClosedChange={(hideClosed) => patch({ hideClosed })}
              view={view}
              onViewChange={setView}
            />

            <JobList
              jobs={items}
              view={view}
              loading={loading}
              ended={ended}
              lock={lock}
              onUnlock={unlock}
              onLoadMore={loadMore}
              onResetFilters={() => patch(DEFAULT_FILTERS)}
            />
          </div>
        </div>
      </AntdDark>
    </FadeContent>
  );
}
