"use client";

import { useState } from "react";
import { Input, InputNumber, Modal, Segmented, Select } from "antd";
import type { AccountUser } from "@/lib/types/account";
import { creditsFor, MIN_PURCHASE_YUAN, type Plan } from "@/lib/types/billing";
import type { GiftGrantInput, ManualGrantInput } from "@/lib/services/orders";

export type BenefitGrantPayload =
  | ({ mode: "manual" } & ManualGrantInput)
  | ({ mode: "gift" } & GiftGrantInput);

/**
 * 后台开通/发放表单：线下收款与平台赠送两个页签。
 *
 * <p>只收集表单值，接口调用由用户管理页统一做；打开时父级用 key 重挂，
 * 每次都是干净的初始状态，赠送幂等号也随每次打开重新生成。
 */
export default function BenefitGrantDialog({
  user,
  plans,
  busy,
  onClose,
  onSubmit,
}: {
  user: AccountUser | null;
  plans: Plan[];
  busy: boolean;
  onClose: () => void;
  onSubmit: (payload: BenefitGrantPayload) => void;
}) {
  const [mode, setMode] = useState<"manual" | "gift">("manual");
  const [kind, setKind] = useState<"membership" | "credit">("membership");
  const [planId, setPlanId] = useState<string | null>(null);
  const [amountYuan, setAmountYuan] = useState<number | null>(null);
  const [credits, setCredits] = useState<number | null>(null);
  const [receiptNo, setReceiptNo] = useState("");
  const [remark, setRemark] = useState("");
  const [reason, setReason] = useState("");
  const [localError, setLocalError] = useState("");
  const [requestId] = useState(() => globalThis.crypto.randomUUID());

  const activePlans = plans.filter((plan) => plan.status === 1);

  const submit = () => {
    if (!user) return;
    setLocalError("");
    if (kind === "membership" && !planId) {
      setLocalError("请选择套餐");
      return;
    }
    if (mode === "manual") {
      if (!receiptNo.trim()) {
        setLocalError("请填写收款凭证号");
        return;
      }
      if (kind === "credit" && (!amountYuan || amountYuan < MIN_PURCHASE_YUAN)) {
        setLocalError(`最低 ${MIN_PURCHASE_YUAN} 元`);
        return;
      }
      onSubmit({
        mode,
        userId: user.id,
        kind,
        planId: kind === "membership" ? planId ?? undefined : undefined,
        amountYuan: kind === "credit" ? amountYuan ?? undefined : undefined,
        receiptNo: receiptNo.trim(),
        remark: remark.trim() || undefined,
      });
      return;
    }

    if (!reason.trim()) {
      setLocalError("请填写赠送原因");
      return;
    }
    if (kind === "credit" && (!credits || credits < 1)) {
      setLocalError("赠送额度至少 1 Credits");
      return;
    }
    onSubmit({
      mode,
      requestId,
      userId: user.id,
      kind,
      planId: kind === "membership" ? planId ?? undefined : undefined,
      credits: kind === "credit" ? credits ?? undefined : undefined,
      reason: reason.trim(),
    });
  };

  return (
    <Modal
      open={user != null}
      title={user ? `开通 / 发放：${user.nickname}` : ""}
      okText={mode === "manual" ? "确认登记" : "确认赠送"}
      cancelText="取消"
      confirmLoading={busy}
      onCancel={onClose}
      onOk={submit}
      width={520}
    >
      <div className="flex flex-col gap-4 py-2 text-[13px]">
        <Segmented
          block
          value={mode}
          onChange={(value) => {
            setMode(value as "manual" | "gift");
            setLocalError("");
          }}
          options={[
            { label: "线下收款", value: "manual" },
            { label: "平台赠送", value: "gift" },
          ]}
        />
        <Segmented
          block
          value={kind}
          onChange={(value) => {
            setKind(value as "membership" | "credit");
            setLocalError("");
          }}
          options={[
            { label: "会员", value: "membership" },
            { label: "Agent 额度", value: "credit" },
          ]}
        />

        {kind === "membership" ? (
          <div className="flex flex-col gap-1.5">
            <span className="text-[12px] text-zinc-400">套餐</span>
            <Select
              value={planId ?? undefined}
              placeholder="选择套餐"
              onChange={setPlanId}
              options={activePlans.map((plan) => ({
                value: plan.id,
                label: `${plan.name} · ¥${plan.price} / ${plan.periodMonths} 个月`,
              }))}
            />
            {mode === "manual" && (
              <span className="text-[11px] leading-5 text-zinc-500">
                金额按套餐价登记；有效期从现有到期时间顺延，不会吞掉剩余天数。
              </span>
            )}
          </div>
        ) : mode === "manual" ? (
          <div className="flex flex-col gap-1.5">
            <span className="text-[12px] text-zinc-400">实收金额（元）</span>
            <InputNumber
              className="w-full"
              min={MIN_PURCHASE_YUAN}
              precision={0}
              value={amountYuan}
              onChange={setAmountYuan}
              placeholder={`最低 ${MIN_PURCHASE_YUAN} 元`}
            />
            <span className="text-[11px] tabular-nums text-zinc-500">
              到账 {creditsFor(amountYuan ?? 0).toLocaleString("en-US")} Credits（1 元 ={" "}
              {creditsFor(1)} Credits）
            </span>
          </div>
        ) : (
          <div className="flex flex-col gap-1.5">
            <span className="text-[12px] text-zinc-400">赠送 Credits</span>
            <InputNumber
              className="w-full"
              min={1}
              precision={0}
              value={credits}
              onChange={setCredits}
              placeholder="直接填写到账数量"
            />
          </div>
        )}

        {mode === "manual" ? (
          <>
            <div className="flex flex-col gap-1.5">
              <span className="text-[12px] text-zinc-400">收款凭证号</span>
              <Input
                value={receiptNo}
                maxLength={64}
                onChange={(event) => setReceiptNo(event.target.value)}
                placeholder="转账流水号 / 收据号，同一凭证只能登记一次"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <span className="text-[12px] text-zinc-400">内部备注（可选）</span>
              <Input
                value={remark}
                maxLength={255}
                onChange={(event) => setRemark(event.target.value)}
                placeholder="如：现金收款、对公转账，仅后台可见"
              />
            </div>
          </>
        ) : (
          <div className="flex flex-col gap-1.5">
            <span className="text-[12px] text-zinc-400">赠送原因</span>
            <Input.TextArea
              rows={3}
              maxLength={255}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="如：活动奖励、客户补偿，仅后台可见"
            />
          </div>
        )}

        {mode === "gift" && (
          <p className="rounded-lg border border-amber-400/25 bg-amber-400/10 p-3 text-[11px] leading-5 text-amber-200">
            赠送按 0 元订单入账，不计营收与推广佣金。撤销时回收对应权益；额度已被消耗时账面会变负，对外余额按 0 展示。
          </p>
        )}
        {user?.email && (
          <p className="text-[11px] text-zinc-500">权益到账后会向 {user.email} 发送通知邮件。</p>
        )}
        {localError && <p className="text-[12px] text-rose-300">{localError}</p>}
      </div>
    </Modal>
  );
}
