"use client";

import { useCallback, useEffect, useState } from "react";
import { Button, Modal, Table } from "antd";
import Panel from "@/components/panel";
import {
  createLlmModel,
  deleteLlmModel,
  fetchLlmModels,
  fetchLlmUsage,
  updateLlmModel,
  type LlmModelRow,
  type LlmModelUpsert,
  type LlmUsage,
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
  remark: "",
};

/** LLM 模型管理：配置增删改查（key 只写不读）+ 全局用量一览 */
export default function LlmModelsPage() {
  const [rows, setRows] = useState<LlmModelRow[]>([]);
  const [usage, setUsage] = useState<LlmUsage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<{ id: string | null; form: LlmModelUpsert } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [list, stat] = await Promise.all([fetchLlmModels(), fetchLlmUsage()]);
      setRows(list);
      setUsage(stat);
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "读不到模型配置");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const save = async () => {
    if (!editing) return;
    try {
      if (editing.id) {
        await updateLlmModel(editing.id, editing.form);
      } else {
        await createLlmModel(editing.form);
      }
      setEditing(null);
      void load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "保存失败");
    }
  };

  const remove = async (id: string) => {
    try {
      await deleteLlmModel(id);
      void load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "删除失败");
    }
  };

  return (
    <Panel className="p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-medium text-white">模型管理</h2>
          <p className="mt-1 text-[11px] text-zinc-500">
            调度按优先级升序取启用模型；价格为 元/百万 tokens，Credits 换算 1 元 = 100 Credits
          </p>
        </div>
        <div className="flex items-center gap-3">
          {usage && (
            <span className="text-[11px] text-zinc-500">
              累计 {usage.turns} 轮 · 输入 {usage.inputTokens} / 输出 {usage.outputTokens} tokens ·
              消耗 {usage.credits} Credits
            </span>
          )}
          <Button
            type="primary"
            onClick={() => setEditing({ id: null, form: { ...EMPTY_FORM } })}
          >
            新增模型
          </Button>
        </div>
      </div>
      {error && <p className="mt-2 text-xs text-rose-300">{error}</p>}

      <Table
        className="mt-4"
        rowKey="id"
        loading={loading}
        dataSource={rows}
        pagination={false}
        columns={[
          { title: "展示名", dataIndex: "displayName", width: 140 },
          {
            title: "模型 ID",
            dataIndex: "modelCode",
            width: 160,
            render: (v: string) => <code className="text-xs">{v}</code>,
          },
          { title: "BASE URL", dataIndex: "baseUrl", width: 220, ellipsis: true },
          {
            title: "API Key",
            dataIndex: "maskedKey",
            width: 140,
            render: (v: string | null, row: LlmModelRow) =>
              row.configured ? <code className="text-xs">{v}</code> : "未配置",
          },
          { title: "优先级", dataIndex: "priority", width: 80 },
          { title: "并发", dataIndex: "maxConcurrency", width: 70 },
          {
            title: "状态",
            dataIndex: "status",
            width: 80,
            render: (v: number) => (v === 1 ? "启用" : "停用"),
          },
          {
            title: "思考",
            dataIndex: "enableThinking",
            width: 80,
            render: (v: number) => (v === 1 ? "默认" : "关闭"),
          },
          {
            title: "价格（入/出）",
            width: 130,
            render: (_: unknown, row: LlmModelRow) => `${row.inputPrice} / ${row.outputPrice}`,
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
                        inputPrice: row.inputPrice,
                        outputPrice: row.outputPrice,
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
        scroll={{ x: 1100 }}
      />

      <Modal
        open={editing !== null}
        title={editing?.id ? "编辑模型" : "新增模型"}
        onCancel={() => setEditing(null)}
        onOk={() => void save()}
        okText="保存"
        cancelText="取消"
        width={560}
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
                输入价（元/M）
                <input
                  className={INPUT + " mt-1"}
                  value={editing.form.inputPrice}
                  onChange={(e) =>
                    setEditing({ ...editing, form: { ...editing.form, inputPrice: e.target.value } })
                  }
                />
              </label>
              <label className="text-xs text-zinc-400">
                输出价（元/M）
                <input
                  className={INPUT + " mt-1"}
                  value={editing.form.outputPrice}
                  onChange={(e) =>
                    setEditing({ ...editing, form: { ...editing.form, outputPrice: e.target.value } })
                  }
                />
              </label>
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
    </Panel>
  );
}
