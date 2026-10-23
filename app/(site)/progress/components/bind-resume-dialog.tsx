"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Modal, Select } from "antd";
import { fetchResumeVersions, fetchResumes } from "@/lib/services/resume";
import { bindApplicationResume } from "@/lib/services/progress";
import { formatResumeTime } from "@/lib/resume-format";
import { RESUME_CHANGE_LABELS, type ResumeListItem, type ResumeVersionItem } from "@/lib/types/resume";
import type { Application } from "@/lib/types/progress";

/**
 * 把一条投递关联到某份简历的某个版本。
 *
 * <p>默认选最新版本，但版本是可选的——投递记录要留的是「当时递出去的那一版」，
 * 而不是简历以后每次改动后的样子。
 */
export default function BindResumeDialog({
  app,
  onClose,
  onBound,
}: {
  app: Application | null;
  onClose: () => void;
  onBound: () => void;
}) {
  const [resumes, setResumes] = useState<ResumeListItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [resumeId, setResumeId] = useState<string | undefined>(undefined);
  const [versions, setVersions] = useState<ResumeVersionItem[]>([]);
  const [versionNo, setVersionNo] = useState<number | undefined>(undefined);
  const [versionsLoading, setVersionsLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!app) return;
    void (async () => {
      setLoading(true);
      setError("");
      setResumeId(undefined);
      setVersionNo(undefined);
      setVersions([]);
      try {
        const page = await fetchResumes();
        setResumes(page.resumes);
        const preferred = app.resumeId && page.resumes.some((item) => item.id === app.resumeId)
          ? app.resumeId
          : page.resumes[0]?.id;
        setResumeId(preferred);
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "读取简历列表失败。");
      } finally {
        setLoading(false);
      }
    })();
  }, [app]);

  useEffect(() => {
    if (!app || !resumeId) return;
    void (async () => {
      setVersionsLoading(true);
      setVersionNo(undefined);
      try {
        const page = await fetchResumeVersions(resumeId, 1, 100);
        setVersions(page.records);
        setVersionNo(page.records[0]?.versionNo);
      } catch (cause) {
        setVersions([]);
        setError(cause instanceof Error ? cause.message : "读取简历版本失败。");
      } finally {
        setVersionsLoading(false);
      }
    })();
  }, [app, resumeId]);

  const submit = async () => {
    if (!app || !resumeId) return;
    setBusy(true);
    setError("");
    try {
      await bindApplicationResume(app.id, { resumeId, versionNo });
      onBound();
      onClose();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "关联失败。");
    } finally {
      setBusy(false);
    }
  };

  const empty = !loading && resumes.length === 0;

  return (
    <Modal
      open={app != null}
      title={app ? `关联简历：${app.company} · ${app.role}` : "关联简历"}
      okText="关联这份简历"
      cancelText="取消"
      confirmLoading={busy}
      okButtonProps={{ disabled: !resumeId || versionNo == null || busy }}
      destroyOnHidden
      onCancel={onClose}
      onOk={submit}
    >
      <div className="flex flex-col gap-3 py-2">
        <p className="text-[11.5px] leading-5 text-zinc-500">
          一条投递只对应一份简历；关联后 AI 与编辑器都只改这一份。
          原简历删除后才能重新关联。
        </p>
        {empty ? (
          <p className="text-sm text-zinc-400">
            你还没有任何简历，先
            <Link href="/resume" className="mx-1 text-accent hover:underline">
              去创建一份
            </Link>
            ，再回来关联。
          </p>
        ) : (
          <>
            <label className="flex flex-col gap-1 text-xs text-zinc-400">
              简历
              <Select
                showSearch
                optionFilterProp="label"
                loading={loading}
                placeholder="选择一份简历"
                value={resumeId}
                options={resumes.map((item) => ({
                  value: item.id,
                  label: `${item.title} · ${item.templateName}`,
                }))}
                onChange={(value) => setResumeId(value)}
              />
            </label>

            <label className="flex flex-col gap-1 text-xs text-zinc-400">
              版本
              <Select
                loading={versionsLoading}
                disabled={!resumeId}
                placeholder="选择投递时使用的版本"
                value={versionNo}
                options={versions.map((item) => ({
                  value: item.versionNo,
                  label: `v${item.versionNo} · ${RESUME_CHANGE_LABELS[item.changeType]} · ${formatResumeTime(item.createTime)}`,
                }))}
                onChange={(value) => setVersionNo(value)}
              />
              <span className="text-[11px] text-zinc-600">
                记录会锁定这一版；简历之后的修改不会改变这条投递的简历快照
              </span>
            </label>

            {!versionsLoading && versions.length === 0 && (
              <p className="text-xs text-amber-300">这份简历还没有可关联的版本，先在编辑器里保存一次。</p>
            )}
          </>
        )}

        {error && <p className="text-xs text-rose-300">{error}</p>}
      </div>
    </Modal>
  );
}
