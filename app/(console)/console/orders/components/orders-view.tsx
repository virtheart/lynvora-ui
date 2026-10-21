"use client";

// 后台页是纯客户端数据页，静态外壳里没有可预渲染的内容；
// 关掉 instant 校验，避免 Next 把整段判为「被丢弃的段」
import { useCallback, useEffect, useState } from "react";
import { Button, Drawer, Input, Modal, Select, Table, Tag } from "antd";
import type { ColumnsType } from "antd/es/table";
import Panel from "@/components/panel";
import {
  cancelOrderRefund,
  confirmOrderRefund,
  fetchAdminOrder,
  fetchAdminOrders,
  requestOrderRefund,
  revokeGiftOrder,
  syncOrderRefund,
  type AdminOrder,
} from "@/lib/services/orders";

const STATUS_LABEL: Record<AdminOrder["status"], string> = {
  pending: "待支付",
  paid: "已支付",
  closed: "已关闭",
  refunding: "退款中",
  refunded: "已退款",
  revoked: "赠送已撤销",
};

const STATUS_COLOR: Record<AdminOrder["status"], string> = {
  pending: "gold",
  paid: "green",
  closed: "default",
  refunding: "orange",
  refunded: "red",
  revoked: "default",
};

const CHANNEL_LABEL: Record<string, string> = {
  alipay: "支付宝",
  wechat: "微信支付",
  manual: "线下收款",
  gift: "平台赠送",
};

const REFUND_STATUS_LABEL: Record<string, string> = {
  WAITING_OFFLINE: "待线下退回",
  OFFLINE: "线下已确认",
  MANUAL: "人工确认",
  PROCESSING: "渠道处理中",
  SUCCESS: "成功",
};

const channelLabel = (channel: string) => CHANNEL_LABEL[channel] ?? channel;

const money = (value: number | null | undefined) => `¥${Number(value ?? 0).toFixed(2)}`;

const time = (value: string | null | undefined) =>
  value ? new Date(value).toLocaleString("zh-CN") : "—";

/**
 * 订单管理：看得见每一笔支付，也能退款。
 *
 * <p>不提供手工关单：未支付订单满 24 小时由系统自动关闭（渠道侧同一时刻也会拒绝支付）。
 * 退款直接调用渠道原路退回：支付宝同步完成；微信可能返回处理中，用「同步状态」推进。
 * 渠道失败时订单回到已支付、失败原因留在退款单上；「手工确认」只用于渠道已到账但接口查不到的历史单。
 */
export default function OrdersView() {
  const [rows, setRows] = useState<AdminOrder[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [kind, setKind] = useState("");
  const [keyword, setKeyword] = useState("");
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const [detail, setDetail] = useState<AdminOrder | null>(null);
  const [refundTarget, setRefundTarget] = useState<AdminOrder | null>(null);
  const [refundReason, setRefundReason] = useState("");
  const [confirmTarget, setConfirmTarget] = useState<AdminOrder | null>(null);
  const [channelRefundNo, setChannelRefundNo] = useState("");
  const [revokeTarget, setRevokeTarget] = useState<AdminOrder | null>(null);
  const [revokeReason, setRevokeReason] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result = await fetchAdminOrders({ status, kind, keyword, pageNum: page });
      setRows(result.records);
      setTotal(result.total);
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "读不到订单列表");
    } finally {
      setLoading(false);
    }
  }, [status, kind, keyword, page]);

  useEffect(() => {
    void (async () => {
      await load();
    })();
  }, [load]);

  const refreshDetail = async (orderNo: string) => {
    try {
      setDetail(await fetchAdminOrder(orderNo));
    } catch {
      setDetail(null);
    }
  };

  const act = async (action: () => Promise<unknown>, message: string) => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await action();
      // 动作内部可能已经写了更具体的提示（如退款结果），空串就不再覆盖
      if (message) setNotice(message);
      await load();
      if (detail) await refreshDetail(detail.orderNo);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "操作失败");
    } finally {
      setBusy(false);
    }
  };

  const columns: ColumnsType<AdminOrder> = [
    {
      title: "订单号",
      dataIndex: "orderNo",
      width: 190,
      render: (value: string, row) => (
        <button
          type="button"
          onClick={() => void refreshDetail(row.orderNo)}
          className="font-mono text-[12px] text-zinc-200 underline-offset-2 hover:underline"
        >
          {value}
        </button>
      ),
    },
    {
      title: "用户",
      dataIndex: "nickname",
      width: 130,
      render: (value: string | null) => value ?? "—",
    },
    {
      title: "类型",
      dataIndex: "kind",
      width: 110,
      render: (value: string, row) =>
        value === "membership" ? `会员 · ${row.planName ?? "套餐"}` : "Agent 额度",
    },
    {
      title: "金额",
      dataIndex: "amount",
      width: 100,
      align: "right",
      render: (value: number) => <span className="tabular-nums">{money(value)}</span>,
    },
    {
      title: "状态",
      dataIndex: "status",
      width: 110,
      render: (value: AdminOrder["status"], row) => (
        <div className="flex flex-col items-start gap-1">
          <Tag color={STATUS_COLOR[value]}>{STATUS_LABEL[value]}</Tag>
          {row.payAnomaly && <Tag color="red">支付异常</Tag>}
        </div>
      ),
    },
    {
      title: "渠道",
      dataIndex: "channel",
      width: 100,
      render: (value: string) => channelLabel(value),
    },
    {
      title: "创建时间",
      dataIndex: "createTime",
      width: 170,
      render: (value: string) => <span className="text-[12px] tabular-nums">{time(value)}</span>,
    },
    {
      title: "操作",
      key: "actions",
      width: 120,
      render: (_, row) => (
        <Button size="small" onClick={() => void refreshDetail(row.orderNo)}>
          详情
        </Button>
      ),
    },
  ];

  const refunding = detail?.status === "refunding";

  return (
    <div className="flex flex-col gap-4 p-4 lg:p-6">
      <div>
        <h1 className="text-lg font-semibold text-white">订单管理</h1>
        <p className="mt-1 text-xs text-zinc-500">
          查看在线支付、线下收款与平台赠送。未支付订单满 24 小时自动关闭；退款提交后在线订单调用渠道原路退回，线下订单退回后再确认。
        </p>
      </div>

      <Panel className="flex flex-wrap items-center gap-2 p-3">
        <Input.Search
          allowClear
          placeholder="订单号 / 用户昵称"
          style={{ width: 240 }}
          onSearch={(value) => {
            setPage(1);
            setKeyword(value);
          }}
        />
        <Select
          value={status}
          style={{ width: 130 }}
          onChange={(value) => {
            setPage(1);
            setStatus(value);
          }}
          options={[
            { value: "", label: "全部状态" },
            { value: "pending", label: "待支付" },
            { value: "paid", label: "已支付" },
            { value: "refunding", label: "退款中" },
            { value: "refunded", label: "已退款" },
            { value: "revoked", label: "赠送已撤销" },
            { value: "closed", label: "已关闭" },
          ]}
        />
        <Select
          value={kind}
          style={{ width: 130 }}
          onChange={(value) => {
            setPage(1);
            setKind(value);
          }}
          options={[
            { value: "", label: "全部类型" },
            { value: "membership", label: "会员" },
            { value: "credit", label: "额度" },
          ]}
        />
        <span className="ml-auto text-[11px] text-zinc-500">共 {total} 笔</span>
      </Panel>

      {notice && <p className="text-[12px] text-emerald-300">{notice}</p>}
      {error && <p className="text-[12px] text-rose-300">{error}</p>}

      <Panel className="overflow-hidden p-2">
        <Table
          rowKey="orderNo"
          size="small"
          loading={loading}
          columns={columns}
          dataSource={rows}
          pagination={{
            current: page,
            pageSize: 20,
            total,
            showSizeChanger: false,
            onChange: setPage,
          }}
          scroll={{ x: 1000 }}
        />
      </Panel>

      <Drawer
        open={detail !== null}
        onClose={() => setDetail(null)}
        size={460}
        title="订单详情"
        extra={
          detail && (
            <span className="text-[12px] text-zinc-500">{STATUS_LABEL[detail.status]}</span>
          )
        }
      >
        {detail && (
          <div className="flex flex-col gap-4 text-[13px] text-zinc-300">
            <dl className="grid grid-cols-[96px_1fr] gap-y-2">
              <dt className="text-zinc-500">订单号</dt>
              <dd className="font-mono text-[12px] break-all">{detail.orderNo}</dd>
              <dt className="text-zinc-500">用户</dt>
              <dd>{detail.nickname ?? "—"}</dd>
              <dt className="text-zinc-500">商品</dt>
              <dd>
                {detail.kind === "membership"
                  ? `会员 · ${detail.planName ?? "套餐"}`
                  : `Agent 额度 ${detail.credits ?? 0} Credits`}
              </dd>
              <dt className="text-zinc-500">金额</dt>
              <dd className="tabular-nums">{money(detail.amount)}</dd>
              <dt className="text-zinc-500">渠道</dt>
              <dd>
                {channelLabel(detail.channel)}
                {detail.tradeNo
                  ? ` · ${detail.channel === "manual" ? "凭证号" : "交易号"} ${detail.tradeNo}`
                  : ""}
              </dd>
              {detail.operatorName && (
                <>
                  <dt className="text-zinc-500">操作员</dt>
                  <dd>{detail.operatorName}</dd>
                </>
              )}
              {detail.remark && (
                <>
                  <dt className="text-zinc-500">
                    {detail.channel === "gift" ? "赠送原因" : "内部备注"}
                  </dt>
                  <dd className="break-all">{detail.remark}</dd>
                </>
              )}
              <dt className="text-zinc-500">创建时间</dt>
              <dd className="tabular-nums">{time(detail.createTime)}</dd>
              <dt className="text-zinc-500">
                {detail.channel === "gift" ? "赠送时间" : "支付时间"}
              </dt>
              <dd className="tabular-nums">
                {time(detail.channel === "gift" ? detail.createTime : detail.paidAt)}
              </dd>
            </dl>

            {detail.payAnomaly && (
              <div className="rounded-lg border border-rose-400/30 bg-rose-500/10 p-3 text-[12px] leading-5 text-rose-200">
                <p className="font-medium">支付异常，已停止自动发货</p>
                <p className="mt-1">{detail.payAnomaly}</p>
                <p className="mt-1 text-rose-200/70">
                  请到渠道后台按订单号（{detail.orderNo}）核对；确认多收或错收后，在渠道侧原路退款。
                </p>
              </div>
            )}

            {detail.refund && (
              <div className="rounded-lg border border-white/10 bg-white/[0.03] p-3">
                <p className="text-[12px] font-medium text-white">退款单</p>
                <dl className="mt-2 grid grid-cols-[96px_1fr] gap-y-1.5 text-[12px]">
                  <dt className="text-zinc-500">退款单号</dt>
                  <dd className="font-mono break-all">{detail.refund.refundNo}</dd>
                  <dt className="text-zinc-500">金额</dt>
                  <dd className="tabular-nums">{money(detail.refund.amount)}</dd>
                  <dt className="text-zinc-500">原因</dt>
                  <dd>{detail.refund.reason}</dd>
                  <dt className="text-zinc-500">状态</dt>
                  <dd>
                    {detail.refund.status === "processing"
                      ? "处理中"
                      : detail.refund.status === "success"
                        ? "已退款"
                        : detail.refund.status === "failed"
                          ? "失败"
                          : "已撤销"}
                  </dd>
                  <dt className="text-zinc-500">渠道状态</dt>
                  <dd>
                    {detail.refund.channelStatus
                      ? REFUND_STATUS_LABEL[detail.refund.channelStatus] ??
                        detail.refund.channelStatus
                      : "—"}
                  </dd>
                  {detail.refund.errorMsg && (
                    <>
                      <dt className="text-zinc-500">失败原因</dt>
                      <dd className="text-rose-300">{detail.refund.errorMsg}</dd>
                    </>
                  )}
                  {detail.refund.channelRefundId && (
                    <>
                      <dt className="text-zinc-500">渠道退款号</dt>
                      <dd className="font-mono break-all">{detail.refund.channelRefundId}</dd>
                    </>
                  )}
                  <dt className="text-zinc-500">完成时间</dt>
                  <dd className="tabular-nums">{time(detail.refund.finishTime)}</dd>
                  {detail.refund.channelRefundNo && (
                    <>
                      <dt className="text-zinc-500">渠道退款号</dt>
                      <dd className="font-mono break-all">{detail.refund.channelRefundNo}</dd>
                    </>
                  )}
                </dl>
              </div>
            )}

            {detail.status === "revoked" && (
              <div className="rounded-lg border border-rose-400/25 bg-rose-500/10 p-3">
                <p className="text-[12px] font-medium text-white">赠送已撤销</p>
                <dl className="mt-2 grid grid-cols-[96px_1fr] gap-y-1.5 text-[12px]">
                  <dt className="text-zinc-500">撤销原因</dt>
                  <dd className="break-all">{detail.revokeReason ?? "—"}</dd>
                  <dt className="text-zinc-500">操作员</dt>
                  <dd>{detail.revokeOperatorName ?? "—"}</dd>
                  <dt className="text-zinc-500">撤销时间</dt>
                  <dd className="tabular-nums">{time(detail.revokeAt)}</dd>
                </dl>
              </div>
            )}

            <div className="flex flex-wrap gap-2 border-t border-white/10 pt-4">
              {detail.status === "pending" && (
                <p className="text-[11px] leading-5 text-zinc-500">
                  未支付订单不能手工关闭：下单满 24 小时后由系统自动关闭，渠道侧同一时刻也会拒绝支付。
                </p>
              )}
              {detail.status === "paid" &&
                (detail.channel === "gift" ? (
                  <Button
                    danger
                    onClick={() => {
                      setRevokeReason("");
                      setRevokeTarget(detail);
                    }}
                  >
                    撤销赠送
                  </Button>
                ) : (
                  <Button
                    danger
                    onClick={() => {
                      setRefundReason("");
                      setRefundTarget(detail);
                    }}
                  >
                    发起退款
                  </Button>
                ))}
              {refunding && (
                <>
                  {detail.channel === "wechat" && (
                    <Button
                      type="primary"
                      loading={busy}
                      onClick={() =>
                        void act(async () => {
                          const result = await syncOrderRefund(detail.orderNo);
                          if (result.status === "success") {
                            setNotice("渠道已退款，权益已回收、佣金已冲正");
                          } else if (result.status === "failed") {
                            setNotice(`渠道退款失败：${result.errorMsg ?? "未知原因"}`);
                          } else {
                            setNotice("渠道仍在处理中，稍后再同步");
                          }
                        }, "")
                      }
                    >
                      同步状态
                    </Button>
                  )}
                  <Button
                    onClick={() => {
                      setChannelRefundNo("");
                      setConfirmTarget(detail);
                    }}
                  >
                    {detail.channel === "manual" ? "确认已退款（线下）" : "手工确认"}
                  </Button>
                  <Button
                    loading={busy}
                    onClick={() =>
                      void act(() => cancelOrderRefund(detail.orderNo), "已撤销退款申请")
                    }
                  >
                    撤销申请
                  </Button>
                </>
              )}
            </div>

            {refunding && (
              <p className="text-[11px] leading-5 text-amber-200/80">
                {detail.channel === "manual"
                  ? "线下退款已登记，权益暂时保留。请在线下把款项退回给用户，到账后点「确认已退款（线下）」，确认后才回收权益；撤销申请会让订单回到已支付。"
                  : "退款已提交渠道，权益暂时保留。微信退款通常几分钟内完成，点「同步状态」推进；确认到账后才回收权益与冲正佣金。撤销申请会让订单回到已支付。"}
              </p>
            )}
          </div>
        )}
      </Drawer>

      <Modal
        open={refundTarget !== null}
        title="发起退款"
        okText="确认发起"
        cancelText="取消"
        confirmLoading={busy}
        onCancel={() => setRefundTarget(null)}
        onOk={() => {
          if (!refundTarget || !refundReason.trim()) {
            setError("请填写退款原因");
            return;
          }
          const target = refundTarget;
          void (async () => {
            setBusy(true);
            setError("");
            try {
              const result = await requestOrderRefund(target.orderNo, refundReason.trim());
              setRefundTarget(null);
              if (result.status === "success") {
                setNotice("退款已原路退回，权益已回收、佣金已冲正");
              } else if (result.status === "processing") {
                setNotice("渠道处理中，稍后在详情里点「同步状态」推进");
              } else {
                setError(`退款失败：${result.errorMsg ?? "渠道未受理"}`);
              }
              await load();
              if (detail) await refreshDetail(detail.orderNo);
            } catch (cause) {
              setError(cause instanceof Error ? cause.message : "退款失败");
            } finally {
              setBusy(false);
            }
          })();
        }}
      >
        {refundTarget?.channel === "manual" ? (
          <p className="text-[12px] leading-5 text-zinc-500">
            退款金额为订单实收全额 {money(refundTarget?.amount)}。确认后订单进入退款中，
            请在线下把款项退回给用户，再回到详情点「确认已退款（线下）」；确认后才回收权益与冲正佣金。
          </p>
        ) : (
          <p className="text-[12px] leading-5 text-zinc-500">
            退款金额为订单实付全额 {money(refundTarget?.amount)}，确认后立即调用
            {refundTarget?.channel === "wechat" ? "微信" : "支付宝"}原路退回。
            权益与佣金在渠道确认退款后回收。
          </p>
        )}
        {refundTarget?.kind === "credit" &&
          refundTarget.buyerCreditBalance != null &&
          refundTarget.buyerCreditBalance < (refundTarget.credits ?? 0) && (
            <p className="mt-2 rounded-lg border border-amber-400/25 bg-amber-400/10 p-2 text-[11px] leading-5 text-amber-200">
              该用户当前余额 {refundTarget.buyerCreditBalance} Credits，少于本单{" "}
              {refundTarget.credits}。退款会把整笔额度扣回，余额将变成负数——已消耗的部分相当于由平台承担。
            </p>
          )}
        <Input.TextArea
          className="mt-3"
          rows={3}
          maxLength={200}
          value={refundReason}
          onChange={(event) => setRefundReason(event.target.value)}
          placeholder="退款原因，例如：用户重复购买 / 功能不符合预期"
        />
      </Modal>

      <Modal
        open={confirmTarget !== null}
        title="确认已退款"
        okText="确认"
        cancelText="取消"
        confirmLoading={busy}
        onCancel={() => setConfirmTarget(null)}
        onOk={() => {
          if (!confirmTarget) return;
          void act(async () => {
            await confirmOrderRefund(confirmTarget.orderNo, channelRefundNo.trim() || undefined);
            setConfirmTarget(null);
          }, "退款已确认，权益已回收、佣金已冲正");
        }}
      >
        <p className="text-[12px] leading-5 text-zinc-500">
          {confirmTarget?.channel === "manual"
            ? `确认这笔 ${money(confirmTarget?.amount)} 已在后台之外退回给用户：确认后立即回收会员/额度并冲正推广佣金，操作不可撤销。`
            : `仅在渠道后台已确认到账、但接口查不到状态时使用：确认这笔 ${money(confirmTarget?.amount)} 已原路退回后会立即回收会员/额度并冲正推广佣金，操作不可撤销。`}
        </p>
        <Input
          className="mt-3"
          value={channelRefundNo}
          onChange={(event) => setChannelRefundNo(event.target.value)}
          placeholder={
            confirmTarget?.channel === "manual"
              ? "线下退款凭证（可选，便于对账）"
              : "渠道退款单号（可选，便于对账）"
          }
        />
      </Modal>

      <Modal
        open={revokeTarget !== null}
        title="撤销赠送"
        okText="确认撤销"
        cancelText="取消"
        confirmLoading={busy}
        onCancel={() => setRevokeTarget(null)}
        onOk={() => {
          if (!revokeTarget) return;
          if (!revokeReason.trim()) {
            setError("请填写撤销原因");
            return;
          }
          void act(async () => {
            await revokeGiftOrder(revokeTarget.orderNo, revokeReason.trim());
            setRevokeTarget(null);
          }, "赠送已撤销，权益已回收");
        }}
      >
        <p className="text-[12px] leading-5 text-zinc-500">
          撤销后立即回收这笔赠送：
          {revokeTarget?.kind === "membership"
            ? "会员到期时间按套餐月数向前扣减，扣完早于现在则置为失效。"
            : `扣回 ${revokeTarget?.credits ?? 0} Credits，已消耗的部分会让账面余额变负（对外按 0 展示）。`}
          赠送订单金额为 0，不涉及任何资金退回。
        </p>
        {revokeTarget?.kind === "credit" &&
          revokeTarget.buyerCreditBalance != null &&
          revokeTarget.buyerCreditBalance < (revokeTarget.credits ?? 0) && (
            <p className="mt-2 rounded-lg border border-amber-400/25 bg-amber-400/10 p-2 text-[11px] leading-5 text-amber-200">
              该用户当前余额 {revokeTarget.buyerCreditBalance} Credits，少于本单{" "}
              {revokeTarget.credits}。撤销会把整笔额度扣回，余额将变成负数——已消耗的部分相当于由平台承担。
            </p>
          )}
        <Input.TextArea
          className="mt-3"
          rows={3}
          maxLength={200}
          value={revokeReason}
          onChange={(event) => setRevokeReason(event.target.value)}
          placeholder="撤销原因，例如：活动取消 / 发放对象有误，仅后台可见"
        />
      </Modal>
    </div>
  );
}
