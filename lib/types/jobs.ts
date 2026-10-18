// 岗位域的读取模型与筛选维度。字段以后端 vh_position + vh_company 为准，
// 表里没有的东西（面向对象、用工类型、专业清单、技能）这里也不留——留着就一定会有组件去渲染它，
// 最后变成一排「未注明」。
//
// 行业与城市存的是编码：行业指向 vh_dict.code（门类 A-T / 大类两位数字），
// 城市指向 vh_region.adcode。名称由后端解析后一起下发，前端不另存一份对照表。

export type JobProgress = "open" | "closing" | "closed";

/** 一条岗位。company 侧的字段是 join 出来的副本，不是岗位自己的列 */
export type Job = {
  id: string;
  companyId: string;

  company: string;
  companyFullName: string;
  /** 行业编码，指向 vh_dict(type=industry) */
  industryCode: string;
  /** 按编码解析出的行业名；字典里查不到时为 null */
  industry: string | null;
  ownership: string;

  /** 工作城市编码，指向 vh_region.adcode；null = 未注明 */
  cityCode: string | null;
  city: string | null;

  title: string;
  /** 校招的届；社会招聘没有这个概念，是 null 不是 0 */
  batchYear: number | null;
  batchSeason: string | null;
  educationFloor: string | null;
  /** 截止日期（yyyy-MM-dd）；null = 公告未注明 */
  deadline: string | null;
  /** 收录时间 */
  createTime: string;
  updateTime: string;

  /** 以下只在详情接口下发 */
  ageRequirement?: string | null;
  experienceRequirement?: string | null;
  requirements?: string | null;
  /** 公告原文地址与网申入口：会员权益字段，服务端按会员身份下发（列表与详情一致）；null = 非会员门控或公告未注明 */
  sourceUrl?: string | null;
  applyUrl?: string | null;
  companyAbout?: string | null;
  related?: Job[];
};

/** 每个维度都是多选：空数组 = 不限。同维度内取并集，维度之间取交集 */
export type JobFilters = {
  keyword: string;
  industry: string[];
  city: string[];
  education: string[];
  ownership: string[];
  /** 空串 = 不限 */
  batchYear: string;
  batchSeason: string;
  sort: string;
  /** 只看还能投的（截止时间未过或未注明） */
  hideClosed: boolean;
};

export type JobStats = { available: number; total: number };

/** 服务端按会员身份裁剪后的结果：locked 是"本次没下发"的条数，只报数不下发行 */
export type JobListResult = {
  items: Job[];
  total: number;
  available: number;
  locked: number;
};

export type JobLock = {
  reason: "login" | "membership";
  hidden: number;
};

/** 免费预览条数：与服务端 JobServiceImpl.FREE_PREVIEW_LIMIT 同一个口径 */
export const FREE_PREVIEW_LIMIT = 20;

export const BATCH_SEASONS = ["秋招", "春招", "社会招聘"] as const;

/** 校招年份候选：当年往前一年、往后三年，够校招场景用，不给一个滚不到头的列表 */
export const BATCH_YEARS: number[] = [2026, 2027, 2028, 2029, 2030];

export const OWNERSHIPS = [
  "国企",
  "央企",
  "外资",
  "合资",
  "民营",
  "事业单位",
  "其他",
] as const;

export const SORTS = [
  { value: "listed", label: "最新收录" },
  { value: "deadline", label: "按截止时间" },
  { value: "company", label: "按公司名称" },
];

export const DEFAULT_FILTERS: JobFilters = {
  keyword: "",
  industry: [],
  city: [],
  education: [],
  ownership: [],
  batchYear: "",
  batchSeason: "",
  sort: "listed",
  hideClosed: false,
};

/** 「2027 秋招」/「社会招聘」/ null：社招不编届，别渲染成空标签 */
export function batchLabel(job: Pick<Job, "batchYear" | "batchSeason">): string | null {
  if (job.batchSeason === "社会招聘") return "社会招聘";
  if (job.batchYear && job.batchSeason) return `${job.batchYear} ${job.batchSeason}`;
  if (job.batchYear) return `${job.batchYear} 届`;
  return job.batchSeason ?? null;
}

/** 截止日期当天仍算可投：库里也按 23:59:59 存 */
export function jobProgress(job: Pick<Job, "deadline">, now: Date = new Date()): JobProgress {
  if (!job.deadline) return "open";
  const end = new Date(`${job.deadline}T23:59:59`);
  if (Number.isNaN(end.getTime())) return "open";
  if (end.getTime() < now.getTime()) return "closed";
  const threeDays = 3 * 24 * 60 * 60 * 1000;
  return end.getTime() - now.getTime() <= threeDays ? "closing" : "open";
}

/** 收录不足 24 小时算新岗位 */
export function listedToday(job: Pick<Job, "createTime">, now: Date = new Date()): boolean {
  const created = new Date(job.createTime).getTime();
  if (Number.isNaN(created)) return false;
  return now.getTime() - created < 24 * 60 * 60 * 1000;
}
