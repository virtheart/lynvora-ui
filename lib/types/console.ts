// 后台域的形状契约与内置词汇。与后端 entity/vo 对齐；
// 接口函数在 services/console.ts，别在这里混入 fetch。

/** 内置管理员角色码，与后端 `BuiltInRole.ADMIN_CODE` 同一个字面量，改名字时两边一起改 */
export const ADMIN_ROLE_CODE = "admin";

export function isAdminAccount(user: { roles: string[] | undefined }): boolean {
  return user.roles?.includes(ADMIN_ROLE_CODE) ?? false;
}

export type RoleRow = {
  id: string;
  code: string;
  name: string;
  remark: string | null;
  status: number;
  createTime: string;
  updateTime: string;
};

/** 后端统一的分页出参，三个后台页面共用一份形状 */
export type PageResult<T> = {
  current: number;
  size: number;
  total: number;
  pages: number;
  records: T[];
};

/* ==================== 岗位域 ====================
 * 形状对齐后端 entity/vo/JobVO 与 entity/Company。这里只声明后台用得上的字段，
 * 可选标记照实写：后端门槛类列一律可空，null 就是「公告未注明」，不是空串。
 */

export type CompanyRow = {
  id: string;
  name: string;
  fullName: string;
  industry: string;
  ownership: string;
  scale: string | null;
  /** 万元 */
  registeredCapital: number | null;
  about: string | null;
  status: number;
  createTime: string;
  updateTime: string;
  /** 在招岗位数，由后端按当页批量回填 */
  positionCount: number | null;
};

export type PositionRow = {
  id: string;
  title: string;
  batch: string | null;
  audience: string;
  workType: string;
  cities: string[] | null;
  headcount: number | null;
  educationFloor: string | null;
  degreeRequirement: string | null;
  ageRequirement: string | null;
  politicalRequirement: string | null;
  householdRequirement: string | null;
  majorRestriction: string | null;
  majors: string[] | null;
  experienceRequirement: string | null;
  languageRequirement: string | null;
  certRequirement: string | null;
  skills: string[] | null;
  duties: string[] | null;
  requirements: string[] | null;
  openDate: string | null;
  deadline: string | null;
  rolling: number;
  listedAt: string;
  updatedAt: string;
  sourceName: string | null;
  sourceUrl: string | null;
  applyUrl: string | null;
  status: number;
  companyId: string;
  company: string | null;
  companyFullName: string | null;
  industry: string | null;
  ownership: string | null;
  scale: string | null;
  registeredCapital: number | null;
  about: string | null;
};
