// 后台域的形状契约与内置词汇。与后端 vo/CompanyVO、vo/PositionVO 对齐；
// 接口函数在 services/console.ts，别在这里混入 fetch。
//
// 口径：**以后端库表为准**。表里没有的列（规模、注册资本、城市、人数、专业清单……）
// 这里就不声明——契约多出一个字段，页面就会去填一个存不下的值。

// 角色码与判定定义在账号域，这里转出去，后台组件不必跨域引两次
export { ADMIN_ROLE_CODE, isAdminAccount } from "./account";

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

// 字典类型码定义在 dict 域，这里转出去只是为了让后台页面不必跨域引两次
export { DICT_INDUSTRY } from "./dict";

/** 招录主体。字段与 vh_company 一一对应 */
export type CompanyRow = {
  id: string;
  name: string;
  fullName: string;
  /** 行业编码，指向 vh_dict(type=industry) */
  industryCode: string;
  /** 按编码解析出的行业名，只用于展示；字典里查不到时为 null */
  industry: string | null;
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
  /** 工作城市编码，指向 vh_region.adcode；null = 未注明 */
  cityCode: string | null;
  /** 按编码解析出的城市名，只用于展示 */
  city: string | null;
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

// ===================== 仪表盘 =====================

/**
 * 与后端 vo/DashboardVO 一一对应。
 *
 * 计数字段在后端刻意用 int 而不是 long：全局 Jackson 会把 Long 序列化成字符串
 * （雪花 ID 防精度丢失），KPI 数字就会变成 "89"。这里能直接收到 number。
 */
export type DashboardPoint = {
  /** MM-dd，只用于坐标轴 */
  date: string;
  users: number;
  revenue: number;
};

export type DashboardKpi = {
  userTotal: number;
  newUsers: number;
  prevNewUsers: number;
  newUsersToday: number;
  newUsersYesterday: number;
  paidAmount: number;
  prevPaidAmount: number;
  paidAmountToday: number;
  paidAmountYesterday: number;
  paidOrders: number;
  activeMembers: number;
  membersExpiring7d: number;
  renewRemindMembers: number;
};

/** 同一批人（窗口内注册）的五段转化，段间比值不会超过 100% */
export type DashboardFunnel = {
  registered: number;
  profiled: number;
  chatted: number;
  applied: number;
  paid: number;
};

export type DashboardAiModel = {
  code: string;
  name: string;
  turns: number;
  credits: number;
  cost: number;
};

export type DashboardAi = {
  turns: number;
  credits: number;
  /** 额度消耗折算收入（1 元 = 100 Credits），不是现金收入，不能与 GMV 相加 */
  revenue: number;
  cost: number;
  profit: number;
  /** true = 含快照上线前的历史行，成本按当前价估算 */
  costEstimated: boolean;
  models: DashboardAiModel[];
};

export type DashboardContent = {
  positionsOnline: number;
  closing7d: number;
  expiredOnline: number;
  companies: number;
  cities: number;
  newPositions7d: number;
};

export type DashboardAttention = {
  key: string;
  level: "danger" | "warn" | "info";
  count: number;
  /** 随数据变化的补充说明，如「最早 10-21 截止」 */
  detail: string;
};

export type DashboardActivity = {
  type: "signup" | "payment" | "application";
  at: string;
  title: string;
  detail: string;
};

export type DashboardOverview = {
  generatedAt: string;
  days: number;
  kpi: DashboardKpi;
  points: DashboardPoint[];
  funnel: DashboardFunnel;
  ai: DashboardAi;
  content: DashboardContent;
  attention: DashboardAttention[];
  recent: DashboardActivity[];
};
