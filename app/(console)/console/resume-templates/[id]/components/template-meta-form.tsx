"use client";

import { useRef } from "react";
import { Button, Input, InputNumber, Select, Switch } from "antd";
import { ImagePlus, Trash2 } from "lucide-react";
import type { DictNode } from "@/lib/types/dict";
import { RESUME_TEMPLATE_CATEGORY } from "@/lib/types/resume";

export type TemplateMeta = {
  code: string;
  name: string;
  categoryCode: string;
  description: string;
  coverFileId: string | null;
  coverUrl: string | null;
  tier: "free" | "member";
  recommended: boolean;
  sort: number;
};

export const EMPTY_TEMPLATE_META: TemplateMeta = {
  code: "",
  name: "",
  categoryCode: "",
  description: "",
  coverFileId: null,
  coverUrl: null,
  tier: "free",
  recommended: false,
  sort: 10,
};

/**
 * 模板基础信息。编码只在新建时可改——已有简历的版本摘要和历史都带着它，
 * 后端也会拒绝修改，这里直接锁住免得白填一遍。
 */
export default function TemplateMetaForm({
  meta,
  categories,
  editing,
  uploading,
  onChange,
  onCoverFile,
  onRemoveCover,
}: {
  meta: TemplateMeta;
  categories: DictNode[];
  editing: boolean;
  uploading: boolean;
  onChange: (patch: Partial<TemplateMeta>) => void;
  onCoverFile: (file: File) => void;
  onRemoveCover: () => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="模板编码" hint="小写字母、数字与短横线；创建后不可修改">
          <Input
            value={meta.code}
            disabled={editing}
            maxLength={64}
            placeholder="如：minimal-single"
            onChange={(event) => onChange({ code: event.target.value })}
          />
        </Field>
        <Field label="模板名称">
          <Input
            value={meta.name}
            maxLength={64}
            placeholder="如：极简单栏"
            onChange={(event) => onChange({ name: event.target.value })}
          />
        </Field>
        <Field label="分类" hint="目录在「字典管理」的 resume_template_category 下维护">
          <Select
            value={meta.categoryCode || undefined}
            placeholder="选择分类"
            onChange={(value) => onChange({ categoryCode: value })}
            options={categories.map((item) => ({ value: item.code, label: item.name }))}
          />
        </Field>
        <Field label="会员等级" hint="免费模板所有用户可用；会员模板需有效会员">
          <Select
            value={meta.tier}
            onChange={(value) => onChange({ tier: value })}
            options={[
              { value: "free", label: "免费" },
              { value: "member", label: "会员" },
            ]}
          />
        </Field>
      </div>

      <Field label="适用场景">
        <Input.TextArea
          value={meta.description}
          maxLength={255}
          autoSize={{ minRows: 2, maxRows: 3 }}
          placeholder="一句话说明适合谁，例如：少装饰、排版优先，通用与技术岗都适用"
          onChange={(event) => onChange({ description: event.target.value })}
        />
      </Field>

      <div className="grid gap-4 md:grid-cols-2">
        <Field label="封面" hint="可选，jpg / png / webp，≤5MB；不上传时列表用实时缩略预览">
          <div className="flex items-start gap-3">
            <div className="flex h-[104px] w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-white/10 bg-white/[0.04]">
              {meta.coverUrl ? (
                // eslint-disable-next-line @next/next/no-img-element -- 签名 URL 域名由部署环境决定
                <img src={meta.coverUrl} alt="模板封面" className="h-full w-full object-cover" />
              ) : (
                <ImagePlus size={20} className="text-zinc-500" />
              )}
            </div>
            <div className="flex flex-col gap-2">
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) onCoverFile(file);
                  event.target.value = "";
                }}
              />
              <Button size="small" loading={uploading} onClick={() => fileRef.current?.click()}>
                {meta.coverUrl ? "替换封面" : "上传封面"}
              </Button>
              {meta.coverFileId && (
                <Button size="small" danger icon={<Trash2 size={12} />} onClick={onRemoveCover}>
                  移除
                </Button>
              )}
            </div>
          </div>
        </Field>
        <div className="flex flex-col gap-4">
          <Field label="排序" hint="数字越小越靠前">
            <InputNumber
              value={meta.sort}
              min={0}
              max={9999}
              className="w-full"
              onChange={(value) => onChange({ sort: value ?? 0 })}
            />
          </Field>
          <Field label="推荐" hint="推荐模板在模板库置顶并带标记">
            <Switch
              checked={meta.recommended}
              onChange={(checked) => onChange({ recommended: checked })}
            />
          </Field>
        </div>
      </div>
      <p className="text-[11px] text-zinc-600">
        分类来自字典 {RESUME_TEMPLATE_CATEGORY}；停用的分类不能用于发布。
      </p>
    </div>
  );
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-xs font-medium text-zinc-300">{label}</span>
      {children}
      {hint && <span className="text-[11px] leading-4 text-zinc-600">{hint}</span>}
    </label>
  );
}
