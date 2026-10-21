"use client";

import { useCallback, useEffect, useState } from "react";
import { Input, Modal, Radio, Select, Tag } from "antd";
import { createResume, fetchResumeTemplates } from "@/lib/services/resume";
import { fetchProfile, type UserProfile } from "@/lib/services/profile";
import { profileHasContent } from "@/lib/resume-profile";
import type { ResumeDetail, ResumeTemplateCard } from "@/lib/types/resume";
import TargetPicker from "./target-picker";

const LAST_TEMPLATE_KEY = "lynvora.resume.lastTemplate";

/**
 * 新建简历弹窗。模板、数据来源、目标岗位一次选完；
 * 创建成功后由调用方决定跳编辑器还是留在原页。
 */
export default function CreateResumeDialog({
  open,
  onClose,
  onCreated,
  presetTemplateId,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (resume: ResumeDetail) => void;
  /** 模板库点“使用此模板”时预选 */
  presetTemplateId?: string | null;
}) {
  const [templates, setTemplates] = useState<ResumeTemplateCard[]>([]);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [title, setTitle] = useState("我的简历");
  const [templateId, setTemplateId] = useState<string | undefined>();
  const [fillFromProfile, setFillFromProfile] = useState(false);
  const [target, setTarget] = useState<string | undefined>();
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [list, userProfile] = await Promise.all([
        fetchResumeTemplates(),
        fetchProfile().catch(() => null),
      ]);
      setTemplates(list);
      setProfile(userProfile);
      const last = window.localStorage.getItem(LAST_TEMPLATE_KEY);
      const preferred = presetTemplateId
        ?? (last && list.some((item) => item.id === last && item.usable) ? last : undefined)
        ?? list.find((item) => item.recommended && item.usable)?.id
        ?? list.find((item) => item.usable)?.id;
      setTemplateId(preferred);
      setFillFromProfile(profileHasContent(userProfile));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "读取模板失败。");
    } finally {
      setLoading(false);
    }
  }, [presetTemplateId]);

  useEffect(() => {
    if (!open) return;
    void (async () => {
      await load();
    })();
  }, [open, load]);

  const submit = async () => {
    if (!templateId) {
      setError("请选择一套模板。");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const [kind, id] = (target ?? "").split(":");
      const created = await createResume({
        title: title.trim() || undefined,
        templateId,
        fillFromProfile,
        positionId: kind === "position" ? id : undefined,
        applicationId: kind === "application" ? id : undefined,
      });
      window.localStorage.setItem(LAST_TEMPLATE_KEY, templateId);
      onCreated(created);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "创建失败。");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      title="新建简历"
      onCancel={onClose}
      onOk={() => void submit()}
      okText="创建并编辑"
      cancelText="取消"
      confirmLoading={submitting}
      okButtonProps={{ disabled: loading || templates.length === 0 }}
      width={560}
      destroyOnHidden
    >
      <div className="flex flex-col gap-4 pt-1">
        <label className="flex flex-col gap-1.5">
          <span className="text-xs text-zinc-400">简历标题</span>
          <Input
            value={title}
            maxLength={80}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="我的简历"
          />
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-xs text-zinc-400">模板</span>
          <Select
            value={templateId}
            onChange={setTemplateId}
            loading={loading}
            placeholder="选择模板"
            className="w-full"
            options={templates.map((item) => ({
              value: item.id,
              disabled: !item.usable,
              label: (
                <span className="flex items-center gap-2">
                  <span>{item.name}</span>
                  <span className="text-[10px] text-zinc-500">{item.categoryName ?? ""}</span>
                  {item.tier === "member" && (
                    <Tag bordered={false} className="!m-0 !bg-amber-400/10 !text-[10px] !text-amber-300">
                      会员
                    </Tag>
                  )}
                </span>
              ),
            }))}
          />
          <span className="text-[11px] text-zinc-500">
            {templates.some((item) => item.tier === "member")
              ? "会员模板可先预览；非会员选择时需先开通会员。"
              : "模板只决定版式，内容之后都能改。"}
          </span>
        </label>

        <div className="flex flex-col gap-1.5">
          <span className="text-xs text-zinc-400">数据来源</span>
          <Radio.Group
            value={fillFromProfile ? "profile" : "blank"}
            onChange={(event) => setFillFromProfile(event.target.value === "profile")}
          >
            <Radio value="blank">空白简历</Radio>
            <Radio value="profile" disabled={!profileHasContent(profile)}>
              从个人信息填充
            </Radio>
          </Radio.Group>
          <span className="text-[11px] text-zinc-500">
            {profileHasContent(profile)
              ? "会带入姓名、联系方式、求职意向、教育、经历与技能；创建后仍可单独修改。"
              : "个人信息还不完整，可先建空白简历，之后在编辑器里导入。"}
          </span>
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="text-xs text-zinc-400">目标岗位（可选）</span>
          <TargetPicker value={target} onChange={setTarget} disabled={loading} />
          <span className="text-[11px] text-zinc-500">
            从投递记录选择时，新建的 v1 版本会直接关联那条投递。
          </span>
        </div>

        {error && <p className="text-xs text-rose-300">{error}</p>}
      </div>
    </Modal>
  );
}
