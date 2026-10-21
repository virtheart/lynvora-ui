// 求职进展的读取模型与阶段词汇。数据层（GET /applications 及事件写入）就位前，
// 这里只有类型、阶段常量与纯计算助手——查询与变更入口接上后端后补，组件不用动。
//
// 单一真相源是一条投递的「事件」列表：当前阶段 = 最后一条事件的阶段，
// 不再有独立的 stage 字段，也没有「下一步」这种系统要去猜的概念。
// 想记一次还没发生的面试，就记一条日期在未来的事件，界面把它显示成待进行。

export type Stage =
  | "applied"
  | "assessment"
  | "interview"
  | "intent"
  | "offer"
  | "closed";

export const STAGES: { value: Stage; label: string }[] = [
  { value: "applied", label: "已投递" },
  { value: "assessment", label: "笔试测评" },
  { value: "interview", label: "面试中" },
  { value: "intent", label: "录用意向" },
  { value: "offer", label: "Offer 与签约" },
  { value: "closed", label: "终止" },
];

export const ALL = "all";

// 漏斗只画推进中的五段，终止单列
export const FUNNEL_STAGES: Stage[] = [
  "applied",
  "assessment",
  "interview",
  "intent",
  "offer",
];

// 子步骤是一份通用候选，不跟阶段绑定：分组只是为了好找，跨组照选，也可以不选。
// 只面一次就定录用的公司，事件里只会有阶段，没有子步骤。
export const STEP_GROUPS: { title: string; steps: string[] }[] = [
  { title: "投递", steps: ["网申", "内推", "宣讲会"] },
  { title: "测评", steps: ["在线笔试", "性格测评", "AI 面"] },
  { title: "面试", steps: ["一面", "二面", "三面", "HR 面", "加面"] },
  { title: "录用", steps: ["谈薪", "意向书", "正式 Offer", "三方协议", "入职"] },
  { title: "终止", steps: ["未通过", "泡池子", "主动放弃", "超时未回复"] },
];

export type ProgressEvent = {
  stage: Stage;
  step?: string;
  at: string;
  note?: string;
};

export type Application = {
  id: string;
  company: string;
  role: string;
  category: string;
  city: string;
  /** 来自职位库的投递会记住 jobId */
  jobId?: string;
  /** 公告与投递两个入口：匹配到岗位用岗位的链接 */
  announcementUrl?: string;
  applyUrl?: string;
  /** 关联的简历与版本；resumeAvailable=false 表示简历已删除，只保留标题快照 */
  resumeId?: string;
  resumeVersionId?: string;
  resumeTitle?: string;
  resumeAvailable?: boolean;
  events: ProgressEvent[];
};

export type StageCounts = Record<Stage, number>;

export type FunnelStep = {
  stage: Stage;
  label: string;
  count: number;
  /** 占「到达过投递」的比例；跳步是真实存在的，段间转化率会算出大于 100%，所以用同一个底数 */
  share: number;
};

export type ProgressFilters = { stage: string };

export type ProgressResult = {
  items: Application[];
  counts: StageCounts;
  funnel: FunnelStep[];
};

export const DEFAULT_FILTERS: ProgressFilters = { stage: ALL };

export function todayDate(): string {
  // 用 UTC 会差一天：晚上 8 点后记一笔，日期会落到前一天
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

// 当前阶段与「更新于」只看已经发生的事件：
// 日期填在未来的那条是排期，它不该决定记录现在的状态，也不该把记录顶到列表最前
function completedEvents(app: Application, today: string): ProgressEvent[] {
  const done = app.events.filter((event) => event.at <= today);
  return done.length > 0 ? done : app.events.slice(0, 1);
}

export function stageOf(app: Application, today = todayDate()): Stage {
  const done = completedEvents(app, today);
  return done[done.length - 1]?.stage ?? "applied";
}

export function latestStep(app: Application, today = todayDate()): string | undefined {
  const done = completedEvents(app, today);
  return done[done.length - 1]?.step;
}

export function updatedAtOf(app: Application, today = todayDate()): string {
  return completedEvents(app, today).reduce(
    (max, event) => (event.at > max ? event.at : max),
    "",
  );
}

/** 日期在今天的记录视为待进行，替代原来那个「下一步」字段 */
export function isPending(event: ProgressEvent, today = todayDate()): boolean {
  return event.at > today;
}

/** 表单里阶段的预选值：流程里的下一段，走到末段就停在原地 */
export function nextStageOf(app: Application): Stage {
  const index = FUNNEL_STAGES.indexOf(stageOf(app));
  if (index === -1 || index === FUNNEL_STAGES.length - 1) return stageOf(app);
  return FUNNEL_STAGES[index + 1];
}

const LABEL = new Map(STAGES.map((stage) => [stage.value, stage.label]));

export function stageLabel(stage: Stage): string {
  return LABEL.get(stage) ?? stage;
}

/** 这条记录对应职位库里的哪个岗位 */
export function jobIdOf(app: Application): string | undefined {
  return app.jobId;
}
