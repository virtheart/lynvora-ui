// 后台域的形状契约与内置词汇。与后端 vo/CompanyVO、vo/PositionVO 对齐；
// 接口函数在 services/console.ts，别在这里混入 fetch。
//
// 口径：**以后端库表为准**。表里没有的列（规模、注册资本、城市、人数、专业清单……）
// 这里就不声明——契约多出一个字段，页面就会去填一个存不下的值。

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

/** 后端统一的分页出参，后台三个列表页共用一份形状 */
export type PageResult<T> = {
  current: number;
  size: number;
  total: number;
  pages: number;
  records: T[];
};

/** 招录主体。字段与 vh_company 一一对应 */
export type CompanyRow = {
  id: string;
  name: string;
  fullName: string;
  industry: string;
  ownership: string;
  about: string | null;
  status: number;
  createTime: string;
  updateTime: string;
  /** 在招岗位数（上架），由后端按当页批量回填 */
  positionCount: number | null;
};

/** 岗位表单的下拉项 */
export type CompanyOption = {
  id: string;
  name: string;
  fullName: string;
};

/**
 * 岗位。字段与 vh_position 一一对应。
 *
 * 三态约定沿用库里的口径：null = 公告未注明，空串不存在（后端统一把空串归一成 null）。
 * 截止时间只到日：库里的 datetime 是为排序存的，界面上没有时分秒这层信息。
 */
export type PositionRow = {
  id: string;
  companyId: string;
  title: string;
  /** "2027 届"记 2027；社会招聘为 null */
  batchYear: number | null;
  /** 秋招 / 春招 / 社会招聘 */
  batchSeason: string | null;
  educationFloor: string | null;
  ageRequirement: string | null;
  experienceRequirement: string | null;
  /** 岗位要求，公告原文 */
  requirements: string | null;
  /** YYYY-MM-DD；null = 公告未注明 */
  deadline: string | null;
  /** 公告原文地址，会员权益字段 */
  sourceUrl: string | null;
  /** 网申入口地址，会员权益字段 */
  applyUrl: string | null;
  status: number;
  createTime: string;
  updateTime: string;
  /** 关联查出来的主体简称，不是岗位自己的列 */
  company: string | null;
  companyFullName: string | null;
};

/** 企业性质候选。库里这列没锁 CHECK，取值清单归界面维护 */
export const OWNERSHIPS = ["国企", "央企", "外资", "合资", "民营", "事业单位", "其他"] as const;

/** 招聘季候选 */
export const BATCH_SEASONS = ["秋招", "春招", "社会招聘"] as const;

/** 学历下限候选；与岗位表 education_floor 列的注释同源 */
export const EDUCATION_FLOORS = ["不限", "大专", "本科", "硕士", "博士"] as const;
