"use client";

import { useCallback, useEffect, useState } from "react";
import { Button, Drawer, Modal, Tag } from "antd";
import { History, Printer, RotateCcw } from "lucide-react";
import { fetchResumeVersions } from "@/lib/services/resume";
import { formatResumeTime } from "@/lib/resume-format";
import {
  RESUME_CHANGE_LABELS,
  type ResumeQuota,
  type ResumeVersionItem,
} from "@/lib/types/resume";

const CHANGE_TONE: Record<ResumeVersionItem["changeType"], string> = {
  create: "!bg-emerald-400/10 !text-emerald-300",
  manual: "!bg-sky-400/10 !text-sky-300",
  ai: "!bg-violet-400/10 !text-violet-300",
  template: "!bg-cyan-400/10 !text-cyan-300",
  rollback: "!bg-amber-400/10 !text-amber-300",
  import: "!bg-indigo-400/10 !text-indigo-300",
};

/**
 * 版本历史抽屉：我的简历列表与编辑器共用。
 * 列表只取元数据，预览与打印走独立路由，回退由调用方执行后刷新。
 */
export default function VersionHistoryDrawer({
  resumeId,
  open,
  editable,
  draftDirty,
  quota,
  onClose,
  onSaveVersion,
  onRollback,
}: {
  resumeId: string;
  open: boolean;
  editable: boolean;
  draftDirty: boolean;
  quota: ResumeQuota | null;
  onClose: () => void;
  onSaveVersion?: () => Promise<void>;
  onRollback: (versionNo: number) => Promise<void>;
}) {
  const [items, setItems] = useState<ResumeVersionItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const page = await fetchResumeVersions(resumeId, 1, 100);
      setItems(page.records);
      setTotal(page.total);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "读取版本历史失败。");
    } finally {
      setLoading(false);
    }
  }, [resumeId]);

  useEffect(() => {
    if (!open) return;
    void (async () => {
      await load();
    })();
  }, [open, load]);

  const limitReached = quota?.versionLimit !== null
    && quota?.versionLimit !== undefined
    && total >= quota.versionLimit;
  const latest = items[0]?.versionNo ?? 0;

  const save = async () => {
    if (!onSaveVersion) return;
    setBusy(true);
    setError("");
    try {
      await onSaveVersion();
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "保存版本失败。");
    } finally {
      setBusy(false);
    }
  };

  const rollback = (item: ResumeVersionItem) => {
    Modal.confirm({
      title: `回退到 v${item.versionNo}`,
      content: `将把当前内容回退到 v${item.versionNo}，并生成 v${latest + 1}；v${item.versionNo + 1}–v${latest} 不会丢失。`,
      okText: "回退",
      cancelText: "取消",
      onOk: async () => {
        setBusy(true);
        setError("");
        try {
          await onRollback(item.versionNo);
          await load();
        } catch (cause) {
          setError(cause instanceof Error ? cause.message : "回退失败。");
          throw cause;
        } finally {
          setBusy(false);
        }
      },
    });
  };

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={
        <span className="flex items-center gap-2">
          <History size={16} />
          版本历史
        </span>
      }
      width={430}
    >
      <div className="flex h-full flex-col gap-3">
        {draftDirty && editable && (
          <div className="rounded-lg border border-amber-400/20 bg-amber-400/[0.06] p-3">
            <p className="text-xs text-amber-200">草稿有未保存为版本的修改。</p>
            <Button
              size="small"
              className="mt-2"
              loading={busy}
              disabled={limitReached}
              onClick={() => void save()}
            >
              保存为新版本
            </Button>
          </div>
        )}

        {limitReached && (
          <p className="rounded-lg border border-white/10 bg-white/[0.03] p-2.5 text-[11px] leading-5 text-zinc-500">
            免费版最多保存 {quota?.versionLimit} 个版本。已有版本仍可查看和回退，升级会员后版本不限。
          </p>
        )}

        {error && <p className="text-xs text-rose-300">{error}</p>}
        {loading && <p className="text-xs text-zinc-500">读取中…</p>}

        {!loading && items.length === 0 && !error && (
          <p className="text-xs text-zinc-500">还没有版本。</p>
        )}

        <ol className="relative flex flex-col">
          {items.map((item, index) => (
            <li key={item.versionNo} className="relative flex gap-3 pb-4">
              {index < items.length - 1 && (
                <span aria-hidden className="absolute top-6 bottom-0 left-[11px] w-px bg-white/10" />
              )}
              <span
                aria-hidden
                className={`relative z-10 mt-1 h-[23px] w-[23px] shrink-0 rounded-full border text-center text-[10px] leading-[21px] ${
                  item.latest
                    ? "border-accent bg-accent/20 text-white"
                    : "border-white/15 bg-zinc-900 text-zinc-400"
                }`}
              >
                {item.versionNo}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Tag bordered={false} className={`!m-0 !text-[10px] ${CHANGE_TONE[item.changeType]}`}>
                    {RESUME_CHANGE_LABELS[item.changeType]}
                  </Tag>
                  {item.latest && (
                    <Tag bordered={false} className="!m-0 !bg-white/10 !text-[10px] !text-zinc-200">
                      最新
                    </Tag>
                  )}
                  <span className="ml-auto text-[10.5px] text-zinc-500">
                    {formatResumeTime(item.createTime)}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-5 text-zinc-300">{item.changeSummary}</p>
                <div className="mt-1.5 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      window.open(
                        `/resume/${resumeId}/preview?version=${item.versionNo}`,
                        "_blank",
                        "noopener",
                      )
                    }
                    className="inline-flex items-center gap-1 text-[11px] text-zinc-500 hover:text-zinc-200"
                  >
                    <Printer size={11} />
                    预览打印
                  </button>
                  {editable && item.versionNo !== latest && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => rollback(item)}
                      className="inline-flex items-center gap-1 text-[11px] text-zinc-500 hover:text-amber-300 disabled:opacity-50"
                    >
                      <RotateCcw size={11} />
                      回退到此版本
                    </button>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </Drawer>
  );
}
