"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Button, Checkbox, Modal, Tag } from "antd";
import { fetchProfile, type UserProfile } from "@/lib/services/profile";
import {
  importableSections,
  type ImportableSection,
} from "@/lib/resume-profile";
import type { ResumeData } from "@/lib/types/resume";

/**
 * 从个人信息导入：按章节替换，不是合并。
 * 默认只勾选当前简历还空着的章节，非空章节要用户主动勾选并确认覆盖。
 */
export default function ImportProfileDialog({
  open,
  data,
  onClose,
  onImport,
}: {
  open: boolean;
  data: ResumeData;
  onClose: () => void;
  onImport: (sections: string[]) => Promise<void>;
}) {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    void (async () => {
      setLoading(true);
      setError("");
      try {
        const next = await fetchProfile();
        if (!alive) return;
        setProfile(next);
        setSelected(
          importableSections(next, data)
            .filter((item) => item.empty)
            .map((item) => item.key),
        );
      } catch (cause) {
        if (alive) {
          setProfile(null);
          setError(cause instanceof Error ? cause.message : "读取个人信息失败。");
        }
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [data]);

  const sections: ImportableSection[] = useMemo(
    () => (profile ? importableSections(profile, data) : []),
    [profile, data],
  );
  const overwriting = sections.some((item) => selected.includes(item.key) && !item.empty);

  const toggle = (key: string, checked: boolean) => {
    setSelected((prev) =>
      checked ? [...prev.filter((item) => item !== key), key] : prev.filter((item) => item !== key),
    );
  };

  const confirm = async () => {
    if (selected.length === 0) return;
    setBusy(true);
    setError("");
    try {
      await onImport(selected);
      onClose();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "导入失败。");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onCancel={onClose}
      title="从个人信息导入"
      width={520}
      footer={
        <div className="flex items-center justify-between gap-3">
          <span className="text-[11px] text-zinc-500">导入会生成一个版本，可随时回退。</span>
          <div className="flex gap-2">
            <Button onClick={onClose}>取消</Button>
            <Button
              type="primary"
              loading={busy}
              disabled={loading || selected.length === 0}
              onClick={() => void confirm()}
            >
              导入所选章节
            </Button>
          </div>
        </div>
      }
    >
      <div className="flex flex-col gap-3 pt-1">
        {loading && <p className="text-xs text-zinc-500">读取个人信息中…</p>}

        {!loading && profile && sections.length === 0 && (
          <div className="rounded-lg border border-white/10 bg-white/[0.03] p-3">
            <p className="text-xs leading-5 text-zinc-400">
              个人信息里还没有可导入的内容。先去完善个人信息，再回来导入。
            </p>
            <Link
              href="/profile"
              className="mt-2 inline-block text-xs text-accent hover:opacity-80"
            >
              去完善个人信息
            </Link>
          </div>
        )}

        {sections.length > 0 && (
          <>
            <p className="text-[11px] leading-5 text-zinc-500">
              选择要从个人信息写入的章节。简历里已有的内容会被替换，未勾选的章节保持不动。
            </p>
            <div className="flex flex-col gap-1">
              {sections.map((item) => {
                const checked = selected.includes(item.key);
                return (
                  <label
                    key={item.key}
                    className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-2 hover:bg-white/[0.04]"
                  >
                    <Checkbox
                      checked={checked}
                      onChange={(event) => toggle(item.key, event.target.checked)}
                    />
                    <span className="text-xs text-zinc-200">{item.label}</span>
                    {item.empty ? (
                      <Tag bordered={false} className="!m-0 !bg-emerald-400/10 !text-[10px] !text-emerald-300">
                        空章节
                      </Tag>
                    ) : (
                      <Tag bordered={false} className="!m-0 !bg-amber-400/10 !text-[10px] !text-amber-300">
                        将覆盖现有内容
                      </Tag>
                    )}
                  </label>
                );
              })}
            </div>
            {overwriting && (
              <p className="text-[11px] leading-5 text-rose-300">
                勾选了非空章节，导入后这些章节将完全以个人信息为准。
              </p>
            )}
          </>
        )}

        {error && <p className="text-xs text-rose-300">{error}</p>}
      </div>
    </Modal>
  );
}
