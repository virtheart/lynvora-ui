import type { ResumeData } from "@/lib/types/resume";

/**
 * 模板预览固定用这一份示例数据：覆盖全部 8 个章节与多种条目形态，
 * 让后台与模板库看到的就是用户真实排版效果。姓名、联系方式均为虚构。
 */
export const RESUME_SAMPLE_DATA: ResumeData = {
  schemaVersion: 1,
  photo: "",
  name: "林清越",
  phone: "138 0013 8000",
  email: "lin.qingyue@example.com",
  city: "杭州",
  jobStatus: "在职",
  graduationYear: "2022",
  targetRole: "高级产品经理",
  targetCity: "杭州 / 上海",
  expectedSalary: "25–35K · 14 薪",
  summary:
    "5 年 B 端产品经验，主导过两条从 0 到 1 的业务线。擅长把模糊需求拆成可交付的版本节奏，习惯用数据验证判断，能独立完成调研、方案、原型与上线复盘。",
  educations: [
    {
      school: "浙江大学",
      major: "信息管理与信息系统",
      degree: "本科",
      start: "2018-09",
      end: "2022-06",
      gpa: "3.8 / 4.0",
      detail: "校优秀毕业生；连续两年获一等奖学金。",
    },
  ],
  experiences: [
    {
      company: "杭州云帆科技有限公司",
      role: "产品经理",
      type: "全职",
      city: "杭州",
      start: "2022-07",
      end: "至今",
      highlights: [
        "负责企业协同产品的需求分析与版本规划，两年内将核心流程完成率从 61% 提升到 84%。",
        "牵头重构权限模型，覆盖 6 类角色与 3 级组织，上线后相关工单下降 45%。",
        "建立需求评审与灰度发布机制，版本平均交付周期从 3 周缩短到 2 周。",
      ],
    },
    {
      company: "上海拾光网络",
      role: "产品实习生",
      type: "实习",
      city: "上海",
      start: "2021-07",
      end: "2021-12",
      highlights: [
        "独立完成竞品调研与用户访谈 20+ 场，输出新版信息架构方案。",
        "推动搜索筛选器改版，试点人群的检索成功率提升 12 个百分点。",
      ],
    },
  ],
  projects: [
    {
      name: "企业知识库重构",
      role: "产品负责人",
      start: "2024-03",
      end: "2024-09",
      highlights: [
        "梳理 5 个部门的 300+ 篇存量文档，设计标签体系与权限继承规则。",
        "上线 3 个月后，文档检索命中率从 48% 提升到 76%，周活跃使用人数翻倍。",
      ],
    },
    {
      name: "移动端审批体验优化",
      role: "产品经理",
      start: "2023-05",
      end: "2023-08",
      highlights: [
        "将审批主流程从 7 步压缩到 4 步，平均处理时长下降 38%。",
      ],
    },
  ],
  skills: [
    { name: "需求分析", level: "精通" },
    { name: "Axure / Figma", level: "熟练" },
    { name: "SQL 数据分析", level: "熟练" },
    { name: "项目管理", level: "熟悉" },
    { name: "English", level: "熟悉" },
  ],
  awards: [
    { name: "年度优秀员工", date: "2023", detail: "公司年度评选，产品序列前 5%。" },
    { name: "校级优秀毕业生", date: "2022", detail: "" },
  ],
  certificates: [
    { name: "PMP 项目管理专业人士", date: "2024", detail: "" },
    { name: "CET-6", date: "2020", detail: "582 分" },
  ],
};
