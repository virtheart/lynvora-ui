"use client";

import { Form, Input, InputNumber, Modal, Select } from "antd";
import { useEffect } from "react";
import {
  BATCH_SEASONS,
  EDUCATION_FLOORS,
  type CompanyOption,
  type PositionRow,
} from "@/lib/types/console";

/** 日期按 YYYY-MM-DD 文本填：后端 DTO 收 LocalDate，这个格式 Jackson 直接认得，
 *  为两个日期框引入 dayjs 不划算（antd 6 没自带，装了就是多一条依赖面） */
const DATE_RULE = {
  pattern: /^\d{4}-\d{2}-\d{2}$/,
  message: "格式要是 YYYY-MM-DD",
};

type FormValues = {
  companyId: string;
  cityCode?: string;
  title: string;
  batchYear?: number | null;
  batchSeason?: string;
  educationFloor?: string;
  ageRequirement?: string;
  experienceRequirement?: string;
  requirements?: string;
  deadline?: string;
  sourceUrl?: string;
  applyUrl?: string;
};

/**
 * 新建或修改岗位。字段与 vh_position 一一对应。
 *
 * <p>门槛类留空就是「公告未注明」，界面与后端按同一口径理解；想表达"不限"要显式选「不限」。
 * 表里没有的维度（城市、人数、专业清单、薪资……）这里不收——填了也存不下，只会让人以为存住了。
 */
export default function PositionFormDialog({
  open,
  editing,
  companies,
  cities,
  busy,
  onClose,
  onSubmit,
}: {
  open: boolean;
  editing: PositionRow | null;
  companies: CompanyOption[];
  /** 城市下拉项，由页面按行政区划组好传进来 */
  cities: { value: string; label: string }[];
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
        cityCode: editing.cityCode ?? undefined,
        title: editing.title,
        batchYear: editing.batchYear,
        batchSeason: editing.batchSeason ?? undefined,
        educationFloor: editing.educationFloor ?? undefined,
        ageRequirement: editing.ageRequirement ?? undefined,
        experienceRequirement: editing.experienceRequirement ?? undefined,
        requirements: editing.requirements ?? undefined,
        deadline: editing.deadline ?? undefined,
        sourceUrl: editing.sourceUrl ?? undefined,
        applyUrl: editing.applyUrl ?? undefined,
      });
    }
  }, [editing, form]);

  const finish = (values: FormValues) =>
    onSubmit({
      id: editing?.id,
      companyId: values.companyId,
      cityCode: values.cityCode || null,
      title: values.title.trim(),
      batchYear: values.batchYear ?? null,
      batchSeason: values.batchSeason || null,
      educationFloor: values.educationFloor || null,
      ageRequirement: values.ageRequirement?.trim() || null,
      experienceRequirement: values.experienceRequirement?.trim() || null,
      requirements: values.requirements?.trim() || null,
      deadline: values.deadline?.trim() || null,
      sourceUrl: values.sourceUrl?.trim() || null,
      applyUrl: values.applyUrl?.trim() || null,
    });

  return (
    <Modal
      open={open}
      title={editing ? `编辑岗位：${editing.title}` : "新建岗位"}
      okText="保存"
      cancelText="取消"
      confirmLoading={busy}
      width={720}
      destroyOnHidden
      onCancel={onClose}
      onOk={() => form.submit()}
    >
      <Form<FormValues>
        form={form}
        layout="vertical"
        requiredMark={false}
        className="grid gap-x-5 sm:grid-cols-2"
        onFinish={finish}
      >
        <Form.Item
          name="companyId"
          label="所属主体"
          className="sm:col-span-2"
          rules={[{ required: true, message: "必须选择所属公司" }]}
          extra="行业、性质跟着主体走，不在这里重复填"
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

        <Form.Item
          name="title"
          label="职位名称"
          className="sm:col-span-2"
          rules={[{ required: true, message: "不能为空" }]}
        >
          <Input placeholder="如：供应链管培生" maxLength={128} />
        </Form.Item>

        <Form.Item name="cityCode" label="工作城市" extra="留空 = 公告未注明">
          <Select
            allowClear
            showSearch
            optionFilterProp="label"
            placeholder={cities.length ? "选择城市" : "还没有行政区划数据"}
            options={cities}
          />
        </Form.Item>

        <Form.Item name="batchYear" label="批次年份" extra="「2027 届」填 2027；社会招聘留空">
          <InputNumber min={2000} max={2100} className="w-full" placeholder="如 2027" />
        </Form.Item>
        <Form.Item name="batchSeason" label="招聘季" extra="留空按社会招聘理解">
          <Select allowClear options={BATCH_SEASONS.map((value) => ({ value, label: value }))} />
        </Form.Item>

        <Form.Item name="educationFloor" label="学历下限" extra="留空 = 公告未注明；要表达不限请选「不限」">
          <Select allowClear options={EDUCATION_FLOORS.map((value) => ({ value, label: value }))} />
        </Form.Item>
        <Form.Item name="ageRequirement" label="年龄限制">
          <Input placeholder="如：硕士研究生不超过 27 周岁" maxLength={64} />
        </Form.Item>

        <Form.Item name="experienceRequirement" label="工作经验" className="sm:col-span-2">
          <Input placeholder="如：3 年以上服务端开发经验" maxLength={128} />
        </Form.Item>

        <Form.Item
          name="requirements"
          label="岗位要求"
          className="sm:col-span-2"
          extra="照公告原文贴，一行一条"
        >
          <Input.TextArea rows={6} />
        </Form.Item>

        <Form.Item name="deadline" label="投递截止" rules={[DATE_RULE]} extra="留空 = 公告没写截止">
          <Input placeholder="YYYY-MM-DD" maxLength={10} />
        </Form.Item>

        <Form.Item name="sourceUrl" label="公告原文地址" extra="会员权益字段，前台按会员门控下发">
          <Input placeholder="https://" maxLength={512} />
        </Form.Item>
        <Form.Item name="applyUrl" label="网申入口地址" extra="会员权益字段，前台按会员门控下发">
          <Input placeholder="https://" maxLength={512} />
        </Form.Item>
      </Form>
    </Modal>
  );
}
