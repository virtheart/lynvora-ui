"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Input, Modal, Select } from "antd";
import Panel from "@/components/panel";
import TemplatesTable from "./components/templates-table";
import { fetchDict } from "@/lib/services/dict";
import {
  duplicateAdminResumeTemplate,
  fetchAdminResumeTemplates,
  offlineAdminResumeTemplate,
  publishAdminResumeTemplate,
  removeAdminResumeTemplate,
} from "@/lib/services/resume";
import type { DictNode } from "@/lib/types/dict";
import {
  RESUME_TEMPLATE_CATEGORY,
  type ResumeTemplateAdminRow,
} from "@/lib/types/resume";

const PAGE_SIZE = 20;

/**
 * 简历模板管理：列表与状态操作都在这一层。
 * 编辑页是独立路由（/console/resume-templates/[id]），保存后再回到这里。
 */
export default function ConsoleResumeTemplatesPage() {
  const router = useRouter();
  const [keyword, setKeyword] = useState("");
  const [submitted, setSubmitted] = useState("");
  const [category, setCategory] = useState<string | undefined>();
  const [tier, setTier] = useState<string | undefined>();
  const [status, setStatus] = useState<number | undefined>();
  const [rows, setRows] = useState<ResumeTemplateAdminRow[]>([]);
  const [categories, setCategories] = useState<DictNode[]>([]);
  const [total, setTotal] = useState(0);
  const [pageNum, setPageNum] = useState(1);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  const load = useCallback(async () => {
    try {
      const [page, dict] = await Promise.all([
        fetchAdminResumeTemplates({
          keyword: submitted,
          categoryCode: category,
          tier,
          status,
          pageNum,
          pageSize: PAGE_SIZE,
        }),
        fetchDict(RESUME_TEMPLATE_CATEGORY),
      ]);
      setRows(page.records);
      setTotal(page.total);
      setCategories(dict);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "读不到模板列表。");
    } finally {
      setLoading(false);
    }
  }, [submitted, category, tier, status, pageNum]);

  useEffect(() => {
    // 异步入口：effect 体内直接 setState 会触发级联渲染
    void (async () => {
      await load();
    })();
  }, [load, refreshKey]);

  const reload = () => {
    setLoading(true);
    setRefreshKey((key) => key + 1);
  };

  const search = () => {
    setSubmitted(keyword.trim());
    if (pageNum !== 1) {
      setPageNum(1);
      return;
    }
    reload();
  };

  const run = async (action: () => Promise<unknown>, fallback: string) => {
    setBusy(true);
    setError("");
    try {
      await action();
      reload();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : fallback);
    } finally {
      setBusy(false);
    }
  };

  const publish = (row: ResumeTemplateAdminRow) => {
    Modal.confirm({
      title: `发布模板：${row.name}`,
      content: row.draftPending
        ? "发布后草稿会覆盖线上配置并升级版本；已创建的简历仍按自己的快照渲染。"
        : "发布后该模板会出现在用户模板库。",
      okText: "发布",
      cancelText: "取消",
      onOk: () => run(() => publishAdminResumeTemplate(row.id), "发布失败。"),
    });
  };

  const offline = (row: ResumeTemplateAdminRow) => {
    Modal.confirm({
      title: `下架模板：${row.name}`,
      content: "下架后用户不能再选择该模板；已有简历不受影响。",
      okText: "下架",
      cancelText: "取消",
      onOk: () => run(() => offlineAdminResumeTemplate(row.id), "下架失败。"),
    });
  };

  const duplicate = async (row: ResumeTemplateAdminRow) => {
    setBusy(true);
    setError("");
    try {
      const copy = await duplicateAdminResumeTemplate(row.id);
      router.push(`/console/resume-templates/${copy.id}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "复制失败。");
    } finally {
      setBusy(false);
    }
  };

  const remove = (row: ResumeTemplateAdminRow) => {
    Modal.confirm({
      title: `删除模板：${row.name}`,
      content: "逻辑删除，已有简历继续用快照渲染。删除后编码可以重新使用。",
      okText: "删除",
      okButtonProps: { danger: true },
      cancelText: "取消",
      onOk: () => run(() => removeAdminResumeTemplate(row.id), "删除失败。"),
    });
  };

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="flex h-full flex-col gap-4 p-4 lg:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-white">简历模板</h1>
          <p className="mt-1 text-xs text-zinc-500">
            模板只决定版式与主题；用户内容不进这张表。使用中数量按未删除简历统计，不含任何用户信息。
          </p>
        </div>
        <Button type="primary" onClick={() => router.push("/console/resume-templates/new")}>
          新建模板
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Input
          allowClear
          placeholder="名称或编码"
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
          onPressEnter={search}
          className="w-52"
        />
        <Select
          allowClear
          placeholder="分类"
          value={category}
          onChange={(value) => {
            setCategory(value);
            setPageNum(1);
          }}
          className="w-32"
          options={categories.map((item) => ({ value: item.code, label: item.name }))}
        />
        <Select
          allowClear
          placeholder="等级"
          value={tier}
          onChange={(value) => {
            setTier(value);
            setPageNum(1);
          }}
          className="w-28"
          options={[
            { value: "free", label: "免费" },
            { value: "member", label: "会员" },
          ]}
        />
        <Select
          allowClear
          placeholder="状态"
          value={status}
          onChange={(value) => {
            setStatus(value);
            setPageNum(1);
          }}
          className="w-28"
          options={[
            { value: 0, label: "草稿" },
            { value: 1, label: "已发布" },
            { value: 2, label: "已下架" },
          ]}
        />
        <Button onClick={search}>查询</Button>
      </div>

      {error && <p className="text-xs text-rose-300">{error}</p>}

      <Panel className="min-h-0 flex-1 overflow-auto p-5">
        <TemplatesTable
          rows={rows}
          busy={loading || busy}
          onEdit={(row) => router.push(`/console/resume-templates/${row.id}`)}
          onPublish={publish}
          onOffline={offline}
          onDuplicate={duplicate}
          onRemove={remove}
        />
      </Panel>

      <div className="flex items-center gap-3 text-xs text-zinc-500">
        <span className="tabular-nums">共 {total.toLocaleString("en-US")} 个模板</span>
        <Button
          size="small"
          disabled={pageNum <= 1 || loading}
          onClick={() => {
            setPageNum(pageNum - 1);
            setLoading(true);
          }}
        >
          上一页
        </Button>
        <span className="tabular-nums">
          {pageNum} / {pages}
        </span>
        <Button
          size="small"
          disabled={pageNum >= pages || loading}
          onClick={() => {
            setPageNum(pageNum + 1);
            setLoading(true);
          }}
        >
          下一页
        </Button>
      </div>
    </div>
  );
}
