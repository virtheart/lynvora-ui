"use client";

import { useState } from "react";
import { Button, Modal, Segmented, Tag } from "antd";
import ResumePaper, { FitPaperFrame } from "@/components/resume/resume-paper";
import { RESUME_SAMPLE_DATA } from "@/lib/resume-sample";
import {
  RESUME_SECTION_LABELS,
  layoutLabel,
  presentationFromConfig,
  type ResumeData,
  type ResumeTemplateCard,
} from "@/lib/types/resume";

/**
 * 模板预览：示例数据与“我的信息”即时切换；我的信息只在前端映射，不落库。
 * 非会员可看会员模板，但使用入口会引导到权益页。
 */
export default function TemplatePreviewDialog({
  template,
  open,
  onClose,
  onUse,
  profileData,
  profileLoading,
}: {
  template: ResumeTemplateCard;
  open: boolean;
  onClose: () => void;
  onUse: () => void;
  profileData: ResumeData | null;
  profileLoading: boolean;
}) {
  const [source, setSource] = useState<"sample" | "mine">("sample");
  const data = source === "mine" && profileData ? profileData : RESUME_SAMPLE_DATA;
  const presentation = presentationFromConfig(template.config);

  const usable = template.usable;

  return (
    <Modal
      open={open}
      onCancel={onClose}
      width={840}
      title={
        <span className="flex items-center gap-2">
          {template.name}
          <Tag variant="filled" className="!m-0 !bg-white/[0.06] !text-[10px] !text-zinc-400">
            {layoutLabel(template.config.layout)}
          </Tag>
          <Tag
            variant="filled"
            className={`!m-0 !text-[10px] ${
              template.tier === "member"
                ? "!bg-amber-400/10 !text-amber-300"
                : "!bg-emerald-400/10 !text-emerald-300"
            }`}
          >
            {template.tier === "member" ? "会员模板" : "免费模板"}
          </Tag>
        </span>
      }
      footer={
        <div className="flex items-center justify-between gap-3">
          <span className="text-[11px] text-zinc-500">
            {template.tier === "member" && !usable
              ? "开通会员后可使用全部模板。"
              : "使用后仍可更换模板，内容与章节顺序会保留。"}
          </span>
          <div className="flex gap-2">
            <Button onClick={onClose}>关闭</Button>
            <Button type="primary" onClick={onUse}>
              {template.tier === "member" && !usable ? "开通会员使用" : "使用此模板"}
            </Button>
          </div>
        </div>
      }
    >
      <div className="flex flex-col gap-4 pt-1 lg:flex-row">
        <div className="flex min-h-0 flex-1 flex-col items-center gap-2">
          <Segmented
            size="small"
            value={source}
            onChange={(value) => setSource(value as "sample" | "mine")}
            options={[
              { label: "示例数据", value: "sample" },
              { label: "我的信息", value: "mine", disabled: profileLoading || !profileData },
            ]}
          />
          {source === "mine" && profileLoading && (
            <p className="text-[11px] text-zinc-500">正在读取个人信息…</p>
          )}
          <div className="w-full">
            <FitPaperFrame maxScale={0.5} boxClassName="rounded-sm shadow-[0_12px_40px_rgba(0,0,0,0.45)]">
              <ResumePaper
                data={data}
                presentation={presentation}
                snapshot={{
                  templateId: template.id,
                  code: template.code,
                  name: template.name,
                  version: 1,
                  config: template.config,
                }}
                photoUrl={source === "mine" ? undefined : null}
                placeholderPhoto={source === "sample"}
              />
            </FitPaperFrame>
          </div>
        </div>

        <aside className="w-full shrink-0 lg:w-60">
          <h4 className="text-xs font-medium text-zinc-200">模板说明</h4>
          <p className="mt-1 text-[11px] leading-5 text-zinc-500">
            {template.description ?? "适合通用求职场景。"}
          </p>
          <dl className="mt-3 space-y-2 text-[11px]">
            <div className="flex justify-between gap-3">
              <dt className="text-zinc-500">分类</dt>
              <dd className="text-zinc-300">{template.categoryName ?? "通用"}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-zinc-500">版式</dt>
              <dd className="text-zinc-300">{layoutLabel(template.config.layout)}</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-zinc-500">主题色</dt>
              <dd className="flex items-center gap-1.5 text-zinc-300">
                <span
                  aria-hidden
                  className="h-3 w-3 rounded-full border border-white/20"
                  style={{ backgroundColor: template.config.theme.accent }}
                />
                {template.config.theme.accent}
              </dd>
            </div>
          </dl>
          <h4 className="mt-4 text-xs font-medium text-zinc-200">包含章节</h4>
          <ul className="mt-1.5 space-y-1 text-[11px] text-zinc-400">
            {template.config.sections
              .filter((section) => section.visible)
              .map((section) => (
                <li key={section.key}>{section.title || RESUME_SECTION_LABELS[section.key]}</li>
              ))}
          </ul>
        </aside>
      </div>
    </Modal>
  );
}
