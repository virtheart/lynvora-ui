"use client";

import { Button, Checkbox, Input, InputNumber, Select, Switch } from "antd";
import { ArrowDown, ArrowUp } from "lucide-react";
import {
  RESUME_LAYOUTS,
  RESUME_SECTION_KEYS,
  RESUME_SECTION_LABELS,
  type ResumeSectionKey,
  type ResumeTemplateConfig,
} from "@/lib/types/resume";

/**
 * 模板配置编辑器：只产出 ResumeTemplateConfig 这一份结构，
 * 后端再按白名单校验。所有颜色、字号、边距的上下限与后端一致。
 */
export default function TemplateConfigForm({
  config,
  onChange,
}: {
  config: ResumeTemplateConfig;
  onChange: (config: ResumeTemplateConfig) => void;
}) {
  const patch = (partial: Partial<ResumeTemplateConfig>) => onChange({ ...config, ...partial });
  const patchLayout = (partial: Partial<ResumeTemplateConfig["layoutConfig"]>) =>
    patch({ layoutConfig: { ...config.layoutConfig, ...partial } });
  const patchPage = (partial: Partial<ResumeTemplateConfig["page"]>) =>
    patch({ page: { ...config.page, ...partial } });
  const patchTheme = (partial: Partial<ResumeTemplateConfig["theme"]>) =>
    patch({ theme: { ...config.theme, ...partial } });
  const patchHeader = (partial: Partial<ResumeTemplateConfig["header"]>) =>
    patch({ header: { ...config.header, ...partial } });

  const sidebar = config.layout.startsWith("sidebar");

  const moveSection = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= config.sections.length) return;
    const sections = [...config.sections];
    [sections[index], sections[target]] = [sections[target], sections[index]];
    patch({ sections });
  };

  const updateSection = (index: number, partial: Partial<ResumeTemplateConfig["sections"][number]>) => {
    patch({
      sections: config.sections.map((section, current) =>
        current === index ? { ...section, ...partial } : section,
      ),
    });
  };

  return (
    <div className="flex flex-col gap-7">
      <Group title="版式与页边距" hint="侧栏版式会把选中的章节放进信息栏，其余进主栏；页边距 10–22mm">
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="版式">
            <Select
              value={config.layout}
              onChange={(value) => patch({ layout: value })}
              options={RESUME_LAYOUTS}
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="上边距（mm）">
              <InputNumber
                value={config.page.marginTop}
                min={10}
                max={22}
                className="w-full"
                onChange={(value) => patchPage({ marginTop: value ?? 14 })}
              />
            </Field>
            <Field label="下边距（mm）">
              <InputNumber
                value={config.page.marginBottom}
                min={10}
                max={22}
                className="w-full"
                onChange={(value) => patchPage({ marginBottom: value ?? 14 })}
              />
            </Field>
            <Field label="左边距（mm）">
              <InputNumber
                value={config.page.marginLeft}
                min={10}
                max={22}
                className="w-full"
                onChange={(value) => patchPage({ marginLeft: value ?? 16 })}
              />
            </Field>
            <Field label="右边距（mm）">
              <InputNumber
                value={config.page.marginRight}
                min={10}
                max={22}
                className="w-full"
                onChange={(value) => patchPage({ marginRight: value ?? 16 })}
              />
            </Field>
          </div>
        </div>

        {sidebar && (
          <div className="grid gap-4 rounded-lg border border-white/[0.06] bg-white/[0.02] p-3 md:grid-cols-2">
            <Field label="信息栏宽度（%）" hint="28–38，主栏自动占剩余宽度">
              <InputNumber
                value={config.layoutConfig.sidebarWidth ?? 32}
                min={28}
                max={38}
                className="w-full"
                onChange={(value) => patchLayout({ sidebarWidth: value ?? 32 })}
              />
            </Field>
            <Field label="放进信息栏的章节">
              <Checkbox.Group
                value={config.layoutConfig.sidebarSections}
                className="flex flex-wrap gap-x-3 gap-y-1.5"
                onChange={(values) =>
                  patchLayout({ sidebarSections: values as ResumeSectionKey[] })
                }
                options={RESUME_SECTION_KEYS.map((key) => ({
                  value: key,
                  label: RESUME_SECTION_LABELS[key],
                }))}
              />
            </Field>
          </div>
        )}
      </Group>

      <Group title="主题" hint="颜色只接受 #RRGGBB；发布时正文与背景对比度需 ≥ 4.5">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          <ColorField label="主色" value={config.theme.accent} onChange={(value) => patchTheme({ accent: value })} />
          <ColorField label="正文色" value={config.theme.text} onChange={(value) => patchTheme({ text: value })} />
          <ColorField label="辅助文字" value={config.theme.muted} onChange={(value) => patchTheme({ muted: value })} />
          <ColorField label="背景色" value={config.theme.background} onChange={(value) => patchTheme({ background: value })} />
          <ColorField label="区块底色" value={config.theme.panel} onChange={(value) => patchTheme({ panel: value })} />
          <ColorField label="分割线" value={config.theme.divider} onChange={(value) => patchTheme({ divider: value })} />
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <Field label="字体">
            <Select
              value={config.theme.font}
              onChange={(value) => patchTheme({ font: value })}
              options={[
                { value: "sans", label: "无衬线（黑体）" },
                { value: "serif", label: "衬线（宋体）" },
              ]}
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="正文字号（px）" hint="12–16">
              <InputNumber
                value={config.theme.fontSize}
                min={12}
                max={16}
                className="w-full"
                onChange={(value) => patchTheme({ fontSize: value ?? 13 })}
              />
            </Field>
            <Field label="行高" hint="1.4–1.9">
              <InputNumber
                value={config.theme.lineHeight}
                min={1.4}
                max={1.9}
                step={0.05}
                className="w-full"
                onChange={(value) => patchTheme({ lineHeight: value ?? 1.55 })}
              />
            </Field>
          </div>
          <Field label="密度">
            <Select
              value={config.theme.density}
              onChange={(value) => patchTheme({ density: value })}
              options={[
                { value: "compact", label: "紧凑" },
                { value: "standard", label: "标准" },
                { value: "relaxed", label: "宽松" },
              ]}
            />
          </Field>
          <Field label="章节标题样式">
            <Select
              value={config.theme.sectionTitle}
              onChange={(value) => patchTheme({ sectionTitle: value })}
              options={[
                { value: "plain", label: "纯文字" },
                { value: "bar", label: "色块条" },
                { value: "underline", label: "下划线" },
                { value: "pill", label: "胶囊" },
              ]}
            />
          </Field>
        </div>
      </Group>

      <Group title="页头" hint="照片、形状与联系方式排布；照片内容来自用户自己的简历">
        <div className="grid gap-4 md:grid-cols-3">
          <Field label="照片位置">
            <Select
              value={config.header.photo}
              onChange={(value) => patchHeader({ photo: value })}
              options={[
                { value: "left", label: "左侧" },
                { value: "right", label: "右侧" },
                { value: "none", label: "不显示" },
              ]}
            />
          </Field>
          <Field label="照片形状">
            <Select
              value={config.header.photoShape}
              onChange={(value) => patchHeader({ photoShape: value })}
              options={[
                { value: "circle", label: "圆形" },
                { value: "rounded", label: "圆角" },
                { value: "square", label: "方形" },
              ]}
            />
          </Field>
          <Field label="联系方式">
            <Select
              value={config.header.contactLayout}
              onChange={(value) => patchHeader({ contactLayout: value })}
              options={[
                { value: "inline", label: "横排" },
                { value: "stacked", label: "竖排" },
              ]}
            />
          </Field>
        </div>
      </Group>

      <Group title="章节" hint="8 个章节固定，标题 1–12 个字且不可重复；拖动顺序用上下箭头">
        <div className="flex flex-col gap-2">
          {config.sections.map((section, index) => (
            <div
              key={section.key}
              className="flex flex-wrap items-center gap-2 rounded-lg border border-white/[0.06] bg-white/[0.02] px-2.5 py-2"
            >
              <span className="w-24 shrink-0 text-xs text-zinc-500">
                {RESUME_SECTION_LABELS[section.key]}
              </span>
              <Input
                value={section.title}
                maxLength={12}
                showCount
                className="max-w-52"
                onChange={(event) => updateSection(index, { title: event.target.value })}
              />
              <span className="ml-auto flex items-center gap-2 text-[11px] text-zinc-500">
                显示
                <Switch
                  size="small"
                  checked={section.visible}
                  onChange={(checked) => updateSection(index, { visible: checked })}
                />
              </span>
              <Button
                size="small"
                type="text"
                disabled={index === 0}
                icon={<ArrowUp size={13} />}
                aria-label={`上移${section.title}`}
                onClick={() => moveSection(index, -1)}
              />
              <Button
                size="small"
                type="text"
                disabled={index === config.sections.length - 1}
                icon={<ArrowDown size={13} />}
                aria-label={`下移${section.title}`}
                onClick={() => moveSection(index, 1)}
              />
            </div>
          ))}
        </div>
      </Group>
    </div>
  );
}

function Group({
  title,
  hint,
  children,
}: {
  title: string;
  hint: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-3">
      <div className="border-b border-white/[0.08] pb-2">
        <h2 className="text-sm font-semibold text-white">{title}</h2>
        <p className="mt-0.5 text-[11px] text-zinc-600">{hint}</p>
      </div>
      {children}
    </section>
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

function ColorField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const valid = /^#[0-9A-Fa-f]{6}$/.test(value);
  return (
    <Field label={label}>
      <div className="flex items-center gap-2">
        <input
          type="color"
          aria-label={`${label}取色`}
          value={valid ? value : "#000000"}
          onChange={(event) => onChange(event.target.value.toUpperCase())}
          className="h-8 w-9 shrink-0 cursor-pointer rounded border border-white/10 bg-transparent p-0.5"
        />
        <Input
          value={value}
          maxLength={7}
          className="font-mono"
          onChange={(event) => onChange(event.target.value)}
        />
      </div>
    </Field>
  );
}
