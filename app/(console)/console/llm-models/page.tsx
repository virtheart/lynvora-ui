"use client";

import { useCallback, useEffect, useState } from "react";
import { Button, Modal, Table } from "antd";
import Panel from "@/components/panel";
import {
  createLlmModel,
  deleteLlmModel,
  fetchLlmModels,
  fetchLlmUsage,
  fetchLlmUsageDetail,
  updateLlmModel,
  type LlmModelRow,
  type LlmModelUpsert,
  type LlmUsage,
  type LlmUsageDetail,
  type LlmUsageDetailPage,
} from "@/lib/services/llm-model";

const INPUT =
  "w-full rounded-lg border border-white/15 bg-white/[0.04] px-2.5 py-1.5 text-sm text-white outline-none placeholder:text-zinc-600";

const EMPTY_FORM: LlmModelUpsert = {
  provider: "deepseek",
  modelCode: "",
  displayName: "",
  baseUrl: "https://api.deepseek.com",
  apiKey: "",
  priority: 1,
  maxConcurrency: 10,
  status: 1,
  enableThinking: 1,
  inputPrice: "2.00",
  outputPrice: "8.00",
  creditInput: null,
  creditOutput: null,
  remark: "",
};

const WINDOWS = [
  { days: 7, label: "近 7 天" },
  { days: 30, label: "近 30 天" },
  { days: 0, label: "全部" },
];

const yuan = (value: number) =>
  `${value >= 0 ? "" : "-"}¥${Math.abs(value).toFixed(2)}`;

/** LLM 模型管理：配置增删改查（key 只写不读）+ 用量/成本/利润一览 */
export default function LlmModelsPage() {
  const [rows, setRows] = useState<LlmModelRow[]>([]);
  const [usage, setUsage] = useState<LlmUsage | null>(null);
  const [detail, setDetail] = useState<LlmUsageDetailPage | null>(null);
  const [detailPage, setDetailPage] = useState(1);
  const [days, setDays] = useState(30);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<{ id: string | null; form: LlmModelUpsert } | null>(null);

  const load = useCallback(
    async (windowDays: number) => {
      setLoading(true);
      try {
        const [list, stat] = await Promise.all([
          fetchLlmModels(),
          fetchLlmUsage(windowDays),
        ]);
        setRows(list);
        setUsage(stat);
        setError("");
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "读不到模型配置");
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  // 明细单独拉：翻页只重查这一张表，不连带动汇总与模型配置
  useEffect(() => {
    let alive = true;
    fetchLlmUsageDetail(days, detailPage)
      .then((page) => {
        if (alive) setDetail(page);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [days, detailPage]);

  useEffect(() => {
    // 异步入口：effect 体内直接调用会同步触发 setState，触发级联渲染。
    void (async () => {
      await load(days);
    })();
  }, [load, days]);

  const save = async () => {
    if (!editing) return;
    try {
      // 售出价留空字符串按未定价处理：空 = 跟随成本透传。
      // 先 String() 再 trim：历史数据可能是数字（BigDecimal 出参），直接 .trim() 会崩
      const creditInput = String(editing.form.creditInput ?? "").trim();
      const creditOutput = String(editing.form.creditOutput ?? "").trim();
      const form = {
        ...editing.form,
        creditInput: creditInput || null,
        creditOutput: creditOutput || null,
      };
      if (editing.id) {
        await updateLlmModel(editing.id, form);
      } else {
        await createLlmModel(form);
      }
      setEditing(null);
      void load(days);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "保存失败");
    }
  };

  const remove = async (id: string) => {
    try {
      await deleteLlmModel(id);
      void load(days);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "删除失败");
    }
  };

  /** 按成本价 × 倍率快捷填入售出价（透传 = ×1，业内常见毛利在 1.5×–3×） */
  const applyMarkup = (markup: number) => {
    if (!editing) return;
    const input = Number(editing.form.inputPrice);
    const output = Number(editing.form.outputPrice);
    if (!Number.isFinite(input) || !Number.isFinite(output) || input <= 0 || output <= 0) {
      setError("先填好成本价（元/百万 tokens）再套用倍率");
      return;
    }
    setError("");
    setEditing({
      ...editing,
      form: {
        ...editing.form,
        creditInput: (input * 100 * markup).toFixed(2),
        creditOutput: (output * 100 * markup).toFixed(2),
      },
    });
  };

  const marginOf = (profit: number, revenue: number) =>
    revenue > 0 ? `${(profit / revenue * 100).toFixed(0)}%` : "—";

  return (
    <div className="flex h-full flex-col gap-4 p-4 lg:p-6">
      <Panel className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-medium text-white">模型管理</h2>
            <p className="mt-1 text-[11px] text-zinc-500">
              调度按优先级升序取启用模型。成本价 元/百万 tokens；售出价 Credits/百万 tokens，
              留空 = 按成本透传（1 元 = 100 Credits），想要毛利就配售出价
            </p>
          </div>
          <Button
            type="primary"
            onClick={() => setEditing({ id: null, form: { ...EMPTY_FORM } })}
          >
            新增模型
          </Button>
        </div>
        {error && <p className="mt-2 text-xs text-rose-300">{error}</p>}

        <Table
          className="mt-4"
          rowKey="id"
          loading={loading}
          dataSource={rows}
          pagination={false}
          columns={[
            { title: "展示名", dataIndex: "displayName", width: 130 },
            {
              title: "模型 ID",
              dataIndex: "modelCode",
              width: 150,
              render: (v: string) => <code className="text-xs">{v}</code>,
            },
            { title: "BASE URL", dataIndex: "baseUrl", width: 200, ellipsis: true },
            {
              title: "API Key",
              dataIndex: "maskedKey",
              width: 130,
              render: (v: string | null, row: LlmModelRow) =>
                row.configured ? <code className="text-xs">{v}</code> : "未配置",
            },
            { title: "优先级", dataIndex: "priority", width: 70 },
            { title: "并发", dataIndex: "maxConcurrency", width: 60 },
            {
              title: "状态",
              dataIndex: "status",
              width: 70,
              render: (v: number) => (v === 1 ? "启用" : "停用"),
            },
            {
              title: "思考",
              dataIndex: "enableThinking",
              width: 70,
              render: (v: number) => (v === 1 ? "默认" : "关闭"),
            },
                      {
            title: "输入成本（元/M）",
            width: 120,
            render: (_: unknown, row: LlmModelRow) => (
              <span className="tabular-nums">{row.inputPrice}</span>
            ),
          },
          {
            title: "输出成本（元/M）",
            width: 120,
            render: (_: unknown, row: LlmModelRow) => (
              <span className="tabular-nums">{row.outputPrice}</span>
            ),
          },
          {
            title: "输入售出（Credits/M）",
            width: 130,
            render: (_: unknown, row: LlmModelRow) =>
              row.creditInput ? (
                <span className="tabular-nums text-amber-200">{row.creditInput}</span>
              ) : (
                <span className="text-zinc-500">透传</span>
              ),
          },
          {
            title: "输出售出（Credits/M）",
            width: 130,
            render: (_: unknown, row: LlmModelRow) =>
              row.creditOutput ? (
                <span className="tabular-nums text-amber-200">{row.creditOutput}</span>
              ) : (
                <span className="text-zinc-500">透传</span>
              ),
          },
          {
            title: "倍率",
            width: 80,
            render: (_: unknown, row: LlmModelRow) => {
              const cost = Number(row.inputPrice);
              const sell = Number(row.creditInput);
              if (!row.creditInput || !cost) return <span className="text-zinc-500">×1</span>;
              return (
                <span className="tabular-nums text-emerald-300">
                  ×{(sell / cost).toFixed(1)}
                </span>
              );
            },
          },
            {
              title: "操作",
              width: 140,
              render: (_: unknown, row: LlmModelRow) => (
                <div className="flex gap-2">
                  <Button
                    size="small"
                    onClick={() =>
                      setEditing({
                        id: row.id,
                        form: {
                          provider: row.provider,
                          modelCode: row.modelCode,
                          displayName: row.displayName,
                          baseUrl: row.baseUrl,
                          apiKey: "",
                          priority: row.priority,
                          maxConcurrency: row.maxConcurrency,
                          status: row.status,
                          enableThinking: row.enableThinking,
                          // String() 兜底：价格列即使漏了数字过来也别带进表单
                          inputPrice: String(row.inputPrice ?? ""),
                          outputPrice: String(row.outputPrice ?? ""),
                          creditInput: String(row.creditInput ?? ""),
                          creditOutput: String(row.creditOutput ?? ""),
                          remark: row.remark ?? "",
                        },
                      })
                    }
                  >
                    编辑
                  </Button>
                  <Button size="small" danger onClick={() => void remove(row.id)}>
                    删除
                  </Button>
                </div>
              ),
            },
          ]}
        scroll={{ x: 1500 }}
      />
      </Panel>

      <Panel className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-medium text-white">消耗与利润</h2>
            <p className="mt-1 text-[11px] text-zinc-500">
              收入按当时实际扣的 Credits 折算（1 元 = 100 Credits），成本按模型当前成本价估算；
              改价前可先在表单里预演，这里反映的是真实历史
            </p>
          </div>
          <div className="flex gap-1 rounded-lg border border-white/10 p-0.5">
            {WINDOWS.map((item) => (
              <button
                key={item.days}
                onClick={() => setDays(item.days)}
                className={`rounded-md px-2.5 py-1 text-[11px] transition-colors ${
                  days === item.days
                    ? "bg-white/10 text-white"
                    : "text-zinc-500 hover:text-zinc-300"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {usage && (
          <>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {[
                { label: "回合数", value: String(usage.turns) },
                { label: "输入 tokens", value: usage.inputTokens.toLocaleString("en-US") },
                { label: "输出 tokens", value: usage.outputTokens.toLocaleString("en-US") },
                { label: "收入（Credits 折算）", value: yuan(usage.revenueYuan) },
                { label: "成本估算", value: yuan(usage.costYuan) },
                {
                  label: "毛利",
                  value: yuan(usage.profitYuan),
                  tone:
                    usage.profitYuan > 0
                      ? "text-emerald-300"
                      : usage.profitYuan < 0
                        ? "text-rose-300"
                        : "text-white",
                },
              ].map((cell) => (
                <div key={cell.label} className="rounded-lg border border-white/[0.06] p-3">
                  <p className="text-[11px] text-zinc-500">{cell.label}</p>
                  <p className={`mt-1 text-base font-semibold tabular-nums ${cell.tone ?? "text-white"}`}>
                    {cell.value}
                  </p>
                </div>
              ))}
            </div>

            {usage.models.length > 0 && (
              <Table
                className="mt-4"
                rowKey="modelCode"
                loading={loading}
                dataSource={usage.models}
                pagination={false}
                size="small"
                columns={[
                  {
                    title: "模型",
                    dataIndex: "displayName",
                    width: 160,
                    render: (v: string, row: LlmUsage["models"][number]) => (
                      <div>
                        <p className="text-white">{v}</p>
                        <code className="text-[10px] text-zinc-600">{row.modelCode}</code>
                      </div>
                    ),
                  },
                  { title: "回合", dataIndex: "turns", width: 80 },
                  {
                    title: "tokens（入/出）",
                    width: 170,
                    render: (_: unknown, row: LlmUsage["models"][number]) =>
                      `${row.inputTokens.toLocaleString("en-US")} / ${row.outputTokens.toLocaleString("en-US")}`,
                  },
                  { title: "扣掉 Credits", dataIndex: "credits", width: 100 },
                  {
                    title: "收入",
                    dataIndex: "revenueYuan",
                    width: 90,
                    render: (v: number) => yuan(v),
                  },
                  {
                    title: "成本",
                    dataIndex: "costYuan",
                    width: 90,
                    render: (v: number) => <span className="text-zinc-400">{yuan(v)}</span>,
                  },
                  {
                    title: "毛利",
                    dataIndex: "profitYuan",
                    width: 110,
                    render: (v: number, row: LlmUsage["models"][number]) => (
                      <span
                        className={
                          v > 0 ? "text-emerald-300" : v < 0 ? "text-rose-300" : "text-white"
                        }
                      >
                        {yuan(v)}
                        <span className="ml-1.5 text-[10px] text-zinc-500">
                          {marginOf(v, row.revenueYuan)}
                        </span>
                      </span>
                    ),
                  },
                ]}
              />
            )}
          </>
        )}
      </Panel>

      <Panel className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-medium text-white">调用明细</h2>
            <p className="mt-1 text-[11px] text-zinc-500">
              每次模型调用一行，带当时的售出价与成本快照——改倍率不会重算历史，
              每一笔钱都能解释是怎么扣出来的。标「估」的行是快照上线前的历史记录
            </p>
          </div>
          {detail && (
            <span className="text-[11px] text-zinc-500">共 {detail.total} 次调用</span>
          )}
        </div>

        {detail && (
          <Table
            className="mt-4"
            rowKey="id"
            loading={loading}
            dataSource={detail.list}
            pagination={{
              current: detail.pageNum,
              pageSize: detail.pageSize,
              total: detail.total,
              showSizeChanger: false,
              onChange: (page) => setDetailPage(page),
            }}
            size="small"
            columns={[
              {
                title: "时间",
                dataIndex: "createTime",
                width: 170,
                render: (v: string) => (
                  <span className="text-[11px] tabular-nums text-zinc-400">
                    {new Date(v).toLocaleString("zh-CN", { hour12: false })}
                  </span>
                ),
              },
              {
                title: "用户",
                dataIndex: "nickname",
                width: 110,
                ellipsis: true,
              },
              {
                title: "模型",
                dataIndex: "modelCode",
                width: 140,
                render: (v: string | null) =>
                  v ? <code className="text-[11px]">{v}</code> : <span className="text-zinc-500">未记录</span>,
              },
              {
                title: "tokens（入/出）",
                width: 160,
                render: (_: unknown, row: LlmUsageDetail) => (
                  <span className="tabular-nums">
                    {row.inputTokens.toLocaleString("en-US")} /{" "}
                    {row.outputTokens.toLocaleString("en-US")}
                  </span>
                ),
              },
              {
                title: "售出价（Credits/M）",
                width: 150,
                render: (_: unknown, row: LlmUsageDetail) =>
                  row.creditInput ? (
                    <span className="text-[11px] tabular-nums text-amber-200">
                      {row.creditInput} / {row.creditOutput}
                    </span>
                  ) : (
                    <span className="text-[11px] text-zinc-500">透传</span>
                  ),
              },
              {
                title: "扣 Credits",
                dataIndex: "credits",
                width: 90,
                render: (v: number) => <span className="tabular-nums">{v}</span>,
              },
              {
                title: "成本",
                dataIndex: "costYuan",
                width: 100,
                render: (v: number, row: LlmUsageDetail) => (
                  <span className="tabular-nums text-zinc-400">
                    {yuan(v)}
                    {row.costEstimated && (
                      <span className="ml-1 text-[10px] text-zinc-600">估</span>
                    )}
                  </span>
                ),
              },
              {
                title: "收入",
                dataIndex: "revenueYuan",
                width: 90,
                render: (v: number) => <span className="tabular-nums">{yuan(v)}</span>,
              },
              {
                title: "毛利",
                dataIndex: "profitYuan",
                width: 110,
                render: (v: number, row: LlmUsageDetail) => (
                  <span
                    className={
                      v > 0 ? "text-emerald-300" : v < 0 ? "text-rose-300" : "text-white"
                    }
                  >
                    <span className="tabular-nums">{yuan(v)}</span>
                    <span className="ml-1.5 text-[10px] text-zinc-500">
                      {marginOf(v, row.revenueYuan)}
                    </span>
                  </span>
                ),
              },
            ]}
          />
        )}
      </Panel>

      <Modal
        open={editing !== null}
        title={editing?.id ? "编辑模型" : "新增模型"}
        onCancel={() => setEditing(null)}
        onOk={() => void save()}
        okText="保存"
        cancelText="取消"
        width={580}
      >
        {editing && (
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-3">
              <label className="text-xs text-zinc-400">
                供应商
                <input
                  className={INPUT + " mt-1"}
                  value={editing.form.provider}
                  onChange={(e) =>
                    setEditing({ ...editing, form: { ...editing.form, provider: e.target.value } })
                  }
                />
              </label>
              <label className="text-xs text-zinc-400">
                模型 ID（调用名）
                <input
                  className={INPUT + " mt-1"}
                  value={editing.form.modelCode}
                  onChange={(e) =>
                    setEditing({ ...editing, form: { ...editing.form, modelCode: e.target.value } })
                  }
                />
              </label>
              <label className="text-xs text-zinc-400">
                展示名
                <input
                  className={INPUT + " mt-1"}
                  value={editing.form.displayName}
                  onChange={(e) =>
                    setEditing({ ...editing, form: { ...editing.form, displayName: e.target.value } })
                  }
                />
              </label>
              <label className="text-xs text-zinc-400">
                BASE URL（OpenAI 兼容）
                <input
                  className={INPUT + " mt-1"}
                  value={editing.form.baseUrl}
                  onChange={(e) =>
                    setEditing({ ...editing, form: { ...editing.form, baseUrl: e.target.value } })
                  }
                />
              </label>
            </div>
            <label className="text-xs text-zinc-400">
              API Key{editing.id && "（留空 = 不修改）"}
              <input
                className={INPUT + " mt-1"}
                type="password"
                placeholder={editing.id ? "留空保持原密钥" : "sk-..."}
                value={editing.form.apiKey}
                onChange={(e) =>
                  setEditing({ ...editing, form: { ...editing.form, apiKey: e.target.value } })
                }
              />
            </label>
            <div className="grid grid-cols-4 gap-3">
              <label className="text-xs text-zinc-400">
                优先级
                <input
                  type="number"
                  className={INPUT + " mt-1"}
                  value={editing.form.priority}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      form: { ...editing.form, priority: Number(e.target.value) || 1 },
                    })
                  }
                />
              </label>
              <label className="text-xs text-zinc-400">
                并发上限
                <input
                  type="number"
                  className={INPUT + " mt-1"}
                  value={editing.form.maxConcurrency}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      form: { ...editing.form, maxConcurrency: Number(e.target.value) || 1 },
                    })
                  }
                />
              </label>
              <label className="text-xs text-zinc-400">
                成本输入价（元/M）
                <input
                  className={INPUT + " mt-1"}
                  value={editing.form.inputPrice}
                  onChange={(e) =>
                    setEditing({ ...editing, form: { ...editing.form, inputPrice: e.target.value } })
                  }
                />
              </label>
              <label className="text-xs text-zinc-400">
                成本输出价（元/M）
                <input
                  className={INPUT + " mt-1"}
                  value={editing.form.outputPrice}
                  onChange={(e) =>
                    setEditing({ ...editing, form: { ...editing.form, outputPrice: e.target.value } })
                  }
                />
              </label>
            </div>
            <div>
              <div className="grid grid-cols-2 gap-3">
                <label className="text-xs text-zinc-400">
                  售出输入价（Credits/M）
                  <input
                    className={INPUT + " mt-1"}
                    placeholder="留空 = 按成本透传"
                    value={editing.form.creditInput ?? ""}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        form: { ...editing.form, creditInput: e.target.value },
                      })
                    }
                  />
                </label>
                <label className="text-xs text-zinc-400">
                  售出输出价（Credits/M）
                  <input
                    className={INPUT + " mt-1"}
                    placeholder="留空 = 按成本透传"
                    value={editing.form.creditOutput ?? ""}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        form: { ...editing.form, creditOutput: e.target.value },
                      })
                    }
                  />
                </label>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <span className="text-[11px] text-zinc-500">按成本倍率快捷填入：</span>
                {[1, 1.2, 1.5, 2, 3].map((markup) => (
                  <button
                    key={markup}
                    type="button"
                    onClick={() => applyMarkup(markup)}
                    className="rounded-md border border-white/15 px-2 py-0.5 text-[11px] text-zinc-300 transition-colors hover:bg-white/[0.06]"
                  >
                    {markup === 1 ? "透传" : `×${markup}`}
                  </button>
                ))}
                <span className="text-[11px] text-zinc-600">
                  透传 = 1 元成本收 100 Credits（毛利 0）；倍率即毛利率，×1.5 = 毛利 33%
                </span>
              </div>
            </div>
            <div className="flex gap-6">
              <label className="flex items-center gap-2 text-xs text-zinc-400">
                <input
                  type="checkbox"
                  checked={editing.form.status === 1}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      form: { ...editing.form, status: e.target.checked ? 1 : 0 },
                    })
                  }
                />
                启用
              </label>
              <label className="flex items-center gap-2 text-xs text-zinc-400">
                <input
                  type="checkbox"
                  checked={editing.form.enableThinking === 1}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      form: { ...editing.form, enableThinking: e.target.checked ? 1 : 0 },
                    })
                  }
                />
                思考模式
              </label>
            </div>
            <label className="text-xs text-zinc-400">
              备注
              <input
                className={INPUT + " mt-1"}
                value={editing.form.remark}
                onChange={(e) =>
                  setEditing({ ...editing, form: { ...editing.form, remark: e.target.value } })
                }
              />
            </label>
          </div>
        )}
      </Modal>
    </div>
  );
}
