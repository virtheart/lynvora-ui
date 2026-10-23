"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Button, Tag } from "antd";
import { ArrowLeft, Copy, Save, Send } from "lucide-react";
import Panel from "@/components/panel";
import { ScaledResumePaper } from "@/components/resume/resume-paper";
import { fetchDict } from "@/lib/services/dict";
import {
  createAdminResumeTemplate,
  duplicateAdminResumeTemplate,
  fetchAdminResumeTemplate,
  publishAdminResumeTemplate,
  updateAdminResumeTemplate,
  uploadResumeFile,
} from "@/lib/services/resume";
import { RESUME_SAMPLE_DATA } from "@/lib/resume-sample";
import type { DictNode } from "@/lib/types/dict";
import {
  RESUME_SECTION_KEYS,
  RESUME_SECTION_LABELS,
  RESUME_STATUS_LABELS,
  RESUME_TEMPLATE_CATEGORY,
  defaultTemplateConfig,
  presentationFromConfig,
  type ResumeSectionKey,
  type ResumeTemplateAdminRow,
  type ResumeTemplateConfig,
  type ResumeTemplateSection,
  type ResumeTemplateSnapshot,
} from "@/lib/types/resume";
import TemplateConfigForm from "./components/template-config-form";
import TemplateMetaForm, {
  EMPTY_TEMPLATE_META,
  type TemplateMeta,
} from "./components/template-meta-form";

type ServerInfo = {
  status: number;
  version: number;
  draftPending: boolean;
  updateTime: string;
};

/**
 * 模板编辑：左侧配置、右侧 A4 实时预览，预览用与用户端同一个渲染器。
 * 保存只写草稿；发布才覆盖线上配置并升版本。
 */
export default function ConsoleResumeTemplateEditorPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const routeId = params.id;
  const [currentId, setCurrentId] = useState(routeId);
  const [meta, setMeta] = useState<TemplateMeta>(EMPTY_TEMPLATE_META);
  const [config, setConfig] = useState<ResumeTemplateConfig>(() => defaultTemplateConfig());
  const [categories, setCategories] = useState<DictNode[]>([]);
  const [server, setServer] = useState<ServerInfo | null>(null);
  const [loading, setLoading] = useState(routeId !== "new");
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");

  const isNew = currentId === "new";

  useEffect(() => {
    setCurrentId(routeId);
  }, [routeId]);

  useEffect(() => {
    let alive = true;
    void (async () => {
      try {
        const dict = await fetchDict(RESUME_TEMPLATE_CATEGORY);
        if (!alive) return;
        setCategories(dict);
        setMeta((current) =>
          current.categoryCode ? current : { ...current, categoryCode: dict[0]?.code ?? "" },
        );
      } catch (cause) {
        if (alive) setError(cause instanceof Error ? cause.message : "模板分类读取失败。");
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const load = useCallback(async () => {
    if (routeId === "new") {
      setMeta(EMPTY_TEMPLATE_META);
      setConfig(defaultTemplateConfig());
      setServer(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const row = await fetchAdminResumeTemplate(routeId);
      setMeta(metaOf(row));
      setConfig(normalizeConfig(row.config));
      setServer(serverOf(row));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "模板读取失败。");
    } finally {
      setLoading(false);
    }
  }, [routeId]);

  useEffect(() => {
    void load();
  }, [load]);

  const save = async (publishAfter: boolean) => {
    if (!meta.name.trim()) {
      setError("请填写模板名称。");
      return;
    }
    if (!meta.code.trim()) {
      setError("请填写模板编码。");
      return;
    }
    if (!meta.categoryCode) {
      setError("请选择分类。");
      return;
    }
    setBusy(true);
    setError("");
    setNote(publishAfter ? "正在发布…" : "正在保存…");
    try {
      const payload = {
        code: meta.code.trim(),
        name: meta.name.trim(),
        categoryCode: meta.categoryCode,
        description: meta.description.trim(),
        coverFileId: meta.coverFileId,
        config,
        tier: meta.tier,
        recommended: meta.recommended ? 1 : 0,
        sort: meta.sort,
      };
      let row = isNew
        ? await createAdminResumeTemplate(payload)
        : await updateAdminResumeTemplate(currentId, payload);
      if (publishAfter) {
        row = await publishAdminResumeTemplate(row.id);
      }
      setMeta(metaOf(row));
      setConfig(normalizeConfig(row.config));
      setServer(serverOf(row));
      if (isNew) {
        setCurrentId(row.id);
        router.replace(`/console/resume-templates/${row.id}`);
      }
      setNote(publishAfter ? `已发布 v${row.version}` : "草稿已保存，线上版本未变");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "保存失败。");
      setNote("");
    } finally {
      setBusy(false);
    }
  };

  const uploadCover = async (file: File) => {
    setUploading(true);
    setError("");
    try {
      const uploaded = await uploadResumeFile(file, "resume_template_cover");
      setMeta((current) => ({ ...current, coverFileId: uploaded.id, coverUrl: uploaded.url }));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "封面上传失败。");
    } finally {
      setUploading(false);
    }
  };

  const duplicate = async () => {
    if (isNew) return;
    setBusy(true);
    setError("");
    try {
      const copy = await duplicateAdminResumeTemplate(currentId);
      router.push(`/console/resume-templates/${copy.id}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "复制失败。");
    } finally {
      setBusy(false);
    }
  };

  const snapshot: ResumeTemplateSnapshot = {
    templateId: isNew ? "preview" : currentId,
    code: meta.code || "preview",
    name: meta.name || "模板预览",
    version: server?.version ?? 0,
    config,
  };

  return (
    <div className="flex h-full flex-col gap-4 p-4 lg:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href="/console/resume-templates"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-white"
            aria-label="返回模板列表"
          >
            <ArrowLeft size={16} />
          </Link>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-lg font-semibold text-white">
                {isNew ? "新建模板" : meta.name || "模板编辑"}
              </h1>
              {server && (
                <Tag
                  variant="filled"
                  color={server.status === 1 ? "success" : server.status === 2 ? "warning" : "default"}
                  className="!me-0"
                >
                  {RESUME_STATUS_LABELS[server.status] ?? server.status}
                </Tag>
              )}
              {server?.draftPending && (
                <Tag variant="filled" color="gold" className="!me-0">
                  有未发布修改
                </Tag>
              )}
            </div>
            <p className="mt-0.5 text-xs text-zinc-500">
              {isNew
                ? "保存后生成草稿；发布前不会出现在用户模板库。"
                : `编码 ${meta.code} · v${server?.version ?? 0} · 更新 ${formatTime(server?.updateTime)}`}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button loading={busy} onClick={() => void save(false)} icon={<Save size={13} />}>
            保存草稿
          </Button>
          <Button
            type="primary"
            loading={busy}
            onClick={() => void save(true)}
            icon={<Send size={13} />}
          >
            发布
          </Button>
          {!isNew && (
            <Button loading={busy} onClick={() => void duplicate()} icon={<Copy size={13} />}>
              另存副本
            </Button>
          )}
        </div>
      </div>

      {error && <p className="text-xs text-rose-300">{error}</p>}
      {note && !error && <p className="text-xs text-emerald-300">{note}</p>}

      {loading ? (
        <p className="text-xs text-zinc-500">读取中…</p>
      ) : (
        <div className="grid min-h-0 gap-5 xl:grid-cols-[minmax(0,1fr)_430px]">
          <div className="flex min-w-0 flex-col gap-5">
            <Panel className="p-4 lg:p-5">
              <h2 className="mb-4 text-sm font-semibold text-white">基础信息</h2>
              <TemplateMetaForm
                meta={meta}
                categories={categories}
                editing={!isNew}
                uploading={uploading}
                onChange={(patch) => setMeta((current) => ({ ...current, ...patch }))}
                onCoverFile={(file) => void uploadCover(file)}
                onRemoveCover={() =>
                  setMeta((current) => ({ ...current, coverFileId: null, coverUrl: null }))
                }
              />
            </Panel>
            <Panel className="p-4 lg:p-5">
              <h2 className="mb-4 text-sm font-semibold text-white">版式与主题</h2>
              <TemplateConfigForm config={config} onChange={setConfig} />
            </Panel>
          </div>

          <div className="xl:sticky xl:top-0 xl:h-fit">
            <Panel className="p-4">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-white">示例预览</h2>
                  <p className="mt-0.5 text-[11px] text-zinc-500">A4 · 210×297mm · 固定示例数据</p>
                </div>
                <Tag variant="filled" className="!me-0">
                  {meta.tier === "free" ? "免费" : "会员"}
                </Tag>
              </div>
              <div className="overflow-auto rounded-lg bg-black/20 p-2">
                <div className="mx-auto w-fit shadow-[0_16px_48px_rgba(0,0,0,0.45)]">
                  <ScaledResumePaper
                    scale={0.48}
                    data={RESUME_SAMPLE_DATA}
                    presentation={presentationFromConfig(config)}
                    snapshot={snapshot}
                    placeholderPhoto
                  />
                </div>
              </div>
              <p className="mt-2 text-[11px] leading-4 text-zinc-600">
                已创建简历使用自己的模板快照渲染；这里改主题、改章节或下架，都不会改动历史简历。
              </p>
            </Panel>
          </div>
        </div>
      )}
    </div>
  );
}

function metaOf(row: ResumeTemplateAdminRow): TemplateMeta {
  return {
    code: row.code,
    name: row.name,
    categoryCode: row.categoryCode,
    description: row.description ?? "",
    coverFileId: row.coverFileId,
    coverUrl: row.coverUrl,
    tier: row.tier,
    recommended: row.recommended,
    sort: row.sort,
  };
}

function serverOf(row: ResumeTemplateAdminRow): ServerInfo {
  return {
    status: row.status,
    version: row.version,
    draftPending: row.draftPending,
    updateTime: row.updateTime,
  };
}

/** 后台配置可能来自旧版本：补齐 8 个章节与缺省主题，编辑器才能稳定增删改 */
function normalizeConfig(raw: ResumeTemplateConfig): ResumeTemplateConfig {
  const base = defaultTemplateConfig();
  const seen = new Set<ResumeSectionKey>();
  const sections: ResumeTemplateSection[] = [];
  for (const section of raw?.sections ?? []) {
    if (!RESUME_SECTION_KEYS.includes(section.key) || seen.has(section.key)) continue;
    seen.add(section.key);
    sections.push({
      key: section.key,
      title: section.title || RESUME_SECTION_LABELS[section.key],
      visible: section.visible !== false,
    });
  }
  for (const key of RESUME_SECTION_KEYS) {
    if (!seen.has(key)) {
      sections.push({ key, title: RESUME_SECTION_LABELS[key], visible: true });
    }
  }
  const sidebarSections = (raw?.layoutConfig?.sidebarSections ?? base.layoutConfig.sidebarSections)
    .filter((key): key is ResumeSectionKey => RESUME_SECTION_KEYS.includes(key));

  return {
    ...base,
    ...raw,
    layout: raw?.layout ?? base.layout,
    layoutConfig: {
      sidebarWidth: raw?.layoutConfig?.sidebarWidth ?? base.layoutConfig.sidebarWidth,
      sidebarSections,
    },
    page: { ...base.page, ...raw?.page },
    theme: { ...base.theme, ...raw?.theme },
    header: { ...base.header, ...raw?.header },
    sections,
  };
}

function formatTime(value: string | undefined) {
  return value ? value.slice(0, 16).replace("T", " ") : "—";
}
