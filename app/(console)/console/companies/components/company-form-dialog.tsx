"use client";

import { Form, Input, InputNumber, Modal, Select } from "antd";
import { useEffect } from "react";
import type { CompanyRow } from "@/lib/types/console";

/** 企业性质候选。库里这列没锁 CHECK（新增一档不该改表），所以取值清单归界面维护 */
const OWNERSHIPS = ["国企", "央企", "外资", "合资", "民营", "事业单位", "其他"];

/** 规模区间候选，与工商/公开口径对齐的粗档 */
const SCALES = ["1 千人以下", "1 千 - 5 千人", "5 千 - 1 万人", "1 万 - 5 万人", "10 万人以上"];

type FormValues = {
  name: string;
  fullName: string;
  industry: string;
  ownership: string;
  scale?: string;
  registeredCapital?: number | null;
  about?: string;
};

/**
 * 新建或修改招录主体。编辑态把当前行灌进表单，id 随表单一起回传——后端按 id 空不空判新建。
 *
 * 注册资本直接按万元填并写明单位：这一列入库就是万元，让运营换算成元再填只会多出算错的机会。
 */
export default function CompanyFormDialog({
  open,
  editing,
  busy,
  onClose,
  onSubmit,
}: {
  open: boolean;
  editing: CompanyRow | null;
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
        industry: editing.industry,
        ownership: editing.ownership,
        scale: editing.scale ?? undefined,
        registeredCapital: editing.registeredCapital,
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
        onFinish={(values) => onSubmit({ ...values, id: editing?.id })}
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
        <Form.Item name="industry" label="行业" rules={[{ required: true, message: "不能为空" }]}>
          <Input placeholder="如：互联网" maxLength={64} />
        </Form.Item>
        <Form.Item name="ownership" label="企业性质" rules={[{ required: true, message: "不能为空" }]}>
          <Select options={OWNERSHIPS.map((value) => ({ value, label: value }))} />
        </Form.Item>
        <Form.Item name="scale" label="公司规模" extra="留空表示未采集">
          <Select allowClear options={SCALES.map((value) => ({ value, label: value }))} />
        </Form.Item>
        <Form.Item name="registeredCapital" label="注册资本（万元）" extra="留空表示未公示">
          <InputNumber min={0} step={1000} className="w-full" placeholder="如 65000 表示 6.5 亿" />
        </Form.Item>
        <Form.Item name="about" label="机构简介">
          <Input.TextArea rows={3} placeholder="详情页「关于公司」段落" />
        </Form.Item>
      </Form>
    </Modal>
  );
}
