"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Button, Input, Modal } from "antd";
import Panel from "@/components/panel";
import StatusTag from "../../components/status-tag";
import { buildTree, type RegionNode, type TreeNode } from "@/lib/types/dict";
import { fetchRegions, removeRegion, setRegionStatus, upsertRegion } from "@/lib/services/dict";

const cell = "py-3 pr-4";
const quiet = "text-zinc-500";
const MAX_LEVEL = 3;

/** 只展开点开的省：388 条全铺开太长，默认收起 */
function visibleRows(
  nodes: TreeNode<RegionNode>[],
  expanded: Set<string>,
  depth = 0,
): { node: RegionNode; depth: number }[] {
  const rows: { node: RegionNode; depth: number }[] = [];
  for (const node of nodes) {
    rows.push({ node, depth });
    if (expanded.has(node.id)) {
      rows.push(...visibleRows(node.children, expanded, depth + 1));
    }
  }
  return rows;
}

type Editor = { id?: string; parentId: string; parentLabel?: string };

/**
 * 城市管理：省-市两级，数据来自国标行政区划代码，后台只做增补与停用。
 *
 * <p>直辖市没有下级：它的省级行本身就是城市（岗位表单里直接选「北京市」）。
 */
export default function ConsoleRegionsPage() {
  const [rows, setRows] = useState<RegionNode[]>([]);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [editor, setEditor] = useState<Editor | null>(null);
  const [adcode, setAdcode] = useState("");
  const [name, setName] = useState("");
  const [shortName, setShortName] = useState("");
  const [sort, setSort] = useState(0);

  const load = useCallback(async () => {
    try {
      setRows(await fetchRegions(false));
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "读不到行政区划。");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // 异步入口：effect 体内直接调用会同步触发 setState，触发级联渲染。
    void (async () => {
      await load();
    })();
  }, [load]);

  const tree = useMemo(() => buildTree(rows), [rows]);
  const visible = useMemo(() => visibleRows(tree, expanded), [tree, expanded]);

  const toggleExpand = (id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const openCreate = (parent?: RegionNode) => {
    setEditor({ parentId: parent?.id ?? "0", parentLabel: parent?.name });
    setAdcode("");
    setName("");
    setShortName("");
    setSort(0);
  };

  const openEdit = (node: RegionNode) => {
    setEditor({ id: node.id, parentId: node.parentId });
    setAdcode(node.adcode);
    setName(node.name);
    setShortName(node.shortName ?? "");
    setSort(node.sort);
  };

  const save = async () => {
    if (!editor) return;
    if (!name.trim() || !adcode.trim()) {
      setError("名称与行政区划代码都不能为空");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await upsertRegion({
        id: editor.id,
        parentId: editor.parentId,
        adcode: adcode.trim(),
        name: name.trim(),
        shortName: shortName.trim() || null,
        sort,
      });
      setEditor(null);
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "保存失败。");
    } finally {
      setBusy(false);
    }
  };

  const toggle = async (node: RegionNode) => {
    setBusy(true);
    setError("");
    try {
      await setRegionStatus(node.id, node.status === 1 ? 0 : 1);
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "状态改不了。");
    } finally {
      setBusy(false);
    }
  };

  const remove = (node: RegionNode) => {
    Modal.confirm({
      title: `删除：${node.name}`,
      content: "有下级行政区或被岗位引用时会被后端挡下。",
      okText: "删除",
      okButtonProps: { danger: true },
      cancelText: "取消",
      onOk: async () => {
        try {
          await removeRegion(node.id);
          await load();
        } catch (cause) {
          setError(cause instanceof Error ? cause.message : "删除失败。");
        }
      },
    });
  };

  return (
    <div className="flex h-full flex-col gap-4 p-4 lg:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-white">城市管理</h1>
          <p className="mt-1 text-xs text-zinc-500">
            省-市两级，代码用国标行政区划码。直辖市没有下级，省级行本身就是城市。
          </p>
        </div>
        <Button type="primary" onClick={() => openCreate()}>
          新建省级
        </Button>
      </div>

      {error && <p className="text-xs text-rose-300">{error}</p>}

      <Panel className="min-h-0 flex-1 overflow-auto p-5">
        <table className="w-full text-xs">
          <caption className="sr-only">行政区划列表</caption>
          <thead>
            <tr className="text-left text-zinc-500">
              <th scope="col" className="pb-2 font-normal">名称</th>
              <th scope="col" className="w-28 pb-2 font-normal">代码</th>
              <th scope="col" className="w-16 pb-2 font-normal">层级</th>
              <th scope="col" className="w-16 pb-2 text-right font-normal">排序</th>
              <th scope="col" className="w-16 pb-2 font-normal">状态</th>
              <th scope="col" className="w-52 pb-2 font-normal">操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06]">
            {visible.map(({ node, depth }) => {
              const hasChildren = tree.some((province) => province.id === node.id && province.children.length > 0);
              return (
                <tr key={node.id}>
                  <td className={`${cell} text-white`}>
                    <span style={{ paddingLeft: depth * 18 }} className="inline-flex items-center gap-1.5">
                      {hasChildren ? (
                        <button
                          type="button"
                          onClick={() => toggleExpand(node.id)}
                          className="w-4 text-zinc-500 transition-colors hover:text-white"
                          aria-label={expanded.has(node.id) ? "收起" : "展开"}
                        >
                          {expanded.has(node.id) ? "−" : "+"}
                        </button>
                      ) : (
                        <span className="w-4" />
                      )}
                      {node.name}
                    </span>
                  </td>
                  <td className={`${cell} font-mono ${quiet}`}>{node.adcode}</td>
                  <td className={`${cell} ${quiet}`}>L{node.level}</td>
                  <td className={`${cell} text-right tabular-nums ${quiet}`}>{node.sort}</td>
                  <td className={cell}>
                    <StatusTag status={node.status} />
                  </td>
                  <td className={`${cell} whitespace-nowrap`}>
                    {node.level < MAX_LEVEL && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => openCreate(node)}
                        className="mr-3 text-accent transition-opacity hover:opacity-80 disabled:opacity-40"
                      >
                        加下级
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => openEdit(node)}
                      className="mr-3 text-zinc-400 transition-colors hover:text-white disabled:opacity-40"
                    >
                      编辑
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => toggle(node)}
                      className="mr-3 text-zinc-400 transition-colors hover:text-white disabled:opacity-40"
                    >
                      {node.status === 1 ? "停用" : "启用"}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => remove(node)}
                      className="text-zinc-500 transition-colors hover:text-rose-300 disabled:opacity-40"
                    >
                      删除
                    </button>
                  </td>
                </tr>
              );
            })}
            {visible.length === 0 && (
              <tr>
                <td colSpan={6} className="py-4 text-zinc-500">
                  {loading ? "读取中…" : "还没有行政区划数据，先导入或新建"}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Panel>

      <Modal
        open={editor != null}
        title={
          editor
            ? editor.id
              ? "编辑行政区"
              : editor.parentLabel
                ? `在「${editor.parentLabel}」下新增`
                : "新建省级行政区"
            : ""
        }
        okText="保存"
        cancelText="取消"
        confirmLoading={busy}
        destroyOnHidden
        onCancel={() => setEditor(null)}
        onOk={save}
      >
        <div className="flex flex-col gap-3 py-2">
          <label className="flex flex-col gap-1 text-xs text-zinc-400">
            名称
            <Input value={name} onChange={(event) => setName(event.target.value)} maxLength={64} placeholder="如：贵阳市" />
          </label>
          <label className="flex flex-col gap-1 text-xs text-zinc-400">
            行政区划代码
            <Input
              value={adcode}
              onChange={(event) => setAdcode(event.target.value)}
              maxLength={6}
              placeholder="6 位数字，如 520100"
              disabled={editor?.id != null}
            />
          </label>
          <label className="flex flex-col gap-1 text-xs text-zinc-400">
            简称（可选）
            <Input value={shortName} onChange={(event) => setShortName(event.target.value)} maxLength={32} />
          </label>
          <label className="flex flex-col gap-1 text-xs text-zinc-400">
            排序
            <Input
              type="number"
              value={sort}
              onChange={(event) => setSort(Number(event.target.value) || 0)}
              className="w-32"
            />
          </label>
        </div>
      </Modal>
    </div>
  );
}
