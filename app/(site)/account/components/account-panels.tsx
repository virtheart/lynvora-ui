"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AtSign,
  Bell,
  ChevronRight,
  CreditCard,
  KeyRound,
  LogIn,
  LogOut,
  Mail,
  MessageCircle,
  Smartphone,
  TriangleAlert,
  Wallet,
  X,
} from "lucide-react";
import Panel from "@/components/panel";
import UserAvatar from "../../components/user-avatar";
import MembershipBadge from "../../components/membership-badge";
import {
  bindAccountEmail,
  bindAccountPhone,
  bindAccountWechat,
  cancelAccountDeletion,
  changeAccountPassword,
  fetchAccountBindings,
  refreshAuth,
  requestAccountDeletion,
  sendPhoneBindCode,
  sendUnbindEmailCode,
  sendUnbindPhoneCode,
  sendPasswordEmailCode,
  sendPasswordPhoneCode,
  sendUnbindWechatCode,
  setAccountPassword,
  setAccountUsername,
  signOut,
  unbindAccountEmail,
  unbindAccountPhone,
  unbindAccountWechat,
  verifyEmailCode,
  type AccountBindings,
} from "@/lib/services/auth";
import { useAuth } from "@/lib/services/auth";
import { loadBilling, useBilling } from "@/lib/services/billing-store";

const AUTH_ROW =
  "flex shrink-0 items-center gap-1.5 rounded-full border border-white/15 px-3 py-1.5 text-xs text-zinc-300 transition-colors hover:border-rose-300/40 hover:text-rose-200";
const INPUT_STYLE =
  "w-full rounded-lg border border-white/15 bg-white/[0.04] px-3 py-2 text-sm text-white outline-none placeholder:text-zinc-600 focus:border-white/30";
const PRIMARY_STYLE =
  "w-full rounded-full bg-white px-3 py-2 text-sm font-medium text-zinc-900 transition-colors hover:bg-zinc-200 disabled:opacity-50";

function displayTime(value: string): string {
  return new Date(value).toLocaleString("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function Shortcut({
  href,
  icon,
  title,
  description,
}: {
  href: string;
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <Link
      href={href}
      className="flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-white/[0.04]"
    >
      <span className="text-zinc-400">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm text-white">{title}</span>
        <span className="mt-0.5 block truncate text-xs text-zinc-500">
          {description}
        </span>
      </span>
      <ChevronRight size={16} className="shrink-0 text-zinc-600" />
    </Link>
  );
}

function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-zinc-900 p-5 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-sm font-medium text-white">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-white"
          >
            <X size={15} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/** 发码 + 倒计时（发给指定邮箱或按通道由后端决定） */
function useCodeCountdown() {
  const [left, setLeft] = useState(0);
  const timer = useRef<number | null>(null);
  useEffect(
    () => () => {
      if (timer.current != null) window.clearInterval(timer.current);
    },
    [],
  );
  const start = () => {
    setLeft(60);
    timer.current = window.setInterval(() => {
      setLeft((v) => {
        if (v <= 1 && timer.current != null) {
          window.clearInterval(timer.current);
          timer.current = null;
        }
        return v - 1;
      });
    }, 1000);
  };
  return { left, start };
}

type DialogKind = "username" | "email-bind" | "email-unbind" | "wechat-unbind" | "phone-bind" | "phone-unbind" | "password" | "deletion" | null;

export default function AccountPanels() {
  const router = useRouter();
  const auth = useAuth();
  const { membership } = useBilling();
  const [bindings, setBindings] = useState<AccountBindings | null>(null);
  const [dialog, setDialog] = useState<DialogKind>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const reload = useCallback(() => {
    if (!auth) return;
    fetchAccountBindings()
      .then(setBindings)
      .catch((cause: unknown) =>
        setError(cause instanceof Error ? cause.message : "读不到绑定信息。"),
      );
    void loadBilling(auth.user.id).catch(() => {});
  }, [auth]);

  useEffect(() => {
    reload();
  }, [reload]);

  const leave = async () => {
    await signOut();
    router.push("/login");
  };

  const membershipLabel = membership?.active
    ? `${membership.planName ?? "会员"}（有效期至 ${new Date(membership.endTime).toLocaleDateString("zh-CN")}）`
    : "未开通";

  const hasEmail = Boolean(bindings?.email);
  const hasPhone = Boolean(bindings?.phone);
  const inDeletion = Boolean(bindings?.deleteAt);

  return (
    <div className="flex flex-col gap-4">
      {error && <p className="text-xs text-rose-300">{error}</p>}

      {/* 注销冷冻期横幅：期内随时可反悔 */}
      {inDeletion && bindings?.deleteAt && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-rose-400/30 bg-rose-400/10 px-4 py-3">
          <TriangleAlert size={16} className="shrink-0 text-rose-300" />
          <p className="min-w-0 flex-1 text-xs leading-5 text-rose-200">
            账号已申请注销，将于 {displayTime(bindings.deleteAt)} 自动删除全部数据。
            在此之前登录即提醒，可随时撤销。
          </p>
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              setError("");
              try {
                await cancelAccountDeletion();
                reload();
              } catch (cause) {
                setError(cause instanceof Error ? cause.message : "撤销失败");
              } finally {
                setBusy(false);
              }
            }}
            className="shrink-0 rounded-full border border-rose-300/40 px-3 py-1.5 text-xs text-rose-200 transition-colors hover:bg-rose-400/10 disabled:opacity-50"
          >
            撤销注销
          </button>
        </div>
      )}

      <Panel className="px-5 py-4">
        <div className="flex items-center gap-4">
          <UserAvatar
            className={`h-14 w-14 ${auth ? "" : "opacity-60"}`}
            iconSize={26}
          />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate text-lg font-semibold text-white">
                {auth?.user.nickname ?? "未登录"}
              </h2>
              {auth && (
                <MembershipBadge
                  tier={membership?.active ? "premium" : "basic"}
                  label={membership?.active ? (membership.planName ?? "会员") : "未开通"}
                />
              )}
            </div>
            <p className="mt-1 truncate text-xs text-zinc-500">
              {auth
                ? (bindings?.username ?? auth.user.username ?? auth.user.nickname)
                : "登录后职位库与求职进展按账号同步"}
            </p>
          </div>
          {auth ? (
            <button type="button" onClick={leave} className={AUTH_ROW}>
              <LogOut size={14} />
              退出登录
            </button>
          ) : (
            <Link href="/login" className={AUTH_ROW}>
              <LogIn size={14} />
              去登录
            </Link>
          )}
        </div>

        <dl className="mt-4 divide-y divide-white/[0.06]">
          <div className="flex items-baseline justify-between gap-6 py-2.5">
            <dt className="shrink-0 text-xs text-zinc-500">会员</dt>
            <dd className="min-w-0 truncate text-sm text-white">{membershipLabel}</dd>
          </div>
        </dl>
      </Panel>

      {auth && bindings && (
        <Panel className="px-5 py-4">
          <h2 className="text-sm font-medium text-white">账号与安全</h2>
          <p className="mt-1 text-[11px] text-zinc-500">
            解绑微信 / 邮箱都需要先通过绑定邮箱的验证码验证；至少保留一种登录方式。
          </p>

          <ul className="mt-3 divide-y divide-white/[0.06]">
            <BindingRow
              icon={<AtSign size={16} />}
              label="用户名"
              value={bindings.username ?? "未设置"}
              hint={bindings.username ? "已设置，永久不可修改" : "设置后永久不可修改，请谨慎填写"}
              action={
                bindings.username ? undefined : (
                  <button
                    type="button"
                    onClick={() => setDialog("username")}
                    className="text-xs text-accent transition-colors hover:underline"
                  >
                    设置
                  </button>
                )
              }
            />
            <BindingRow
              icon={<Mail size={16} />}
              label="邮箱"
              value={bindings.email ?? "未绑定"}
              action={
                bindings.email ? (
                  <button
                    type="button"
                    onClick={() => setDialog("email-unbind")}
                    className={AUTH_ROW}
                  >
                    解绑
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setDialog("email-bind")}
                    className="text-xs text-accent transition-colors hover:underline"
                  >
                    绑定
                  </button>
                )
              }
            />
            <BindingRow
              icon={<Smartphone size={16} />}
              label="手机号"
              value={bindings.phone ?? "未绑定"}
              action={
                bindings.phone ? (
                  <button
                    type="button"
                    onClick={() => setDialog("phone-unbind")}
                    className={AUTH_ROW}
                  >
                    解绑
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setDialog("phone-bind")}
                    className="text-xs text-accent transition-colors hover:underline"
                  >
                    绑定
                  </button>
                )
              }
            />
            <BindingRow
              icon={<KeyRound size={16} />}
              label="密码"
              value={bindings.passwordSet ? "已设置" : "未设置"}
              hint={bindings.passwordSet ? undefined : "设置后可用账号/手机号/邮箱 + 密码登录"}
              action={
                bindings.passwordSet ? (
                  <button
                    type="button"
                    onClick={() => setDialog("password")}
                    className="text-xs text-accent transition-colors hover:underline"
                  >
                    修改
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!bindings.phone}
                    onClick={() => setDialog("password")}
                    className="text-xs text-accent transition-colors hover:underline disabled:opacity-50"
                  >
                    设置
                  </button>
                )
              }
            />
            <BindingRow
              icon={<MessageCircle size={16} />}
              label="微信"
              value={bindings.wxBound ? "已绑定" : "未绑定"}
              action={
                bindings.wxBound ? (
                  <button
                    type="button"
                    onClick={() => setDialog("wechat-unbind")}
                    disabled={!hasEmail && !hasPhone}
                    className={AUTH_ROW}
                  >
                    解绑
                  </button>
                ) : (
                  <span className="text-[11px] text-zinc-500">登录页扫码即可绑定</span>
                )
              }
            />
          </ul>
          {bindings.wxBound && !hasEmail && !hasPhone && (
            <p className="mt-2 text-[11px] text-amber-300/80">
              解绑微信需要绑定邮箱或手机号做验证码验证，当前账号没有可用的验证通道。
            </p>
          )}
        </Panel>
      )}

      <Panel className="divide-y divide-white/[0.06]">
        <Shortcut
          href="/benefits"
          icon={<Wallet size={18} />}
          title="权益中心"
          description="会员权益、功能可用性与 Agent 套餐额度"
        />
        <Shortcut
          href="/notifications"
          icon={<Bell size={18} />}
          title="通知"
          description="投递截止、面试提醒与 AI 任务结果"
        />
      </Panel>

      {auth && bindings && !inDeletion && (
        <Panel className="border-rose-400/20 px-5 py-4">
          <h2 className="text-sm font-medium text-rose-200">危险区</h2>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
            <p className="min-w-0 flex-1 text-[11px] leading-5 text-zinc-500">
              注销账号将删除全部个人数据（资料、会员、额度、订单、投递记录）。
              申请后有 24 小时冷冻期，期内可撤销；到期自动物理删除，不可恢复。
            </p>
            <button
              type="button"
              onClick={() => setDialog("deletion")}
              className={AUTH_ROW}
            >
              注销账号
            </button>
          </div>
        </Panel>
      )}

      {dialog === "username" && (
        <UsernameDialog
          onClose={() => setDialog(null)}
          onDone={() => {
            setDialog(null);
            reload();
            void refreshAuth();
          }}
        />
      )}
      {dialog === "email-bind" && (
        <EmailBindDialog
          onClose={() => setDialog(null)}
          onDone={() => {
            setDialog(null);
            reload();
            void refreshAuth();
          }}
        />
      )}
      {dialog === "email-unbind" && bindings?.email && (
        <EmailCodeDialog
          title="解绑邮箱"
          email={bindings.email}
          description={`将向 ${maskEmail(bindings.email)} 发送验证码，验证通过后解除绑定。解绑后请确保账号还保留其他登录方式。`}
          sendCode={sendUnbindEmailCode}
          submitLabel="验证并解绑"
          onSubmit={async (code) => {
            await unbindAccountEmail(code);
            await refreshAuth();
          }}
          onClose={() => setDialog(null)}
          onDone={() => {
            setDialog(null);
            reload();
            void refreshAuth();
          }}
        />
      )}
      {dialog === "wechat-unbind" && bindings?.wxBound && (
        <WechatUnbindDialog
          bindings={bindings}
          onClose={() => setDialog(null)}
          onDone={() => {
            setDialog(null);
            reload();
            void refreshAuth();
          }}
        />
      )}
      {dialog === "phone-bind" && (
        <PhoneBindDialog
          onClose={() => setDialog(null)}
          onDone={() => {
            setDialog(null);
            reload();
            void refreshAuth();
          }}
        />
      )}
      {dialog === "phone-unbind" && bindings?.phone && (
        <EmailCodeDialog
          title="解绑手机号"
          email={maskPhone(bindings.phone)}
          description={`将向 ${maskPhone(bindings.phone)} 发送验证码，验证通过后解除绑定。`}
          sendCode={sendUnbindPhoneCode}
          submitLabel="验证并解绑"
          onSubmit={async (code) => {
            await unbindAccountPhone(code);
            await refreshAuth();
          }}
          onClose={() => setDialog(null)}
          onDone={() => {
            setDialog(null);
            reload();
            void refreshAuth();
          }}
        />
      )}
      {dialog === "password" && bindings && (
        <PasswordDialog
          passwordSet={bindings.passwordSet}
          bindings={bindings}
          onClose={() => setDialog(null)}
          onDone={() => {
            setDialog(null);
            reload();
          }}
        />
      )}
      {dialog === "deletion" && (
        <DeletionDialog
          onClose={() => setDialog(null)}
          onDone={() => {
            setDialog(null);
            reload();
          }}
        />
      )}
    </div>
  );
}

function maskPhone(phone: string): string {
  return phone.length < 8 ? "***" : phone.slice(0, 3) + "****" + phone.slice(7);
}

function maskEmail(email: string): string {
  const at = email.indexOf("@");
  if (at <= 2) return `***${email.slice(at)}`;
  return `${email.slice(0, 2)}***${email.slice(at)}`;
}

function BindingRow({
  icon,
  label,
  value,
  hint,
  action,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  hint?: string;
  action?: React.ReactNode;
}) {
  return (
    <li className="flex items-center gap-3 py-3">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/[0.05] text-zinc-400">
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm text-white">
          {label}
          <span className="ml-3 text-zinc-400">{value}</span>
        </p>
        {hint && <p className="mt-0.5 truncate text-[11px] text-zinc-600">{hint}</p>}
      </div>
      {action}
    </li>
  );
}

/** 用户名一次设置：弹窗里把后果说死，确认后不可再改 */
function UsernameDialog({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const [username, setUsername] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async () => {
    setBusy(true);
    setError("");
    try {
      await setAccountUsername(username.trim());
      onDone();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "设置失败");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title="设置用户名" onClose={onClose}>
      <div className="rounded-lg border border-amber-400/30 bg-amber-400/10 p-3">
        <p className="text-xs leading-5 text-amber-200">
          用户名一旦设置将<strong>永久不可修改</strong>。它是对外身份的一部分，请确认无误后再提交。
        </p>
      </div>
      <input
        type="text"
        value={username}
        onChange={(event) => setUsername(event.target.value)}
        placeholder="3-32 位字母、数字、下划线或中划线"
        maxLength={32}
        className={INPUT_STYLE + " mt-3"}
      />
      <label className="mt-3 flex cursor-pointer items-start gap-2 text-xs text-zinc-400">
        <input
          type="checkbox"
          checked={confirmed}
          onChange={(event) => setConfirmed(event.target.checked)}
          className="mt-0.5 h-4 w-4"
        />
        我了解设置后不可修改
      </label>
      {error && <p className="mt-2 text-xs text-rose-300">{error}</p>}
      <button
        type="button"
        disabled={busy || !confirmed || !/^[A-Za-z0-9_-]{3,32}$/.test(username.trim())}
        onClick={submit}
        className={PRIMARY_STYLE + " mt-4"}
      >
        {busy ? "设置中…" : "确认设置"}
      </button>
    </Modal>
  );
}

/** 绑定邮箱：验证码确认所有权后落绑 */
function EmailBindDialog({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { left, start } = useCodeCountdown();

  const send = async () => {
    if (!email.trim()) return;
    setBusy(true);
    setError("");
    try {
      await sendUnbindEmailCode();
      start();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "验证码发送失败");
    } finally {
      setBusy(false);
    }
  };

  const submit = async () => {
    setBusy(true);
    setError("");
    try {
      const ticket = await verifyEmailCode(email.trim(), code.trim());
      await bindAccountEmail(ticket);
      onDone();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "绑定失败");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title="绑定邮箱" onClose={onClose}>
      <div className="flex flex-col gap-3">
        <input
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="邮箱地址"
          className={INPUT_STYLE}
        />
        <div className="flex items-center gap-2">
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            value={code}
            onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))}
            placeholder="6 位验证码"
            className={INPUT_STYLE}
          />
          <button
            type="button"
            disabled={busy || left > 0 || !email.trim()}
            onClick={send}
            className="shrink-0 rounded-lg border border-white/15 px-3 py-2 text-xs text-zinc-300 transition-colors hover:border-white/30 hover:text-white disabled:opacity-50"
          >
            {left > 0 ? `${left}s` : "发送验证码"}
          </button>
        </div>
        {error && <p className="text-xs text-rose-300">{error}</p>}
        <button
          type="button"
          disabled={busy || !email.trim() || code.length !== 6}
          onClick={submit}
          className={PRIMARY_STYLE}
        >
          {busy ? "绑定中…" : "验证并绑定"}
        </button>
      </div>
    </Modal>
  );
}

/** 解绑类验证弹窗的公共骨架：验证码发到绑定邮箱，验证通过执行 onSubmit */
function EmailCodeDialog({
  title,
  email,
  description,
  sendCode,
  submitLabel,
  onSubmit,
  onClose,
  onDone,
}: {
  title: string;
  email: string;
  description: string;
  sendCode: () => Promise<void>;
  submitLabel: string;
  onSubmit: (code: string) => Promise<void>;
  onClose: () => void;
  onDone: () => void;
}) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { left, start } = useCodeCountdown();

  const send = async () => {
    setBusy(true);
    setError("");
    try {
      await sendCode();
      start();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "验证码发送失败");
    } finally {
      setBusy(false);
    }
  };

  const submit = async () => {
    setBusy(true);
    setError("");
    try {
      await onSubmit(code.trim());
      onDone();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "操作失败");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={title} onClose={onClose}>
      <p className="text-xs leading-5 text-zinc-400">{description}</p>
      <div className="mt-3 flex items-center gap-2">
        <input
          type="text"
          inputMode="numeric"
          maxLength={6}
          value={code}
          onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))}
          placeholder="6 位验证码"
          className={INPUT_STYLE}
        />
        <button
          type="button"
          disabled={busy || left > 0}
          onClick={send}
          className="shrink-0 rounded-lg border border-white/15 px-3 py-2 text-xs text-zinc-300 transition-colors hover:border-white/30 hover:text-white disabled:opacity-50"
        >
          {left > 0 ? `${left}s` : "发送验证码"}
        </button>
      </div>
      {error && <p className="mt-2 text-xs text-rose-300">{error}</p>}
      <button
        type="button"
        disabled={busy || code.length !== 6}
        onClick={submit}
        className={PRIMARY_STYLE + " mt-4"}
      >
        {busy ? "验证中…" : submitLabel}
      </button>
    </Modal>
  );
}

/**
 * 解绑微信：邮箱 / 手机号都绑了可二选一验证（短信通道未开通，手机号选项置灰）；
 * 只绑了其一用那一个；都没有则无法解绑（按钮层面已拦）。
 */
function WechatUnbindDialog({
  bindings,
  onClose,
  onDone,
}: {
  bindings: AccountBindings;
  onClose: () => void;
  onDone: () => void;
}) {
  const hasEmail = Boolean(bindings.email);
  const hasPhone = Boolean(bindings.phone);
  const [provider, setProvider] = useState<"email" | "phone">(hasEmail ? "email" : "phone");

  if (!hasEmail && !hasPhone) {
    return (
      <Modal title="解绑微信" onClose={onClose}>
        <p className="text-xs leading-5 text-zinc-400">
          解绑微信前需要通过邮箱或手机号验证码验证身份。当前账号两者都未绑定，无法解绑——
          请先绑定邮箱。
        </p>
        <button type="button" onClick={onClose} className={PRIMARY_STYLE + " mt-4"}>
          我知道了
        </button>
      </Modal>
    );
  }

  return (
    <Modal title="解绑微信" onClose={onClose}>
      <p className="text-xs leading-5 text-zinc-400">
        解绑微信需要先验证你的身份。请选择验证方式：
      </p>
      <div className="mt-3 flex flex-col gap-2">
        {hasEmail && (
          <label
            className={`flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2.5 text-xs ${
              provider === "email" ? "border-accent/60 bg-accent/10 text-white" : "border-white/10 text-zinc-400"
            }`}
          >
            <input
              type="radio"
              name="wechat-unbind-provider"
              checked={provider === "email"}
              onChange={() => setProvider("email")}
              className="h-4 w-4"
            />
            邮箱验证码（{maskEmail(bindings.email ?? "")}）
          </label>
        )}
        {hasPhone && (
          <label
            className={`flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-xs ${
              provider === "phone" ? "border-accent/60 bg-accent/10 text-white" : "border-white/10"
            } ${hasEmail ? "cursor-not-allowed opacity-50" : "cursor-pointer text-zinc-400"}`}
          >
            <input
              type="radio"
              name="wechat-unbind-provider"
              checked={provider === "phone"}
              onChange={() => hasEmail || setProvider("phone")}
              disabled={hasEmail}
              className="h-4 w-4"
            />
            <span>
              手机号验证码（{bindings.phone}）
              {hasEmail && <span className="ml-2 text-[11px] text-zinc-500">短信通道暂未开通</span>}
            </span>
          </label>
        )}
      </div>
      <EmailCodeFields provider={provider} onClose={onClose} onDone={onDone} />
    </Modal>
  );
}

/** 解绑微信弹窗的验证码输入与提交（通道选择后渲染） */
function EmailCodeFields({
  provider,
  onClose,
  onDone,
}: {
  provider: "email" | "phone";
  onClose: () => void;
  onDone: () => void;
}) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { left, start } = useCodeCountdown();

  const send = async () => {
    setBusy(true);
    setError("");
    try {
      await sendUnbindWechatCode(provider);
      start();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "验证码发送失败");
    } finally {
      setBusy(false);
    }
  };

  const submit = async () => {
    setBusy(true);
    setError("");
    try {
      await unbindAccountWechat(provider, code.trim());
      await refreshAuth();
      onDone();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "解绑失败");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="mt-3 flex items-center gap-2">
        <input
          type="text"
          inputMode="numeric"
          maxLength={6}
          value={code}
          onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))}
          placeholder="6 位验证码"
          className={INPUT_STYLE}
        />
        <button
          type="button"
          disabled={busy || left > 0}
          onClick={send}
          className="shrink-0 rounded-lg border border-white/15 px-3 py-2 text-xs text-zinc-300 transition-colors hover:border-white/30 hover:text-white disabled:opacity-50"
        >
          {left > 0 ? `${left}s` : "发送验证码"}
        </button>
      </div>
      {error && <p className="mt-2 text-xs text-rose-300">{error}</p>}
      <button
        type="button"
        disabled={busy || code.length !== 6}
        onClick={submit}
        className={PRIMARY_STYLE + " mt-4"}
      >
        {busy ? "验证中…" : "验证并解绑"}
      </button>
    </>
  );
}

/** 注销确认：把后果说清楚 + 勾选确认，提交后进入 24 小时冷冻期 */
function DeletionDialog({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async () => {
    setBusy(true);
    setError("");
    try {
      await requestAccountDeletion();
      onDone();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "申请失败");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title="注销账号" onClose={onClose}>
      <div className="rounded-lg border border-rose-400/30 bg-rose-400/10 p-3">
        <p className="text-xs leading-5 text-rose-200">
          注销后将在 <strong>24 小时冷冻期</strong>结束时<strong>物理删除</strong>账号与全部个人数据
          （资料、会员、额度、订单、投递记录），删除后不可恢复。冷冻期内可随时撤销。
        </p>
      </div>
      <label className="mt-3 flex cursor-pointer items-start gap-2 text-xs text-zinc-400">
        <input
          type="checkbox"
          checked={confirmed}
          onChange={(event) => setConfirmed(event.target.checked)}
          className="mt-0.5 h-4 w-4"
        />
        我已了解后果，确认申请注销
      </label>
      {error && <p className="mt-2 text-xs text-rose-300">{error}</p>}
      <button
        type="button"
        disabled={busy || !confirmed}
        onClick={submit}
        className="mt-4 w-full rounded-full border border-rose-400/40 px-3 py-2 text-sm font-medium text-rose-200 transition-colors hover:bg-rose-400/10 disabled:opacity-50"
      >
        {busy ? "提交中…" : "申请注销（24 小时后生效）"}
      </button>
    </Modal>
  );
}

/** 绑定手机号：给新手机号发验证码，验证后落绑 */
function PhoneBindDialog({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { left, start } = useCodeCountdown();

  const send = async () => {
    if (phone.length !== 11) return;
    setBusy(true);
    setError("");
    try {
      await sendPhoneBindCode(phone);
      start();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "验证码发送失败");
    } finally {
      setBusy(false);
    }
  };

  const submit = async () => {
    setBusy(true);
    setError("");
    try {
      await bindAccountPhone(phone, code);
      onDone();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "绑定失败");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title="绑定手机号" onClose={onClose}>
      <div className="flex flex-col gap-3">
        <input
          type="tel"
          maxLength={11}
          value={phone}
          onChange={(event) => setPhone(event.target.value.replace(/\D/g, ""))}
          placeholder="手机号"
          className={INPUT_STYLE}
        />
        <div className="flex items-center gap-2">
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            value={code}
            onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))}
            placeholder="6 位验证码"
            className={INPUT_STYLE}
          />
          <button
            type="button"
            disabled={busy || left > 0 || phone.length !== 11}
            onClick={send}
            className="shrink-0 rounded-lg border border-white/15 px-3 py-2 text-xs text-zinc-300 transition-colors hover:border-white/30 hover:text-white disabled:opacity-50"
          >
            {left > 0 ? `${left}s` : "发送验证码"}
          </button>
        </div>
        {error && <p className="text-xs text-rose-300">{error}</p>}
        <button
          type="button"
          disabled={busy || phone.length !== 11 || code.length !== 6}
          onClick={submit}
          className={PRIMARY_STYLE}
        >
          {busy ? "绑定中…" : "验证并绑定"}
        </button>
      </div>
    </Modal>
  );
}

/**
 * 设置/修改密码，验证方式按账号条件自动给：
 * - 未设密码：用户名已设置 → 直接设置；否则须绑定手机号并短信验证
 * - 修改密码：邮箱验证码（首选）→ 短信验证码（备选）→ 旧密码（邮箱手机都没绑的兜底）
 */
function PasswordDialog({
  passwordSet,
  bindings,
  onClose,
  onDone,
}: {
  passwordSet: boolean;
  bindings: AccountBindings;
  onClose: () => void;
  onDone: () => void;
}) {
  const hasEmail = Boolean(bindings.email);
  const hasPhone = Boolean(bindings.phone);
  const usernameSet = Boolean(bindings.username);

  // 修改密码的通道列表：邮箱优先，其次手机，都没绑才用旧密码
  const changeChannels: { key: "email" | "phone" | "old"; label: string }[] = [
    ...(hasEmail ? [{ key: "email" as const, label: `邮箱验证码（${maskEmail(bindings.email ?? "")}）` }] : []),
    ...(hasPhone ? [{ key: "phone" as const, label: `短信验证码（${bindings.phone}）` }] : []),
    ...(!hasEmail && !hasPhone ? [{ key: "old" as const, label: "验证旧密码" }] : []),
  ];
  const [channel, setChannel] = useState<"email" | "phone" | "old">(changeChannels[0]?.key ?? "old");

  const [newPassword, setNewPassword] = useState("");
  const [oldPassword, setOldPassword] = useState("");
  const [emailCode, setEmailCode] = useState("");
  const [phoneCode, setPhoneCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { left, start } = useCodeCountdown();

  const send = async () => {
    setBusy(true);
    setError("");
    try {
      if (channel === "email") await sendPasswordEmailCode();
      else await sendPasswordPhoneCode();
      start();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "验证码发送失败");
    } finally {
      setBusy(false);
    }
  };

  const submit = async () => {
    setBusy(true);
    setError("");
    try {
      if (!passwordSet) {
        await setAccountPassword(newPassword, usernameSet ? undefined : phoneCode);
      } else {
        await changeAccountPassword({
          channel,
          code: channel === "email" ? emailCode : channel === "phone" ? phoneCode : undefined,
          oldPassword: channel === "old" ? oldPassword : undefined,
          newPassword,
        });
      }
      onDone();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "操作失败");
    } finally {
      setBusy(false);
    }
  };

  // 设置模式：用户名未设置且没有手机号 → 无法设置
  const setBlocked = !passwordSet && !usernameSet && !hasPhone;
  // 各通道的提交前置
  const ready = newPassword.length >= 8
    && (passwordSet
      ? channel === "email" ? emailCode.length === 6
        : channel === "phone" ? phoneCode.length === 6
        : Boolean(oldPassword)
      : usernameSet || phoneCode.length === 6);

  return (
    <Modal title={passwordSet ? "修改密码" : "设置密码"} onClose={onClose}>
      {setBlocked ? (
        <>
          <p className="text-xs leading-5 text-zinc-400">
            设置密码需要先设置用户名，或绑定手机号进行短信验证。当前两者都未完成。
          </p>
          <button type="button" onClick={onClose} className={PRIMARY_STYLE + " mt-4"}>
            我知道了
          </button>
        </>
      ) : (
        <>
          {!passwordSet && (
            <p className="text-xs leading-5 text-zinc-500">
              {usernameSet
                ? "用户名已设置，可直接设置密码。"
                : "将向绑定手机号发送验证码，验证后设置密码。"}
            </p>
          )}

          {passwordSet && changeChannels.length > 1 && (
            <div className="mt-1 flex flex-col gap-2">
              {changeChannels.map((item) => (
                <label
                  key={item.key}
                  className={`flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2.5 text-xs ${
                    channel === item.key ? "border-accent/60 bg-accent/10 text-white" : "border-white/10 text-zinc-400"
                  }`}
                >
                  <input
                    type="radio"
                    name="password-channel"
                    checked={channel === item.key}
                    onChange={() => setChannel(item.key)}
                    className="h-4 w-4"
                  />
                  {item.label}
                </label>
              ))}
            </div>
          )}

          {passwordSet && channel === "old" && (
            <input
              type="password"
              value={oldPassword}
              onChange={(event) => setOldPassword(event.target.value)}
              placeholder="原密码"
              className={INPUT_STYLE + " mt-3"}
            />
          )}

          {(passwordSet && (channel === "email" || channel === "phone")) && (
            <div className="mt-3 flex items-center gap-2">
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={channel === "email" ? emailCode : phoneCode}
                onChange={(event) => {
                  const v = event.target.value.replace(/\D/g, "");
                  if (channel === "email") setEmailCode(v);
                  else setPhoneCode(v);
                }}
                placeholder="6 位验证码"
                className={INPUT_STYLE}
              />
              <button
                type="button"
                disabled={busy || left > 0}
                onClick={send}
                className="shrink-0 rounded-lg border border-white/15 px-3 py-2 text-xs text-zinc-300 transition-colors hover:border-white/30 hover:text-white disabled:opacity-50"
              >
                {left > 0 ? `${left}s` : "发送验证码"}
              </button>
            </div>
          )}

          {!passwordSet && !usernameSet && (
            <div className="mt-3 flex items-center gap-2">
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={phoneCode}
                onChange={(event) => setPhoneCode(event.target.value.replace(/\D/g, ""))}
                placeholder="6 位验证码"
                className={INPUT_STYLE}
              />
              <button
                type="button"
                disabled={busy || left > 0 || !hasPhone}
                onClick={send}
                className="shrink-0 rounded-lg border border-white/15 px-3 py-2 text-xs text-zinc-300 transition-colors hover:border-white/30 hover:text-white disabled:opacity-50"
              >
                {left > 0 ? `${left}s` : "发送验证码"}
              </button>
            </div>
          )}

          <input
            type="password"
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
            placeholder="新密码（8-64 位）"
            className={INPUT_STYLE + " mt-3"}
          />
          {error && <p className="mt-2 text-xs text-rose-300">{error}</p>}
          <button
            type="button"
            disabled={busy || !ready}
            onClick={submit}
            className={PRIMARY_STYLE + " mt-4"}
          >
            {busy ? "处理中…" : passwordSet ? "确认修改" : "确认设置"}
          </button>
        </>
      )}
    </Modal>
  );
}
