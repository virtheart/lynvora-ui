"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Button, Input, Switch } from "antd";
import { Check, Copy } from "lucide-react";
import Panel from "@/components/panel";
import {
  fetchChannelParams,
  updateChannelParams,
  type PayChannelItem,
  type PayChannelKey,
} from "@/lib/services/pay-channel";

const CHANNELS: { key: PayChannelKey; label: string; consoleHint: string }[] = [
  {
    key: "alipay",
    label: "支付宝",
    consoleHint: "在支付宝开放平台 → 网页/移动应用 → 开发配置中填写回调地址",
  },
  {
    key: "wechat",
    label: "微信支付",
    consoleHint: "在微信支付商户平台 → 产品中心 → 开发配置中填写回调地址",
  },
];

/** 需要在页面顶部单独展示、方便运维复制的两个地址 */
const URL_KEYS = ["notify_url", "return_url"];

const URL_LABEL: Record<string, string> = {
  notify_url: "异步回调地址（notify_url）",
  return_url: "支付后回跳地址（return_url）",
};

const URL_HINT: Record<string, string> = {
  notify_url: "支付宝/微信服务器主动通知支付结果用的地址，必须公网可达、不能重定向。关不关网页都不影响到账——权益由这个回调驱动发货。",
  return_url: "用户付完款浏览器跳回本站的地址，只作展示用途；支付结果以异步回调为准。",
};

function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      size="small"
      icon={copied ? <Check size={13} /> : <Copy size={13} />}
      onClick={() => {
        void navigator.clipboard.writeText(value).then(() => {
          setCopied(true);
          window.setTimeout(() => setCopied(false), 2000);
        });
      }}
    >
      {copied ? "已复制" : "复制"}
    </Button>
  );
}

/**
 * 支付渠道配置：支付宝 / 微信支付的密钥、开关与回调地址。
 *
 * <p>密钥类参数后端只报「是否已配置」，页面因此永远拿不到原值——
 * 留空保存表示不修改，避免打开页面再保存就把密钥洗掉。
 *
 * <p>回调地址在顶部单独展示：这两个值要填到支付平台的后台，运维最常来查的就是它们。
 */
export default function ConsolePayChannelsPage() {
  const [channel, setChannel] = useState<PayChannelKey>("alipay");
  const [items, setItems] = useState<PayChannelItem[]>([]);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const load = useCallback(async (target: PayChannelKey) => {
    setLoading(true);
    try {
      const data = await fetchChannelParams(target);
      setItems(data);
      setDraft(Object.fromEntries(data.map((item) => [item.cfgKey, item.value ?? ""])));
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "读不到渠道参数。");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // 异步入口：effect 体内直接调用会同步触发 setState，触发级联渲染。
    void (async () => {
      await load(channel);
    })();
  }, [channel, load]);

  // 只有真正改动的项才提交：secret 填了值才算改，其他跟原值比
  const changed = useMemo(
    () =>
      items
        .filter((item) => {
          const now = draft[item.cfgKey] ?? "";
          if (item.valueType === "secret") return now.trim() !== "";
          return now !== (item.value ?? "");
        })
        .map((item) => ({ cfgKey: item.cfgKey, cfgValue: draft[item.cfgKey] ?? "" })),
    [items, draft],
  );

  const save = async () => {
    if (changed.length === 0) return;
    setSaving(true);
    setError("");
    setSaved(false);
    try {
      await updateChannelParams(channel, changed);
      await load(channel);
      setSaved(true);
      window.setTimeout(() => setSaved(false), 3000);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "保存失败。");
    } finally {
      setSaving(false);
    }
  };

  const set = (key: string, value: string) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
    setSaved(false);
  };

  const urlItems = items.filter((item) => URL_KEYS.includes(item.cfgKey));
  const formItems = items.filter((item) => !URL_KEYS.includes(item.cfgKey));
  const active = CHANNELS.find((item) => item.key === channel)!;

  return (
    <div className="flex h-full flex-col gap-4 p-4 lg:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-white">支付配置</h1>
          <p className="mt-1 text-xs text-zinc-500">
            支付渠道的密钥与开关。密钥只保存在服务端，页面永远不显示原值。
          </p>
        </div>
        <div className="flex items-center gap-3">
          {saved && <span className="text-xs text-emerald-300">已保存</span>}
          <Button
            type="primary"
            loading={saving}
            disabled={saving || changed.length === 0}
            onClick={save}
          >
            保存修改{changed.length > 0 ? `（${changed.length}）` : ""}
          </Button>
        </div>
      </div>

      {/* 渠道切换：两个渠道可以同时启用，前台会让用户自己选 */}
      <div className="flex flex-wrap items-center gap-2">
        {CHANNELS.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setChannel(item.key)}
            aria-pressed={channel === item.key}
            className={`rounded-full border px-3.5 py-1.5 text-xs transition-colors ${
              channel === item.key
                ? "border-accent/60 bg-accent/15 text-white"
                : "border-white/10 bg-white/[0.03] text-zinc-400 hover:text-white"
            }`}
          >
            {item.label}
          </button>
        ))}
        <span className="text-[11px] text-zinc-600">
          两个渠道可同时启用，启用后前台权益页会让用户选择支付方式
        </span>
      </div>

      {error && <p className="text-xs text-rose-300">{error}</p>}

      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-auto">
        {/* 回调地址：运维最常来查的两项，单独置顶 + 一键复制 */}
        <Panel className="p-5">
          <div className="flex items-baseline gap-2">
            <h2 className="text-sm font-medium text-white">回调地址</h2>
            <span className="text-[11px] text-zinc-500">{active.consoleHint}</span>
          </div>
          <div className="mt-4 flex flex-col gap-4">
            {urlItems.map((item) => (
              <div key={item.cfgKey} className="flex flex-col gap-1.5">
                <span className="text-xs text-zinc-300">{URL_LABEL[item.cfgKey] ?? item.label}</span>
                <div className="flex items-center gap-2">
                  <Input
                    size="small"
                    variant="filled"
                    readOnly
                    value={item.value ?? ""}
                    className="font-mono !text-xs"
                  />
                  <CopyButton value={item.value ?? ""} />
                </div>
                <span className="text-[11px] leading-4 text-zinc-600">
                  {URL_HINT[item.cfgKey] ?? item.description}
                </span>
              </div>
            ))}
            {urlItems.length === 0 && (
              <p className="text-xs text-zinc-500">该渠道还没有回调地址配置项</p>
            )}
          </div>
        </Panel>

        {/* 参数表单 */}
        <Panel className="p-5">
          <div className="flex items-baseline gap-2">
            <h2 className="text-sm font-medium text-white">{active.label}参数</h2>
            <span className="text-[11px] text-zinc-500">改完即时生效，不用重启服务</span>
          </div>

          <div className="mt-4 grid gap-x-6 gap-y-4 md:grid-cols-2">
            {formItems.map((item) => (
              <label key={item.cfgKey} className="flex flex-col gap-1.5">
                <span className="flex items-baseline gap-2">
                  <span className="text-xs text-zinc-300">{item.label}</span>
                  <span className="font-mono text-[10px] text-zinc-600">{item.cfgKey}</span>
                </span>
                <Field item={item} value={draft[item.cfgKey] ?? ""} onChange={(value) => set(item.cfgKey, value)} />
                {item.description && (
                  <span className="text-[11px] leading-4 text-zinc-600">{item.description}</span>
                )}
              </label>
            ))}
          </div>

          {loading && <p className="py-6 text-center text-xs text-zinc-500">读取中…</p>}
          {!loading && formItems.length === 0 && (
            <p className="py-6 text-center text-xs text-zinc-500">该渠道暂无参数</p>
          )}
        </Panel>
      </div>
    </div>
  );
}

function Field({
  item,
  value,
  onChange,
}: {
  item: PayChannelItem;
  value: string;
  onChange: (next: string) => void;
}) {
  if (item.valueType === "boolean") {
    return (
      <span className="flex items-center gap-2">
        <Switch size="small" checked={value === "1"} onChange={(on) => onChange(on ? "1" : "0")} />
        <span className="text-xs text-zinc-500">{value === "1" ? "已启用" : "已关闭"}</span>
      </span>
    );
  }

  if (item.valueType === "secret") {
    return (
      <Input.Password
        size="small"
        variant="filled"
        value={value}
        placeholder={item.configured ? "已配置，留空表示不修改" : "未配置"}
        onChange={(event) => onChange(event.target.value)}
      />
    );
  }

  return (
    <Input
      size="small"
      variant="filled"
      value={value}
      inputMode={item.valueType === "number" ? "numeric" : undefined}
      onChange={(event) => onChange(event.target.value)}
    />
  );
}
