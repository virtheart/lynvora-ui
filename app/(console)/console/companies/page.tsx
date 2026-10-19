"use client";

import { useCallback, useEffect, useState } from "react";
import { Button, Input, Modal } from "antd";
import CompaniesTable from "./components/companies-table";
import CompanyFormDialog from "./components/company-form-dialog";
import Panel from "@/components/panel";
import { DICT_INDUSTRY, type CompanyRow } from "@/lib/types/console";
import type { DictNode } from "@/lib/types/dict";
import { fetchCompanies, removeCompany, setCompanyStatus, upsertCompany } from "@/lib/services/console";
import { fetchDict } from "@/lib/services/dict";

const PAGE_SIZE = 20;

/**
 * 招录主体管理：单一状态容器。表格与弹窗都是展示件，接口调用只在这一层。
 */
export default function ConsoleCompaniesPage() {
  const [keyword, setKeyword] = useState("");
  const [submitted, setSubmitted] = useState("");
  const [rows, setRows] = useState<CompanyRow[]>([]);
  const [industries, setIndustries] = useState<DictNode[]>([]);
  const [total, setTotal] = useState(0);
  const [pageNum, setPageNum] = useState(1);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<CompanyRow | null>(null);

  const load = useCallback(async () => {
    try {
      const [page, industryList] = await Promise.all([
        fetchCompanies(submitted, pageNum, PAGE_SIZE),
        fetchDict(DICT_INDUSTRY),
      ]);
      setRows(page.records);
      setTotal(page.total);
      setIndustries(industryList);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "读不到主体列表。");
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

  const save = async (values: Partial<CompanyRow>) => {
    setBusy(true);
    setError("");
    try {
      await upsertCompany(values);
      closeForm();
      reload();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "保存失败。");
    } finally {
      setBusy(false);
    }
  };

  const toggle = async (row: CompanyRow) => {
    setBusy(true);
    setError("");
    try {
      await setCompanyStatus(row.id, row.status === 1 ? 0 : 1);
      reload();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "状态改不了。");
    } finally {
      setBusy(false);
    }
  };

  // 删除走二次确认：后端在名下还有岗位时会直接 409，那句话说清楚比让人误点一次再看到强
  const remove = (row: CompanyRow) => {
    Modal.confirm({
      title: `删除主体：${row.name}`,
      content: "逻辑删除，前台立即查不到。名下还有岗位时会被后端挡下来。",
      okText: "删除",
      okButtonProps: { danger: true },
      cancelText: "取消",
      onOk: async () => {
        try {
          await removeCompany(row.id);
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

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="flex h-full flex-col gap-4 p-4 lg:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-white">招录主体</h1>
          <p className="mt-1 text-xs text-zinc-500">
            公司/院所档案。行业、性质、规模、注册资本只在这里存一份，岗位表上是 join 出来的副本。
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Input
            allowClear
            placeholder="简称或工商全称"
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
            onPressEnter={search}
            className="w-56"
          />
          <Button onClick={search}>搜索</Button>
          <Button type="primary" onClick={() => { setEditing(null); setFormOpen(true); }}>
            新建主体
          </Button>
        </div>
      </div>

      {error && <p className="text-xs text-rose-300">{error}</p>}

      <Panel className="min-h-0 flex-1 overflow-auto p-5">
        <CompaniesTable
          rows={rows}
          busy={loading || busy}
          onEdit={(row) => { setEditing(row); setFormOpen(true); }}
          onToggle={toggle}
          onRemove={remove}
        />
      </Panel>

      <div className="flex items-center gap-3 text-xs text-zinc-500">
        <span className="tabular-nums">共 {total.toLocaleString("en-US")} 个主体</span>
        <Button size="small" disabled={pageNum <= 1 || loading} onClick={() => { setPageNum(pageNum - 1); setLoading(true); }}>
          上一页
        </Button>
        <span className="tabular-nums">{pageNum} / {pages}</span>
        <Button size="small" disabled={pageNum >= pages || loading} onClick={() => { setPageNum(pageNum + 1); setLoading(true); }}>
          下一页
        </Button>
      </div>

      <CompanyFormDialog
        open={formOpen}
        editing={editing}
        industries={industries}
        busy={busy}
        onClose={closeForm}
        onSubmit={save}
      />
    </div>
  );
}
