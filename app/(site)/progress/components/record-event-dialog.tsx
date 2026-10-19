"use client";

import { useEffect, useState } from "react";
import { Input, Modal, Select } from "antd";
import { addApplicationEvent } from "@/lib/services/progress";
import {
  STAGES,
  STEP_GROUPS,
  nextStageOf,
  todayDate,
  type Application,
  type Stage,
} from "@/lib/types/progress";

/**
 * 记一条进展。
 *
 * <p>阶段默认停在「下一段」——大多数时候用户是来推进的，不是来改历史的。
 * 日期可以填未来，那是排期；列表里会显示成待进行，不算进当前阶段。
 */
export default function RecordEventDialog({
  app,
  onClose,
  onSaved,
}: {
  app: Application | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [stage, setStage] = useState<Stage>("applied");
  const [step, setStep] = useState<string | undefined>(undefined);
  const [at, setAt] = useState(todayDate());
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // 每换一条记录都重置：上一次填的日期/备注不该跟到下一条上
  useEffect(() => {
    if (!app) return;
    void (async () => {
      setStage(nextStageOf(app));
      setStep(undefined);
      setAt(todayDate());
      setNote("");
      setError("");
    })();
  }, [app]);

  const submit = async () => {
    if (!app) return;
    setBusy(true);
    setError("");
    try {
      await addApplicationEvent(app.id, {
        stage,
        step,
        at,
        note: note.trim() || undefined,
      });
      onSaved();
      onClose();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "保存失败。");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={app != null}
      title={app ? `记录进展：${app.company} · ${app.role}` : "记录进展"}
      okText="保存"
      cancelText="取消"
      confirmLoading={busy}
      destroyOnHidden
      onCancel={onClose}
      onOk={submit}
    >
      <div className="flex flex-col gap-3 py-2">
        <label className="flex flex-col gap-1 text-xs text-zinc-400">
          阶段
          <Select
            value={stage}
            options={STAGES.map((item) => ({ value: item.value, label: item.label }))}
            onChange={(value) => setStage(value)}
          />
          <span className="text-[11px] text-zinc-600">默认是流程里的下一段，也可以回填更早的阶段</span>
        </label>

        <label className="flex flex-col gap-1 text-xs text-zinc-400">
          子步骤（可选）
          <Select
            allowClear
            placeholder="如 一面、谈薪"
            value={step}
            options={STEP_GROUPS.map((group) => ({
              label: group.title,
              options: group.steps.map((value) => ({ value, label: value })),
            }))}
            onChange={(value) => setStep(value)}
          />
        </label>

        <label className="flex flex-col gap-1 text-xs text-zinc-400">
          日期
          <Input type="date" value={at} onChange={(event) => setAt(event.target.value)} />
          <span className="text-[11px] text-zinc-600">填未来日期表示排期；排期不影响当前阶段</span>
        </label>

        <label className="flex flex-col gap-1 text-xs text-zinc-400">
          备注（可选）
          <Input.TextArea
            rows={3}
            maxLength={500}
            value={note}
            placeholder="面试官问了什么、下一轮什么时候……"
            onChange={(event) => setNote(event.target.value)}
          />
        </label>

        {error && <p className="text-xs text-rose-300">{error}</p>}
      </div>
    </Modal>
  );
}
