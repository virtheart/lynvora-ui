"use client";

import { Button, Tooltip } from "antd";
import { ChevronDown, ChevronUp, Trash2 } from "lucide-react";

/** 列表条目的上移/下移/删除；章节顺序与条内顺序都靠它。 */
export default function EntryActions({
  index,
  total,
  disabled,
  onMove,
  onRemove,
  label,
}: {
  index: number;
  total: number;
  disabled: boolean;
  onMove: (direction: -1 | 1) => void;
  onRemove: () => void;
  label: string;
}) {
  return (
    <div className="flex shrink-0 items-center gap-0.5">
      <Tooltip title="上移">
        <Button
          size="small"
          type="text"
          aria-label={`上移${label}`}
          icon={<ChevronUp size={13} />}
          disabled={disabled || index === 0}
          onClick={() => onMove(-1)}
        />
      </Tooltip>
      <Tooltip title="下移">
        <Button
          size="small"
          type="text"
          aria-label={`下移${label}`}
          icon={<ChevronDown size={13} />}
          disabled={disabled || index === total - 1}
          onClick={() => onMove(1)}
        />
      </Tooltip>
      <Tooltip title="删除">
        <Button
          size="small"
          type="text"
          danger
          aria-label={`删除${label}`}
          icon={<Trash2 size={13} />}
          disabled={disabled}
          onClick={onRemove}
        />
      </Tooltip>
    </div>
  );
}
