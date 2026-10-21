"use client";

import { Button, Tag } from "antd";
import { Eye, Sparkles } from "lucide-react";
import { ScaledResumePaper } from "@/components/resume/resume-paper";
import { RESUME_SAMPLE_DATA } from "@/lib/resume-sample";
import {
  layoutLabel,
  presentationFromConfig,
  type ResumeTemplateCard,
} from "@/lib/types/resume";

/** 模板卡：缩略图直接用示例数据现场渲染，与后台看到的版式一致。 */
export default function TemplateCard({
  template,
  onPreview,
  onUse,
}: {
  template: ResumeTemplateCard;
  onPreview: () => void;
  onUse: () => void;
}) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-white/10 bg-white/[0.03] transition-colors hover:border-white/20">
      <button
        type="button"
        onClick={onPreview}
        aria-label={`预览模板：${template.name}`}
        className="flex justify-center bg-zinc-900/40 px-4 pt-4 pb-3"
      >
        <div className="overflow-hidden rounded-sm shadow-[0_8px_24px_rgba(0,0,0,0.35)] transition-transform duration-300 group-hover:-translate-y-0.5">
          <ScaledResumePaper
            scale={0.2}
            data={RESUME_SAMPLE_DATA}
            presentation={presentationFromConfig(template.config)}
            snapshot={{
              templateId: template.id,
              code: template.code,
              name: template.name,
              version: 1,
              config: template.config,
            }}
            placeholderPhoto
          />
        </div>
      </button>

      <div className="flex min-h-0 flex-1 flex-col gap-2 p-3">
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <h3 className="line-clamp-1 text-sm font-medium text-white">{template.name}</h3>
            <p className="mt-0.5 line-clamp-2 min-h-8 text-[11px] leading-4 text-zinc-500">
              {template.description ?? "适合通用求职场景。"}
            </p>
          </div>
          {template.recommended && (
            <Tag bordered={false} className="!m-0 !bg-accent/15 !text-[10px] !text-accent">
              推荐
            </Tag>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] text-zinc-500">
          <span>{template.categoryName ?? "通用"}</span>
          <span aria-hidden>·</span>
          <span>{layoutLabel(template.config.layout)}</span>
          <Tag
            bordered={false}
            className={`!m-0 !text-[10px] ${
              template.tier === "member"
                ? "!bg-amber-400/10 !text-amber-300"
                : "!bg-emerald-400/10 !text-emerald-300"
            }`}
          >
            {template.tier === "member" ? "会员" : "免费"}
          </Tag>
        </div>

        <div className="mt-auto flex items-center gap-1.5 border-t border-white/[0.06] pt-2">
          <Button size="small" type="text" icon={<Eye size={13} />} onClick={onPreview}>
            预览
          </Button>
          <Button
            size="small"
            type="text"
            className="ml-auto"
            icon={template.tier === "member" && !template.usable ? <Sparkles size={13} /> : undefined}
            onClick={onUse}
          >
            {template.tier === "member" && !template.usable ? "开通会员使用" : "使用此模板"}
          </Button>
        </div>
      </div>
    </article>
  );
}
