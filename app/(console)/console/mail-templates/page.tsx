"use client";

import { useCallback, useEffect, useState } from "react";
import { Button, Input, Modal } from "antd";
import Panel from "@/components/panel";
import StatusTag from "../../components/status-tag";
import {
  fetchMailTemplates,
  removeMailTemplate,
  sendTestMail,
  setMailTemplateStatus,
  upsertMailTemplate,
} from "@/lib/services/config";
import type { MailTemplate } from "@/lib/types/config";

const cell = "py-3 pr-4";
const quiet = "text-zinc-500";

type Editor = { id?: string };

/**
 * 邮件模板管理。
 *
 * <p>业务侧只传模板码与参数（例如 deadline_reminder + 岗位信息），
 * 主题和正文由运营在这里改，改完下一封就生效。
 *
 * <p>占位符写 {{key}}，变量清单只是给人看的提示，服务端遇到缺的变量渲染成空串。
 */
export default function ConsoleMailTemplatesPage() {
  const [rows, setRows] = useState<MailTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [editor, setEditor] = useState<Editor | null>(null);
  const [form, setForm] = useState({ code: "", name: "", subject: "", body: "", variables: "" });
  const [testing, setTesting] = useState<MailTemplate | null>(null);
  const [testTo, setTestTo] = useState("");

  const load = useCallback(async () => {
    try {
      setRows(await fetchMailTemplates());
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "读不到模板。");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // 异步入口：effect 体内直接调用会同步触发 setState，触发级联渲染。
    void (async () => {
      await load();
    })();
  }, [load]);

  const openCreate = () => {
    setForm({ code: "", name: "", subject: "", body: "", variables: "" });
    setEditor({});
  };

  const openEdit = (template: MailTemplate) => {
    setForm({
      code: template.code,
      name: template.name,
      subject: template.subject,
      body: template.body,
      variables: template.variables ?? "",
    });
    setEditor({ id: template.id });
  };

  const save = async () => {
    if (!form.code.trim() || !form.name.trim() || !form.subject.trim() || !form.body.trim()) {
      setError("模板码、名称、主题、正文都要填。");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await upsertMailTemplate({
        id: editor?.id,
        code: form.code.trim(),
        name: form.name.trim(),
        subject: form.subject.trim(),
        body: form.body,
        variables: form.variables.trim() || null,
      });
      setEditor(null);
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "保存失败。");
    } finally {
      setBusy(false);
    }
  };

  const toggle = async (template: MailTemplate) => {
    setBusy(true);
    try {
      await setMailTemplateStatus(template.id, template.status === 1 ? 0 : 1);
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "状态改不了。");
    } finally {
      setBusy(false);
    }
  };

  const remove = (template: MailTemplate) => {
    Modal.confirm({
      title: `删除模板：${template.name}`,
      content: `删除后业务代码调用 ${template.code} 会直接报「模板不存在」，请先确认没有地方在用它。`,
      okText: "删除",
      okButtonProps: { danger: true },
      cancelText: "取消",
      onOk: async () => {
        try {
          await removeMailTemplate(template.id);
          await load();
        } catch (cause) {
          setError(cause instanceof Error ? cause.message : "删除失败。");
        }
      },
    });
  };

  const sendTest = async () => {
    if (!testing) return;
    if (!testTo.trim()) {
      setError("收件地址不能为空。");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await sendTestMail(testTo.trim(), testing.code);
      setTesting(null);
      setTestTo("");
      Modal.success({
        title: "已提交给 SMTP",
        content: "投递结果以收件箱为准；失败时后端会返回具体原因。",
      });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "发送失败。");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex h-full flex-col gap-4 p-4 lg:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-white">邮件模板</h1>
          <p className="mt-1 text-xs text-zinc-500">
            业务只传模板码与参数，正文在这里维护。占位符写 {"{{变量}}"}，缺的变量渲染成空串。
          </p>
        </div>
        <Button type="primary" onClick={openCreate}>
          新建模板
        </Button>
      </div>

      {error && <p className="text-xs text-rose-300">{error}</p>}

      <Panel className="min-h-0 flex-1 overflow-auto p-5">
        <table className="w-full text-xs">
          <caption className="sr-only">邮件模板</caption>
          <thead>
            <tr className="text-left text-zinc-500">
              <th scope="col" className="w-40 pb-2 font-normal">模板码</th>
              <th scope="col" className="w-32 pb-2 font-normal">名称</th>
              <th scope="col" className="pb-2 font-normal">主题</th>
              <th scope="col" className="w-48 pb-2 font-normal">可用变量</th>
              <th scope="col" className="w-16 pb-2 font-normal">状态</th>
              <th scope="col" className="w-52 pb-2 font-normal">操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06]">
            {rows.map((template) => (
              <tr key={template.id} className="align-top">
                <td className={`${cell} font-mono text-zinc-300`}>{template.code}</td>
                <td className={`${cell} text-white`}>{template.name}</td>
                <td className={`${cell} max-w-[280px] truncate text-zinc-300`}>{template.subject}</td>
                <td className={`${cell} ${quiet}`}>{template.variables ?? "—"}</td>
                <td className={cell}>
                  <StatusTag status={template.status} />
                </td>
                <td className={`${cell} whitespace-nowrap`}>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setTesting(template);
                        setTestTo("");
                      }}
                      className="text-accent transition-opacity hover:opacity-80 disabled:opacity-40"
                    >
                      发送测试
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => openEdit(template)}
                      className="text-zinc-400 transition-colors hover:text-white disabled:opacity-40"
                    >
                      编辑
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => toggle(template)}
                      className="text-zinc-400 transition-colors hover:text-white disabled:opacity-40"
                    >
                      {template.status === 1 ? "停用" : "启用"}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => remove(template)}
                      className="text-zinc-500 transition-colors hover:text-rose-300 disabled:opacity-40"
                    >
                      删除
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={6} className="py-4 text-zinc-500">
                  {loading ? "读取中…" : "还没有模板"}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Panel>

      <Modal
        open={editor != null}
        title={editor?.id ? "编辑模板" : "新建模板"}
        okText="保存"
        cancelText="取消"
        width={720}
        confirmLoading={busy}
        destroyOnHidden
        onCancel={() => setEditor(null)}
        onOk={save}
      >
        <div className="flex flex-col gap-3 py-2">
          <div className="grid gap-3 md:grid-cols-2">
            <label className="flex flex-col gap-1 text-xs text-zinc-400">
              模板码
              <Input
                value={form.code}
                maxLength={64}
                placeholder="如 deadline_reminder"
                disabled={editor?.id != null}
                onChange={(event) => setForm((prev) => ({ ...prev, code: event.target.value }))}
              />
              <span className="text-[11px] text-zinc-600">业务代码按它调用，建好后不建议改</span>
            </label>
            <label className="flex flex-col gap-1 text-xs text-zinc-400">
              名称
              <Input
                value={form.name}
                maxLength={64}
                placeholder="如 投递截止提醒"
                onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))}
              />
            </label>
          </div>

          <label className="flex flex-col gap-1 text-xs text-zinc-400">
            主题
            <Input
              value={form.subject}
              maxLength={255}
              placeholder="可含 {{company}} 这类占位符"
              onChange={(event) => setForm((prev) => ({ ...prev, subject: event.target.value }))}
            />
          </label>

          <label className="flex flex-col gap-1 text-xs text-zinc-400">
            可用变量
            <Input
              value={form.variables}
              maxLength={255}
              placeholder="nickname,company,positionTitle（逗号分隔，仅供提示）"
              onChange={(event) => setForm((prev) => ({ ...prev, variables: event.target.value }))}
            />
          </label>

          <label className="flex flex-col gap-1 text-xs text-zinc-400">
            HTML 正文
            <Input.TextArea
              rows={12}
              value={form.body}
              className="font-mono text-[12px]"
              placeholder="<p>{{nickname}}，你关注的岗位快截止了。</p>"
              onChange={(event) => setForm((prev) => ({ ...prev, body: event.target.value }))}
            />
          </label>
        </div>
      </Modal>

      <Modal
        open={testing != null}
        title={`发送测试：${testing?.name ?? ""}`}
        okText="发送"
        cancelText="取消"
        confirmLoading={busy}
        destroyOnHidden
        onCancel={() => setTesting(null)}
        onOk={sendTest}
      >
        <div className="flex flex-col gap-2 py-2">
          <label className="flex flex-col gap-1 text-xs text-zinc-400">
            收件地址
            <Input
              value={testTo}
              placeholder="填一个你能收到的邮箱"
              onChange={(event) => setTestTo(event.target.value)}
              onPressEnter={sendTest}
            />
          </label>
          <p className="text-[11px] text-zinc-600">
            会用当前 SMTP 配置真实发送，失败原因直接显示在页面上。
          </p>
        </div>
      </Modal>
    </div>
  );
}
