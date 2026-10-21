"use client";

import { useState } from "react";
import { Button, Input, Tooltip } from "antd";
import { ArrowLeft, History, LayoutTemplate, Printer, Save, Sparkles } from "lucide-react";
import type { SaveStatus } from "../hooks/use-resume-editor";

const STATUS_TEXT: Record<SaveStatus, string> = {
  saved: "已保存",
  dirty: "有未保存修改",
  saving: "保存中…",
  error: "保存失败",
  conflict: "已在其他页面修改",
  readonly: "只读",
};

const STATUS_TONE: Record<SaveStatus, string> = {
  saved: "text-zinc-500",
  dirty: "text-amber-300",
  saving: "text-zinc-400",
  error: "text-rose-300",
  conflict: "text-rose-300",
  readonly: "text-amber-300",
};

/** 编辑器顶栏：标题就地改名，保存状态始终可见；主要操作不藏进菜单。 */
export default function EditorHeader({
  title,
  status,
  disabled,
  canSaveVersion,
  onBack,
  onRename,
  onSaveVersion,
  onTemplates,
  onVersions,
  onPreview,
  onAi,
}: {
  title: string;
  status: SaveStatus;
  disabled: boolean;
  canSaveVersion: boolean;
  onBack: () => void;
  onRename: (title: string) => Promise<void>;
  onSaveVersion: () => void;
  onTemplates: () => void;
  onVersions: () => void;
  onPreview: () => void;
  onAi: () => void;
}) {
  const [value, setValue] = useState(title);
  const [renaming, setRenaming] = useState(false);

  const commit = async () => {
    const next = value.trim() || "我的简历";
    setValue(next);
    if (next === title) return;
    setRenaming(true);
    try {
      await onRename(next);
    } catch {
      // 失败时回到服务端标题；错误由页面顶部横幅统一提示
      setValue(title);
    } finally {
      setRenaming(false);
    }
  };

  return (
    <header className="sticky top-0 z-20 -mx-4 -mt-4 border-b border-white/[0.07] bg-zinc-950/80 px-4 py-3 backdrop-blur-xl lg:-mx-6 lg:-mt-6 lg:px-6">
      <div className="flex flex-wrap items-center gap-2">
        <Button type="text" aria-label="返回我的简历" icon={<ArrowLeft size={16} />} onClick={onBack} />

        <div className="flex min-w-0 flex-1 items-center gap-2">
          <Input
            value={value}
            disabled={disabled || renaming}
            maxLength={80}
            onChange={(event) => setValue(event.target.value)}
            onBlur={() => void commit()}
            onPressEnter={(event) => event.currentTarget.blur()}
            variant="borderless"
            className="!max-w-sm !px-1 !text-sm !font-medium !text-white"
            aria-label="简历标题"
          />
          <span className={`shrink-0 text-[10.5px] ${STATUS_TONE[status]}`}>
            {STATUS_TEXT[status]}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <Tooltip title="带到 AI 会话里继续改">
            <Button
              size="small"
              icon={<Sparkles size={14} />}
              onClick={onAi}
            >
              <span className="hidden sm:inline">AI 修改</span>
            </Button>
          </Tooltip>
          <Tooltip title="选择模板">
            <Button
              size="small"
              icon={<LayoutTemplate size={14} />}
              disabled={disabled}
              onClick={onTemplates}
            >
              <span className="hidden sm:inline">模板</span>
            </Button>
          </Tooltip>
          <Tooltip title="版本历史">
            <Button
              size="small"
              icon={<History size={14} />}
              onClick={onVersions}
            >
              <span className="hidden sm:inline">版本</span>
            </Button>
          </Tooltip>
          <Button
            size="small"
            icon={<Save size={14} />}
            disabled={disabled || !canSaveVersion}
            onClick={onSaveVersion}
          >
            保存版本
          </Button>
          <Button
            size="small"
            type="primary"
            icon={<Printer size={14} />}
            onClick={onPreview}
          >
            预览 / 打印
          </Button>
        </div>
      </div>
    </header>
  );
}
