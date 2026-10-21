// 简历域的形状契约：与后端 ResumeData / ResumeTemplateConfig / 各 VO 一一对应。
// 图片只传已上传文件 ID，展示用 URL 由接口内联带回；这里不拼任何存储地址。

export const RESUME_SECTION_KEYS = [
  "intent",
  "summary",
  "educations",
  "experiences",
  "projects",
  "skills",
  "awards",
  "certificates",
] as const;

export type ResumeSectionKey = (typeof RESUME_SECTION_KEYS)[number];

export const RESUME_SECTION_LABELS: Record<ResumeSectionKey, string> = {
  intent: "求职意向",
  summary: "个人简介",
  educations: "教育背景",
  experiences: "工作/实习经历",
  projects: "项目经历",
  skills: "专业技能",
  awards: "荣誉奖项",
  certificates: "证书",
};

export const RESUME_LIST_SECTIONS: ResumeSectionKey[] = [
  "educations",
  "experiences",
  "projects",
  "skills",
  "awards",
  "certificates",
];

export type ResumeEducation = {
  school: string;
  major: string;
  degree: string;
  start: string;
  end: string;
  gpa: string;
  detail: string;
};

export type ResumeExperience = {
  company: string;
  role: string;
  type: string;
  city: string;
  start: string;
  end: string;
  highlights: string[];
};

export type ResumeProject = {
  name: string;
  role: string;
  start: string;
  end: string;
  highlights: string[];
};

export type ResumeSkill = { name: string; level: string };
export type ResumeAward = { name: string; date: string; detail: string };
export type ResumeCertificate = { name: string; date: string; detail: string };

/** 与后端 ResumeData 完全同构；所有字符串缺失写空串，不写 null */
export type ResumeData = {
  schemaVersion: number;
  photo: string;
  name: string;
  phone: string;
  email: string;
  city: string;
  jobStatus: string;
  graduationYear: string;
  targetRole: string;
  targetCity: string;
  expectedSalary: string;
  summary: string;
  educations: ResumeEducation[];
  experiences: ResumeExperience[];
  projects: ResumeProject[];
  skills: ResumeSkill[];
  awards: ResumeAward[];
  certificates: ResumeCertificate[];
};

export type ResumePresentationSection = { key: ResumeSectionKey; visible: boolean };

export type ResumePresentation = { sections: ResumePresentationSection[] };

export type ResumeLayout = "single" | "sidebar-left" | "sidebar-right" | "header-band" | "timeline";

export const RESUME_LAYOUTS: { value: ResumeLayout; label: string }[] = [
  { value: "single", label: "单栏" },
  { value: "sidebar-left", label: "左侧信息栏" },
  { value: "sidebar-right", label: "右侧信息栏" },
  { value: "header-band", label: "页头色带" },
  { value: "timeline", label: "时间线" },
];

export type ResumeTemplateSection = {
  key: ResumeSectionKey;
  title: string;
  visible: boolean;
};

export type ResumeTemplateConfig = {
  layout: ResumeLayout;
  layoutConfig: {
    sidebarWidth: number | null;
    sidebarSections: ResumeSectionKey[];
  };
  page: {
    marginTop: number;
    marginBottom: number;
    marginLeft: number;
    marginRight: number;
  };
  theme: {
    accent: string;
    text: string;
    muted: string;
    background: string;
    panel: string;
    divider: string;
    font: "sans" | "serif";
    fontSize: number;
    lineHeight: number;
    density: "compact" | "standard" | "relaxed";
    sectionTitle: "plain" | "bar" | "underline" | "pill";
  };
  header: {
    photo: "left" | "right" | "none";
    photoShape: "circle" | "rounded" | "square";
    contactLayout: "inline" | "stacked";
  };
  sections: ResumeTemplateSection[];
};

export type ResumeTemplateSnapshot = {
  templateId: string;
  code: string;
  name: string;
  version: number;
  config: ResumeTemplateConfig;
};

export type ResumeQuota = {
  member: boolean;
  resumeLimit: number;
  resumeUsed: number;
  /** null = 不限 */
  versionLimit: number | null;
};

export type ResumeListItem = {
  id: string;
  title: string;
  templateId: string;
  templateName: string;
  targetPositionId: string | null;
  targetPositionLabel: string | null;
  versionCount: number;
  draftDirty: boolean;
  editable: boolean;
  createTime: string;
  updateTime: string;
  data: ResumeData;
  presentation: ResumePresentation;
  templateSnapshot: ResumeTemplateSnapshot;
  photoUrl: string | null;
};

export type ResumeList = { quota: ResumeQuota; resumes: ResumeListItem[] };

export type ResumeDetail = {
  id: string;
  title: string;
  templateId: string;
  templateName: string;
  targetPositionId: string | null;
  targetPositionLabel: string | null;
  revision: number;
  versionCount: number;
  draftDirty: boolean;
  editable: boolean;
  data: ResumeData;
  presentation: ResumePresentation;
  templateSnapshot: ResumeTemplateSnapshot;
  photoUrl: string | null;
  quota: ResumeQuota;
  createTime: string;
  updateTime: string;
};

export type ResumeTemplateCard = {
  id: string;
  code: string;
  name: string;
  categoryCode: string;
  categoryName: string | null;
  description: string | null;
  tier: "free" | "member";
  recommended: boolean;
  sort: number;
  coverUrl: string | null;
  config: ResumeTemplateConfig;
  usable: boolean;
};

export type ResumeTemplateAdminRow = ResumeTemplateCard & {
  coverFileId: string | null;
  draftPending: boolean;
  status: number;
  version: number;
  usageCount: number;
  createTime: string;
  updateTime: string;
};

export type ResumeTemplatePayload = {
  code: string;
  name: string;
  categoryCode: string;
  description: string;
  coverFileId: string | null;
  config: ResumeTemplateConfig;
  tier: "free" | "member";
  recommended: number;
  sort: number;
};

export type ResumeVersionItem = {
  versionNo: number;
  changeType: "create" | "manual" | "ai" | "template" | "rollback" | "import";
  changeSummary: string;
  sourceVersionNo: number | null;
  createTime: string;
  latest: boolean;
};

export type ResumeVersionDetail = {
  id: string;
  versionNo: number;
  changeType: ResumeVersionItem["changeType"];
  changeSummary: string;
  sourceVersionNo: number | null;
  createTime: string;
  templateId: string;
  templateName: string;
  data: ResumeData;
  presentation: ResumePresentation;
  templateSnapshot: ResumeTemplateSnapshot;
  photoUrl: string | null;
};

export type ResumeCreateInput = {
  title?: string;
  templateId: string;
  baseResumeId?: string | null;
  fillFromProfile?: boolean;
  positionId?: string | null;
  applicationId?: string | null;
};

export type ResumeAccess = { reason: string; quota: ResumeQuota };

export const RESUME_TEMPLATE_CATEGORY = "resume_template_category";

export const RESUME_CHANGE_LABELS: Record<ResumeVersionItem["changeType"], string> = {
  create: "创建",
  manual: "手动保存",
  ai: "AI 生成",
  template: "更换模板",
  rollback: "回退",
  import: "个人信息导入",
};

export const RESUME_STATUS_LABELS: Record<number, string> = {
  0: "草稿",
  1: "已发布",
  2: "已下架",
};

export function emptyResumeData(): ResumeData {
  return {
    schemaVersion: 1,
    photo: "",
    name: "",
    phone: "",
    email: "",
    city: "",
    jobStatus: "",
    graduationYear: "",
    targetRole: "",
    targetCity: "",
    expectedSalary: "",
    summary: "",
    educations: [],
    experiences: [],
    projects: [],
    skills: [],
    awards: [],
    certificates: [],
  };
}

function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function objects(value: unknown): Record<string, unknown>[] {
  return Array.isArray(value)
    ? value.filter(
        (item): item is Record<string, unknown> => Boolean(item) && typeof item === "object",
      )
    : [];
}

function strings(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

/** 后端清洗过的数据理论上已经完整；旧快照与手工数据仍可能在字段上缺席，渲染前补一层 */
export function normalizeResumeData(value: unknown): ResumeData {
  const raw = (value ?? {}) as Record<string, unknown>;
  return {
    schemaVersion: typeof raw.schemaVersion === "number" ? raw.schemaVersion : 1,
    photo: text(raw.photo),
    name: text(raw.name),
    phone: text(raw.phone),
    email: text(raw.email),
    city: text(raw.city),
    jobStatus: text(raw.jobStatus),
    graduationYear: text(raw.graduationYear),
    targetRole: text(raw.targetRole),
    targetCity: text(raw.targetCity),
    expectedSalary: text(raw.expectedSalary),
    summary: text(raw.summary),
    educations: objects(raw.educations).map((row) => ({
      school: text(row.school),
      major: text(row.major),
      degree: text(row.degree),
      start: text(row.start),
      end: text(row.end),
      gpa: text(row.gpa),
      detail: text(row.detail),
    })),
    experiences: objects(raw.experiences).map((row) => ({
      company: text(row.company),
      role: text(row.role),
      type: text(row.type),
      city: text(row.city),
      start: text(row.start),
      end: text(row.end),
      highlights: strings(row.highlights),
    })),
    projects: objects(raw.projects).map((row) => ({
      name: text(row.name),
      role: text(row.role),
      start: text(row.start),
      end: text(row.end),
      highlights: strings(row.highlights),
    })),
    skills: objects(raw.skills).map((row) => ({
      name: text(row.name),
      level: text(row.level),
    })),
    awards: objects(raw.awards).map((row) => ({
      name: text(row.name),
      date: text(row.date),
      detail: text(row.detail),
    })),
    certificates: objects(raw.certificates).map((row) => ({
      name: text(row.name),
      date: text(row.date),
      detail: text(row.detail),
    })),
  };
}

/** 8 个章节一个不少、顺序沿用入参；与后端 sanitizePresentation 同口径 */
export function normalizePresentation(value: unknown): ResumePresentation {
  const raw = (value ?? {}) as { sections?: unknown };
  const incoming = Array.isArray(raw.sections) ? raw.sections : [];
  const sections: ResumePresentationSection[] = [];
  const seen = new Set<string>();
  for (const item of incoming) {
    if (!item || typeof item !== "object") continue;
    const section = item as { key?: unknown; visible?: unknown };
    if (typeof section.key !== "string" || !RESUME_SECTION_KEYS.includes(section.key as ResumeSectionKey)) {
      continue;
    }
    if (seen.has(section.key)) continue;
    seen.add(section.key);
    sections.push({ key: section.key as ResumeSectionKey, visible: section.visible !== false });
  }
  for (const key of RESUME_SECTION_KEYS) {
    if (!seen.has(key)) sections.push({ key, visible: true });
  }
  return { sections };
}

export function defaultTemplateConfig(): ResumeTemplateConfig {
  return {
    layout: "single",
    layoutConfig: { sidebarWidth: 32, sidebarSections: ["skills", "certificates"] },
    page: { marginTop: 14, marginBottom: 14, marginLeft: 16, marginRight: 16 },
    theme: {
      accent: "#1F4E79",
      text: "#1F2937",
      muted: "#6B7280",
      background: "#FFFFFF",
      panel: "#F3F6FA",
      divider: "#D9E2EC",
      font: "sans",
      fontSize: 13,
      lineHeight: 1.55,
      density: "standard",
      sectionTitle: "bar",
    },
    header: { photo: "right", photoShape: "rounded", contactLayout: "inline" },
    sections: RESUME_SECTION_KEYS.map((key) => ({
      key,
      title: RESUME_SECTION_LABELS[key],
      visible: true,
    })),
  };
}

/** 新简历的展示设置：沿用模板章节顺序与默认显隐 */
export function presentationFromConfig(config: ResumeTemplateConfig): ResumePresentation {
  const sections = config.sections
    .filter((section) => RESUME_SECTION_KEYS.includes(section.key))
    .map((section) => ({ key: section.key, visible: section.visible }));
  const seen = new Set(sections.map((section) => section.key));
  for (const key of RESUME_SECTION_KEYS) {
    if (!seen.has(key)) sections.push({ key, visible: true });
  }
  return { sections };
}

export function sectionTitle(config: ResumeTemplateConfig, key: ResumeSectionKey): string {
  return config.sections.find((section) => section.key === key)?.title || RESUME_SECTION_LABELS[key];
}

/** 版式标签用于模板卡；侧栏版式补一句信息栏方向 */
export function layoutLabel(layout: ResumeLayout): string {
  return RESUME_LAYOUTS.find((item) => item.value === layout)?.label ?? layout;
}
