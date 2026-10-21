"use client";

import { useCallback, useState } from "react";
import AntdDark from "@/components/antd-dark";
import FadeContent from "@/components/FadeContent";
import ProgressHeader, { totalOf } from "./progress-header";
import ProgressList from "./progress-list";
import ProgressTabs from "./progress-tabs";
import { useProgress } from "../hooks/use-progress";
import BindResumeDialog from "./bind-resume-dialog";
import RecordEventDialog from "./record-event-dialog";
import type { Application } from "@/lib/types/progress";

// 页面容器：筛选、展开与弹窗状态只有这里持有，其余都是无状态展示件。
export default function ProgressView() {
  const { filters, patch, items, counts, funnel, loading, error, refresh } = useProgress();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [recording, setRecording] = useState<Application | null>(null);
  const [binding, setBinding] = useState<Application | null>(null);

  const toggle = useCallback((id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  }, []);

  // 列表只给 id，真正的记录对象在这里按 id 取出来交给弹窗
  const onRecord = useCallback(
    (id: string) => setRecording(items.find((app) => app.id === id) ?? null),
    [items],
  );

  const onBind = useCallback(
    (id: string) => setBinding(items.find((app) => app.id === id) ?? null),
    [items],
  );

  return (
    <AntdDark>
      <FadeContent blur duration={800} className="h-full">
        <div className="h-full overflow-y-auto rounded-2xl">
          <div className="flex flex-col gap-4 p-4 lg:p-6">
            <ProgressHeader funnel={funnel} counts={counts} />

            <ProgressTabs
              stage={filters.stage}
              counts={counts}
              total={totalOf(counts)}
              onChange={(stage) => patch({ stage })}
            />

            {error && <p className="text-xs text-rose-300">{error}</p>}

            <ProgressList
              items={items}
              loading={loading}
              expandedId={expandedId}
              onToggle={toggle}
              onRecord={onRecord}
              onBind={onBind}
            />
          </div>
        </div>
      </FadeContent>

      <RecordEventDialog
        app={recording}
        onClose={() => setRecording(null)}
        onSaved={refresh}
      />

      <BindResumeDialog
        app={binding}
        onClose={() => setBinding(null)}
        onBound={refresh}
      />
    </AntdDark>
  );
}
