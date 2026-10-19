"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Button, Input, Modal } from "antd";
import PositionFormDialog from "./components/position-form-dialog";
import PositionsTable from "./components/positions-table";
import Panel from "@/components/panel";
import type { CompanyOption, PositionRow } from "@/lib/types/console";
import { cityOptions, type RegionNode } from "@/lib/types/dict";
import { fetchCompanyOptions, fetchPositions, removePosition, setPositionStatus, upsertPosition } from "@/lib/services/console";
import { fetchRegions } from "@/lib/services/dict";

const PAGE_SIZE = 20;

/**
 * 岗位管理：单一状态容器。表格与表单弹窗都是展示件，接口调用只在这一层。
 *
 * <p>主体清单一次取全给下拉用——岗位表单必须选主体，没有主体就先把人指向「招录主体」页。
 */
export default function ConsolePositionsPage() {
  const [keyword, setKeyword] = useState("");
  const [submitted, setSubmitted] = useState("");
  const [rows, setRows] = useState<PositionRow[]>([]);
  const [companies, setCompanies] = useState<CompanyOption[]>([]);
  const [regions, setRegions] = useState<RegionNode[]>([]);
  const [total, setTotal] = useState(0);
  const [pageNum, setPageNum] = useState(1);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<PositionRow | null>(null);

  const load = useCallback(async () => {
    try {
      const [page, options, regionList] = await Promise.all([
        fetchPositions(submitted, pageNum, PAGE_SIZE),
        fetchCompanyOptions(),
        fetchRegions(),
      ]);
      setRows(page.records);
      setTotal(page.total);
      setCompanies(options);
      setRegions(regionList);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "读不到岗位列表。");
    } finally {
      setLoading(false);
    }
  }, [submitted, pageNum]);

  useEffect(() => {
    // 异步入口：effect 体内直接调用会同步触发 setState，触发级联渲染。
    void (async () => {
      await load();
    })();
  }, [load]);

  const reload = () => {
    setLoading(true);
    void load();
  };

  const search = () => {
    setSubmitted(keyword.trim());
    if (pageNum !== 1) {
      setPageNum(1);
      return;
    }
    reload();
  };

  const save = async (values: Partial<PositionRow>) => {
    setBusy(true);
    setError("");
    try {
      await upsertPosition(values);
      closeForm();
      reload();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "保存失败。");
    } finally {
      setBusy(false);
    }
  };

  const toggle = async (row: PositionRow) => {
    setBusy(true);
    setError("");
    try {
      await setPositionStatus(row.id, row.status === 1 ? 0 : 1);
      reload();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "状态改不了。");
    } finally {
      setBusy(false);
    }
  };

  const remove = (row: PositionRow) => {
    Modal.confirm({
      title: `删除岗位：${row.title}`,
      content: "逻辑删除，前台与后台列表都会查不到。",
      okText: "删除",
      okButtonProps: { danger: true },
      cancelText: "取消",
      onOk: async () => {
        try {
          await removePosition(row.id);
          reload();
        } catch (cause) {
          setError(cause instanceof Error ? cause.message : "删除失败。");
        }
      },
    });
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditing(null);
  };

  // 城市下拉只在行政区划变化时重算，打开弹窗不再重复组装
  const cities = useMemo(() => cityOptions(regions), [regions]);

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="flex h-full flex-col gap-4 p-4 lg:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-white">岗位管理</h1>
          <p className="mt-1 text-xs text-zinc-500">
            一行 = 一个可投递的职位。门槛类留空即「公告未注明」，薪资与福利不由平台转述。
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Input
            allowClear
            placeholder="职位、公司或关键词"
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
            onPressEnter={search}
            className="w-56"
          />
          <Button onClick={search}>搜索</Button>
          <Button type="primary" onClick={() => { setEditing(null); setFormOpen(true); }}>
            新建岗位
          </Button>
        </div>
      </div>

      {error && <p className="text-xs text-rose-300">{error}</p>}

      <Panel className="min-h-0 flex-1 overflow-auto p-5">
        <PositionsTable
          rows={rows}
          busy={loading || busy}
          onEdit={(row) => { setEditing(row); setFormOpen(true); }}
          onToggle={toggle}
          onRemove={remove}
        />
      </Panel>

      <div className="flex items-center gap-3 text-xs text-zinc-500">
        <span className="tabular-nums">共 {total.toLocaleString("en-US")} 个岗位</span>
        <Button size="small" disabled={pageNum <= 1 || loading} onClick={() => { setPageNum(pageNum - 1); setLoading(true); }}>
          上一页
        </Button>
        <span className="tabular-nums">{pageNum} / {pages}</span>
        <Button size="small" disabled={pageNum >= pages || loading} onClick={() => { setPageNum(pageNum + 1); setLoading(true); }}>
          下一页
        </Button>
      </div>

      <PositionFormDialog
        open={formOpen}
        editing={editing}
        companies={companies}
        cities={cities}
        busy={busy}
        onClose={closeForm}
        onSubmit={save}
      />
    </div>
  );
}
