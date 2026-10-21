"use client";

import { useState } from "react";
import { Button, Input, Modal } from "antd";

/** 保存版本：给这一版起个说明，历史里回看时才知道当时改了什么。 */
export default function SaveVersionDialog({
  open,
  nextVersionNo,
  draftDirty,
  onClose,
  onSave,
}: {
  open: boolean;
  nextVersionNo: number;
  draftDirty: boolean;
  onClose: () => void;
  onSave: (summary?: string) => Promise<void>;
}) {
  const [summary, setSummary] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const confirm = async () => {
    if (!draftDirty) return;
    setBusy(true);
    setError("");
    try {
      await onSave(summary.trim() || undefined);
      onClose();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "保存版本失败。");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onCancel={onClose}
      title={`保存为 v${nextVersionNo}`}
      width={460}
      footer={
        <div className="flex justify-end gap-2">
          <Button onClick={onClose}>取消</Button>
          <Button
            type="primary"
            loading={busy}
            disabled={!draftDirty}
            onClick={() => void confirm()}
          >
            保存版本
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-3 pt-1">
        {draftDirty ? (
          <>
            <p className="text-[11px] leading-5 text-zinc-500">
              当前草稿会存成不可变的一版。之后继续编辑不影响这一版，历史里可以随时回退。
            </p>
            <Input.TextArea
              value={summary}
              maxLength={255}
              showCount
              autoSize={{ minRows: 2, maxRows: 4 }}
              placeholder="这一版改了什么？例如：按字节跳动岗位调整项目顺序（可留空）"
              onChange={(event) => setSummary(event.target.value)}
            />
          </>
        ) : (
          <p className="text-xs leading-5 text-zinc-400">
            当前内容与最新版本一致，没有需要保存的修改。先在编辑器里改动内容，再保存新版本。
          </p>
        )}
        {error && <p className="text-xs text-rose-300">{error}</p>}
      </div>
    </Modal>
  );
}
