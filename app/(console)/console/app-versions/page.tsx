"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button, Modal, Popconfirm, Table } from "antd";
import { Apple, Upload } from "lucide-react";
import Panel from "@/components/panel";
import {
  fetchAppEntry,
  fetchAppVersions,
  removeAppVersion,
  setAppVersionEnabled,
  updateAppEntry,
  uploadAppVersion,
  type AppVersionRow,
} from "@/lib/services/app";

const INPUT =
  "w-full rounded-lg border border-white/15 bg-white/[0.04] px-2.5 py-1.5 text-sm text-white outline-none placeholder:text-zinc-600";

type Draft = {
  file: File | null;
  versionName: string;
  versionCode: string;
  releaseNotes: string;
  enabled: boolean;
};

const EMPTY_DRAFT: Draft = {
  file: null,
  versionName: "",
  versionCode: "",
  releaseNotes: "",
  enabled: true,
};

const formatSize = (bytes: number) =>
  bytes >= 1024 * 1024
    ? `${(bytes / 1024 / 1024).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;

/**
 * App 版本管理：iOS 应用商店地址 + 安卓安装包版本。
 *
 * <p>iOS 不做版本管理——地址配一次，扫码落地页把 iPhone 用户导去商店；
 * 安卓是单启用模型：同时只有一个启用版，下载落地页拿到的就是它。上传时勾选「启用」
 * 会自动顶掉旧版；历史版本全部保留——用户拿着旧包回来比对版本号时账还在。
 *
 * <p>删除会连 APK 对象一起清掉。
 */
export default function ConsoleAppVersionsPage() {
  const [rows, setRows] = useState<AppVersionRow[]>([]);
  const [iosUrl, setIosUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [iosSaving, setIosSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [versions, entry] = await Promise.all([fetchAppVersions(), fetchAppEntry()]);
      setRows(versions);
      setIosUrl(entry.iosStoreUrl ?? "");
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "读不到版本列表");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // 异步入口：effect 体内直接调用会同步触发 setState，触发级联渲染
    void (async () => {
      await load();
    })();
  }, [load]);

  const save = async () => {
    if (!draft) return;
    if (!draft.file) {
      setError("请选择 APK 文件");
      return;
    }
    if (!/^\d+\.\d+(\.\d+)?$/.test(draft.versionName.trim())) {
      setError("版本号格式应为 1.2.0 或 1.2");
      return;
    }
    const code = Number(draft.versionCode);
    if (!Number.isInteger(code) || code <= 0) {
      setError("内部版本号必须是正整数，且大于当前已有版本");
      return;
    }
    setSaving(true);
    try {
      await uploadAppVersion({
        file: draft.file,
        versionName: draft.versionName.trim(),
        versionCode: code,
        releaseNotes: draft.releaseNotes.trim(),
        enabled: draft.enabled,
      });
      setDraft(null);
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "上传失败");
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (row: AppVersionRow, enabled: boolean) => {
    try {
      await setAppVersionEnabled(row.id, enabled);
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "操作失败");
    }
  };

  const remove = async (id: string) => {
    try {
      await removeAppVersion(id);
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "删除失败");
    }
  };

  const saveIosUrl = async () => {
    setIosSaving(true);
    try {
      await updateAppEntry(iosUrl.trim());
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "保存失败");
    } finally {
      setIosSaving(false);
    }
  };

  const enabledCount = rows.filter((r) => r.status === 1).length;

  return (
    <div className="flex h-full flex-col gap-4 p-4 lg:p-6">
      <div>
        <h1 className="text-lg font-semibold text-white">App 版本管理</h1>
        <p className="mt-1 text-xs text-zinc-500">
          iOS 只配应用商店地址；安卓上传安装包，同时至多一个启用版（当前下载版），换版不删历史，
          删除会连 APK 对象一起清掉。
        </p>
      </div>

      {error && <p className="text-xs text-rose-300">{error}</p>}

      <Panel className="p-5">
        <h2 className="flex items-center gap-2 text-sm font-medium text-white">
          <Apple size={15} />
          iOS 应用商店地址
        </h2>
        <p className="mt-1 text-[11px] leading-4 text-zinc-500">
          iOS 不做版本管理：扫码落地页把 iPhone 用户导去应用商店。地址留空时，落地页提示「审核中」。
        </p>
        <div className="mt-3 flex items-center gap-2">
          <input
            className={INPUT}
            placeholder="https://apps.apple.com/cn/app/..."
            value={iosUrl}
            onChange={(e) => setIosUrl(e.target.value)}
          />
          <Button type="primary" loading={iosSaving} onClick={() => void saveIosUrl()}>
            保存
          </Button>
        </div>
      </Panel>

      <Panel className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-medium text-white">版本列表</h2>
            <p className="mt-1 text-[11px] text-zinc-500">
              共 {rows.length} 个版本{enabledCount === 1 ? "，1 个启用中" : enabledCount === 0 ? "，当前无启用版" : `，${enabledCount} 个启用中（异常）`}
            </p>
          </div>
          <Button type="primary" icon={<Upload size={13} />} onClick={() => setDraft({ ...EMPTY_DRAFT })}>
            上传新版本
          </Button>
        </div>

        <Table
          className="mt-4"
          rowKey="id"
          loading={loading}
          dataSource={rows}
          pagination={false}
          columns={[
            {
              title: "版本号",
              width: 130,
              render: (_: unknown, row: AppVersionRow) => (
                <div>
                  <p className="text-white">v{row.versionName}</p>
                  <code className="text-[10px] text-zinc-600">build {row.versionCode}</code>
                </div>
              ),
            },
            {
              title: "安装包",
              render: (_: unknown, row: AppVersionRow) => (
                <div className="min-w-0">
                  <p className="truncate text-xs text-zinc-300">{row.apkFileName}</p>
                  <p className="text-[10px] text-zinc-600">{formatSize(row.apkFileSize)}</p>
                </div>
              ),
            },
            {
              title: "更新说明",
              ellipsis: true,
              render: (_: unknown, row: AppVersionRow) =>
                row.releaseNotes ? (
                  <span className="text-[11px] text-zinc-400">{row.releaseNotes}</span>
                ) : (
                  <span className="text-[11px] text-zinc-600">—</span>
                ),
            },
            {
              title: "状态",
              width: 90,
              render: (_: unknown, row: AppVersionRow) =>
                row.status === 1 ? (
                  <span className="rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2 py-0.5 text-[10px] text-emerald-300">
                    启用中
                  </span>
                ) : (
                  <span className="rounded-full border border-white/10 px-2 py-0.5 text-[10px] text-zinc-500">
                    已下线
                  </span>
                ),
            },
            {
              title: "上传时间",
              width: 150,
              render: (_: unknown, row: AppVersionRow) => (
                <span className="text-[11px] tabular-nums text-zinc-500">
                  {new Date(row.createTime).toLocaleString("zh-CN", { hour12: false })}
                </span>
              ),
            },
            {
              title: "操作",
              width: 140,
              render: (_: unknown, row: AppVersionRow) => (
                <div className="flex gap-2">
                  <Button size="small" onClick={() => void toggle(row, row.status !== 1)}>
                    {row.status === 1 ? "下线" : "启用"}
                  </Button>
                  <Popconfirm
                    title="删除版本"
                    description="版本记录与 APK 对象都会删除，确定吗？"
                    okText="删除"
                    cancelText="取消"
                    okButtonProps={{ danger: true }}
                    onConfirm={() => void remove(row.id)}
                  >
                    <Button size="small" danger>
                      删除
                    </Button>
                  </Popconfirm>
                </div>
              ),
            },
          ]}
        />
      </Panel>

      <Modal
        open={draft !== null}
        title="上传新版本"
        onCancel={() => setDraft(null)}
        onOk={() => void save()}
        confirmLoading={saving}
        okText="上传"
        cancelText="取消"
        width={520}
      >
        {draft && (
          <div className="flex flex-col gap-3">
            <label className="text-xs text-zinc-400">
              APK 文件
              <div className="mt-1 flex items-center gap-2">
                <Button onClick={() => fileRef.current?.click()}>选择文件</Button>
                <span className="min-w-0 flex-1 truncate text-[11px] text-zinc-500">
                  {draft.file ? `${draft.file.name}（${formatSize(draft.file.size)}）` : "尚未选择"}
                </span>
              </div>
              <input
                ref={fileRef}
                type="file"
                accept=".apk"
                className="hidden"
                onChange={(e) => setDraft({ ...draft, file: e.target.files?.[0] ?? null })}
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="text-xs text-zinc-400">
                版本号（展示用）
                <input
                  className={INPUT + " mt-1"}
                  placeholder="1.2.0"
                  value={draft.versionName}
                  onChange={(e) => setDraft({ ...draft, versionName: e.target.value })}
                />
              </label>
              <label className="text-xs text-zinc-400">
                内部版本号（递增、不复用）
                <input
                  type="number"
                  className={INPUT + " mt-1"}
                  placeholder="10200"
                  value={draft.versionCode}
                  onChange={(e) => setDraft({ ...draft, versionCode: e.target.value })}
                />
              </label>
            </div>
            <label className="text-xs text-zinc-400">
              更新说明（落地页展示，可空）
              <textarea
                className={INPUT + " mt-1"}
                rows={3}
                placeholder="修复了扫码登录的偶发失败…"
                value={draft.releaseNotes}
                onChange={(e) => setDraft({ ...draft, releaseNotes: e.target.value })}
              />
            </label>
            <label className="flex items-center gap-2 text-xs text-zinc-400">
              <input
                type="checkbox"
                checked={draft.enabled}
                onChange={(e) => setDraft({ ...draft, enabled: e.target.checked })}
              />
              上传后直接启用（会顶掉当前启用版）
            </label>
          </div>
        )}
      </Modal>
    </div>
  );
}
