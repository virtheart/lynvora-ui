// 岗位域的读取模型与筛选维度。数据层（GET /jobs）就位前这里只有类型与界面常量——
// 查询实现（queryJobs / findJob / …）接上后端后补在这，组件与调用方不用动。
//
// 字段的三态约定：undefined/缺省 = 公告未注明，界面渲染「未注明」；"不限" 是公告明说的真值。
// 展示与单位规则集中在 jobs-fields.ts，别在组件里各写一份。
// 行业与性质只在公司层存一份，读模型里那两份是从公司 join 来的，不是岗位自己的列。

import {
  AUDIENCES,
  EDUCATION_FLOORS,
  WORK_TYPES,
  type Audience,
  type EducationFloor,
  type MajorRestriction,
  type WorkType,
} from "./jobs-fields";

export { AUDIENCES, EDUCATION_FLOORS, WORK_TYPES };
export type {
  Audience,
  EducationFloor,
  MajorRestriction,
  WorkType,
};

export type JobProgress = "upcoming" | "open" | "closing" | "closed";

export const OWNERSHIPS = [
  "国企",
  "央企",
  "外资",
  "合资",
  "民营",
  "事业单位",
  "其他",
] as const;

export type Ownership = (typeof OWNERSHIPS)[number];

/** 一条岗位 = 一个可投递的职位。公司字段是 join 进来的副本，不是岗位自己的列 */
export type Job = {
  id: string;
  companyId: string;

  company: string;
  companyFullName: string;
  industry: string;
  ownership: Ownership;
  scale: string;
  /** 万元人民币 */
  registeredCapital?: number;
  about: string;

  title: string;
  /** 校园招聘的届；社会招聘没有这个概念，是 undefined 不是空串 */
  batch?: string;
  audience: Audience;
  workType: WorkType;
  cities: string[];
  headcount?: number;

  educationFloor?: EducationFloor;
  degreeRequirement?: string;
  ageRequirement?: string;
  politicalRequirement?: string;
  householdRequirement?: string;
  majorRestriction?: MajorRestriction;
  majors: string[];
  skills: string[];
  languageRequirement?: string;
  certRequirement?: string;
  experienceRequirement?: string;

  duties: string[];
  requirements: string[];

  openDate: string;
  listedAt: string;
  /** 滚动招聘：岗位常驻、招满即止。和「公告没写截止」是两件事，所以要单独一个布尔 */
  rolling: boolean;
  /** rolling 的岗位没有截止日：undefined 就是「招满即止」，别拿空串冒充 */
  deadline?: string;
  updatedAt: string;
  announcementSource: string;
  /**
   * 公告原文与网申入口：岗位自带的两个字段，跟「有没有详情介绍」无关。
   * 可空不是数据缺失——未登录与未开通会员时数据源就不下发这两个值，界面只给被门控的按钮。
   */
  announcementUrl?: string;
  applyUrl?: string;

  progress: JobProgress;
  /** 由 updatedAt 真算，不再掷骰子 */
  updatedYesterday: boolean;
};

export type Company = {
  id: string;
  name: string;
  fullName: string;
  industry: string;
  ownership: Ownership;
  scale: string;
  registeredCapital?: number;
  about: string;
};

// 每个维度都是多选：空数组 = 不限。同维度内取并集，维度之间取交集。
export type JobFilters = {
  keyword: string;
  batch: string[];
  industry: string[];
  ownership: string[];
  city: string[];
  audience: string[];
  workType: string[];
  education: string[];
  major: string[];
  progress: string[];
  sort: string;
  hideClosed: boolean;
};

export type JobQuery = JobFilters & { page: number; pageSize: number };

export type JobStats = { available: number; upcoming: number };

/**
 * 数据源按这个决定下发多少：未登录与未开通会员都只拿最新 FREE_PREVIEW_LIMIT 条，
 * 且不带公告/投递两个链接。今天这个边界在数据层，由 /jobs 接口照同一口径执行。
 */
export type JobEntitlement = { loggedIn: boolean; member: boolean };

export type JobLock = {
  reason: "login" | "membership";
  /** 被挡在免费数据集之外的条数，界面用它告诉用户"还有多少" */
  hidden: number;
};

export type JobResult = {
  items: Job[];
  total: number;
  stats: JobStats;
  lock?: JobLock;
};

export const FREE_PREVIEW_LIMIT = 20;

export const DEFAULT_FILTERS: JobFilters = {
  keyword: "",
  batch: [],
  industry: [],
  ownership: [],
  city: [],
  audience: [],
  workType: [],
  education: [],
  major: [],
  progress: [],
  sort: "listed",
  hideClosed: false,
};

/* ===== 筛选项候选值：来自岗位库，数据层就位前是空列表（筛选面板因此不摆选项） ===== */

export const BATCHES: string[] = [];

export const INDUSTRIES: string[] = [];

export const OWNERSHIP_OPTIONS: Ownership[] = [];

export const CITIES: string[] = [];

export const MAJORS: string[] = [];

export const PROGRESSES: { value: JobProgress; label: string }[] = [
  { value: "upcoming", label: "未开始" },
  { value: "open", label: "招聘中" },
  { value: "closing", label: "即将截止" },
  { value: "closed", label: "已截止" },
];

export const SORTS = [
  { value: "listed", label: "按收录时间排序" },
  { value: "deadline", label: "按截止时间排序" },
  { value: "company", label: "按公司名称排序" },
];
