import { Tag } from "antd";

/**
 * 账号与角色的启用状态。
 *
 * 三个表都要显示同一件事，所以判据只写这一处：`status` 的取值口径来自库（1 启用 0 禁用），
 * 哪天加第三种状态也只改这里，不用挨个表格补分支。
 */
export default function StatusTag({ status }: { status: number }) {
  const enabled = status === 1;

  return (
    <Tag color={enabled ? "success" : "warning"} variant="filled" className="!me-0">
      {enabled ? "启用" : "禁用"}
    </Tag>
  );
}
