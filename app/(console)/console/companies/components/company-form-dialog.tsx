"use client";

import { Form, Input, Modal, Select } from "antd";
import { useEffect } from "react";
import { OWNERSHIPS, type CompanyRow } from "@/lib/types/console";
import { industryOptions, type DictNode } from "@/lib/types/dict";

type FormValues = {
  name: string;
  fullName: string;
  /** 存编码不存名称：字典改名时公司数据不用动 */
  industryCode: string;
  ownership: string;
  about?: string;
};

/**
 * 新建或修改招录主体。编辑态把当前行灌进表单，id 随表单一起回传——后端按 id 空不空判新建。
 *
 * <p>字段与 vh_company 一致：规模、注册资本不在表里，表单也不收，免得填了存不下。
 */
export default function CompanyFormDialog({
  open,
  editing,
  industries,
  busy,
  onClose,
  onSubmit,
}: {
  open: boolean;
  editing: CompanyRow | null;
  industries: DictNode[];
  busy: boolean;
  onClose: () => void;
  onSubmit: (values: Partial<CompanyRow>) => void;
}) {
  const [form] = Form.useForm<FormValues>();

  // 每次换编辑对象就重灌一遍；新建时清空，避免上一行的残留被当成新数据提交
  useEffect(() => {
    form.resetFields();
    if (editing) {
      form.setFieldsValue({
        name: editing.name,
        fullName: editing.fullName,
        industryCode: editing.industryCode,
        ownership: editing.ownership,
        about: editing.about ?? undefined,
      });
    }
  }, [editing, form]);

  return (
    <Modal
      open={open}
      title={editing ? `编辑主体：${editing.name}` : "新建招录主体"}
      okText="保存"
      cancelText="取消"
      confirmLoading={busy}
      destroyOnHidden
      onCancel={onClose}
      onOk={() => form.submit()}
    >
      <Form<FormValues>
        form={form}
        layout="vertical"
        requiredMark={false}
        onFinish={(values) =>
          onSubmit({
            id: editing?.id,
            name: values.name,
            fullName: values.fullName,
            industryCode: values.industryCode,
            ownership: values.ownership,
            about: values.about?.trim() || null,
          })
        }
      >
        <Form.Item name="name" label="简称" rules={[{ required: true, message: "不能为空" }]}>
          <Input placeholder="如：腾讯 Tencent" maxLength={128} />
        </Form.Item>
        <Form.Item
          name="fullName"
          label="工商全称"
          extra="判“是不是同一家”看这一列，在册之间唯一"
          rules={[{ required: true, message: "不能为空" }]}
        >
          <Input placeholder="如：深圳市腾讯计算机系统有限公司" maxLength={128} />
        </Form.Item>
        <Form.Item name="industryCode" label="行业" rules={[{ required: true, message: "不能为空" }]} extra="目录在「字典管理」维护">
          <Select
            showSearch
            optionFilterProp="label"
            placeholder={industries.length ? "选择行业" : "字典里还没有行业"}
            options={industryOptions(industries)}
          />
        </Form.Item>
        <Form.Item name="ownership" label="企业性质" rules={[{ required: true, message: "不能为空" }]}>
          <Select options={OWNERSHIPS.map((value) => ({ value, label: value }))} />
        </Form.Item>
        <Form.Item name="about" label="机构简介">
          <Input.TextArea rows={3} placeholder="详情页「关于公司」段落" />
        </Form.Item>
      </Form>
    </Modal>
  );
}
