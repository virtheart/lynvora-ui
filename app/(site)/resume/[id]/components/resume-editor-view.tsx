"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Button, Modal, Segmented, Skeleton, Tag } from "antd";
import { Download, Eye, FileText, Lock, PencilLine, RefreshCw } from "lucide-react";
import AntdDark from "@/components/antd-dark";
import { targetLabel } from "@/lib/resume-format";
import type { ResumeSectionKey } from "@/lib/types/resume";
import { useResumeEditor } from "../hooks/use-resume-editor";
import BasicsForm from "./basics-form";
import EditorHeader from "./editor-header";
import EditorPreview from "./editor-preview";
import ImportProfileDialog from "./import-profile-dialog";
import SaveVersionDialog from "./save-version-dialog";
import SectionEditor from "./section-editor";
import SectionNav from "./section-nav";
import TemplatePickerDialog from "./template-picker-dialog";
import VersionHistoryDrawer from "../../components/version-history-drawer";

/**
 * 编辑器页面：唯一持有弹窗/抽屉开关，内容状态全部来自 useResumeEditor。
 * 离开、换模板、导入、存版本、打印之前都先 flush，避免版本快照落后于眼前内容。
 */
export default function ResumeEditorView() {
  const params = useParams<{ id: string }>();
  const id = params.id ?? "";
  const router = useRouter();
  const editor = useResumeEditor(id);

  const [importOpen, setImportOpen] = useState(false);
  const [templateOpen, setTemplateOpen] = useState(false);
  const [saveVersionOpen, setSaveVersionOpen] = useState(false);
  const [versionsOpen, setVersionsOpen] = useState(false);
  const [limitOpen, setLimitOpen] = useState(false);
  const [actionError, setActionError] = useState("");
  const [mobileView, setMobileView] = useState<"form" | "preview">("form");
  const [conflictDismissed, setConflictDismissed] = useState(false);
  const [reloading, setReloading] = useState(false);

  const {
    detail,
    data,
    presentation,
    status,
    updateData,
    updatePresentation,
    saveNow,
  } = editor;
  const readOnly = Boolean(detail && !detail.editable);

  const goBack = useCallback(async () => {
    const ok = await saveNow();
    if (!ok) return;
    router.push("/resume");
  }, [saveNow, router]);

  const openAi = useCallback(async () => {
    const ok = await saveNow();
    if (!ok) return;
    const params = new URLSearchParams({ page: "resume-editor", resumeId: id });
    if (detail) params.set("versionNo", String(detail.versionCount));
    router.push(`/chat?${params.toString()}`);
  }, [saveNow, id, router, detail]);

  const openPreview = useCallback(async () => {
    // 先同步开窗，等 flush 完再改地址，避免异步之后被浏览器拦下
    const win = window.open("about:blank", "_blank");
    if (win) win.opener = null;
    const ok = await saveNow();
    if (!ok) {
      win?.close();
      return;
    }
    const url = `/resume/${id}/preview`;
    if (win) {
      win.location.href = url;
    } else {
      window.open(url, "_blank", "noopener");
    }
  }, [saveNow, id]);

  const rename = useCallback(
    async (title: string) => {
      setActionError("");
      try {
        await editor.rename(title);
      } catch (cause) {
        setActionError(cause instanceof Error ? cause.message : "修改标题失败。");
        throw cause;
      }
    },
    [editor],
  );

  const openSaveVersion = () => {
    if (!detail) return;
    const limit = detail.quota.versionLimit;
    if (limit !== null && detail.versionCount >= limit) {
      setLimitOpen(true);
      return;
    }
    setSaveVersionOpen(true);
  };

  const reloadConflict = async () => {
    setReloading(true);
    setConflictDismissed(false);
    try {
      await editor.reload();
    } finally {
      setReloading(false);
    }
  };

  const toggleSection = (key: ResumeSectionKey) => {
    updatePresentation((prev) => ({
      sections: prev.sections.map((section) =>
        section.key === key ? { ...section, visible: !section.visible } : section,
      ),
    }));
  };

  const moveSection = (index: number, direction: -1 | 1) => {
    updatePresentation((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.sections.length) return prev;
      const sections = [...prev.sections];
      [sections[index], sections[target]] = [sections[target], sections[index]];
      return { ...prev, sections };
    });
  };

  if (editor.loading && !detail) {
    return (
      <AntdDark>
        <div className="flex h-full flex-col gap-4 overflow-y-auto rounded-2xl p-4 lg:p-6">
          <Skeleton active title={{ width: "30%" }} paragraph={{ rows: 1 }} />
          <Skeleton active title={{ width: "22%" }} paragraph={{ rows: 6 }} />
        </div>
      </AntdDark>
    );
  }

  if (!detail || !data || !presentation) {
    return (
      <AntdDark>
        <div className="flex h-full flex-col items-center justify-center gap-3 rounded-2xl px-6 text-center">
          <FileText size={22} className="text-zinc-500" />
          <p className="text-sm font-medium text-zinc-200">读不到这份简历</p>
          <p className="max-w-md text-xs leading-5 text-zinc-500">
            {editor.error || "简历可能已被删除，或链接不正确。"}
          </p>
          <div className="mt-1 flex gap-2">
            <Link href="/resume">
              <Button>返回我的简历</Button>
            </Link>
            <Button icon={<RefreshCw size={13} />} onClick={() => void editor.reload()}>
              重试
            </Button>
          </div>
        </div>
      </AntdDark>
    );
  }

  const canSaveVersion = detail.editable
    && (detail.draftDirty || status === "dirty" || status === "saving" || status === "error");

  return (
    <AntdDark>
      <div className="h-full overflow-y-auto rounded-2xl">
        <div className="flex min-h-full flex-col p-4 lg:p-6">
          <EditorHeader
            key={detail.title}
            title={detail.title}
            status={status}
            disabled={readOnly}
            canSaveVersion={canSaveVersion}
            onBack={() => void goBack()}
            onRename={rename}
            onSaveVersion={openSaveVersion}
            onTemplates={() => setTemplateOpen(true)}
            onVersions={() => setVersionsOpen(true)}
            onPreview={() => void openPreview()}
            onAi={() => void openAi()}
          />

          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10.5px] text-zinc-500">
            <span>{detail.templateName}</span>
            <span aria-hidden>·</span>
            <span>v{detail.versionCount}</span>
            {detail.targetPositionLabel && (
              <>
                <span aria-hidden>·</span>
                <span>{targetLabel(detail.targetPositionLabel)}</span>
              </>
            )}
            {detail.draftDirty && (
              <Tag variant="filled" className="!m-0 !bg-amber-400/10 !text-[10px] !text-amber-300">
                草稿未存版本
              </Tag>
            )}
          </div>

          {readOnly && (
            <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg border border-amber-400/20 bg-amber-400/[0.06] px-3 py-2.5">
              <Lock size={14} className="shrink-0 text-amber-300" />
              <p className="min-w-0 flex-1 text-[11px] leading-5 text-amber-200">
                会员已到期，这份简历目前只读。已保存的版本仍可查看和打印；续费后可以继续编辑。
                到期后只有最近编辑的一份简历保持可编辑。
              </p>
              <Link href="/benefits">
                <Button size="small">续费会员</Button>
              </Link>
            </div>
          )}

          {editor.saveError && (
            <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg border border-rose-400/20 bg-rose-400/[0.06] px-3 py-2.5">
              <p className="min-w-0 flex-1 text-[11px] leading-5 text-rose-200">{editor.saveError}</p>
              <Button size="small" loading={status === "saving"} onClick={() => void editor.saveNow()}>
                重试保存
              </Button>
            </div>
          )}

          {actionError && (
            <p className="mt-3 rounded-lg border border-rose-400/20 bg-rose-400/[0.06] px-3 py-2 text-[11px] text-rose-200">
              {actionError}
            </p>
          )}

          <div className="mt-4 flex flex-col gap-4 xl:flex-row">
            <aside className="hidden w-36 shrink-0 self-start xl:sticky xl:top-[68px] xl:block">
              <SectionNav
                presentation={presentation}
                disabled={readOnly}
                onToggle={toggleSection}
                onMove={moveSection}
              />
              <Button
                size="small"
                block
                icon={<Download size={13} />}
                className="mt-4"
                disabled={readOnly}
                onClick={() => setImportOpen(true)}
              >
                导入个人信息
              </Button>
              <p className="mt-2 px-1 text-[10px] leading-4 text-zinc-600">
                导入会替换选中章节，并生成一个可回退的版本。
              </p>
            </aside>

            <div className="min-w-0 flex-1">
              <div className="mb-3 flex items-center justify-between gap-2 xl:hidden">
                <Segmented
                  size="small"
                  value={mobileView}
                  onChange={(value) => setMobileView(value as "form" | "preview")}
                  options={[
                    { label: "编辑", value: "form", icon: <PencilLine size={12} /> },
                    { label: "预览", value: "preview", icon: <Eye size={12} /> },
                  ]}
                />
                <Button
                  size="small"
                  icon={<Download size={13} />}
                  disabled={readOnly}
                  onClick={() => setImportOpen(true)}
                >
                  导入
                </Button>
              </div>

              <div className={mobileView === "preview" ? "hidden xl:block" : "block"}>
                <BasicsForm
                  data={data}
                  photoUrl={detail.photoUrl}
                  disabled={readOnly}
                  onChange={(patch) => updateData((prev) => ({ ...prev, ...patch }))}
                />
                <div className="mt-3">
                  <SectionEditor
                    data={data}
                    presentation={presentation}
                    disabled={readOnly}
                    updateData={updateData}
                    updatePresentation={updatePresentation}
                  />
                </div>
              </div>

              {mobileView === "preview" && (
                <div className="xl:hidden">
                  <EditorPreview
                    fit
                    data={data}
                    presentation={presentation}
                    snapshot={detail.templateSnapshot}
                    photoUrl={detail.photoUrl}
                  />
                </div>
              )}
            </div>

            {/* 预览栏宽决定纸面能放到多大：468px 装得下 50%（397px），
                1440 以上放到 640px 才装得下 75%（595px），再宽就挤掉左侧表单了 */}
            <aside className="hidden w-[468px] shrink-0 self-start xl:block min-[1440px]:w-[640px]">
              <div className="sticky top-[68px]">
                <EditorPreview
                  data={data}
                  presentation={presentation}
                  snapshot={detail.templateSnapshot}
                  photoUrl={detail.photoUrl}
                />
              </div>
            </aside>
          </div>
        </div>
      </div>

      {importOpen && (
        <ImportProfileDialog
          open
          data={data}
          onClose={() => setImportOpen(false)}
          onImport={async (sections) => {
            setActionError("");
            await editor.importSections(sections);
          }}
        />
      )}

      {saveVersionOpen && (
        <SaveVersionDialog
          open
          nextVersionNo={detail.versionCount + 1}
          draftDirty={canSaveVersion}
          onClose={() => setSaveVersionOpen(false)}
          onSave={async (summary) => {
            setActionError("");
            await editor.saveVersion(summary);
          }}
        />
      )}

      {templateOpen && (
        <TemplatePickerDialog
          open
          currentTemplateId={detail.templateId}
          data={data}
          presentation={presentation}
          photoUrl={detail.photoUrl}
          onClose={() => setTemplateOpen(false)}
          onSelect={async (templateId) => {
            setActionError("");
            await editor.changeTemplate(templateId);
            setTemplateOpen(false);
          }}
        />
      )}

      <VersionHistoryDrawer
        resumeId={id}
        open={versionsOpen}
        editable={detail.editable}
        draftDirty={detail.draftDirty || status === "dirty" || status === "saving"}
        quota={detail.quota}
        onClose={() => setVersionsOpen(false)}
        onSaveVersion={async () => {
          await editor.saveVersion();
        }}
        onRollback={async (versionNo) => {
          await editor.rollback(versionNo);
        }}
      />

      <Modal
        open={limitOpen}
        onCancel={() => setLimitOpen(false)}
        title="版本数已达上限"
        footer={
          <div className="flex justify-end gap-2">
            <Button onClick={() => setLimitOpen(false)}>知道了</Button>
            <Link href="/benefits">
              <Button type="primary">了解会员</Button>
            </Link>
          </div>
        }
      >
        <p className="text-xs leading-5 text-zinc-400">
          免费版每份简历最多保存 {detail.quota.versionLimit} 个版本，当前已有 {detail.versionCount} 个。
          已有版本可以继续查看、打印和回退；升级会员后版本数量不限。
        </p>
      </Modal>

      <Modal
        open={editor.conflict && !conflictDismissed}
        onCancel={() => setConflictDismissed(true)}
        title="简历已在其他页面更新"
        footer={
          <div className="flex justify-end gap-2">
            <Button onClick={() => setConflictDismissed(true)}>稍后处理</Button>
            <Button type="primary" loading={reloading} onClick={() => void reloadConflict()}>
              重新载入最新版本
            </Button>
          </div>
        }
      >
        <div className="flex flex-col gap-2 text-xs leading-5 text-zinc-400">
          <p>这个页面拿到的版本已经落后于服务器，自动保存已暂停，避免覆盖另一处的修改。</p>
          <p className="text-rose-300">重新载入会放弃本页尚未保存的修改。</p>
          {editor.error && <p className="text-rose-300">{editor.error}</p>}
        </div>
      </Modal>
    </AntdDark>
  );
}
