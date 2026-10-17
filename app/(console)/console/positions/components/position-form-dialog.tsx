"use client";

import { Form, Input, InputNumber, Modal, Select, Switch } from "antd";
import { useEffect } from "react";
import type { CompanyRow, PositionRow } from "@/lib/types/console";

/** 日期一律按 YYYY-MM-DD 文本填：后端 LocalDate 直接收这个格式，
 *  为两个日期框引入 dayjs 不划算（antd 6 没自带，装了就是多一条依赖面） */
const DATE_RULE = {
  pattern: /^\d{4}-\d{2}-\d{2}$/,
  message: "格式要是 YYYY-MM-DD",
};

const AUDIENCES = ["大学生/应届生", "应届生", "实习生", "社会人士"];
const WORK_TYPES = ["全职", "实习"];
const EDUCATION_FLOORS = ["不限", "大专", "本科", "硕士", "博士"];
const MAJOR_RESTRICTIONS = [
  { value: "unlimited", label: "专业不限" },
  { value: "listed", label: "指定专业" },
  { value: "related", label: "相关专业" },
];

type FormValues = {
  companyId: string;
  title: string;
  batch?: string;
  audience: string;
  workType: string;
  cities: string[];
  headcount?: number | null;
  rolling?: boolean;
  openDate?: string;
  deadline?: string;
  educationFloor?: string;
  degreeRequirement?: string;
  majorRestriction?: string;
  majors?: string[];
  experienceRequirement?: string;
  languageRequirement?: string;
  certRequirement?: string;
  ageRequirement?: string;
  politicalRequirement?: string;
  householdRequirement?: string;
  skills?: string[];
  duties?: string;
  requirements?: string;
  sourceName?: string;
  sourceUrl?: string;
  applyUrl?: string;
};

/** 多行文本 → 数组：一行一条，空行丢掉。比让运营写 JSON 数组现实得多 */
function toLines(value?: string): string[] | null {
  const lines = (value ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  return lines.length ? lines : null;
}

/**
 * 新建或修改岗位。
 *
 * <p>门槛类留空就是"公告未注明"，界面与匹配都按这个语义走；想表达"不限"要显式选/填"不限"。
 * 薪资与福利不在这张表单里——平台不转述这两件事。
 */
export default function PositionFormDialog({
  open,
  editing,
  companies,
  busy,
  onClose,
  onSubmit,
}: {
  open: boolean;
  editing: PositionRow | null;
  companies: CompanyRow[];
  busy: boolean;
  onClose: () => void;
  onSubmit: (values: Partial<PositionRow>) => void;
}) {
  const [form] = Form.useForm<FormValues>();

  useEffect(() => {
    form.resetFields();
    if (editing) {
      form.setFieldsValue({
        companyId: editing.companyId,
        title: editing.title,
        batch: editing.batch ?? undefined,
        audience: editing.audience,
        workType: editing.workType,
        cities: editing.cities ?? [],
        headcount: editing.headcount,
        rolling: editing.rolling === 1,
        openDate: editing.openDate ?? undefined,
        deadline: editing.deadline ?? undefined,
        educationFloor: editing.educationFloor ?? undefined,
        degreeRequirement: editing.degreeRequirement ?? undefined,
        majorRestriction: editing.majorRestriction ?? undefined,
        majors: editing.majors ?? [],
        experienceRequirement: editing.experienceRequirement ?? undefined,
        languageRequirement: editing.languageRequirement ?? undefined,
        certRequirement: editing.certRequirement ?? undefined,
        ageRequirement: editing.ageRequirement ?? undefined,
        politicalRequirement: editing.politicalRequirement ?? undefined,
        householdRequirement: editing.householdRequirement ?? undefined,
        skills: editing.skills ?? [],
        duties: editing.duties?.join("\n"),
        requirements: editing.requirements?.join("\n"),
        sourceName: editing.sourceName ?? undefined,
        sourceUrl: editing.sourceUrl ?? undefined,
        applyUrl: editing.applyUrl ?? undefined,
      });
    }
  }, [editing, form]);

  const finish = (values: FormValues) =>
    onSubmit({
      id: editing?.id,
      companyId: values.companyId,
      title: values.title,
      batch: values.batch?.trim() || null,
      audience: values.audience,
      workType: values.workType,
      cities: values.cities,
      headcount: values.headcount ?? null,
      rolling: values.rolling ? 1 : 0,
      openDate: values.openDate?.trim() || null,
      deadline: values.deadline?.trim() || null,
      educationFloor: values.educationFloor || null,
      degreeRequirement: values.degreeRequirement || null,
      majorRestriction: values.majorRestriction || null,
      majors: values.majors?.length ? values.majors : null,
      experienceRequirement: values.experienceRequirement || null,
      languageRequirement: values.languageRequirement || null,
      certRequirement: values.certRequirement || null,
      ageRequirement: values.ageRequirement || null,
      politicalRequirement: values.politicalRequirement || null,
      householdRequirement: values.householdRequirement || null,
      skills: values.skills?.length ? values.skills : null,
      duties: toLines(values.duties),
      requirements: toLines(values.requirements),
      sourceName: values.sourceName || null,
      sourceUrl: values.sourceUrl || null,
      applyUrl: values.applyUrl || null,
    });

  return (
    <Modal
      open={open}
      title={editing ? `编辑岗位：${editing.title}` : "新建岗位"}
      okText="保存"
      cancelText="取消"
      confirmLoading={busy}
      width={760}
      destroyOnHidden
      onCancel={onClose}
      onOk={() => form.submit()}
    >
      <Form<FormValues>
        form={form}
        layout="vertical"
        requiredMark={false}
        className="grid gap-x-5 sm:grid-cols-2"
        initialValues={{ audience: "应届生", workType: "全职", rolling: false }}
        onFinish={finish}
      >
        <Form.Item
          name="companyId"
          label="所属主体"
          className="sm:col-span-2"
          rules={[{ required: true, message: "必须选择所属公司" }]}
          extra="行业、性质、规模跟着主体走，不在这里重复填"
        >
          <Select
            showSearch
            optionFilterProp="label"
            placeholder={companies.length ? "选择招录主体" : "还没有主体，先去「招录主体」新建"}
            options={companies.map((company) => ({
              value: company.id,
              label: `${company.name}（${company.fullName}）`,
            }))}
          />
        </Form.Item>

        <Form.Item name="title" label="职位名称" className="sm:col-span-2" rules={[{ required: true, message: "不能为空" }]}>
          <Input placeholder="如：供应链管培生" maxLength={128} />
        </Form.Item>
        <Form.Item name="batch" label="招聘批次" extra="留空 = 社会招聘，没有届这个概念">
          <Input placeholder="如：2027 届" maxLength={32} />
        </Form.Item>
        <Form.Item name="audience" label="面向对象" rules={[{ required: true, message: "不能为空" }]}>
          <Select options={AUDIENCES.map((value) => ({ value, label: value }))} />
        </Form.Item>
        <Form.Item name="workType" label="用工类型" rules={[{ required: true, message: "不能为空" }]}>
          <Select options={WORK_TYPES.map((value) => ({ value, label: value }))} />
        </Form.Item>
        <Form.Item
          name="cities"
          label="工作城市"
          rules={[{ required: true, message: "至少填一个工作城市" }]}
          extra="回车确认，可填多个"
        >
          <Select mode="tags" open={false} placeholder="如：深圳" />
        </Form.Item>

        <Form.Item name="headcount" label="招聘人数" extra="留空 = 公告未注明">
          <InputNumber min={1} className="w-full" />
        </Form.Item>
        <Form.Item name="rolling" label="滚动招聘（招满即止）" valuePropName="checked">
          <Switch />
        </Form.Item>
        <Form.Item name="openDate" label="网申开放" rules={[DATE_RULE]}>
          <Input placeholder="YYYY-MM-DD" maxLength={10} />
        </Form.Item>
        <Form.Item name="deadline" label="投递截止" rules={[DATE_RULE]} extra="关了滚动开关又留空 = 公告没写截止">
          <Input placeholder="YYYY-MM-DD" maxLength={10} />
        </Form.Item>

        <Form.Item name="educationFloor" label="学历下限" extra="留空 = 公告未注明；要表达不限请选「不限」">
          <Select allowClear options={EDUCATION_FLOORS.map((value) => ({ value, label: value }))} />
        </Form.Item>
        <Form.Item name="degreeRequirement" label="学位要求">
          <Input placeholder="如：学士" maxLength={64} />
        </Form.Item>
        <Form.Item name="majorRestriction" label="专业限定">
          <Select allowClear options={MAJOR_RESTRICTIONS} />
        </Form.Item>
        <Form.Item name="majors" label="专业清单" extra="回车确认；写明专业不限时留空">
          <Select mode="tags" open={false} placeholder="如：机械类" />
        </Form.Item>
        <Form.Item name="experienceRequirement" label="工作经验">
          <Input placeholder="如：3 年以上服务端开发经验" maxLength={128} />
        </Form.Item>
        <Form.Item name="languageRequirement" label="语言要求">
          <Input placeholder="如：CET-6 425 分以上" maxLength={128} />
        </Form.Item>
        <Form.Item name="certRequirement" label="资格证书">
          <Input placeholder="如：法律职业资格证书（A 证）" maxLength={128} />
        </Form.Item>
        <Form.Item name="ageRequirement" label="年龄限制">
          <Input placeholder="如：硕士研究生不超过 27 周岁" maxLength={64} />
        </Form.Item>
        <Form.Item name="politicalRequirement" label="政治面貌">
          <Input placeholder="如：中共党员" maxLength={64} />
        </Form.Item>
        <Form.Item name="householdRequirement" label="户籍 / 生源">
          <Input placeholder="如：广东省内生源优先" maxLength={128} />
        </Form.Item>

        <Form.Item name="skills" label="技能与方向" className="sm:col-span-2" extra="这是我们按职责与要求归纳的标签，不是公告原文">
          <Select mode="tags" open={false} placeholder="如：Java" />
        </Form.Item>
        <Form.Item name="duties" label="岗位职责" extra="一行一条">
          <Input.TextArea rows={4} />
        </Form.Item>
        <Form.Item name="requirements" label="任职要求" extra="一行一条">
          <Input.TextArea rows={4} />
        </Form.Item>

        <Form.Item name="sourceName" label="来源站点" className="sm:col-span-2">
          <Input placeholder="如：国聘网（国务院国资委央企招聘平台）" maxLength={128} />
        </Form.Item>
        <Form.Item name="sourceUrl" label="公告原文地址" extra="会员权益：非会员的前台出参不下发这一列">
          <Input maxLength={512} />
        </Form.Item>
        <Form.Item name="applyUrl" label="网申入口" extra="同上，会员权益">
          <Input maxLength={512} />
        </Form.Item>
      </Form>
    </Modal>
  );
}
