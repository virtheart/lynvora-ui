"use client";

import { useEffect, useState } from "react";
import { Input, Modal } from "antd";

/**
 * 新建角色弹窗：只管收集三个字段，是否重名由后端判（409 那句会直接回显）。
 */
export default function RoleCreateDialog({
  open,
  busy,
  onClose,
  onCreate,
}: {
  open: boolean;
  busy: boolean;
  onClose: () => void;
  onCreate: (body: { code: string; name: string; remark?: string }) => void;
}) {
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [remark, setRemark] = useState("");

  // 每次打开都清空：上一次没提交的内容不该跟到下一次
  useEffect(() => {
    if (!open) return;
    void (async () => {
      setCode("");
      setName("");
      setRemark("");
    })();
  }, [open]);

  return (
    <Modal
      open={open}
      title="新建角色"
      okText="创建"
      cancelText="取消"
      confirmLoading={busy}
      onCancel={onClose}
      onOk={() => onCreate({ code: code.trim(), name: name.trim(), remark: remark.trim() || undefined })}
    >
      <div className="flex flex-col gap-3 py-2">
        <Input placeholder="标识，如 reviewer（小写字母开头）" value={code} onChange={(event) => setCode(event.target.value)} />
        <Input placeholder="名称，界面上展示" value={name} onChange={(event) => setName(event.target.value)} />
        <Input.TextArea
          rows={2}
          placeholder="备注，可留空"
          value={remark}
          onChange={(event) => setRemark(event.target.value)}
        />
      </div>
    </Modal>
  );
}
