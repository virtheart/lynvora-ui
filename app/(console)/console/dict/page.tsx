"use client";

import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Button, Input, Modal } from "antd";
import { ChevronDown, ChevronRight } from "lucide-react";
import Panel from "@/components/panel";
import StatusTag from "../../components/status-tag";
import { DICT_INDUSTRY } from "@/lib/types/console";
import { buildTree, type DictNode, type TreeNode } from "@/lib/types/dict";
import { fetchDict, removeDict, setDictStatus, upsertDict } from "@/lib/services/dict";

const cell = "py-3 pr-4";
const quiet = "text-zinc-500";
const MAX_LEVEL = 3;

type Editor = { id?: string; parentId: string; parentLabel?: string };

/** 树里所有「有子项」的节点 id：默认展开它们，也用于「全部展开 / 收起」 */
function collectParents(nodes: TreeNode<DictNode>[], out = new Set<string>()): Set<string> {
  for (const node of nodes) {
    if (node.children.length > 0) {
      out.add(node.id);
      collectParents(node.children, out);
    }
  }
  return out;
}

/**
 * 字典管理：行业目录，行业 → 子类。
 *
 * <p>树形展示：行业是折叠行，子类缩进挂在它下面。一屏就能看出谁是谁的子项，
 * 不用靠「L1 / L2」这一列去猜（那样 20 个行业全挤在同一层，读起来像并列项）。
 *
 * <p>渲染是递归的：表允许三级，只写死两层的话第三级会「加了看不见」。
 */
export default function ConsoleDictPage() {
  const [rows, setRows] = useState<DictNode[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [editor, setEditor] = useState<Editor | null>(null);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [sort, setSort] = useState(0);
  // 展开的节点 id：有子项的默认展开一次，之后尊重用户的手动折叠
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const initialized = useRef(false);

  const load = useCallback(async () => {
    try {
      const data = await fetchDict(DICT_INDUSTRY, false);
      setRows(data);
      setError("");
      if (!initialized.current) {
        // 首屏把已有子项的行业摊开，否则用户以为库里只有门类
        const parents = new Set(data.map((node) => node.parentId).filter((id) => id !== "0"));
        setExpanded(parents);
        initialized.current = true;
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "读不到字典。");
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
  const expandable = useMemo(() => collectParents(tree), [tree]);
  const allOpen = expandable.size > 0 && [...expandable].every((id) => expanded.has(id));

  /** 全部展开 / 全部收起：117 行全摊开太长，留一个一键收拢的出口 */
  const toggleAll = () => {
    setExpanded(allOpen ? new Set<string>() : new Set(expandable));
  };

  const toggleExpand = (id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const openCreate = (parent?: DictNode) => {
    setEditor({ parentId: parent?.id ?? "0", parentLabel: parent?.name });
    setName("");
    setCode("");
    setSort(0);
    if (parent) {
      // 在折叠着的行业下加子类，加完看不到会以为没成功
      setExpanded((prev) => new Set(prev).add(parent.id));
    }
  };

  const openEdit = (node: DictNode) => {
    setEditor({ id: node.id, parentId: node.parentId });
    setName(node.name);
    setCode(node.code);
    setSort(node.sort);
  };

  const save = async () => {
    if (!editor) return;
    if (!name.trim() || !code.trim()) {
      setError("名称与编码都不能为空");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await upsertDict({
        id: editor.id,
        type: DICT_INDUSTRY,
        parentId: editor.parentId,
        code: code.trim(),
        name: name.trim(),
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

  const toggle = async (node: DictNode) => {
    setBusy(true);
    setError("");
    try {
      await setDictStatus(node.id, node.status === 1 ? 0 : 1);
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "状态改不了。");
    } finally {
      setBusy(false);
    }
  };

  const remove = (node: DictNode) => {
    Modal.confirm({
      title: `删除：${node.name}`,
      content: "有子类或已被公司引用时会被后端挡下。",
      okText: "删除",
      okButtonProps: { danger: true },
      cancelText: "取消",
      onOk: async () => {
        try {
          await removeDict(node.id);
          await load();
        } catch (cause) {
          setError(cause instanceof Error ? cause.message : "删除失败。");
        }
      },
    });
  };

  /** 一行的操作区：还能往下加时才给「加子类」 */
  const actions = (node: DictNode) => (
    <div className="flex items-center gap-3">
      {node.level < MAX_LEVEL && (
        <button
          type="button"
          disabled={busy}
          onClick={() => openCreate(node)}
          className="text-accent transition-opacity hover:opacity-80 disabled:opacity-40"
        >
          加子类
        </button>
      )}
      <button
        type="button"
        disabled={busy}
        onClick={() => openEdit(node)}
        className="text-zinc-400 transition-colors hover:text-white disabled:opacity-40"
      >
        编辑
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={() => toggle(node)}
        className="text-zinc-400 transition-colors hover:text-white disabled:opacity-40"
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
    </div>
  );

  /** 一个节点连同它已展开的子树：返回若干 <tr>，交给 tbody 平铺 */
  const renderNode = (node: TreeNode<DictNode>, depth: number): ReactNode[] => {
    const hasChildren = node.children.length > 0;
    const open = expanded.has(node.id);
    const out: ReactNode[] = [
      <tr key={node.id} className="align-middle">
        <td className={`${cell} ${depth === 0 ? "text-white" : "text-zinc-300"}`}>
          <span className="flex items-center gap-1.5" style={{ paddingLeft: depth * 22 }}>
            {hasChildren ? (
              <button
                type="button"
                onClick={() => toggleExpand(node.id)}
                aria-expanded={open}
                aria-label={open ? `收起 ${node.name}` : `展开 ${node.name}`}
                className="text-zinc-500 transition-colors hover:text-white"
              >
                {open ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
              </button>
            ) : (
              // 无子项的占位：保持同层名称左对齐
              <span className="w-3.5 text-center text-zinc-600">{depth > 0 ? "·" : ""}</span>
            )}
            <span className={depth === 0 ? "font-medium" : ""}>{node.name}</span>
            {hasChildren && (
              <span className="ml-1 rounded-full bg-white/[0.06] px-1.5 py-0.5 text-[10px] tabular-nums text-zinc-400">
                {node.children.length} 个子类
              </span>
            )}
          </span>
        </td>
        <td className={`${cell} font-mono ${quiet}`}>{node.code}</td>
        <td className={`${cell} text-right tabular-nums ${quiet}`}>{node.sort}</td>
        <td className={cell}>
          <StatusTag status={node.status} />
        </td>
        <td className={`${cell} whitespace-nowrap`}>{actions(node)}</td>
      </tr>,
    ];
    if (open && hasChildren) {
      for (const child of node.children) {
        out.push(...renderNode(child, depth + 1));
      }
    }
    return out;
  };

  return (
    <div className="flex h-full flex-col gap-4 p-4 lg:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-white">字典管理</h1>
          <p className="mt-1 text-xs text-zinc-500">
            行业目录：行业 → 子类（如「制造业」下的「汽车制造业」）。子类在该行业行上「加子类」维护，改完公司表单直接生效，不用发版。
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button onClick={toggleAll}>{allOpen ? "全部收起" : "全部展开"}</Button>
          <Button type="primary" onClick={() => openCreate()}>
            新建行业
          </Button>
        </div>
      </div>

      {error && <p className="text-xs text-rose-300">{error}</p>}

      <Panel className="min-h-0 flex-1 overflow-auto p-5">
        <table className="w-full text-xs">
          <caption className="sr-only">行业字典</caption>
          <thead>
            <tr className="text-left text-zinc-500">
              <th scope="col" className="pb-2 font-normal">行业 / 子类</th>
              <th scope="col" className="w-28 pb-2 font-normal">编码</th>
              <th scope="col" className="w-16 pb-2 text-right font-normal">排序</th>
              <th scope="col" className="w-16 pb-2 font-normal">状态</th>
              <th scope="col" className="w-52 pb-2 font-normal">操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06]">
            {tree.map((node) => (
              <Fragment key={node.id}>{renderNode(node, 0)}</Fragment>
            ))}
            {tree.length === 0 && (
              <tr>
                <td colSpan={5} className="py-4 text-zinc-500">
                  {loading ? "读取中…" : "还没有行业，先新建一个"}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Panel>

      <Modal
        open={editor != null}
        title={
          editor ? (editor.id ? "编辑字典项" : editor.parentLabel ? `在「${editor.parentLabel}」下新增子类` : "新建行业") : ""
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
            <Input
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={64}
              placeholder={editor?.parentLabel ? "如：汽车制造业" : "如：制造业"}
            />
          </label>
          <label className="flex flex-col gap-1 text-xs text-zinc-400">
            编码
            <Input
              value={code}
              onChange={(event) => setCode(event.target.value)}
              maxLength={32}
              placeholder={editor?.parentLabel ? "两位数字，如 36" : "门类用 A-T，如 C"}
              disabled={editor?.id != null}
            />
            <span className="text-[11px] text-zinc-600">
              {editor?.id != null
                ? "编码是公司表引用的锚点，建好后不能改"
                : editor?.parentLabel
                  ? "国标大类代码，同级内唯一"
                  : "国标门类代码 A-T，全局唯一"}
            </span>
          </label>
          <label className="flex flex-col gap-1 text-xs text-zinc-400">
            排序
            <Input
              type="number"
              value={sort}
              onChange={(event) => setSort(Number(event.target.value) || 0)}
              className="w-32"
            />
            <span className="text-[11px] text-zinc-600">同级内从小到大；下拉里也按这个顺序</span>
          </label>
        </div>
      </Modal>
    </div>
  );
}
