"use client";

import { XCard, type ActionPayload } from "@ant-design/x-card";
import * as Sentry from "@sentry/nextjs";
import { useMemo } from "react";
import "./catalog";
import { CATALOG_COMPONENTS } from "./components";
import type { A2UICommand } from "./protocol";

/**
 * 会话卡片渲染入口：官方 XCard.Box 负责命令队列与目录加载，
 * 每个仍存活的 surface 渲染一张 XCard.Card。
 *
 * <p>Box 只处理 createSurface/deleteSurface 维护目录映射，不会替调用方
 * 画卡片；surface 列表必须由调用方按命令队列推出来。
 */

type BoxProps = {
  commands?: A2UICommand[];
  onAction?: (payload: ActionPayload) => void;
};

function activeSurfaceIds(commands: A2UICommand[]): string[] {
  const ids: string[] = [];
  for (const command of commands) {
    if ("createSurface" in command) {
      const { surfaceId } = command.createSurface;
      if (!ids.includes(surfaceId)) ids.push(surfaceId);
    } else if ("deleteSurface" in command) {
      const index = ids.indexOf(command.deleteSurface.surfaceId);
      if (index >= 0) ids.splice(index, 1);
    }
  }
  return ids;
}

export default function A2uiBox({ commands = [], onAction }: BoxProps) {
  const surfaceIds = useMemo(() => activeSurfaceIds(commands), [commands]);
  return (
    // 一张脏卡片不能把整段对话炸掉：边界收在上报点，同时保留继续对话的能力
    <Sentry.ErrorBoundary
      beforeCapture={(scope) => {
        scope.setTag("a2ui.surface_count", String(surfaceIds.length));
      }}
      fallback={({ resetError }) => (
        <div className="a2ui-surface my-2 rounded-xl border border-rose-400/20 bg-rose-500/5 px-3 py-2 text-xs text-rose-200">
          卡片渲染失败，已自动上报。
          <button
            type="button"
            onClick={resetError}
            className="ml-2 underline underline-offset-2 transition-colors hover:text-white"
          >
            重试
          </button>
        </div>
      )}
    >
      <XCard.Box commands={commands} components={CATALOG_COMPONENTS} onAction={onAction}>
        {surfaceIds.map((surfaceId) => (
          <div key={surfaceId} className="a2ui-surface">
            <XCard.Card id={surfaceId} />
          </div>
        ))}
      </XCard.Box>
    </Sentry.ErrorBoundary>
  );
}
