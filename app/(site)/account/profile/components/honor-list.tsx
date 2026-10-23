"use client";

import { MinusCircleOutlined, PlusOutlined } from "@ant-design/icons";
import { Button, Form, Input } from "antd";

/** 荣誉奖项 / 证书的列表编辑器：同构字段，只有标题与占位文案不同 */
export default function HonorList({
  name,
  title,
  hint,
  itemLabel,
  namePlaceholder,
  detailPlaceholder,
}: {
  name: "awards" | "certificates";
  title: string;
  hint: string;
  itemLabel: string;
  namePlaceholder: string;
  detailPlaceholder: string;
}) {
  return (
    <>
      <div className="mb-3 mt-6">
        <div className="text-sm font-medium text-zinc-100">{title}</div>
        <div className="mt-0.5 text-[11.5px] text-zinc-500">{hint}</div>
      </div>
      <Form.List name={name}>
        {(fields, { add, remove }) => (
          <>
            {fields.map((field, index) => (
              <div key={field.key} className="mb-3 rounded-lg hairline-faint p-3">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs text-zinc-500">{itemLabel} {index + 1}</span>
                  {fields.length > 1 && (
                    <MinusCircleOutlined
                      className="text-zinc-500 hover:text-rose-300"
                      onClick={() => remove(field.name)}
                    />
                  )}
                </div>
                <div className="grid grid-cols-1 gap-x-4 @lg:grid-cols-2">
                  <Form.Item label="名称" name={[field.name, "name"]}>
                    <Input placeholder={namePlaceholder} />
                  </Form.Item>
                  <Form.Item label="获得时间" name={[field.name, "date"]}>
                    <Input placeholder="2026-06 / 2026" />
                  </Form.Item>
                </div>
                <Form.Item label="说明" name={[field.name, "detail"]} className="mb-0">
                  <Input.TextArea rows={2} placeholder={detailPlaceholder} />
                </Form.Item>
              </div>
            ))}
            <Button type="dashed" block icon={<PlusOutlined />} onClick={() => add()}>
              添加{itemLabel}
            </Button>
          </>
        )}
      </Form.List>
    </>
  );
}
