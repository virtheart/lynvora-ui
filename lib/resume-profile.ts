"use client";

import type { UserProfile } from "@/lib/services/profile";
import {
  RESUME_SECTION_LABELS,
  emptyResumeData,
  type ResumeData,
  type ResumeSectionKey,
} from "@/lib/types/resume";

/**
 * 个人信息 → 简历内容的前端映射，只用于“我的信息”预览和导入弹窗的默认勾选。
 * 真正的导入由后端 ResumeProfileMapper 执行，这里不落库、不改个人信息。
 */

export type ImportableSection = {
  key: ResumeSectionKey;
  label: string;
  /** 个人信息里这一段有没有内容 */
  available: boolean;
  /** 当前简历的这一段是不是空的；空的默认勾选 */
  empty: boolean;
};

const IMPORTABLE: ResumeSectionKey[] = [
  "intent",
  "summary",
  "educations",
  "experiences",
  "projects",
  "skills",
  "awards",
  "certificates",
];

/** 经历类型标成「项目」的进简历的项目经历段，其余进工作/实习段 */
const PROJECT_TYPE = "项目";

function value(input: string | null | undefined): string {
  return input?.trim() ?? "";
}

function skillLevel(level: unknown): string {
  if (typeof level !== "number") return "";
  if (level <= 2) return "了解";
  if (level === 3) return "熟悉";
  if (level === 4) return "熟练";
  return "精通";
}

export function profileToResumeData(profile: UserProfile, cityName = ""): ResumeData {
  const data = emptyResumeData();
  data.name = value(profile.realName);
  data.phone = value(profile.phone);
  data.email = value(profile.email);
  data.city = cityName || value(profile.cityCode);
  data.jobStatus = value(profile.jobStatus);
  data.graduationYear = profile.graduationYear ? String(profile.graduationYear) : "";
  data.targetRole = value(profile.targetRole);
  data.targetCity = value(profile.targetCity);
  data.expectedSalary = value(profile.expectedSalary);
  data.summary = value(profile.summary);
  data.educations = profile.educations.map((row) => ({
    school: value(row.school),
    major: value(row.major),
    degree: value(row.degree),
    start: row.startYear ? String(row.startYear) : "",
    end: row.endYear ? String(row.endYear) : "",
    gpa: "",
    detail: "",
  }));
  data.experiences = profile.experiences
    .filter((row) => value(row.type) !== PROJECT_TYPE)
    .map((row) => ({
      company: value(row.company),
      role: value(row.title),
      type: ["全职", "实习", "兼职", "校园"].includes(row.type ?? "") ? (row.type ?? "") : "",
      city: "",
      start: value(row.startDate),
      end: value(row.endDate),
      highlights: value(row.description)
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean),
    }));
  data.projects = profile.experiences
    .filter((row) => value(row.type) === PROJECT_TYPE)
    .map((row) => ({
      name: value(row.company),
      role: value(row.title),
      start: value(row.startDate),
      end: value(row.endDate),
      highlights: value(row.description)
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean),
    }));
  data.skills = profile.skills
    .filter((row) => value(row.name))
    .map((row) => ({ name: value(row.name), level: skillLevel(row.level) }));
  data.awards = profile.awards
    .filter((row) => value(row.name))
    .map((row) => ({ name: value(row.name), date: value(row.date), detail: value(row.detail) }));
  data.certificates = profile.certificates
    .filter((row) => value(row.name))
    .map((row) => ({ name: value(row.name), date: value(row.date), detail: value(row.detail) }));
  return data;
}

export function sectionIsEmpty(data: ResumeData, key: ResumeSectionKey): boolean {
  switch (key) {
    case "intent":
      return !data.targetRole && !data.targetCity && !data.expectedSalary
        && !data.jobStatus && !data.graduationYear;
    case "summary":
      return !data.summary;
    case "educations":
      return data.educations.length === 0;
    case "experiences":
      return data.experiences.length === 0;
    case "projects":
      return data.projects.length === 0;
    case "skills":
      return data.skills.length === 0;
    case "awards":
      return data.awards.length === 0;
    case "certificates":
      return data.certificates.length === 0;
    default:
      return true;
  }
}

/** 导入弹窗的候选章节：只列个人信息里确实有内容的段 */
export function importableSections(profile: UserProfile, data: ResumeData): ImportableSection[] {
  const mapped = profileToResumeData(profile);
  return IMPORTABLE.map((key) => ({
    key,
    label: RESUME_SECTION_LABELS[key],
    available: !sectionIsEmpty(mapped, key),
    empty: sectionIsEmpty(data, key),
  })).filter((item) => item.available);
}

/** 新建时是否默认勾选“从个人信息填充”：个人信息里至少有一段可用 */
export function profileHasContent(profile: UserProfile | null): boolean {
  if (!profile) return false;
  return Boolean(
    profile.realName
      || profile.targetRole
      || profile.summary
      || profile.educations.length
      || profile.experiences.length
      || profile.skills.length
      || profile.awards.length
      || profile.certificates.length,
  );
}
