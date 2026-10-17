// 岗位域的枚举与展示格式化：一处定义，列表页、详情页、后台都从这里取，别在各组件里各写一份。

/** 公告没写：界面出「未注明」，匹配时不能当「谁都行」，得降权或人工确认 */
export const NOT_SPECIFIED = "未注明";
// 三态的另一端是枚举里的显式值 "不限"（见 EDUCATION_FLOORS 与 MajorRestriction），
// 它是真值、参与筛选，所以不单独抽常量——抽出来反而容易被当成哨兵值用。

export type Audience = "大学生/应届生" | "应届生" | "实习生" | "社会人士";
export type WorkType = "全职" | "实习";
export type EducationFloor = "不限" | "大专" | "本科" | "硕士" | "博士";
export type MajorRestriction = "unlimited" | "listed" | "related";

export const AUDIENCES: Audience[] = [
  "大学生/应届生",
  "应届生",
  "实习生",
  "社会人士",
];

export const WORK_TYPES: WorkType[] = ["全职", "实习"];

/** 从低到高。筛选按「可报」方向用：勾本科 = 要学历下限不高于本科的岗位 */
export const EDUCATION_FLOORS: EducationFloor[] = [
  "不限",
  "大专",
  "本科",
  "硕士",
  "博士",
];

/** 档位序：未注明是 -1，它不代表"要求低"，只代表"公告没写"，筛选时单独排除 */
export function educationRank(value?: EducationFloor): number {
  if (!value) return -1;
  return EDUCATION_FLOORS.indexOf(value);
}

export const MAJOR_RESTRICTION_LABEL: Record<MajorRestriction, string> = {
  unlimited: "专业不限",
  listed: "指定专业",
  related: "相关专业",
};

/** 元 → 万元/亿元：注册资本这类金额的统一读法 */
function scaleOf(yuan: number): { divisor: number; suffix: string } {
  if (yuan >= 10000_0000) return { divisor: 10000_0000, suffix: "亿" };
  if (yuan >= 10000) return { divisor: 10000, suffix: "万" };
  return { divisor: 1, suffix: "元" };
}

/** 元 → 万元/亿元：注册资本动辄上亿，用元没人读 */
export function formatMoney(yuan: number): string {
  const { divisor, suffix } = scaleOf(yuan);
  if (divisor === 1) return yuan.toLocaleString("zh-CN");
  return `${trim(yuan / divisor)} ${suffix}`;
}

/** 注册资本入库单位是万元；null = 未公示 */
export function formatCapital(wanYuan?: number | null): string {
  if (wanYuan == null) return NOT_SPECIFIED;
  return formatMoney(wanYuan * 10000);
}

function trim(value: number): string {
  return value.toFixed(1).replace(/\.0$/, "");
}

export function formatHeadcount(count?: number): string {
  if (count == null) return NOT_SPECIFIED;
  return `${count} 人`;
}

/** 计数：null 与 0 要分得开——"没统计到"和"一个都没有"是两句话 */
export function formatCount(count: number | null | undefined): string {
  return count == null ? "—" : count.toLocaleString("en-US");
}

/**
 * 截止时间的三种说法要分得开：有日期就报日期；写明招满即止就说招满即止；
 * 公告压根没写截止才是「未注明」。把后两者混成一个是骗人。
 */
export function formatDeadline(
  deadline: string | undefined,
  rolling: boolean,
): string {
  if (deadline) return deadline;
  return rolling ? "招满即止" : NOT_SPECIFIED;
}

/** 多城市：全列出来，超过三个折成「前两个 等 5 城」，卡片宽度有限 */
export function formatCities(cities: string[]): string {
  if (cities.length === 0) return NOT_SPECIFIED;
  if (cities.length <= 3) return cities.join(" / ");
  return `${cities.slice(0, 2).join(" / ")} 等 ${cities.length} 城`;
}

export function display(value?: string): string {
  return value && value.trim() ? value : NOT_SPECIFIED;
}
