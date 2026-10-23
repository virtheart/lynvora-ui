"use client";

import { useCallback, useEffect, useState } from "react";
import { Button, Modal, Tag } from "antd";
import ResumePaper, { FitPaperFrame } from "@/components/resume/resume-paper";
import { fetchResumeTemplates } from "@/lib/services/resume";
import {
  layoutLabel,
  type ResumeData,
  type ResumePresentation,
  type ResumeTemplateCard,
} from "@/lib/types/resume";

/**
 * 更换模板：左侧列表、右侧用当前简历数据实时预览。
 * 只换版式与主题，章节顺序沿用当前 presentation，数据不动。
 */
export default function TemplatePickerDialog({
  open,
  currentTemplateId,
  data,
  presentation,
  photoUrl,
  onClose,
  onSelect,
}: {
  open: boolean;
  currentTemplateId: string;
  data: ResumeData;
  presentation: ResumePresentation;
  photoUrl: string | null;
  onClose: () => void;
  onSelect: (templateId: string) => Promise<void>;
}) {
  const [templates, setTemplates] = useState<ResumeTemplateCard[]>([]);
  const [selected, setSelected] = useState(currentTemplateId);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setTemplates(await fetchResumeTemplates());
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "读取模板失败。");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void (async () => {
      await load();
    })();
  }, [load]);

  const current = templates.find((item) => item.id === selected);

  const confirm = async () => {
    if (!current || !current.usable || current.id === currentTemplateId) return;
    setBusy(true);
    setError("");
    try {
      await onSelect(current.id);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "更换模板失败。");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onCancel={onClose}
      width={840}
      title="更换模板"
      footer={
        <div className="flex items-center justify-between gap-3">
          <span className="text-[11px] text-zinc-500">
            换模板会生成一个版本；内容与章节顺序保留。
          </span>
          <div className="flex gap-2">
            <Button onClick={onClose}>取消</Button>
            <Button
              type="primary"
              loading={busy}
              disabled={!current || !current.usable || current.id === currentTemplateId}
              onClick={() => void confirm()}
            >
              使用这套模板
            </Button>
          </div>
        </div>
      }
    >
      <div className="flex flex-col gap-3 pt-1 lg:flex-row">
        <div className="max-h-[60vh] w-full shrink-0 space-y-1.5 overflow-y-auto pr-1 lg:w-64">
          {loading && <p className="text-xs text-zinc-500">读取模板中…</p>}
          {error && <p className="text-xs text-rose-300">{error}</p>}
          {templates.map((template) => {
            const active = template.id === selected;
            return (
              <button
                key={template.id}
                type="button"
                onClick={() => setSelected(template.id)}
                className={`flex w-full items-start gap-2 rounded-lg border px-3 py-2 text-left transition-colors ${
                  active
                    ? "border-accent/60 bg-accent/10"
                    : "border-white/[0.07] bg-white/[0.02] hover:border-white/20"
                }`}
              >
                <span
                  aria-hidden
                  className="mt-1 h-5 w-5 shrink-0 rounded-full border border-white/20"
                  style={{ backgroundColor: template.config.theme.accent }}
                />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5">
                    <span className="truncate text-xs text-zinc-200">{template.name}</span>
                    {template.id === currentTemplateId && (
                      <Tag variant="filled" className="!m-0 !bg-white/10 !text-[9px] !text-zinc-400">
                        当前
                      </Tag>
                    )}
                  </span>
                  <span className="mt-0.5 block text-[10.5px] text-zinc-500">
                    {layoutLabel(template.config.layout)}
                    {template.tier === "member" ? " · 会员" : " · 免费"}
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex min-h-0 flex-1 flex-col items-center gap-2">
          {current ? (
            <>
              <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] text-zinc-500">
                <span>{current.description ?? "适合通用求职场景。"}</span>
                {!current.usable && <span className="text-amber-300">会员模板</span>}
              </div>
              <div className="max-h-[58vh] w-full overflow-auto">
                <FitPaperFrame maxScale={0.46} boxClassName="rounded-sm shadow-[0_12px_40px_rgba(0,0,0,0.45)]">
                  <ResumePaper
                    data={data}
                    presentation={presentation}
                    snapshot={{
                      templateId: current.id,
                      code: current.code,
                      name: current.name,
                      version: 1,
                      config: current.config,
                    }}
                    photoUrl={photoUrl}
                  />
                </FitPaperFrame>
              </div>
            </>
          ) : (
            <p className="py-10 text-xs text-zinc-500">选择左侧模板预览。</p>
          )}
        </div>
      </div>
    </Modal>
  );
}
