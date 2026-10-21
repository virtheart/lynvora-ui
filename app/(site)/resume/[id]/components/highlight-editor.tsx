"use client";

import { Button, Input } from "antd";
import { Plus } from "lucide-react";
import EntryActions from "./entry-actions";

/** 经历要点：每条一个 bullet，可排序、可删除；空字符串在保存时会被丢弃。 */
export default function HighlightEditor({
  items,
  disabled,
  onChange,
  max = 6,
}: {
  items: string[];
  disabled: boolean;
  onChange: (items: string[]) => void;
  max?: number;
}) {
  const update = (index: number, value: string) => {
    onChange(items.map((item, current) => (current === index ? value : item)));
  };

  const move = (index: number, direction: -1 | 1) => {
    const next = [...items];
    const target = index + direction;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };

  return (
    <div className="flex flex-col gap-2">
      <span className="text-[11px] text-zinc-400">要点</span>
      {items.length === 0 && (
        <p className="text-[10.5px] text-zinc-600">用一句话写清动作与结果，例如“把转化率从 12% 提升到 18%”。</p>
      )}
      {items.map((item, index) => (
        <div key={index} className="flex items-start gap-1">
          <span aria-hidden className="mt-2 text-zinc-600">•</span>
          <Input.TextArea
            value={item}
            disabled={disabled}
            onChange={(event) => update(index, event.target.value)}
            autoSize={{ minRows: 1, maxRows: 4 }}
            maxLength={200}
            placeholder="负责什么，做到什么结果"
            className="min-w-0 flex-1"
          />
          <EntryActions
            index={index}
            total={items.length}
            disabled={disabled}
            label="要点"
            onMove={(direction) => move(index, direction)}
            onRemove={() => onChange(items.filter((_, current) => current !== index))}
          />
        </div>
      ))}
      {items.length < max && (
        <Button
          size="small"
          type="dashed"
          icon={<Plus size={12} />}
          disabled={disabled}
          onClick={() => onChange([...items, ""])}
          className="self-start"
        >
          添加要点
        </Button>
      )}
    </div>
  );
}
