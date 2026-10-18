"use client";

import { useMemo, useState } from "react";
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
import BottomSheet from "@/components/bottom-sheet";
import { Button } from "antd";
import { SlidersHorizontal } from "lucide-react";

// 页面容器：只有这一个组件持有交互状态，其余都是无状态展示件
export default function JobsView() {
  const {
    filters,
    patch,
    items,
    stats,
    applied,
    loading,
    error,
    lock,
    lockReason,
    ended,
    loadMore,
  } = useJobs();
  const [view, setView] = useState<JobsViewMode>("grid");
  const [filterOpen, setFilterOpen] = useState(false);

  // 手机上筛选收进弹层，按钮上标出「有几个条件在生效」，避免用户以为没筛过
  const activeFilterCount = useMemo(
    () =>
      filters.industry.length +
      filters.city.length +
      filters.education.length +
      filters.ownership.length +
      (filters.batchYear ? 1 : 0) +
      (filters.batchSeason ? 1 : 0),
    [filters],
  );
  const router = useRouter();

  // 被权益挡住时的唯一出口：没登录去登录，登录了去开通页
  const unlock = () =>
    router.push(lockReason === "membership" ? "/benefits" : "/login");

  return (
    <FadeContent blur duration={800} className="h-full">
      <AntdDark>
        <div className="h-full overflow-y-auto rounded-2xl">
          <div className="flex flex-col gap-4 p-4 lg:p-6">
            <JobsHeader stats={stats} applied={applied} />

            <Panel className="p-3">
              <JobsSearchBar
                onKeyword={(keyword) => patch({ keyword })}
                trailing={
                  <span className="lg:hidden">
                    {/* antd 的未分层样式会压过 Tailwind 的 lg:hidden，所以用普通 span 包一层来控制显隐 */}
                    <Button
                      className="relative shrink-0"
                      icon={<SlidersHorizontal size={16} />}
                      aria-label="筛选"
                      onClick={() => setFilterOpen(true)}
                    >
                      {activeFilterCount > 0 && (
                        <span className="absolute -top-1.5 -right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] text-white">
                          {activeFilterCount}
                        </span>
                      )}
                    </Button>
                  </span>
                }
              />
            </Panel>

            {/* 桌面端筛选常驻；手机上收进底部弹层，先把列表露出来 */}
            <div className="hidden lg:block">
              <JobsFilterPanel filters={filters} onPatch={patch} />
            </div>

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
              error={error}
              lock={lock}
              onUnlock={unlock}
              onLoadMore={loadMore}
              onResetFilters={() => patch(DEFAULT_FILTERS)}
            />
          </div>
        </div>
      {/* 筛选弹层：内容与桌面面板同一份 */}
      <BottomSheet open={filterOpen} title="筛选" onClose={() => setFilterOpen(false)}>
        <JobsFilterPanel filters={filters} onPatch={patch} />
        <Button block className="mt-3" onClick={() => setFilterOpen(false)}>
          查看结果
        </Button>
      </BottomSheet>
      </AntdDark>
    </FadeContent>
  );
}
