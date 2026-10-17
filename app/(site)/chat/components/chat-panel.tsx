"use client";

import {
  ApiOutlined,
  BulbOutlined,
  CodeOutlined,
  EditOutlined,
  OpenAIOutlined,
  PaperClipOutlined,
  QuestionCircleOutlined,
  RobotOutlined,
  SearchOutlined,
  ThunderboltOutlined,
} from "@ant-design/icons";
import { Sender, type SenderProps } from "@ant-design/x";
import {
  Button,
  Divider,
  Dropdown,
  Flex,
  type GetRef,
  MenuProps,
  Popover,
} from "antd";
import { useCallback, useEffect, useRef, useState } from "react";
import AntdDark from "@/components/antd-dark";

const Switch = Sender.Switch;

const ICON_STYLE = { fontSize: 16 };
const SWITCH_TEXT_STYLE = {
  display: "inline-flex",
  width: 28,
  justifyContent: "center",
  alignItems: "center",
};

const AGENTS: Record<
  string,
  {
    icon: React.ReactNode;
    label: string;
    skill: SenderProps["skill"];
    slotConfig: SenderProps["slotConfig"];
  }
> = {
  deep_search: {
    icon: <SearchOutlined />,
    label: "深度搜索",
    skill: { value: "deepSearch", title: "深度搜索", closable: true },
    slotConfig: [
      { type: "text", value: "请帮我搜索关于" },
      {
        type: "select",
        key: "search_type",
        props: {
          options: ["AI", "技术", "娱乐"],
          placeholder: "请选择一个类别",
        },
      },
      { type: "text", value: "的新闻。" },
    ],
  },
  ai_code: {
    icon: <CodeOutlined />,
    label: "写代码",
    skill: { value: "aiCode", title: "代码助手", closable: true },
    slotConfig: [
      { type: "text", value: "请使用" },
      {
        type: "select",
        key: "code_lang",
        props: {
          options: ["JS", "C++", "Java"],
          placeholder: "请选择一个编程语言",
        },
      },
      { type: "text", value: "写一个小游戏。" },
    ],
  },
  ai_writing: {
    icon: <EditOutlined />,
    label: "帮我写作",
    skill: { value: "writing", title: "写作助手", closable: true },
    slotConfig: [
      { type: "text", value: "请帮我写一篇关于" },
      {
        type: "select",
        key: "writing_type",
        props: { options: ["校园", "旅行", "阅读"], placeholder: "请输入主题" },
      },
      { type: "text", value: "的文章。要求是" },
      {
        type: "content",
        key: "writing_num",
        props: { defaultValue: "800", placeholder: "[请输入字数]" },
      },
      { type: "text", value: "字。" },
    ],
  },
};

// 模型清单为 UI 占位，后端就绪后替换为真实可路由的模型 ID
// 名称截至 2026-10 的现役版本：DeepSeek V4 系列、MiMo-V2.6 系列（V2.5 已宣布 10-21 下线）
const MODELS: Record<string, { label: string; hint: string }> = {
  auto: { label: "自动", hint: "按任务自动选择" },
  "deepseek-v4-pro": { label: "DeepSeek V4 Pro", hint: "旗舰 · Agent" },
  "deepseek-v4-flash": { label: "DeepSeek V4 Flash", hint: "高性价比" },
  "mimo-v2.6-pro": { label: "MiMo V2.6 Pro", hint: "全模态 · 开源第一" },
  "mimo-v2.6-flash": { label: "MiMo V2.6 Flash", hint: "低延迟" },
  "kimi-k3": { label: "Kimi K3", hint: "长上下文" },
};

const EFFORTS = ["低", "中", "高", "超高"];
const EFFORT_EDGE = 11;
const SPARK_COLOR = "#b39dff";

type ChatStatus =
  | "idle"
  | "sending"
  | "thinking"
  | "streaming"
  | "completed"
  | "error";

const ACTIVE_STATUSES: ChatStatus[] = ["sending", "thinking", "streaming"];

interface ChatMessage {
  id: number;
  role: "user";
  text: string;
}

export default function ChatPanel() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [status, setStatus] = useState<ChatStatus>("idle");
  const [agentKey, setAgentKey] = useState("ai_writing");
  const [webSearch, setWebSearch] = useState(true);
  const [modelKey, setModelKey] = useState("auto");
  const [effort, setEffort] = useState<string>("中");
  const [effortOpen, setEffortOpen] = useState(false);
  const senderRef = useRef<GetRef<typeof Sender>>(null);
  const nextId = useRef(1);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());

  useEffect(() => {
    const pending = timers.current;
    return () => {
      pending.forEach(clearTimeout);
    };
  }, []);

  // 触发即出队，不然长会话里已完成的句柄会一直堆在数组里
  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = setTimeout(() => {
      timers.current.delete(id);
      fn();
    }, ms);
    timers.current.add(id);
  }, []);

  const finishTurn = useCallback(() => {
    // 真实 AI 请求接入点：modelKey / effort / deepSearch 随请求下发；
    // 请求 resolve / SSE 结束 / 取消 / 超时后收敛回空闲
    setStatus("completed");
    schedule(() => setStatus("idle"), 800);
  }, [schedule]);

  const agent = AGENTS[agentKey];
  const loading = ACTIVE_STATUSES.includes(status);
  const isEmpty = messages.length === 0;
  const maxed = effort === EFFORTS[EFFORTS.length - 1];
  const sparkRef = useRef<HTMLCanvasElement | null>(null);
  const typing = useRef({ energy: 0, strokes: 0 });

  const effortIndex = EFFORTS.indexOf(effort);
  const stepAt = (i: number) =>
    `calc(${EFFORT_EDGE}px + (100% - ${EFFORT_EDGE * 2}px) * ${i / (EFFORTS.length - 1)})`;
  const fillAt = (i: number) =>
    i === EFFORTS.length - 1 ? "100%" : `calc(${stepAt(i)} + 7px)`;
  const setEffortIdx = (i: number) => {
    setEffort(EFFORTS[Math.max(0, Math.min(EFFORTS.length - 1, i))]);
  };
  const effortFromPointer = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const k =
      (e.clientX - rect.left - EFFORT_EDGE) /
      Math.max(1, rect.width - EFFORT_EDGE * 2);
    setEffortIdx(Math.round(k * (EFFORTS.length - 1)));
  };
  const onEffortKey = (e: React.KeyboardEvent) => {
    const step =
      e.key === "ArrowRight" || e.key === "ArrowUp"
        ? 1
        : e.key === "ArrowLeft" || e.key === "ArrowDown"
          ? -1
          : 0;
    if (step) {
      e.preventDefault();
      setEffortIdx(effortIndex + step);
    } else if (e.key === "Home") {
      e.preventDefault();
      setEffortIdx(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setEffortIdx(EFFORTS.length - 1);
    } else if (e.key === "Escape") {
      setEffortOpen(false);
    }
  };

  useEffect(() => {
    const canvas = sparkRef.current;
    if (!maxed || !canvas) return undefined;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return undefined;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;
    const sparkColor =
      getComputedStyle(document.documentElement)
        .getPropertyValue("--chat-spark")
        .trim() || "#b39dff";
    typing.current.strokes = 0;
    let raf = 0;
    let last = performance.now();
    let w = 0;
    let h = 0;
    let due = 0;
    let speed = 1;
    let pulse = 0;
    const parts: {
      x: number;
      y: number;
      r: number;
      vy: number;
      sway: number;
      phase: number;
      life: number;
      span: number;
    }[] = [];
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = rect.width;
      h = rect.height;
      // 防御：canvas 被自身固有尺寸反撑时（inset:0 不约束固有尺寸）跳过，杜绝正反馈循环
      if (w > 10000 || h > 10000) return;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const spawn = (burst: boolean) => {
      parts.push({
        x: Math.random() * w,
        y: burst ? h * (0.2 + Math.random() * 0.8) : h + 3,
        r: 0.9 + Math.random() * 1.1,
        vy: -(7 + Math.random() * 9),
        sway: (Math.random() - 0.5) * 10,
        phase: Math.random() * Math.PI * 2,
        life: burst ? Math.random() * 1.2 : 0,
        span: 2.4 + Math.random() * 2.4,
      });
    };
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const typed = typing.current;
      typed.energy *= Math.exp(-dt / 0.8);
      pulse *= Math.exp(-dt / 0.16);
      if (typed.strokes > 0) {
        typed.strokes = 0;
        pulse = 1;
      }
      const energy = typed.energy;
      speed += (1 + energy * 6 - speed) * (1 - Math.exp(-dt / 0.15));
      due += dt;
      while (due > 0.14) {
        due -= 0.14;
        if (parts.length < 30) spawn(false);
      }
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = sparkColor;
      ctx.shadowColor = sparkColor;
      ctx.shadowBlur = 6 + energy * 10 + pulse * 6;
      for (let i = parts.length - 1; i >= 0; i -= 1) {
        const p = parts[i];
        p.life += dt;
        if (p.life > p.span) {
          parts.splice(i, 1);
          continue;
        }
        const k = p.life / p.span;
        const twinkle = 0.7 + 0.3 * Math.sin((now / 160) * (1 + energy) + p.phase);
        p.y += p.vy * dt * speed;
        if (p.y < -4) {
          p.y = h + 3;
          p.x = Math.random() * w;
        }
        const edge = Math.min(
          1,
          Math.max(0, p.y / 14),
          Math.max(0, (h - p.y) / 14),
        );
        ctx.globalAlpha =
          Math.min(1, Math.sin(k * Math.PI) * (0.9 + energy * 0.25) * twinkle) *
          edge;
        ctx.beginPath();
        ctx.arc(
          p.x + Math.sin((now / 900) * (1 + energy * 0.8) + p.phase) * p.sway,
          p.y,
          p.r * twinkle * (1 + energy * 0.35),
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
      raf = requestAnimationFrame(tick);
    };
    resize();
    for (let i = 0; i < 26; i += 1) spawn(true);
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      ctx.clearRect(0, 0, w, h);
    };
  }, [maxed]);

  const agentItems: MenuProps["items"] = Object.keys(AGENTS).map((key) => ({
    key,
    icon: AGENTS[key].icon,
    label: AGENTS[key].label,
  }));

  const modelItems: MenuProps["items"] = Object.keys(MODELS).map((key) => ({
    key,
    icon: <RobotOutlined />,
    label: (
      <Flex gap={8} align="center">
        {MODELS[key].label}
        <span className="text-xs text-zinc-400">{MODELS[key].hint}</span>
      </Flex>
    ),
  }));

  const agentItemClick: MenuProps["onClick"] = (info) => {
    setAgentKey(info.key);
  };

  const modelItemClick: MenuProps["onClick"] = (info) => {
    setModelKey(info.key);
  };

  const handleSubmit = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || ACTIVE_STATUSES.includes(status)) return;
      setMessages((prev) => [
        ...prev,
        { id: nextId.current++, role: "user", text: trimmed },
      ]);
      senderRef.current?.clear?.();
      setStatus("sending");
      schedule(finishTurn, 1200);
    },
    [status, finishTurn, schedule],
  );

  const handleCancel = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current.clear();
    finishTurn();
  }, [finishTurn]);

  const sender = (
    <div className="prompt-field relative" data-max={maxed ? "" : undefined}>
      {maxed ? (
        <canvas
          ref={sparkRef}
          aria-hidden
          className="pointer-events-none absolute inset-0 z-20 h-full w-full"
        />
      ) : null}
      <Sender
        ref={senderRef}
        skill={agent.skill}
        slotConfig={agent.slotConfig}
        placeholder="按 Enter 发送消息"
        loading={loading}
        autoSize={{ minRows: 3, maxRows: 6 }}
        suffix={false}
        onChange={() => {
          typing.current.energy = Math.min(1.6, typing.current.energy + 0.22);
          typing.current.strokes = Math.min(4, typing.current.strokes + 1);
        }}
        onSubmit={handleSubmit}
        onCancel={handleCancel}
      footer={(actionNode) => (
        <Flex justify="space-between" align="center">
          <Flex gap="small" align="center">
            <Button style={ICON_STYLE} type="text" icon={<PaperClipOutlined />} />
            <Switch
              value={webSearch}
              icon={<OpenAIOutlined />}
              checkedChildren={
                <div>
                  联网搜索:<span style={SWITCH_TEXT_STYLE}>开启</span>
                </div>
              }
              unCheckedChildren={
                <div>
                  联网搜索:<span style={SWITCH_TEXT_STYLE}>关闭</span>
                </div>
              }
              onChange={(checked: boolean) => setWebSearch(checked)}
            />
            <Dropdown
              menu={{
                selectedKeys: [agentKey],
                onClick: agentItemClick,
                items: agentItems,
              }}
            >
              <Switch value={false} icon={<ThunderboltOutlined />}>
                功能应用
              </Switch>
            </Dropdown>
            <Dropdown
              menu={{
                selectedKeys: [modelKey],
                onClick: modelItemClick,
                items: modelItems,
              }}
            >
              <Switch value={false} icon={<RobotOutlined />}>
                {MODELS[modelKey].label}
              </Switch>
            </Dropdown>
          </Flex>
          <Flex gap="small" align="center">
            <Popover
              trigger="click"
              open={effortOpen}
              onOpenChange={setEffortOpen}
              arrow={false}
              content={
                <div className="effort-panel" data-max={maxed ? "" : undefined}>
                  <div className="effort-panel__head">
                    <span className="effort-panel__title">思考等级</span>
                    <span className="effort-panel__level">{effort}</span>
                    <span
                      className="effort-panel__help"
                      title="等级越高，回答前思考越久"
                    >
                      <QuestionCircleOutlined style={{ fontSize: 14 }} />
                    </span>
                  </div>
                  <div className="effort-panel__ends">
                    <span>更快</span>
                    <span>更聪明</span>
                  </div>
                  <div
                    className="effort-panel__track"
                    role="slider"
                    tabIndex={0}
                    aria-label="思考等级"
                    aria-valuemin={0}
                    aria-valuemax={EFFORTS.length - 1}
                    aria-valuenow={effortIndex}
                    aria-valuetext={effort}
                    style={
                      {
                        "--ep-x": stepAt(effortIndex),
                        "--ep-fill": fillAt(effortIndex),
                      } as React.CSSProperties
                    }
                    onPointerDown={(e) => {
                      if (e.button !== 0) return;
                      try {
                        e.currentTarget.setPointerCapture(e.pointerId);
                      } catch {
                        // pointer capture unsupported
                      }
                      e.currentTarget.focus({ preventScroll: true });
                      effortFromPointer(e);
                    }}
                    onPointerMove={(e) => {
                      if (e.buttons & 1) effortFromPointer(e);
                    }}
                    onKeyDown={onEffortKey}
                  >
                    <span className="effort-panel__fill" />
                    {EFFORTS.map((label, i) => (
                      <i
                        key={label}
                        className="effort-panel__dot"
                        style={{ left: stepAt(i) }}
                      />
                    ))}
                    <span className="effort-panel__thumb" />
                  </div>
                </div>
              }
            >
              <Switch value={false} icon={<BulbOutlined />}>
                <span
                  style={
                    effort === EFFORTS[EFFORTS.length - 1]
                      ? { color: SPARK_COLOR }
                      : undefined
                  }
                >
                  {effort}
                </span>
              </Switch>
            </Popover>
            <Button type="text" style={ICON_STYLE} icon={<ApiOutlined />} />
            <Divider orientation="vertical" />
            {actionNode}
          </Flex>
        </Flex>
      )}
      />
    </div>
  );

  return (
    <AntdDark>
      <div
        className={`flex h-full ${
          isEmpty ? "items-center justify-center p-6" : "flex-col"
        }`}
        data-status={status}
      >
        {!isEmpty && (
          <div className="flex-1 space-y-3 overflow-y-auto p-6">
            {messages.map((m) => (
              <div key={m.id} className="flex justify-end">
                <div className="max-w-[80%] rounded-2xl bg-zinc-800 px-4 py-2.5 text-sm break-words text-zinc-100">
                  {m.text}
                </div>
              </div>
            ))}
          </div>
        )}
        <div className={`w-full max-w-3xl ${isEmpty ? "" : "mx-auto p-4 pt-0"}`}>
          {sender}
        </div>
      </div>
    </AntdDark>
  );
}
