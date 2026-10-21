"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Modal } from "antd";
import { FileText } from "lucide-react";
import AntdDark from "@/components/antd-dark";
import FadeContent from "@/components/FadeContent";
import Panel from "@/components/panel";
import { rollbackResume, saveResumeVersion } from "@/lib/services/resume";
import type { ResumeListItem } from "@/lib/types/resume";
import { useResumes } from "../hooks/use-resumes";
import CreateResumeDialog from "./create-resume-dialog";
import ResumeCard from "./resume-card";
import ResumeListHeader from "./resume-list-header";
import ResumeToolbar from "./resume-toolbar";
import VersionHistoryDrawer from "./version-history-drawer";

/**
 * 我的简历：列表、搜索排序、新建、复制删除与版本抽屉都在这一层编排。
 * 卡片只负责展示与把操作意图传回来。
 */
export default function ResumeListView() {
  const router = useRouter();
  const {
    quota,
    resumes,
    total,
    loading,
    error,
    keyword,
    setKeyword,
    sort,
    setSort,
    refresh,
    remove,
    duplicate,
  } = useResumes();
  const [createOpen, setCreateOpen] = useState(false);
  const [versionItem, setVersionItem] = useState<ResumeListItem | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");

  const run = async (id: string, action: () => Promise<void>) => {
    setBusyId(id);
    setActionError("");
    try {
      await action();
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "操作失败。");
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = (item: ResumeListItem) => {
    Modal.confirm({
      title: `删除简历：${item.title}`,
      content: "简历与全部版本会一起删除，名额随之释放。已关联的投递记录会保留标题快照。",
      okText: "删除",
      okButtonProps: { danger: true },
      cancelText: "取消",
      onOk: () => run(item.id, () => remove(item)),
    });
  };

  const duplicateItem = (item: ResumeListItem) =>
    run(item.id, async () => {
      await duplicate(item);
    });

  const saveVersionOf = async (item: ResumeListItem) => {
    await saveResumeVersion(item.id);
    setVersionItem((prev) =>
      prev ? { ...prev, draftDirty: false, versionCount: prev.versionCount + 1 } : prev,
    );
    await refresh();
  };

  const rollbackOf = async (item: ResumeListItem, versionNo: number) => {
    await rollbackResume(item.id, versionNo);
    setVersionItem((prev) =>
      prev ? { ...prev, draftDirty: false, versionCount: prev.versionCount + 1 } : prev,
    );
    await refresh();
  };

  return (
    <FadeContent blur duration={800} className="h-full">
      <AntdDark>
        <div className="h-full overflow-y-auto rounded-2xl">
          <div className="flex flex-col gap-5 p-4 lg:p-6">
            <ResumeListHeader quota={quota} onCreate={() => setCreateOpen(true)} />

            {total > 0 && (
              <ResumeToolbar
                keyword={keyword}
                onKeyword={setKeyword}
                sort={sort}
                onSort={setSort}
                total={total}
                shown={resumes.length}
              />
            )}

            {error && <p className="text-xs text-rose-300">{error}</p>}
            {actionError && <p className="text-xs text-rose-300">{actionError}</p>}

            {loading && <p className="text-xs text-zinc-500">读取中…</p>}

            {!loading && total === 0 && !error && (
              <Panel className="flex flex-col items-center px-6 py-16 text-center">
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/[0.04] text-zinc-500">
                  <FileText size={22} />
                </span>
                <h2 className="mt-4 text-sm font-medium text-white">还没有简历</h2>
                <p className="mt-1.5 max-w-sm text-xs leading-5 text-zinc-500">
                  从个人信息或空白开始，选一套模板先成稿；之后可以按岗位改、保存多个版本。
                </p>
                <div className="mt-4 flex gap-2">
                  <Button onClick={() => router.push("/resume/templates")}>逛模板库</Button>
                  <Button type="primary" onClick={() => setCreateOpen(true)}>
                    新建简历
                  </Button>
                </div>
              </Panel>
            )}

            {!loading && total > 0 && resumes.length === 0 && (
              <p className="py-8 text-center text-xs text-zinc-500">
                没有匹配“{keyword.trim()}”的简历。
              </p>
            )}

            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {resumes.map((item) => (
                <ResumeCard
                  key={item.id}
                  item={item}
                  busy={busyId === item.id}
                  onVersions={() => setVersionItem(item)}
                  onDuplicate={() => void duplicateItem(item)}
                  onDelete={() => confirmDelete(item)}
                />
              ))}
            </div>
          </div>
        </div>

        {createOpen && (
          <CreateResumeDialog
            open
            onClose={() => setCreateOpen(false)}
            onCreated={(resume) => {
              setCreateOpen(false);
              router.push(`/resume/${resume.id}`);
            }}
          />
        )}

        {versionItem && (
          <VersionHistoryDrawer
            resumeId={versionItem.id}
            open
            editable={versionItem.editable}
            draftDirty={versionItem.draftDirty}
            quota={quota}
            onClose={() => setVersionItem(null)}
            onSaveVersion={() => saveVersionOf(versionItem)}
            onRollback={(versionNo) => rollbackOf(versionItem, versionNo)}
          />
        )}
      </AntdDark>
    </FadeContent>
  );
}
