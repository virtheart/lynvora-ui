"use client";

import { useCallback, useEffect, useState } from "react";
import { Button, Input, Modal, Popconfirm, Select, Table, Tabs, Tag } from "antd";
import type { ColumnsType } from "antd/es/table";
import Panel from "@/components/panel";
import {
  fetchCommissions,
  fetchPartners,
  fetchPayouts,
  markPayoutPaid,
  rejectPayout,
  settleCommissions,
  type CommissionRow,
  type PartnerRow,
  type PayoutRow,
} from "@/lib/services/partners";

const money = (value: number | null | undefined) => `¥${Number(value ?? 0).toFixed(2)}`;

const time = (value: string | null | undefined) =>
  value ? new Date(value).toLocaleString("zh-CN") : "—";

const COMMISSION_LABEL: Record<CommissionRow["status"], string> = {
  pending: "待结算",
  settled: "已结算",
  reversed: "已冲正",
};

const COMMISSION_COLOR: Record<CommissionRow["status"], string> = {
  pending: "gold",
  settled: "green",
  reversed: "default",
};

const PAYOUT_LABEL: Record<PayoutRow["status"], string> = {
  pending: "待打款",
  paid: "已打款",
  rejected: "已驳回",
};

const PAYOUT_COLOR: Record<PayoutRow["status"], string> = {
  pending: "gold",
  paid: "green",
  rejected: "red",
};

const ACCOUNT_LABEL: Record<PayoutRow["accountType"], string> = {
  alipay: "支付宝",
  wechat: "微信",
  bank: "银行卡",
};

/**
 * 推广伙伴：左边看人，右边看钱。
 *
 * <p>佣金先 pending 后 settled：结算在本期是运营手动勾选（不做自动打款），
 * reversed 是订单退款冲正的记录，留在列表里便于对账，不删行。
 */
export default function PartnersView() {
  const [tab, setTab] = useState("partners");

  // 伙伴列表
  const [partners, setPartners] = useState<PartnerRow[]>([]);
  const [partnerTotal, setPartnerTotal] = useState(0);
  const [partnerPage, setPartnerPage] = useState(1);
  const [partnerKeyword, setPartnerKeyword] = useState("");
  const [partnerLoading, setPartnerLoading] = useState(true);

  // 佣金列表
  const [commissions, setCommissions] = useState<CommissionRow[]>([]);
  const [commissionTotal, setCommissionTotal] = useState(0);
  const [commissionPage, setCommissionPage] = useState(1);
  const [commissionStatus, setCommissionStatus] = useState("");
  const [commissionKeyword, setCommissionKeyword] = useState("");
  const [commissionLoading, setCommissionLoading] = useState(true);
  const [selected, setSelected] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  // 提现台账
  const [payouts, setPayouts] = useState<PayoutRow[]>([]);
  const [payoutTotal, setPayoutTotal] = useState(0);
  const [payoutPage, setPayoutPage] = useState(1);
  const [payoutStatus, setPayoutStatus] = useState("pending");
  const [payoutKeyword, setPayoutKeyword] = useState("");
  const [payoutLoading, setPayoutLoading] = useState(true);
  const [rejectTarget, setRejectTarget] = useState<PayoutRow | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const loadPartners = useCallback(async () => {
    setPartnerLoading(true);
    try {
      const page = await fetchPartners(partnerKeyword, partnerPage);
      setPartners(page.records);
      setPartnerTotal(page.total);
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "读不到伙伴列表");
    } finally {
      setPartnerLoading(false);
    }
  }, [partnerKeyword, partnerPage]);

  const loadCommissions = useCallback(async () => {
    setCommissionLoading(true);
    try {
      const page = await fetchCommissions(
        commissionStatus,
        commissionKeyword,
        commissionPage,
      );
      setCommissions(page.records);
      setCommissionTotal(page.total);
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "读不到佣金流水");
    } finally {
      setCommissionLoading(false);
    }
  }, [commissionStatus, commissionKeyword, commissionPage]);

  useEffect(() => {
    void (async () => {
      await loadPartners();
    })();
  }, [loadPartners]);

  useEffect(() => {
    void (async () => {
      await loadCommissions();
    })();
  }, [loadCommissions]);

  const loadPayouts = useCallback(async () => {
    setPayoutLoading(true);
    try {
      const page = await fetchPayouts(payoutStatus, payoutKeyword, payoutPage);
      setPayouts(page.records);
      setPayoutTotal(page.total);
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "读不到提现台账");
    } finally {
      setPayoutLoading(false);
    }
  }, [payoutStatus, payoutKeyword, payoutPage]);

  useEffect(() => {
    void (async () => {
      await loadPayouts();
    })();
  }, [loadPayouts]);

  const settle = async () => {
    if (selected.length === 0) return;
    setBusy(true);
    setError("");
    try {
      await settleCommissions(selected);
      setSelectionClose();
      setNotice(`已结算 ${selected.length} 笔佣金`);
      await loadCommissions();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "结算失败");
    } finally {
      setBusy(false);
    }
  };

  const setSelectionClose = () => setSelected([]);

  const confirmPaid = async (row: PayoutRow) => {
    setBusy(true);
    setError("");
    try {
      await markPayoutPaid(row.id);
      setNotice(`已标记 ${row.payoutNo} 为已打款`);
      await loadPayouts();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "操作失败");
    } finally {
      setBusy(false);
    }
  };

  const submitReject = async () => {
    if (!rejectTarget) return;
    if (!rejectReason.trim()) {
      setError("请填写驳回原因");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await rejectPayout(rejectTarget.id, rejectReason.trim());
      setRejectTarget(null);
      setRejectReason("");
      setNotice(`已驳回 ${rejectTarget.payoutNo}`);
      await loadPayouts();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "驳回失败");
    } finally {
      setBusy(false);
    }
  };

  const partnerColumns: ColumnsType<PartnerRow> = [
    { title: "昵称", dataIndex: "nickname", width: 150 },
    {
      title: "邀请码",
      dataIndex: "inviteCode",
      width: 110,
      render: (value: string) => <span className="font-mono tracking-wider">{value}</span>,
    },
    {
      title: "有效邀请",
      dataIndex: "inviteCount",
      width: 100,
      align: "right",
      render: (value: number) => <span className="tabular-nums">{value}</span>,
    },
    {
      title: "待结算",
      dataIndex: "pendingAmount",
      width: 110,
      align: "right",
      render: (value: number) => <span className="tabular-nums">{money(value)}</span>,
    },
    {
      title: "已结算",
      dataIndex: "settledAmount",
      width: 110,
      align: "right",
      render: (value: number) => <span className="tabular-nums">{money(value)}</span>,
    },
    {
      title: "累计",
      dataIndex: "totalAmount",
      width: 110,
      align: "right",
      render: (value: number) => <span className="tabular-nums">{money(value)}</span>,
    },
    {
      title: "加入时间",
      dataIndex: "createTime",
      width: 170,
      render: (value: string) => <span className="text-[12px] tabular-nums">{time(value)}</span>,
    },
  ];

  const commissionColumns: ColumnsType<CommissionRow> = [
    {
      title: "时间",
      dataIndex: "createTime",
      width: 165,
      render: (value: string) => <span className="text-[12px] tabular-nums">{time(value)}</span>,
    },
    { title: "伙伴", dataIndex: "partnerNickname", width: 120 },
    { title: "买家", dataIndex: "buyerNickname", width: 120 },
    {
      title: "订单号",
      dataIndex: "orderNo",
      width: 180,
      render: (value: string) => <span className="font-mono text-[12px]">{value}</span>,
    },
    {
      title: "订单金额",
      dataIndex: "orderAmount",
      width: 100,
      align: "right",
      render: (value: number) => <span className="tabular-nums">{money(value)}</span>,
    },
    {
      title: "费率",
      dataIndex: "rate",
      width: 80,
      align: "right",
      render: (value: number) => `${Math.round(Number(value) * 100)}%`,
    },
    {
      title: "佣金",
      dataIndex: "amount",
      width: 100,
      align: "right",
      render: (value: number) => (
        <span className="font-medium tabular-nums text-white">{money(value)}</span>
      ),
    },
    {
      title: "状态",
      dataIndex: "status",
      width: 100,
      render: (value: CommissionRow["status"]) => (
        <Tag color={COMMISSION_COLOR[value]}>{COMMISSION_LABEL[value]}</Tag>
      ),
    },
    {
      title: "结算时间",
      dataIndex: "settleTime",
      width: 170,
      render: (value: string | null) => (
        <span className="text-[12px] tabular-nums">{time(value)}</span>
      ),
    },
  ];

  const payoutColumns: ColumnsType<PayoutRow> = [
    {
      title: "申请时间",
      dataIndex: "createTime",
      width: 165,
      render: (value: string) => <span className="text-[12px] tabular-nums">{time(value)}</span>,
    },
    {
      title: "伙伴",
      dataIndex: "partnerNickname",
      width: 150,
      render: (value: string, row) => (
        <span>
          {value}
          {row.inviteCode ? (
            <span className="ml-1 font-mono text-[11px] text-zinc-500">{row.inviteCode}</span>
          ) : null}
        </span>
      ),
    },
    {
      title: "金额",
      dataIndex: "amount",
      width: 100,
      align: "right",
      render: (value: number) => (
        <span className="font-medium tabular-nums text-white">{money(value)}</span>
      ),
    },
    {
      title: "收款方式",
      dataIndex: "accountType",
      width: 90,
      render: (value: PayoutRow["accountType"]) => ACCOUNT_LABEL[value],
    },
    { title: "收款人", dataIndex: "accountName", width: 110 },
    {
      title: "账号",
      dataIndex: "accountNo",
      width: 190,
      render: (value: string) => <span className="font-mono text-[12px]">{value}</span>,
    },
    {
      title: "状态",
      dataIndex: "status",
      width: 100,
      render: (value: PayoutRow["status"]) => (
        <Tag color={PAYOUT_COLOR[value]}>{PAYOUT_LABEL[value]}</Tag>
      ),
    },
    {
      title: "打款时间",
      dataIndex: "paidTime",
      width: 165,
      render: (value: string | null) => (
        <span className="text-[12px] tabular-nums">{time(value)}</span>
      ),
    },
    {
      title: "操作",
      key: "actions",
      width: 150,
      render: (_, row) =>
        row.status === "pending" ? (
          <div className="flex gap-1">
            <Popconfirm
              title="确认已转账？"
              description="确认后状态变为已打款，不可撤销。"
              okText="确认"
              cancelText="取消"
              onConfirm={() => void confirmPaid(row)}
            >
              <Button size="small" type="primary" loading={busy}>
                标记打款
              </Button>
            </Popconfirm>
            <Button
              size="small"
              danger
              onClick={() => {
                setRejectTarget(row);
                setRejectReason("");
              }}
            >
              驳回
            </Button>
          </div>
        ) : (
          <span className="text-[11px] text-zinc-500">{row.rejectReason ?? "—"}</span>
        ),
    },
  ];

  return (
    <div className="flex flex-col gap-4 p-4 lg:p-6">
      <div>
        <h1 className="text-lg font-semibold text-white">推广伙伴</h1>
        <p className="mt-1 text-xs text-zinc-500">
          邀请归因、等级与佣金流水。佣金按月手动结算；订单退款产生的冲正会保留在列表里。
        </p>
      </div>

      {notice && <p className="text-[12px] text-emerald-300">{notice}</p>}
      {error && <p className="text-[12px] text-rose-300">{error}</p>}

      <Panel className="p-3">
        <Tabs
          activeKey={tab}
          onChange={(key) => {
            setTab(key);
            setNotice("");
            setError("");
          }}
          items={[
            {
              key: "partners",
              label: "伙伴列表",
              children: (
                <div className="flex flex-col gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Input.Search
                      allowClear
                      placeholder="昵称 / 登录名 / 邀请码"
                      style={{ width: 240 }}
                      onSearch={(value) => {
                        setPartnerPage(1);
                        setPartnerKeyword(value);
                      }}
                    />
                    <span className="ml-auto text-[11px] text-zinc-500">
                      共 {partnerTotal} 位伙伴
                    </span>
                  </div>
                  <Table
                    rowKey="userId"
                    size="small"
                    loading={partnerLoading}
                    columns={partnerColumns}
                    dataSource={partners}
                    pagination={{
                      current: partnerPage,
                      pageSize: 20,
                      total: partnerTotal,
                      showSizeChanger: false,
                      onChange: setPartnerPage,
                    }}
                    scroll={{ x: 860 }}
                  />
                </div>
              ),
            },
            {
              key: "commissions",
              label: "佣金流水",
              children: (
                <div className="flex flex-col gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Input.Search
                      allowClear
                      placeholder="订单号 / 伙伴 / 买家"
                      style={{ width: 240 }}
                      onSearch={(value) => {
                        setCommissionPage(1);
                        setCommissionKeyword(value);
                      }}
                    />
                    <Select
                      value={commissionStatus}
                      style={{ width: 130 }}
                      onChange={(value) => {
                        setCommissionPage(1);
                        setCommissionStatus(value);
                      }}
                      options={[
                        { value: "", label: "全部状态" },
                        { value: "pending", label: "待结算" },
                        { value: "settled", label: "已结算" },
                        { value: "reversed", label: "已冲正" },
                      ]}
                    />
                    <Button
                      type="primary"
                      disabled={selected.length === 0}
                      loading={busy}
                      onClick={() => void settle()}
                    >
                      结算选中（{selected.length}）
                    </Button>
                    <span className="ml-auto text-[11px] text-zinc-500">
                      共 {commissionTotal} 笔
                    </span>
                  </div>
                  <Table
                    rowKey="id"
                    size="small"
                    loading={commissionLoading}
                    columns={commissionColumns}
                    dataSource={commissions}
                    rowSelection={{
                      selectedRowKeys: selected,
                      onChange: (keys) => setSelected(keys as string[]),
                      getCheckboxProps: (row) => ({ disabled: row.status !== "pending" }),
                    }}
                    pagination={{
                      current: commissionPage,
                      pageSize: 20,
                      total: commissionTotal,
                      showSizeChanger: false,
                      onChange: (next) => {
                        setCommissionPage(next);
                        setSelectionClose();
                      },
                    }}
                    scroll={{ x: 1120 }}
                  />
                </div>
              ),
            },
            {
              key: "payouts",
              label: "提现台账",
              children: (
                <div className="flex flex-col gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Input.Search
                      allowClear
                      placeholder="提现单号 / 伙伴昵称"
                      style={{ width: 240 }}
                      onSearch={(value) => {
                        setPayoutPage(1);
                        setPayoutKeyword(value);
                      }}
                    />
                    <Select
                      value={payoutStatus}
                      style={{ width: 130 }}
                      onChange={(value) => {
                        setPayoutPage(1);
                        setPayoutStatus(value);
                      }}
                      options={[
                        { value: "pending", label: "待打款" },
                        { value: "paid", label: "已打款" },
                        { value: "rejected", label: "已驳回" },
                        { value: "", label: "全部" },
                      ]}
                    />
                    <span className="ml-auto text-[11px] text-zinc-500">
                      共 {payoutTotal} 笔 · 逐笔人工转账后标记
                    </span>
                  </div>
                  <Table
                    rowKey="id"
                    size="small"
                    loading={payoutLoading}
                    columns={payoutColumns}
                    dataSource={payouts}
                    pagination={{
                      current: payoutPage,
                      pageSize: 20,
                      total: payoutTotal,
                      showSizeChanger: false,
                      onChange: setPayoutPage,
                    }}
                    scroll={{ x: 1100 }}
                  />
                </div>
              ),
            },
          ]}
        />
      </Panel>

      <Modal
        open={rejectTarget !== null}
        title="驳回提现"
        okText="确认驳回"
        cancelText="取消"
        confirmLoading={busy}
        onCancel={() => setRejectTarget(null)}
        onOk={() => void submitReject()}
      >
        <p className="text-[12px] leading-5 text-zinc-500">
          驳回后金额回到伙伴的可提现余额。请写清原因，伙伴能在提现记录里看到。
        </p>
        <Input
          className="mt-3"
          value={rejectReason}
          onChange={(event) => setRejectReason(event.target.value)}
          placeholder="例如：收款账号与实名不一致"
          maxLength={100}
        />
      </Modal>
    </div>
  );
}
