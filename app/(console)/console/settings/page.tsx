"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Button, Input, Switch } from "antd";
import Panel from "@/components/panel";
import { fetchConfig, updateConfig } from "@/lib/services/config";
import {
  CONFIG_GROUP_HINT,
  CONFIG_GROUP_LABEL,
  type ConfigItem,
} from "@/lib/types/config";

/** 少数配置是有限枚举，给下拉比给自由输入靠谱（写错一个字母，发信当场失败） */
const SELECT_OPTIONS: Record<string, { value: string; label: string }[]> = {
  "gift.membership_unit": [
    { value: "day", label: "天" },
    { value: "hour", label: "小时" },
  ],
  "mail.smtp_security": [
    { value: "ssl", label: "SSL（465 端口）" },
    { value: "starttls", label: "STARTTLS（587 端口）" },
  ],
};

const GROUP_ORDER = ["gift", "mail", "sms", "auth", "site", "payment", "search"];

/**
 * 系统配置。
 *
 * <p>表单是按后端返回的配置项动态生成的：新增一个配置只要往 vh_config 插一行，
 * 这里不用改代码。secret 类型后端不下发值，所以留空表示「不修改」——
 * 如果按「清空」处理，前端一保存就会把密码洗掉。
 */
export default function ConsoleSettingsPage() {
  const [items, setItems] = useState<ConfigItem[]>([]);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await fetchConfig();
      setItems(data);
      // secret 一律从空开始：拿不到原值，也不该拿
      setDraft(Object.fromEntries(data.map((item) => [item.key, item.value ?? ""])));
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "读不到配置。");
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

  const groups = useMemo(() => {
    const byGroup = new Map<string, ConfigItem[]>();
    for (const item of items) {
      const list = byGroup.get(item.group) ?? [];
      list.push(item);
      byGroup.set(item.group, list);
    }
    return [...byGroup.entries()].sort(
      ([left], [right]) => GROUP_ORDER.indexOf(left) - GROUP_ORDER.indexOf(right),
    );
  }, [items]);

  // 改动集合：secret 只有填了新值才算改，其他类型跟原值比
  const changed = useMemo(
    () =>
      items
        .filter((item) => {
          const now = draft[item.key] ?? "";
          if (item.valueType === "secret") return now.trim() !== "";
          return now !== (item.value ?? "");
        })
        .map((item) => ({ key: item.key, value: draft[item.key] ?? "" })),
    [items, draft],
  );

  const save = async () => {
    if (changed.length === 0) return;
    setSaving(true);
    setError("");
    setSaved(false);
    try {
      await updateConfig(changed);
      await load();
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

  return (
    <div className="flex h-full flex-col gap-4 p-4 lg:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-white">系统配置</h1>
          <p className="mt-1 text-xs text-zinc-500">
            邮件、站点与支付的基础参数。改完即时生效，不用重启服务。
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

      {error && <p className="text-xs text-rose-300">{error}</p>}

      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-auto">
        {groups.map(([group, groupItems]) => (
          <Panel key={group} className="p-5">
            <div className="flex items-baseline gap-2">
              <h2 className="text-sm font-medium text-white">
                {CONFIG_GROUP_LABEL[group] ?? group}
              </h2>
              {CONFIG_GROUP_HINT[group] && (
                <span className="text-[11px] text-zinc-500">{CONFIG_GROUP_HINT[group]}</span>
              )}
            </div>

            <div className="mt-4 grid gap-x-6 gap-y-4 md:grid-cols-2">
              {groupItems.map((item) => (
                <label key={item.key} className="flex flex-col gap-1.5">
                  <span className="flex items-baseline gap-2">
                    <span className="text-xs text-zinc-300">{item.label}</span>
                    <span className="font-mono text-[10px] text-zinc-600">{item.key}</span>
                  </span>
                  <Field item={item} value={draft[item.key] ?? ""} onChange={(value) => set(item.key, value)} />
                  {item.description && (
                    <span className="text-[11px] leading-4 text-zinc-600">{item.description}</span>
                  )}
                </label>
              ))}
            </div>
          </Panel>
        ))}

        {!loading && groups.length === 0 && (
          <p className="py-8 text-center text-xs text-zinc-500">还没有配置项</p>
        )}
        {loading && <p className="py-8 text-center text-xs text-zinc-500">读取中…</p>}
      </div>
    </div>
  );
}

function Field({
  item,
  value,
  onChange,
}: {
  item: ConfigItem;
  value: string;
  onChange: (next: string) => void;
}) {
  const options = SELECT_OPTIONS[item.key];

  if (item.valueType === "boolean") {
    return (
      <span className="flex items-center gap-2">
        <Switch size="small" checked={value === "1"} onChange={(on) => onChange(on ? "1" : "0")} />
        <span className="text-xs text-zinc-500">{value === "1" ? "已启用" : "已关闭"}</span>
      </span>
    );
  }

  if (options) {
    // 用原生 select：这里的选项只有两项，不值得拉 antd 的下拉进这一页
    return (
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-md border border-white/10 bg-white/[0.04] px-2 py-1.5 text-xs text-zinc-200 outline-none focus:border-white/25"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value} className="bg-zinc-900">
            {option.label}
          </option>
        ))}
      </select>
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
