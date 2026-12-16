"use client";

import {
  BulbOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  CloseOutlined,
  EditOutlined,
  HistoryOutlined,
  LinkOutlined,
  LoadingOutlined,
  OpenAIOutlined,
  ProfileOutlined,
  QuestionCircleOutlined,
  RobotOutlined,
  SearchOutlined,
} from "@ant-design/icons";
import {
  Bubble,
  CodeHighlighter,
  Conversations,
  Sender,
  Sources,
  Think,
  ThoughtChain,
  type BubbleItemType,
  type ConversationItemType,
  type ConversationsProps,
  type ThoughtChainItemType,
} from "@ant-design/x";
import XMarkdown, { type ComponentProps } from "@ant-design/x-markdown";
import * as Sentry from "@sentry/nextjs";
import {
  Button,
  Divider,
  Dropdown,
  Flex,
  type GetRef,
  MenuProps,
  Modal,
  Popover,
} from "antd";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import AntdDark from "@/components/antd-dark";
import A2uiBox from "@/lib/a2ui/box";
import { freezeConfirmSurfaces } from "@/lib/a2ui/history";
import { ApiError } from "@/lib/http";
import { captureOnce } from "@/lib/sentry-capture";
import {
  createConversation,
  deleteConversation,
  fetchAgentModels,
  fetchConversations,
  fetchMessages,
  resumeChat,
  streamChat,
  type AgentChatContext,
  type AgentConversation,
  type AgentModel,
  type AgentSource,
  type AgentStep,
  type TurnResult,
} from "@/lib/services/agent";
import { useAuthReady } from "@/lib/services/auth";
import type { A2UICommand, ActionPayload } from "@/lib/a2ui/protocol";

const Switch = Sender.Switch;

/** antd 菜单点击参数：会话条目的删除动作从这里拿 */
type MenuClickInfo = Parameters<NonNullable<MenuProps["onClick"]>>[0];

const SWITCH_TEXT_STYLE = {
  display: "inline-flex",
  width: 28,
  justifyContent: "center",
  alignItems: "center",
};

const EFFORTS = ["低", "中", "高", "超高"];
/** 界面用中文档位，请求带上游认识的枚举；映射只在后端换参数，前端不关心 low/high 的差别 */
const EFFORT_VALUES: Record<string, string> = {
  低: "low",
  中: "medium",
  高: "high",
  超高: "ultra",
};
const EFFORT_EDGE = 11;
const SPARK_COLOR = "#b39dff";

type ChatStatus = "idle" | "sending" | "streaming" | "completed" | "error";

const ACTIVE_STATUSES: ChatStatus[] = ["sending", "streaming"];

interface Bubble {
  key: string;
  role: "user" | "assistant";
  text: string;
  /** 操作回执（确认/取消后自动发出的系统式消息），渲染成居中弱化样式 */
  notice?: boolean;
  /** 思考链：模型吐正文之前先吐这段，折叠展示 */
  reasoning?: string;
  /** 检索步骤：理解问题 → 查岗位库 → 联网 → 组织回答 */
  steps?: AgentStep[];
  /** 引用来源 */
  sources?: AgentSource[];
  /** A2UI v0.9 命令序列（岗位推荐等富展示） */
  ui?: A2UICommand[];
  credits?: number | null;
  modelCode?: string | null;
  /** 本回合是否还在流式输出（决定光标与折叠状态） */
  streaming?: boolean;
  /** 用户点了停止：保留已生成内容，标注未计费 */
  stopped?: boolean;
}

/**
 * 代码高亮配色。CodeHighlighter 内置的是 oneLight（浅底深字），
 * 直接放进深色会话里对比度很低，这里用 highlightProps 覆盖成深色 token 配色。
 */
const DARK_CODE_THEME = {
  'code[class*="language-"]': { color: "#d4d4d8", background: "none" },
  'pre[class*="language-"]': {
    color: "#d4d4d8",
    background: "transparent",
    margin: 0,
    padding: "12px 14px",
    overflow: "auto",
  },
  comment: { color: "#6b7280" },
  prolog: { color: "#6b7280" },
  doctype: { color: "#6b7280" },
  cdata: { color: "#6b7280" },
  punctuation: { color: "#a1a1aa" },
  property: { color: "#93c5fd" },
  tag: { color: "#93c5fd" },
  boolean: { color: "#f0abfc" },
  number: { color: "#f0abfc" },
  constant: { color: "#f0abfc" },
  symbol: { color: "#f0abfc" },
  deleted: { color: "#fca5a5" },
  selector: { color: "#86efac" },
  "attr-name": { color: "#86efac" },
  string: { color: "#86efac" },
  char: { color: "#86efac" },
  builtin: { color: "#fcd34d" },
  inserted: { color: "#86efac" },
  operator: { color: "#a1a1aa" },
  entity: { color: "#fcd34d" },
  url: { color: "#93c5fd" },
  atrule: { color: "#c4b5fd" },
  "attr-value": { color: "#86efac" },
  keyword: { color: "#c4b5fd" },
  function: { color: "#7dd3fc" },
  "class-name": { color: "#fcd34d" },
  regex: { color: "#fca5a5" },
  important: { color: "#fca5a5", fontWeight: "bold" },
  variable: { color: "#e4e4e7" },
  bold: { fontWeight: "bold" },
  italic: { fontStyle: "italic" },
};

/** 代码块：交给 Ant Design X 的高亮组件，语言从 fence 的 info string 拿 */
function MarkdownCode({ children, block, lang }: ComponentProps) {
  const code = typeof children === "string" ? children : String(children ?? "");
  if (!block) {
    return (
      <code className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[12.5px] text-zinc-100">
        {code}
      </code>
    );
  }
  return (
    <CodeHighlighter
      lang={lang || "text"}
      className="my-2"
      highlightProps={{ style: DARK_CODE_THEME as never }}
    >
      {code.replace(/\n$/, "")}
    </CodeHighlighter>
  );
}

const STEP_ICON: Record<string, React.ReactNode> = {
  intent: <BulbOutlined />,
  jobs: <ProfileOutlined />,
  web: <SearchOutlined />,
  answer: <EditOutlined />,
};

function stepStatus(status: AgentStep["status"]): ThoughtChainItemType["status"] {
  if (status === "loading") return "loading";
  if (status === "error") return "error";
  return "success";
}

function stepIcon(step: AgentStep) {
  if (step.status === "loading") return <LoadingOutlined />;
  if (step.status === "error") return <CloseCircleOutlined />;
  return STEP_ICON[step.key] ?? <CheckCircleOutlined />;
}

/** 历史消息里的卡片是命令 JSON，解析失败就当没有，不让脏数据把整条消息搞挂 */
function parseCommands(raw: string | null | undefined): A2UICommand[] | undefined {
  if (!raw) return undefined;
  try {
    const parsed = JSON.parse(raw) as { commands?: A2UICommand[] };
    return Array.isArray(parsed?.commands) ? parsed.commands : undefined;
  } catch {
    return undefined;
  }
}

/** 历史消息里的检索步骤与来源是 JSON 数组，同样解析失败就当没有 */
function parseJsonArray<T>(raw: string | null | undefined): T[] | undefined {
  if (!raw) return undefined;
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as T[]) : undefined;
  } catch {
    return undefined;
  }
}

/** 页面上下文的一句话说明：只给用户看，不参与请求 */
function contextLabelOf(context: AgentChatContext): string {
  if (context.resumeId) return "简历上下文";
  if (context.positionId) return "岗位上下文";
  if (context.applicationId) return "投递上下文";
  if (context.templateId) return "模板上下文";
  return "页面上下文";
}

/** 从 URL 还原页面上下文；ID 保持字符串，雪花 ID 转数字会丢精度 */
function contextFromQuery(query: string): AgentChatContext | null {
  if (!query) return null;
  const params = new URLSearchParams(query);
  const context: AgentChatContext = {};
  const page = params.get("page");
  if (page) context.page = page;
  for (const key of ["resumeId", "templateId", "positionId", "applicationId"] as const) {
    const value = params.get(key);
    if (value && /^\d+$/.test(value)) context[key] = value;
  }
  const versionNo = params.get("versionNo");
  if (versionNo && /^\d+$/.test(versionNo)) context.versionNo = Number(versionNo);
  return Object.keys(context).length > 0 ? context : null;
}

function groupOf(value: string | null): string {
  if (!value) return "更早";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "更早";
  const today = new Date();
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const diff = startOfToday.getTime() - new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
  ).getTime();
  if (diff <= 0) return "今天";
  if (diff <= 86_400_000) return "昨天";
  if (diff <= 7 * 86_400_000) return "近七天";
  return "更早";
}

/**
 * AI 会话。视觉仍是原版（功能应用 / 联网搜索 / 思考等级 / 打字火花），
 * 能力全量接到真实链路：思考链走 Think、检索过程走 ThoughtChain、
 * 引用走 Sources、正文走 XMarkdown（含代码高亮），历史会话收在左上角弹窗。
 */
export default function ChatPanel() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryString = searchParams.toString();
  const { ready, auth } = useAuthReady();
  const [messages, setMessages] = useState<Bubble[]>([]);
  const [status, setStatus] = useState<ChatStatus>("idle");
  const [webSearch, setWebSearch] = useState(true);
  const [models, setModels] = useState<AgentModel[]>([]);
  const [modelKey, setModelKey] = useState<string | null>(null);
  const [effort, setEffort] = useState<string>("中");
  const [effortOpen, setEffortOpen] = useState(false);
  const [conversations, setConversations] = useState<AgentConversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [contextDismissed, setContextDismissed] = useState(false);
  const [error, setError] = useState("");
  const [lastBalance, setLastBalance] = useState<number | null>(null);
  const senderRef = useRef<GetRef<typeof Sender>>(null);
  const streamRef = useRef<AbortController | null>(null);
  const nextKey = useRef(1);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const loggedIn = auth != null;
  const loading = ACTIVE_STATUSES.includes(status);
  const isEmpty = messages.length === 0;
  const maxed = effort === EFFORTS[EFFORTS.length - 1];
  const sparkRef = useRef<HTMLCanvasElement | null>(null);
  const typing = useRef({ energy: 0, strokes: 0 });
  const autoPromptSent = useRef(false);
  const pageContext = useMemo(
    () => (contextDismissed ? null : contextFromQuery(queryString)),
    [contextDismissed, queryString],
  );

  useEffect(() => {
    const pending = timers.current;
    return () => {
      pending.forEach(clearTimeout);
    };
  }, []);

  const reloadConversations = useCallback(async () => {
    const list = await fetchConversations();
    setConversations(list);
    return list;
  }, []);

  // 登录后拉模型清单与历史会话；模型缺省选 priority 最高（后端已排序）
  useEffect(() => {
    if (!ready || !loggedIn) return;
    void (async () => {
      // 两个请求互不依赖，并行发出；任一失败都不影响另一个
      const [, list] = await Promise.all([
        reloadConversations().catch(() => {}),
        fetchAgentModels().catch(() => null),
      ]);
      if (list) {
        setModels(list);
        setModelKey((prev) => prev ?? list[0]?.id ?? null);
      }
    })();
  }, [ready, loggedIn, reloadConversations]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [messages]);

  // 触发即出队，不然长会话里已完成的句柄会一直堆在数组里
  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = setTimeout(() => {
      timers.current.delete(id);
      fn();
    }, ms);
    timers.current.add(id);
  }, []);

  const openConversation = useCallback(
    async (id: string) => {
      if (loading) return;
      setHistoryOpen(false);
      setError("");
      try {
        const rows = await fetchMessages(id);
        setMessages(
          rows.map((row) => {
            const ui = parseCommands(row.ui);
            return {
              key: row.id,
              role: row.role,
              text: row.content,
              reasoning: row.reasoning ?? undefined,
              // 挂起回合随服务端重启/超时早已失效，历史卡片只能看不能点
              ui: ui ? freezeConfirmSurfaces(ui) : undefined,
              steps: parseJsonArray<AgentStep>(row.steps),
              sources: parseJsonArray<AgentSource>(row.sources),
              credits: row.credits,
              modelCode: row.modelCode,
            };
          }),
        );
        setActiveId(id);
        // 余额是上一轮对话结算后才知道的：换会话就清掉，别让用户看着别的会话的数
        setLastBalance(null);
      } catch {
        setError("会话读取失败，请刷新重试");
      }
    },
    [loading],
  );

  const handleDeleteConversation = useCallback(
    async (id: string) => {
      try {
        await deleteConversation(id);
        await reloadConversations();
        if (activeId === id) {
          setActiveId(null);
          setMessages([]);
          setLastBalance(null);
        }
      } catch {
        setError("删除失败");
      }
    },
    [activeId, reloadConversations],
  );

  /** 所有流式回调都只改「最后一条 assistant」，不重排列表 */
  const patchLast = useCallback((patch: (last: Bubble) => Bubble) => {
    setMessages((prev) => {
      const index = prev.length - 1;
      if (index < 0 || prev[index].role !== "assistant") return prev;
      const next = [...prev];
      next[index] = patch(next[index]);
      return next;
    });
  }, []);

  const handleSubmit = useCallback(
    (text: string, options?: { notice?: boolean; skipRetrieval?: boolean }) => {
      const trimmed = text.trim();
      if (!trimmed || loading || !loggedIn) return;
      if (!options?.notice) {
        senderRef.current?.clear?.();
      }
      setError("");
      const assistantKey = `a-${nextKey.current++}`;
      setMessages((prev) => [
        ...prev,
        {
          key: `u-${nextKey.current++}`,
          role: "user",
          text: trimmed,
          notice: options?.notice === true,
        },
        { key: assistantKey, role: "assistant", text: "", streaming: true },
      ]);
      setStatus("streaming");

      const controller = new AbortController();
      streamRef.current = controller;
      void (async () => {
        try {
          const result: TurnResult = await streamChat({
            content: trimmed,
            conversationId: activeId,
            modelId: modelKey,
            webSearch,
            effort: EFFORT_VALUES[effort] ?? "medium",
            context: pageContext,
            signal: controller.signal,
            onDelta: (chunk) =>
              patchLast((last) => ({ ...last, text: last.text + chunk })),
            onReasoning: (chunk) =>
              patchLast((last) => ({
                ...last,
                reasoning: (last.reasoning ?? "") + chunk,
              })),
            onStep: (step) => {
              patchLast((last) => {
                const steps = [...(last.steps ?? [])];
                const index = steps.findIndex((item) => item.key === step.key);
                if (index >= 0) steps[index] = step;
                else steps.push(step);
                return { ...last, steps };
              });
            },
            onSources: (sources) =>
              patchLast((last) => ({ ...last, sources })),
            onUi: (payload) =>
              patchLast((last) => ({ ...last, ui: [...(last.ui ?? []), ...payload.commands] })),
          });
          patchLast((last) => ({
            ...last,
            key: result.messageId,
            credits: result.credits,
            modelCode: result.modelCode,
            streaming: false,
          }));
          setLastBalance(result.balance);
          if (!activeId) {
            setActiveId(result.conversationId);
            void reloadConversations();
          }
          setStatus("completed");
          schedule(() => setStatus("idle"), 800);
        } catch (cause) {
          // TypeError = fetch 层就失败了（后端没起、代理挡了、断网）：
          // 别把 "Failed to fetch" 原文怼给用户，也别和无信息的通用文案混在一起
          const message =
            cause instanceof TypeError
              ? "连不上服务端，请检查网络或后端服务是否启动"
              : cause instanceof Error
                ? cause.message
                : "发送失败，请稍后再试";
          if (!controller.signal.aborted) {
            // 失败在这里被吞成一句提示，不显式上报就只剩用户侧看到的结果
            captureOnce(cause, {
              tags: { "agent.stream": "chat", "agent.stage": "client" },
            });
            setError(message);
            setStatus("error");
            setMessages((prev) => {
              const next = [...prev];
              const last = next[next.length - 1];
              if (last && last.role === "assistant" && !last.text && !last.reasoning) {
                next.splice(next.length - 1, 1);
              } else if (last && last.role === "assistant") {
                next[next.length - 1] = { ...last, streaming: false };
              }
              return next;
            });
          } else {
            // 用户停止后可能已经发出下一轮：旧流的收尾不能把新流的状态改回 idle
            if (streamRef.current === controller) setStatus("idle");
            // 停止生成：后端已取消上游且不结算，本地保留已生成的部分并标注未计费；
            // 一个字都没出就删掉空气泡。按 assistantKey 定位——取消后立刻追问时，
            // 列表末尾可能已经是新回合的气泡，不能误伤。
            setMessages((prev) => {
              const index = prev.findIndex((message) => message.key === assistantKey);
              if (index < 0) return prev;
              const last = prev[index];
              if (!last.text && !last.reasoning && !last.steps?.length && !last.ui?.length) {
                return prev.filter((_, current) => current !== index);
              }
              const next = [...prev];
              next[index] = { ...last, streaming: false, stopped: true };
              return next;
            });
          }
        } finally {
          // 停止后可能已开始新回合：只清自己这个 controller，别把新流的句柄抹掉
          if (streamRef.current === controller) streamRef.current = null;
        }
      })();
    },
    [
      activeId,
      loading,
      loggedIn,
      modelKey,
      patchLast,
      effort,
      reloadConversations,
      schedule,
      webSearch,
      pageContext,
    ],
  );

  // 从简历/岗位页带过来的 prompt 只自动发一次；发完把 prompt 从地址栏摘掉，
  // 刷新不会再扣一次费。page/resumeId 等线索保留，后续追问继续带着上下文。
  useEffect(() => {
    if (autoPromptSent.current || !ready || !loggedIn || loading) return;
    const params = new URLSearchParams(queryString);
    const prompt = params.get("prompt");
    if (!prompt) return;
    autoPromptSent.current = true;
    // 放到下一拍再发：发送会同步改状态，直接写进 effect 会多一轮级联渲染
    let fired = false;
    const timer = window.setTimeout(() => {
      fired = true;
      handleSubmit(prompt);
      params.delete("prompt");
      const rest = params.toString();
      router.replace(rest ? `/chat?${rest}` : "/chat", { scroll: false });
    }, 0);
    return () => {
      window.clearTimeout(timer);
      if (!fired) autoPromptSent.current = false;
    };
  }, [ready, loggedIn, loading, queryString, handleSubmit, router]);

  const handleCancel = useCallback(() => {
    streamRef.current?.abort();
    streamRef.current = null;
    setStatus("idle");
  }, []);

  const modelItems: MenuProps["items"] = models.map((m) => ({
    key: m.id,
    icon: <RobotOutlined />,
    label: (
      <Flex gap={8} align="center">
        {m.displayName}
        <span className="text-xs text-zinc-400">
          {m.thinking ? "支持思考" : m.provider}
        </span>
      </Flex>
    ),
  }));

  const activeModel = models.find((m) => m.id === modelKey);

  const modelItemClick: MenuProps["onClick"] = (info) => {
    setModelKey(info.key);
  };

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

  // 思考等级拉满时的烟花：写之前那版原样保留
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
        placeholder={loggedIn ? "按 Enter 发送消息" : "登录后开始对话"}
        disabled={!loggedIn}
        loading={loading}
        autoSize={{ minRows: 3, maxRows: 6 }}
        suffix={false}
        onChange={() => {
          typing.current.energy = Math.min(1.6, typing.current.energy + 0.22);
          typing.current.strokes = Math.min(4, typing.current.strokes + 1);
        }}
        onSubmit={(text) => handleSubmit(text)}
        onCancel={handleCancel}
        footer={(actionNode) => (
          <Flex justify="space-between" align="center" wrap gap={8}>
            <Flex gap="small" align="center">
              <Switch
                value={webSearch}
                icon={<OpenAIOutlined />}
                checkedChildren={
                  <span className="max-sm:hidden">
                    联网搜索:<span style={SWITCH_TEXT_STYLE}>开启</span>
                  </span>
                }
                unCheckedChildren={
                  <span className="max-sm:hidden">
                    联网搜索:<span style={SWITCH_TEXT_STYLE}>关闭</span>
                  </span>
                }
                onChange={(checked: boolean) => setWebSearch(checked)}
              />
              <Dropdown
                menu={{
                  selectedKeys: modelKey ? [modelKey] : [],
                  onClick: modelItemClick,
                  items: modelItems,
                }}
              >
                <Switch value={false} icon={<RobotOutlined />}>
                  <span className="inline-block max-w-[7.5rem] truncate align-bottom max-sm:hidden">
                    {activeModel?.displayName ?? "选择模型"}
                  </span>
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
                <Switch
                  value={false}
                  icon={
                    <BulbOutlined style={maxed ? { color: SPARK_COLOR } : undefined} />
                  }
                >
                  <span
                    className="max-sm:hidden"
                    style={maxed ? { color: SPARK_COLOR } : undefined}
                  >
                    {effort}
                  </span>
                </Switch>
              </Popover>
              <Divider orientation="vertical" />
              {actionNode}
            </Flex>
          </Flex>
        )}
      />
    </div>
  );

  /**
   * 卡片按钮：action 带的是数据模型快照，业务自己从里面取需要的东西拼追问。
   * ask 用 jobIndex 定位岗位，open 用绑定出来的 url。
   */
  /**
   * 确认后把该 surface 的数据模型翻成「已写入/已取消」，按钮随之消失。
   *
   * <p>失败要能重来：默认按「不可重试」处理（按钮收掉），网络抖动、并发闸这类
   * 可恢复的失败传 retryable，把 pending/busy 还原，否则一次失败就把这张卡焊死，
   * 用户只能刷新页面——看起来就是「点了没反应」。
   */
  const settleSurface = useCallback(
    (surfaceId: string, status: string, options?: { retryable?: boolean }) => {
      const retryable = options?.retryable ?? false;
      setMessages((prev) =>
        prev.map((message) => {
          const owns = message.ui?.some(
            (command) =>
              "createSurface" in command && command.createSurface.surfaceId === surfaceId,
          );
          if (!owns) return message;
          const patch: A2UICommand[] = [
            { version: "v0.9", updateDataModel: { surfaceId, path: "/pending", value: retryable } },
            { version: "v0.9", updateDataModel: { surfaceId, path: "/busy", value: !retryable } },
            { version: "v0.9", updateDataModel: { surfaceId, path: "/status", value: status } },
          ];
          return { ...message, ui: [...(message.ui ?? []), ...patch] };
        }),
      );
    },
    [],
  );

  /**
   * HITL 恢复回合：确认/取消卡片后，模型拿着确认结果在原处继续——
   * 执行（或放弃）被 ASK 拦下的写工具，然后报结果、接续话题，都走这条 resume 流。
   */
  const resumeTurn = useCallback(
    (suspendId: string, approved: boolean, surfaceId?: string) => {
      // 守卫失败必须说话：静默 return 会让确认按钮看起来彻底没反应
      if (!loggedIn) {
        setError("登录状态已失效，请重新登录后再确认。");
        return false;
      }
      if (loading) {
        setError("上一条消息还在处理，等它结束后再点确认。");
        return false;
      }
      setError("");
      const assistantKey = `a-${nextKey.current++}`;
      setMessages((prev) => [
        ...prev,
        { key: assistantKey, role: "assistant", text: "", streaming: true },
      ]);
      setStatus("streaming");

      const controller = new AbortController();
      streamRef.current = controller;
      void (async () => {
        try {
          const result: TurnResult = await resumeChat({
            suspendId,
            approved,
            signal: controller.signal,
            onDelta: (chunk) =>
              patchLast((last) => ({ ...last, text: last.text + chunk })),
            onReasoning: (chunk) =>
              patchLast((last) => ({
                ...last,
                reasoning: (last.reasoning ?? "") + chunk,
              })),
            onStep: (step) => {
              patchLast((last) => {
                const steps = [...(last.steps ?? [])];
                const index = steps.findIndex((item) => item.key === step.key);
                if (index >= 0) steps[index] = step;
                else steps.push(step);
                return { ...last, steps };
              });
            },
            onUi: (payload) =>
              patchLast((last) => ({ ...last, ui: [...(last.ui ?? []), ...payload.commands] })),
          });
          patchLast((last) => ({
            ...last,
            key: result.messageId,
            credits: result.credits,
            modelCode: result.modelCode,
            streaming: false,
          }));
          setLastBalance(result.balance);
          if (!activeId) {
            setActiveId(result.conversationId);
            void reloadConversations();
          }
          setStatus("completed");
          schedule(() => setStatus("idle"), 800);
        } catch (cause) {
          const message =
            cause instanceof Error ? cause.message : "操作失败，请重试";
          setError(message);
          setStatus("error");
          // 确认卡失败要能定位到是哪一步：用户侧只有一句提示，状态码在这里补上
          captureOnce(cause, {
            tags: { "agent.stream": "resume", "agent.stage": "client" },
          });
          Sentry.logger.error("Agent 恢复回合失败", {
            action: approved ? "confirm" : "cancel",
            ...(cause instanceof ApiError ? { status: cause.status } : {}),
          });
          // 恢复没成功：卡片标成失败。只有「已过期」这类不可恢复的才收掉按钮，
          // 网络抖动、并发闸挡住都还原成可再点一次——否则一次失败就焊死这张卡
          if (surfaceId) {
            const expired = message.includes("过期");
            settleSurface(surfaceId, expired ? "确认已过期，请重新描述" : "执行失败，可再试一次", {
              retryable: !expired,
            });
          }
          setMessages((prev) => {
            const next = [...prev];
            const last = next[next.length - 1];
            if (last && last.role === "assistant" && !last.text && !last.reasoning) {
              next.splice(next.length - 1, 1);
            } else if (last && last.role === "assistant") {
              next[next.length - 1] = { ...last, streaming: false };
            }
            return next;
          });
        } finally {
          // 停止后可能已开始新回合：只清自己这个 controller，别把新流的句柄抹掉
          if (streamRef.current === controller) streamRef.current = null;
        }
      })();
      return true;
    },
    [activeId, loading, loggedIn, patchLast, reloadConversations, schedule, settleSurface],
  );

  const handleCardAction = useCallback(
    (payload: ActionPayload) => {
      const context = payload.context ?? {};
      // 旧卡片的路径绑定经 XCard 解析后会包成 { value }，统一拆回原始值
      const read = (value: unknown): unknown =>
        value && typeof value === "object" && Object.keys(value).length === 1 && "value" in value
          ? (value as { value: unknown }).value
          : value;
      if (payload.name === "confirm_action" || payload.name === "cancel_action") {
        const raw = read(context.actionId);
        const suspendId = raw == null ? "" : String(raw);
        const approved = payload.name === "confirm_action";
        if (!suspendId) {
          // 卡片没带 suspendId 就没法恢复回合：说清楚并收掉按钮，别留一个点不动的死键
          setError("这张确认卡没有带上操作编号，请重新描述一次要修改的内容。");
          settleSurface(payload.surfaceId, "确认卡已失效，请重新发起");
          return;
        }
        // 先确认请求发得出去，再翻卡片状态；反过来会出现「卡片显示执行中、其实没发请求」
        if (!resumeTurn(suspendId, approved, payload.surfaceId)) return;
        settleSurface(
          payload.surfaceId,
          approved ? "已确认，执行中…" : "已取消",
        );
        return;
      }
      if (payload.name === "prompt") {
        // A2UI 卡片上的追问/新建入口：context 带的是完整一句话，直接发出去
        const text = read(context.text);
        if (typeof text === "string" && text.trim()) handleSubmit(text);
      } else if (payload.name === "navigate") {
        const url = read(context.url);
        if (typeof url === "string" && url) {
          if (/^https?:\/\//i.test(url)) {
            window.open(url, "_blank", "noopener");
          } else {
            router.push(url);
          }
        }
      } else if (payload.name === "ask") {
        // 仅旧对话的岗位卡使用：当时把整份数据快照塞进了 context
        const jobs = Array.isArray(context.jobs) ? context.jobs : [];
        const job = jobs[Number(context.jobIndex ?? 0)] as { label?: string } | undefined;
        if (job?.label) {
          handleSubmit(`帮我分析 ${job.label} 这个岗位和我的匹配度，以及该怎么准备`);
        }
      } else if (payload.name === "open") {
        const url = read(context.url);
        if (typeof url === "string" && url) window.open(url, "_blank", "noopener");
      }
    },
    [handleSubmit, resumeTurn, router, settleSurface],
  );

  /** 助手气泡内容：思考链 → 检索步骤 → 正文 → 卡片 → 来源 */
  const renderAnswer = useCallback((message: Bubble) => function AnswerContent(content: string) {
    const chains: ThoughtChainItemType[] = (message.steps ?? []).map((step) => ({
      key: step.key,
      title: step.title,
      description: step.description,
      status: stepStatus(step.status),
      icon: stepIcon(step),
      collapsible: false,
    }));
    return (
      <div className="chat-answer">
        {message.reasoning ? (
          <Think
            className="chat-think"
            title={message.streaming && !message.text ? "正在思考" : "思考过程"}
            loading={Boolean(message.streaming && !message.text)}
            blink={Boolean(message.streaming && !message.text)}
            defaultExpanded={Boolean(message.streaming && !message.text)}
          >
            <div className="chat-think__body">{message.reasoning}</div>
          </Think>
        ) : null}
        {chains.length > 0 ? (
          <ThoughtChain className="chat-chain" items={chains} />
        ) : null}
        <XMarkdown
          className="chat-markdown"
          content={content}
          openLinksInNewTab
          components={{ code: MarkdownCode }}
          streaming={{
            hasNextChunk: Boolean(message.streaming),
            tail: Boolean(message.streaming),
          }}
        />
        {message.ui ? (
          <A2uiBox commands={message.ui} onAction={handleCardAction} />
        ) : null}
        {message.sources && message.sources.length > 0 ? (
          <Sources
            className="chat-sources"
            title={`参考 ${message.sources.length} 个来源`}
            expandIconPosition="end"
            defaultExpanded={false}
            items={message.sources.map((source) => ({
              key: source.key,
              title: source.title,
              url: source.url,
              description: source.description,
              icon: source.kind === "job" ? <ProfileOutlined /> : <LinkOutlined />,
            }))}
            onClick={(item) => {
              if (item.url) window.open(item.url, "_blank", "noopener");
            }}
          />
        ) : null}
      </div>
    );
  }, [handleCardAction]);

  const bubbleItems: BubbleItemType[] = useMemo(
    () =>
      messages.map((message) =>
        message.role === "user"
          ? message.notice
            ? {
                key: message.key,
                role: "user",
                placement: "end",
                variant: "borderless",
                className: "chat-bubble-notice",
                content: message.text,
              }
            : {
                key: message.key,
                role: "user",
                placement: "end",
                variant: "filled",
                className: "chat-bubble-user",
                content: message.text,
              }
          : {
              key: message.key,
              role: "ai",
              placement: "start",
              variant: "borderless",
              className: "chat-bubble-ai",
              avatar: (
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-violet-500/30 to-sky-500/20 text-violet-200">
                  <RobotOutlined />
                </span>
              ),
              content: message.text,
              contentRender: renderAnswer(message),
              loading: Boolean(
                message.streaming &&
                  !message.text &&
                  !message.reasoning &&
                  !message.steps?.length,
              ),
              footer:
                message.credits ? (
                  <span className="text-[11px] text-zinc-500">
                    {message.modelCode} · 本条消耗 {message.credits} Credits
                  </span>
                ) : message.stopped ? (
                  <span className="text-[11px] text-zinc-500">
                    已停止生成 · 本轮未计费
                  </span>
                ) : null,
            },
      ),
    // renderAnswer 已用 useCallback 固定；messages 变化才需要重建气泡
    [messages, renderAnswer],
  );

  const conversationItems: ConversationsProps["items"] = useMemo(
    () =>
      conversations.map((conversation) => ({
        key: conversation.id,
        label: conversation.title,
        group: groupOf(conversation.lastMessageAt),
      })),
    [conversations],
  );

  const conversationMenu = useCallback(
    (conversation: ConversationItemType) => ({
      items: [
        {
          key: "delete",
          label: "删除会话",
          danger: true,
        },
      ],
      onClick: ({ key, domEvent }: MenuClickInfo) => {
        domEvent.stopPropagation();
        if (key === "delete") void handleDeleteConversation(String(conversation.key));
      },
    }),
    [handleDeleteConversation],
  );

  if (!ready) {
    return (
      <AntdDark>
        <div className="flex h-full items-center justify-center text-sm text-zinc-500">
          加载中…
        </div>
      </AntdDark>
    );
  }

  return (
    <AntdDark>
      <div
        className={`relative flex h-full ${
          isEmpty
            ? "items-end justify-center p-4 pb-8 sm:items-center sm:p-6"
            : "flex-col"
        }`}
        data-status={status}
      >
        {/* 左上角悬浮：历史会话入口 */}
        <button
          type="button"
          aria-label="历史会话"
          title="历史会话"
          onClick={() => setHistoryOpen(true)}
          className="absolute left-4 top-4 z-30 flex h-9 w-9 items-center justify-center rounded-full hairline-lift hit-area bg-white/[0.06] text-zinc-300 transition-colors  hover:text-white"
        >
          <HistoryOutlined style={{ fontSize: 16 }} />
        </button>
        {!loggedIn && (
          <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/30 backdrop-blur-sm">
            <div className="text-center">
              <p className="text-sm text-zinc-300">登录后即可使用 AI 会话</p>
              <Button
                type="primary"
                className="mt-4"
                onClick={() => {
                  router.push("/login");
                }}
              >
                去登录
              </Button>
            </div>
          </div>
        )}

        {!isEmpty && (
          <div ref={scrollRef} className="chat-scroll flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-6">
            <div className="mx-auto w-full max-w-3xl">
              <Bubble.List
                autoScroll
                items={bubbleItems}
                className="chat-bubble-list"
                styles={{ bubble: { maxWidth: "100%" } }}
              />
              {error && (
                <p className="mt-2 text-center text-xs text-rose-300">{error}</p>
              )}
            </div>
          </div>
        )}
        <div
          className={`w-full max-w-3xl shrink-0 ${isEmpty ? "" : "mx-auto px-4 pb-3 sm:px-6 sm:pb-4"}`}
        >
          {pageContext && (
            <div className="mb-2 flex justify-center">
              <span className="inline-flex items-center gap-1.5 rounded-full hairline bg-white/[0.05] px-2.5 py-1 text-[11px] text-zinc-400">
                <RobotOutlined style={{ fontSize: 11 }} />
                {contextLabelOf(pageContext)}
                <span className="text-zinc-600">· AI 会参考你当前打开的页面</span>
                <button
                  type="button"
                  aria-label="移除页面上下文"
                  title="移除页面上下文"
                  onClick={() => setContextDismissed(true)}
                  className="ml-0.5 flex h-4 w-4 items-center justify-center rounded-full text-zinc-500 transition-colors hover:bg-white/10 hover:text-white"
                >
                  <CloseOutlined style={{ fontSize: 9 }} />
                </button>
              </span>
            </div>
          )}
          {sender}
          {lastBalance !== null && (
            <p className="mt-2 text-center text-[11px] text-zinc-600">
              额度余额 {lastBalance}
            </p>
          )}
        </div>

        {/* 历史会话弹窗 */}
        <Modal
          open={historyOpen}
          title="历史会话"
          footer={null}
          onCancel={() => setHistoryOpen(false)}
          width={420}
          styles={{ body: { paddingTop: 8 } }}
        >
          <Conversations
            items={conversationItems}
            activeKey={activeId ?? undefined}
            onActiveChange={(key) => void openConversation(String(key))}
            groupable
            menu={conversationMenu}
            style={{ width: "100%" }}
            creation={{
              label: "新会话",
              align: "start",
              onClick: () => {
                // 会话在首条消息发送时由后端创建；这里清空画布开新对话
                if (loading) return;
                setActiveId(null);
                setMessages([]);
                setLastBalance(null);
                setHistoryOpen(false);
                void createConversation().then(reloadConversations).catch(() => {});
              },
            }}
          />
          {conversations.length === 0 && (
            <p className="px-2.5 py-4 text-[11px] leading-5 text-zinc-500">
              还没有会话，发送第一条消息即可开始
            </p>
          )}
        </Modal>
      </div>
    </AntdDark>
  );
}
