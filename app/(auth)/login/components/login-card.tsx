"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Mail, ScanLine, Smartphone } from "lucide-react";
import AntdDark from "@/components/antd-dark";
import QrPanel from "./qr-panel";
import {
  alipayAuthorizeUrl,
  bindIdentityToEmail,
  bindIdentityToPhone,
  fetchAuthMethods,
  loginByEmailCode,
  loginByPhoneCode,
  peekReturnTo,
  registerByEmail,
  registerByIdentity,
  registerByPhone,
  resetPasswordByPhone,
  sendEmailCode,
  sendPhoneCode,
  signInWithPassword,
  takePendingIdentityTicket,
  verifyEmailCode,
  verifyPhoneCode,
  type Auth,
  type AuthMethods,
} from "@/lib/services/auth";
import { readReferral } from "@/lib/services/partner";

/** 进行中的「认不出账号」会话：来自扫码回跳（identity）、邮箱验证码（email）或手机验证码（phone） */
type Pending =
  | { kind: "identity"; ticket: string }
  | { kind: "email"; ticket: string }
  | { kind: "phone"; ticket: string };

const TAB_STYLE =
  "flex-1 rounded-full px-3 py-1.5 text-xs font-medium transition-colors";
const TAB_ACTIVE = "bg-white text-zinc-900";
const TAB_IDLE = "text-zinc-400 hover:text-white";

const INPUT_STYLE =
  "w-full rounded-lg border border-white/15 bg-white/[0.04] px-3 py-2 text-sm text-white outline-none placeholder:text-zinc-600 focus:border-white/30";
const PRIMARY_STYLE =
  "w-full rounded-full bg-white px-3 py-2 text-sm font-medium text-zinc-900 transition-colors hover:bg-zinc-200 disabled:opacity-50";

/** 60 秒发码倒计时 */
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

export default function LoginCard() {
  // 授权回调失败（支付宝/微信）由后端 302 回 /login?loginError=…：原样作为初始错误展示
  const searchParams = useSearchParams();
  const [tab, setTab] = useState<string>("wechat");
  const [methods, setMethods] = useState<AuthMethods | null>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  const [error, setError] = useState(() => searchParams.get("loginError") ?? "");

  // 回跳带上 pending_ticket：扫码认不出账号，让用户选绑定还是注册
  useEffect(() => {
    void (async () => {
      // 内嵌二维码时授权回调会落在 iframe 里：把带票据的地址顶回整页再走流程
      if (window.self !== window.top
        && new URLSearchParams(window.location.search).has("pending_ticket")) {
        window.top?.location.assign(window.location.href);
        return;
      }
      const ticket = takePendingIdentityTicket();
      if (ticket) setPending({ kind: "identity", ticket });
      try {
        const m = await fetchAuthMethods();
        setMethods(m);
        // 默认 tab 取第一个启用的方式
        if (m.wechat) setTab("wechat");
        else if (m.alipay) setTab("alipay");
        else if (m.emailCode) setTab("email");
        else if (m.phoneCode) setTab("phone");
        else if (m.password) setTab("password");
      } catch {
        setMethods({ wechat: true, alipay: false, emailCode: true, phoneCode: false, password: false });
      }
    })();
  }, []);

  const tabs: { key: string; label: string }[] = [];
  if (methods?.wechat) tabs.push({ key: "wechat", label: "微信" });
  if (methods?.alipay) tabs.push({ key: "alipay", label: "支付宝" });
  if (methods?.emailCode) tabs.push({ key: "email", label: "邮箱验证码" });
  if (methods?.phoneCode) tabs.push({ key: "phone", label: "手机验证码" });
  if (methods?.password) tabs.push({ key: "password", label: "密码" });

  return (
    <AntdDark>
      <div className="w-full max-w-[380px] rounded-2xl border border-white/10 bg-white/[0.03] p-6 shadow-2xl shadow-black/40 backdrop-blur-xl">
        <h2 className="text-xl font-semibold text-white">登录 Lynvora</h2>
        <p className="mt-1.5 text-xs text-zinc-500">
          登录后职位库、求职进展和 AI 会话按账号同步。
        </p>

        {tabs.length > 1 && (
          <div className="mt-4 flex gap-1 rounded-full border border-white/10 bg-white/[0.03] p-1">
            {tabs.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  // 切走就把上一条登录方式的报错收掉，别挂在眼前
                  setError("");
                  setTab(item.key);
                }}
                className={`${TAB_STYLE} ${tab === item.key ? TAB_ACTIVE : TAB_IDLE}`}
              >
                {item.label}
              </button>
            ))}
          </div>
        )}

        <div className="mt-5">
          {tab === "wechat" && <QrPanel />}
          {tab === "alipay" && <AlipayEntry />}
          {tab === "email" && (
            <EmailLoginForm
              onPending={(ticket) => setPending({ kind: "email", ticket })}
              onError={setError}
            />
          )}
          {tab === "phone" && (
            <PhoneLoginForm
              onPending={(ticket) => setPending({ kind: "phone", ticket })}
              onError={setError}
            />
          )}
          {tab === "password" && <PasswordLoginForm onError={setError} />}
        </div>

        {error && <p className="mt-3 text-xs text-rose-300">{error}</p>}

        {pending && (
          <PendingChoiceDialog pending={pending} onClose={() => setPending(null)} />
        )}

        <p className="mt-5 border-t border-white/[0.06] pt-4 text-[11px] leading-5 text-zinc-500">
          登录视为您已阅读并同意
          <span className="text-zinc-300">《云轻软求职服务条款》</span>和
          <span className="text-zinc-300">《隐私政策》</span>
        </p>
      </div>
    </AntdDark>
  );
}

/** 支付宝登录：整页跳授权，回来走回调 302 */
function AlipayEntry() {
  return (
    <div className="flex flex-col items-center gap-4 py-6">
      <ScanLine size={36} className="text-zinc-500" />
      <p className="text-center text-xs leading-5 text-zinc-500">
        使用支付宝 App 扫码或跳转授权完成登录。
      </p>
      <a
        href={alipayAuthorizeUrl(peekReturnTo())}
        className="w-full rounded-full bg-white px-3 py-2 text-center text-sm font-medium text-zinc-900 transition-colors hover:bg-zinc-200"
      >
        跳转支付宝授权
      </a>
    </div>
  );
}

function EmailLoginForm({
  onPending,
  onError,
}: {
  onPending: (ticket: string) => void;
  onError: (message: string) => void;
}) {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const { left, start } = useCodeCountdown();

  const send = async () => {
    if (!email.trim()) return;
    setBusy(true);
    onError("");
    try {
      await sendEmailCode(email.trim());
      start();
    } catch (cause) {
      onError(cause instanceof Error ? cause.message : "验证码发送失败");
    } finally {
      setBusy(false);
    }
  };

  const submit = async () => {
    if (!email.trim() || !code.trim()) return;
    setBusy(true);
    onError("");
    try {
      const outcome = await loginByEmailCode(email.trim(), code.trim());
      if (outcome.pendingTicket) onPending(outcome.pendingTicket);
    } catch (cause) {
      onError(cause instanceof Error ? cause.message : "登录失败");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-3">
        <Mail size={15} className="shrink-0 text-zinc-500" />
        <input
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="邮箱地址"
          className={INPUT_STYLE + " border-0 bg-transparent px-0 focus:border-0"}
        />
      </div>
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
          {left > 0 ? `${left}s` : "获取验证码"}
        </button>
      </div>
      <button type="button" disabled={busy || !email.trim() || code.length !== 6} onClick={submit} className={PRIMARY_STYLE}>
        登录
      </button>
    </div>
  );
}

function PhoneLoginForm({
  onPending,
  onError,
}: {
  onPending: (ticket: string) => void;
  onError: (message: string) => void;
}) {
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const { left, start } = useCodeCountdown();

  const send = async () => {
    if (!phone.trim()) return;
    setBusy(true);
    onError("");
    try {
      await sendPhoneCode(phone.trim(), "login");
      start();
    } catch (cause) {
      onError(cause instanceof Error ? cause.message : "验证码发送失败");
    } finally {
      setBusy(false);
    }
  };

  const submit = async () => {
    if (!phone.trim() || !code.trim()) return;
    setBusy(true);
    onError("");
    try {
      const outcome = await loginByPhoneCode(phone.trim(), code.trim());
      if (outcome.pendingTicket) onPending(outcome.pendingTicket);
    } catch (cause) {
      onError(cause instanceof Error ? cause.message : "登录失败");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-3">
        <Smartphone size={15} className="shrink-0 text-zinc-500" />
        <input
          type="tel"
          maxLength={11}
          value={phone}
          onChange={(event) => setPhone(event.target.value.replace(/\D/g, ""))}
          placeholder="手机号"
          className={INPUT_STYLE + " border-0 bg-transparent px-0 focus:border-0"}
        />
      </div>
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
          {left > 0 ? `${left}s` : "获取验证码"}
        </button>
      </div>
      <button type="button" disabled={busy || phone.length !== 11 || code.length !== 6} onClick={submit} className={PRIMARY_STYLE}>
        登录
      </button>
    </div>
  );
}

/** 密码登录：账号 / 手机号 / 邮箱 + 密码，附忘记密码（手机验证码重置） */
function PasswordLoginForm({ onError }: { onError: (message: string) => void }) {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [showReset, setShowReset] = useState(false);

  const submit = async () => {
    if (!identifier.trim() || !password) return;
    setBusy(true);
    onError("");
    try {
      await signInWithPassword(identifier.trim(), password);
    } catch (cause) {
      onError(cause instanceof Error ? cause.message : "登录失败");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <input
        type="text"
        value={identifier}
        onChange={(event) => setIdentifier(event.target.value)}
        placeholder="账号 / 手机号 / 邮箱"
        className={INPUT_STYLE}
      />
      <input
        type="password"
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        placeholder="密码"
        className={INPUT_STYLE}
      />
      <button type="button" disabled={busy || !identifier.trim() || !password} onClick={submit} className={PRIMARY_STYLE}>
        {busy ? "登录中…" : "登录"}
      </button>
      <button
        type="button"
        onClick={() => setShowReset(true)}
        className="self-end text-[11px] text-zinc-500 transition-colors hover:text-zinc-300"
      >
        忘记密码？
      </button>
      {showReset && <PasswordResetDialog onClose={() => setShowReset(false)} />}
    </div>
  );
}

/** 忘记密码：手机验证码验证后重置（账号须绑定了该手机号） */
function PasswordResetDialog({ onClose }: { onClose: () => void }) {
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { left, start } = useCodeCountdown();

  const send = async () => {
    if (phone.length !== 11) return;
    setBusy(true);
    setError("");
    try {
      await sendPhoneCode(phone, "password_reset");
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
      await resetPasswordByPhone(phone, code, newPassword);
      onClose();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "重置失败");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-zinc-900 p-5 shadow-2xl">
        <h3 className="text-sm font-medium text-white">重置密码</h3>
        <p className="mt-1 text-xs text-zinc-500">向账号绑定的手机号发送验证码，验证后设置新密码。</p>
        <div className="mt-4 flex flex-col gap-3">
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
          <input
            type="password"
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
            placeholder="新密码（8-64 位）"
            className={INPUT_STYLE}
          />
          {error && <p className="text-xs text-rose-300">{error}</p>}
          <button
            type="button"
            disabled={busy || phone.length !== 11 || code.length !== 6 || newPassword.length < 8}
            onClick={submit}
            className={PRIMARY_STYLE}
          >
            {busy ? "重置中…" : "重置密码"}
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * 「认不出账号」的选择框：绑定现有账号（验证现有账号的联系方式）或注册新账号。
 * 两条路的本质都是把待定的身份/邮箱/手机号落到一个明确的账号上，绝不静默建号。
 */
function PendingChoiceDialog({ pending, onClose }: { pending: Pending; onClose: () => void }) {
  const [mode, setMode] = useState<"bind" | "register">("bind");
  const [contact, setContact] = useState("");
  const [code, setCode] = useState("");
  const [nickname, setNickname] = useState("");
  // 落地页带来的邀请码先填上：好友口头报的 6 位也能在这里补
  const [inviteCode, setInviteCode] = useState(() => readReferral()?.code ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { left, start } = useCodeCountdown();

  // bind 模式下联系方式的通道按输入内容现场判断：含 @ 走邮箱，否则走短信
  const contactPlaceholder = "已有账号的邮箱" + (pending.kind === "identity" ? "或手机号" : "");

  const send = async () => {
    if (!contact.trim()) return;
    setBusy(true);
    setError("");
    try {
      // 输入的是手机号就走短信通道，否则走邮箱（身份待定时两者都允许）
      if (!contact.includes("@")) {
        await sendPhoneCode(contact.trim(), "bind");
      } else {
        await sendEmailCode(contact.trim());
      }
      start();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "验证码发送失败");
    } finally {
      setBusy(false);
    }
  };

  const finish = useCallback(
    async (action: () => Promise<Auth>) => {
      setBusy(true);
      setError("");
      try {
        await action();
        onClose();
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "操作失败");
      } finally {
        setBusy(false);
      }
    },
    [onClose],
  );

  const bind = async () => {
    if (!contact.trim() || code.length !== 6) return;
    await finish(async () => {
      if (pending.kind === "identity") {
        if (contact.includes("@")) {
          const emailTicket = await verifyEmailCode(contact.trim(), code.trim());
          return bindIdentityToEmail(pending.ticket, emailTicket);
        }
        const phoneTicket = await verifyPhoneCode(contact.trim(), code.trim());
        return bindIdentityToPhone(pending.ticket, phoneTicket);
      }
      if (pending.kind === "phone") {
        // 手机号待定 + 邮箱已有账号：直接让用户用邮箱验证码登录，再到个人中心绑手机号
        throw new Error("该邮箱已有账号，请先用邮箱验证码登录，再到个人中心绑定手机号");
      }
      throw new Error("该邮箱已有账号，请直接用验证码登录");
    });
  };

  const register = async () => {
    // 推广码只影响归因，无效时服务端静默忽略，不影响注册
    const code = inviteCode.trim().toUpperCase() || null;
    await finish(async () => {
      if (pending.kind === "identity") {
        return registerByIdentity(pending.ticket, nickname.trim() || undefined, code);
      }
      if (pending.kind === "phone") {
        return registerByPhone(pending.ticket, nickname.trim() || undefined, code);
      }
      return registerByEmail(pending.ticket, nickname.trim() || undefined, code);
    });
  };

  const sourceLabel =
    pending.kind === "identity" ? "当前扫码的账号" : pending.kind === "phone" ? "当前手机号" : "当前邮箱";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-zinc-900 p-5 shadow-2xl">
        <h3 className="text-sm font-medium text-white">还没有对应的账号</h3>
        <p className="mt-1 text-xs leading-5 text-zinc-500">
          {sourceLabel}还没有关联 Lynvora 账号。可以绑定到一个已有账号，或注册一个新账号。
        </p>

        <div className="mt-4 flex gap-1 rounded-full border border-white/10 bg-white/[0.03] p-1">
          <button type="button" onClick={() => setMode("bind")} className={`${TAB_STYLE} ${mode === "bind" ? TAB_ACTIVE : TAB_IDLE}`}>
            绑定现有账号
          </button>
          <button type="button" onClick={() => setMode("register")} className={`${TAB_STYLE} ${mode === "register" ? TAB_ACTIVE : TAB_IDLE}`}>
            注册新账号
          </button>
        </div>

        {error && <p className="mt-3 text-xs text-rose-300">{error}</p>}

        {mode === "bind" ? (
          <div className="mt-4 flex flex-col gap-3">
            <input
              type="text"
              value={contact}
              onChange={(event) => setContact(event.target.value)}
              placeholder={contactPlaceholder}
              className={INPUT_STYLE}
            />
            <div className="flex items-center gap-2">
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={code}
                onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))}
                placeholder="验证码"
                className={INPUT_STYLE}
              />
              <button
                type="button"
                disabled={busy || left > 0 || !contact.trim()}
                onClick={send}
                className="shrink-0 rounded-lg border border-white/15 px-3 py-2 text-xs text-zinc-300 transition-colors hover:border-white/30 hover:text-white disabled:opacity-50"
              >
                {left > 0 ? `${left}s` : "发送验证码"}
              </button>
            </div>
            <button
              type="button"
              disabled={busy || !contact.trim() || code.length !== 6}
              onClick={bind}
              className={PRIMARY_STYLE}
            >
              {busy ? "绑定中…" : "验证并绑定登录"}
            </button>
            <p className="text-[11px] leading-4 text-zinc-600">
              绑定后，{sourceLabel}将关联到验证的那个账号。
            </p>
          </div>
        ) : (
          <div className="mt-4 flex flex-col gap-3">
            <input
              type="text"
              value={nickname}
              onChange={(event) => setNickname(event.target.value)}
              placeholder="昵称（可不填）"
              maxLength={32}
              className={INPUT_STYLE}
            />
            <input
              type="text"
              value={inviteCode}
              onChange={(event) =>
                setInviteCode(
                  event.target.value.toUpperCase().replace(/[^0-9A-Z]/g, "").slice(0, 6),
                )
              }
              placeholder="邀请码（选填）"
              maxLength={6}
              className={`${INPUT_STYLE} font-mono tracking-[0.2em]`}
            />
            <button type="button" disabled={busy} onClick={register} className={PRIMARY_STYLE}>
              {busy ? "注册中…" : "注册新账号并登录"}
            </button>
            <p className="text-[11px] leading-4 text-zinc-600">
              注册后可在个人中心绑定邮箱/手机号、设置用户名（仅可设置一次）与密码。
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
