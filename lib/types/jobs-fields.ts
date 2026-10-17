// 岗位域的枚举与展示格式化：一处定义，列表页、详情页、后台都从这里取，别在各组件里各写一份。
//
// 只留表里真有的维度：面向对象、用工类型、专业限制、技能这些 vh_position 没有列，
// 对应的枚举与格式化函数一并删掉——留着就一定会有组件去用，最后变成一排「未注明」。

/** 公告没写：界面出「未注明」，匹配时不能当「谁都行」，得降权或人工确认 */
export const NOT_SPECIFIED = "未注明";

export type EducationFloor = "不限" | "大专" | "本科" | "硕士" | "博士";

/** 从低到高。与 vh_position.education_floor 的取值同源，后台表单与前台筛选共用 */
export const EDUCATION_FLOORS: EducationFloor[] = ["不限", "大专", "本科", "硕士", "博士"];

/** 计数：null 与 0 要分得开——"没统计到"和"一个都没有"是两句话 */
export function formatCount(count: number | null | undefined): string {
  return count == null ? "—" : count.toLocaleString("en-US");
}
