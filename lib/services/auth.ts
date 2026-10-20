"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { api, API_BASE, setTokenProvider, setUnauthorizedHandler } from "@/lib/http";
import type { AccountUser, Auth, WechatQr } from "@/lib/types/account";

export type { Auth };

/**
 * 登录态服务：一个 token + 它对应的那个人，外加认证相关的全部接口。
 *
 * <p>本文件就是全局用户信息的唯一真相源：任何一处 {@link updateUser} 或
 * {@link refreshAuth} 之后，所有读 {@link useAuth} / {@link useCurrentUser} 的
 * 组件（侧栏头像、账号弹窗、个人中心、后台侧栏……）同步刷新，不用各自请求。
 *
 * <p>不叫 session：前端持有的就是一串 token，放进 Authorization 请求头交给后端校验，
 * 没有 cookie、没有浏览器会话概念。后端内部那份登录态（Sa-Token 存在 Redis 里）是它
 * 自己的事，不在这里露名字，免得以后有人来找根本不存在的 cookie。
 *
 * <p>请求本身不在这里：发请求一律走 {@link @/lib/http} 的 api，本文件只管登录态与认证接口。
 * token 存 localStorage 而不是 httpOnly cookie，代价是 XSS 能读到它。要改成 cookie，
 * 得同时给后端开 sa-token 的 cookie 读写并处理跨站请求伪造，两边一起改，别只动这一头。
 */

const KEY = "lynvora.auth";
const RETURN_KEY = "lynvora.auth.returnTo";

/**
 * 被登录墙拦下时记下用户原本在看的页面，扫码成功后回跳过去。
 *
 * <p>只存站内路径：以 // 开头的值会被浏览器当协议相对 URL 解析，等于一个开放重定向。
 */
export function rememberReturnTo(path: string): void {
  if (!path.startsWith("/") || path.startsWith("//")) return;
  window.localStorage.setItem(RETURN_KEY, path);
}

/** 看一眼回跳目标，不销毁：二维码刷新多少次都还要用，真正换票成功才删 */
export function peekReturnTo(): string | null {
  return window.localStorage.getItem(RETURN_KEY);
}

/**
 * 取出并销毁回跳目标，给「在本页完成登录」的流程用（密码 / 验证码）。
 *
 * <p>扫码登录由后端按 state 直接 302 回目标页，走不到这里；但密码登录是就地 commit
 * 登录态，只有登录页的 GuestGuard 放行时才有机会跳走。取一次就删：留着的话，
 * 下次直接打开登录页会被这条旧路径截走。只认站内路径，// 开头等同开放重定向。
 */
export function takeReturnTo(fallback: string): string {
  const target = window.localStorage.getItem(RETURN_KEY);
  window.localStorage.removeItem(RETURN_KEY);
  if (!target || !target.startsWith("/") || target.startsWith("//")) return fallback;
  return target;
}

// undefined = 还没读，null = 读了确实没登录，两者不能合并成一个值
let cached: Auth | null | undefined;
const listeners = new Set<() => void>();

function commit(next: Auth | null) {
  cached = next;
  if (next) window.localStorage.setItem(KEY, JSON.stringify(next));
  else window.localStorage.removeItem(KEY);
  listeners.forEach((listener) => listener());
}

// 后端说 401（token 失效、被顶掉）时就地清登录态；断网 与 5xx 不碰，不让一次抖动把人踢下线
setUnauthorizedHandler(() => commit(null));

// token 给请求层现取：刷新页面、跨标签页换号都不丢 Authorization，也不用在本模块缓存副本
setTokenProvider(() => readStored()?.token ?? null);

function parse(raw: string | null): Auth | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Auth;
    return typeof value?.token === "string" && value?.user?.id != null ? value : null;
  } catch {
    return null;
  }
}

function readStored(): Auth | null {
  cached ??= parse(window.localStorage.getItem(KEY));
  return cached;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // 另一个标签页退出或换号登录后这边也得跟着变，否则两处显示两个身份
  const onStorage = (event: StorageEvent) => {
    if (event.key !== KEY) return;
    cached = undefined;
    listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function getSnapshot(): Auth | null {
  return readStored();
}

// 服务端没有 localStorage，登录态也不该进预渲染 HTML：给 null，hydration 后换成真值
function getServerSnapshot(): Auth | null {
  return null;
}

export function useAuth(): Auth | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/**
 * 当前登录者；未登录返回 null。
 *
 * <p>给只关心「这个人」的组件用（头像、昵称、手机号……），不用每次解构 auth.user。
 * 任何一处改了用户资料，这里跟着变——全局同步的入口就是它。
 */
export function useCurrentUser(): AccountUser | null {
  return useAuth()?.user ?? null;
}

/** 当前 token，没登录返回 null：给那些要手工拼请求头的地方（如 WebSocket 握手）用 */
export function currentToken(): string | null {
  return readStored()?.token ?? null;
}

/**
 * 就地修改当前登录者的资料并广播：改昵称、换头像只调一次，
 * 侧栏、账号弹窗、个人中心、后台侧栏所有读这份 store 的地方一起更新。
 *
 * <p>只动前端这份缓存，不回源、不写后端——持久化由调用方先调自己的接口，
 * 成功后再来这里同步内存；后端那侧改失败了别调它，界面会和库里不一致。
 */
export function updateUser(patch: Partial<AccountUser>): void {
  const current = readStored();
  if (!current) return;
  commit({ ...current, user: { ...current.user, ...patch } });
}

export async function signIn(username: string, password: string): Promise<Auth> {
  const result = await api<{ token: string; user: AccountUser }>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ username, password }),
  });
  const auth: Auth = { token: result.token, user: result.user };
  commit(auth);
  return auth;
}

/**
 * 用回调 302 带回的一次性 ticket 换真 token。
 *
 * <p>token 不走 URL 是刻意的：地址栏会留下历史记录，Referer 也可能带出去。
 * ticket 一次有效，失败只能重新扫码，不能拿同一张票重试。
 */
async function signInWithTicket(ticket: string): Promise<Auth> {
  const result = await api<{ token: string; user: AccountUser }>("/auth/wechat/exchange", {
    method: "POST",
    body: JSON.stringify({ ticket }),
  });
  const auth: Auth = { token: result.token, user: result.user };
  commit(auth);
  return auth;
}

/**
 * 拿本地 token 回源一次 /auth/me，刷新成库里最新的那个人：改了昵称或账号被禁，不该由前端缓存说了算。
 */
export async function refreshAuth(): Promise<Auth | null> {
  const current = readStored();
  if (!current) return null;
  try {
    const user = await api<AccountUser>("/auth/me");
    const next = { ...current, user };
    commit(next);
    return next;
  } catch {
    // 401 已由 http 层清掉登录态；其余错误（断网、5xx）保留现状返回
    return readStored();
  }
}

export async function signOut(): Promise<void> {
  try {
    if (readStored()) await api<void>("/auth/logout", { method: "POST" });
  } finally {
    // 后端没收到也清本地：登出失败却留着那把钥匙更糟
    commit(null);
  }
}

// 同一次进入页面只回源一次：守卫、后台登录页都可能要问"我到底算不算登录着"，
// 各打一次 /auth/me 就是同一件事问两遍
let inflight: Promise<Auth | null> | null = null;

export function refreshAuthOnce(): Promise<Auth | null> {
  inflight ??= refreshAuth().finally(() => {
    inflight = null;
  });
  return inflight;
}

/** 微信回调落地时地址上那张一次性 ticket；进行中的交接全局只做一次，重复挂载共用同一个 promise */
let handoff: Promise<Auth | null> | null = null;

function stripTicketFromUrl(): void {
  const url = new URL(window.location.href);
  if (!url.searchParams.has("ticket")) return;
  url.searchParams.delete("ticket");
  // 换完就把票从地址上摘掉：它一次有效，留在地址栏只会让人以为刷新可以重试
  window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
}

/**
 * 地址上的「待定身份票据」：扫码成功但微信/支付宝认不出账号时，
 * 回调 302 会带回它而不是登录 ticket。读出来并从地址上摘掉，由调用方
 * 弹「绑定现有账号 / 注册新账号」的选择框。
 */
export function takePendingIdentityTicket(): string | null {
  const url = new URL(window.location.href);
  const pending = url.searchParams.get("pending_ticket");
  if (!pending) return null;
  url.searchParams.delete("pending_ticket");
  window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
  return pending;
}

/**
 * 微信/支付宝扫码成功后，浏览器被 302 直接送回用户原来在看的那一页，地址上带着一次性 ticket。
 * 这里就地把它换成 token——受保护页面的守卫会等这次交接完成再接见（见 useAuthReady），
 * 所以不需要专门的中间页，用户感知不到这一跳。
 */
export function claimTicketHandoff(): Promise<Auth | null> {
  handoff ??= (async () => {
    const ticket = new URLSearchParams(window.location.search).get("ticket");
    if (!ticket) return null;
    // 先摘后换：票一次有效，换失败还停在一张死票链接上没有意义
    stripTicketFromUrl();
    try {
      const auth = await signInWithTicket(ticket);
      const target = peekReturnTo() ?? "/";
      window.localStorage.removeItem(RETURN_KEY);
      // 支付宝内嵌二维码场景：授权回调把整个流程落在 iframe 里。本地存储与顶层
      // 窗口同源共享，换完票让顶层窗口整体跳走，别把主站渲染在 iframe 里
      if (window.top && window.self !== window.top) {
        window.top.location.href = new URL(target, window.location.origin).href;
      }
      return auth;
    } catch {
      return null;
    }
  })().finally(() => {
    handoff = null;
  });
  return handoff;
}

/**
 * 会话是否已知，以及当前是谁。守卫类组件都从这里读，别再各自写一遍"检查中→再决定"。
 *
 * <p>就位要同时等两件事：本地 token 回源，以及地址上的微信 ticket 交接——
 * 后者没完成就放行，守卫会在换到 token 之前把人弹去登录页。
 */
export function useAuthReady(): { ready: boolean; auth: Auth | null } {
  const auth = useAuth();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;
    Promise.all([refreshAuthOnce(), claimTicketHandoff()]).finally(() => {
      if (alive) setReady(true);
    });
    return () => {
      alive = false;
    };
  }, []);

  return { ready, auth };
}

/** 扫码登录出二维码：returnTo 是登录成功后要回跳的站内路径，由后端存进 state */
export function fetchWechatQr(returnTo?: string | null): Promise<WechatQr> {
  const query = returnTo ? `?returnTo=${encodeURIComponent(returnTo)}` : "";
  return api<WechatQr>(`/auth/wechat/qrcode${query}`);
}

/* ===== 邮箱验证码登录与统一身份闭环 ===== */

/** 验证码登录出参：账号存在给 login，不存在给 pendingTicket 让用户选 */
export type EmailLoginOutcome = {
  login: { token: string; user: AccountUser } | null;
  pendingTicket: string | null;
};

/** 发送登录验证码（60 秒一条，后端限流） */
export function sendEmailCode(email: string): Promise<void> {
  return api<void>("/auth/email/code", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

/** 验证码登录：login 非空 = 直接登录；pendingTicket 非空 = 去选绑定或注册 */
export async function loginByEmailCode(email: string, code: string): Promise<EmailLoginOutcome> {
  const out = await api<EmailLoginOutcome>("/auth/email/login", {
    method: "POST",
    body: JSON.stringify({ email, code }),
  });
  if (out.login) {
    commit({ token: out.login.token, user: out.login.user });
  }
  return out;
}

/** 用已验证的邮箱注册新账号并登录 */
export async function registerByEmail(
  pendingTicket: string,
  nickname?: string,
  inviteCode?: string | null,
): Promise<Auth> {
  const result = await api<{ token: string; user: AccountUser }>("/auth/email/register", {
    method: "POST",
    body: JSON.stringify({ pendingTicket, nickname, inviteCode }),
  });
  const auth: Auth = { token: result.token, user: result.user };
  commit(auth);
  return auth;
}

/**
 * 扫码（微信/支付宝）带来的身份绑定到「已验证邮箱」所属的现有账号并登录。
 * 这是「邮箱不存在 → 绑定现有账号」那条路的落点。
 */
export async function bindIdentityToEmail(
  identityPendingTicket: string,
  emailPendingTicket: string,
): Promise<Auth> {
  const result = await api<{ token: string; user: AccountUser }>("/auth/identity/bind-to-email", {
    method: "POST",
    body: JSON.stringify({ identityPendingTicket, emailPendingTicket }),
  });
  const auth: Auth = { token: result.token, user: result.user };
  commit(auth);
  return auth;
}

/** 仅验证邮箱（不登录），给「绑定现有账号」流程签发待定票据 */
export function verifyEmailCode(email: string, code: string): Promise<string> {
  return api<string>("/auth/email/verify", {
    method: "POST",
    body: JSON.stringify({ email, code }),
  });
}

/** 用扫码身份直接注册新账号并登录（「不绑定，直接注册」那条路） */
export async function registerByIdentity(
  pendingTicket: string,
  nickname?: string,
  inviteCode?: string | null,
): Promise<Auth> {
  const result = await api<{ token: string; user: AccountUser }>("/auth/identity/register", {
    method: "POST",
    body: JSON.stringify({ pendingTicket, nickname, inviteCode }),
  });
  const auth: Auth = { token: result.token, user: result.user };
  commit(auth);
  return auth;
}

/** 支付宝登录是否可用（后台配置了登录回调地址才开） */
export function fetchAlipayAvailable(): Promise<boolean> {
  return api<boolean>("/auth/alipay/available");
}

/** 支付宝授权入口：浏览器整页跳过去，回来时走回调 302 */
export function alipayAuthorizeUrl(returnTo?: string | null): string {
  const query = returnTo ? `?returnTo=${encodeURIComponent(returnTo)}` : "";
  // 与其它接口共用同一个基址：覆盖成独立域名时，整页跳转也要跟过去
  return `${API_BASE}/auth/alipay/authorize${query}`;
}

/* ===== 个人中心：绑定管理 ===== */

/** 账号绑定概况：哪些登录凭据已就位 + 注销冷冻期状态 */
export type AccountBindings = {
  username: string | null;
  email: string | null;
  phone: string | null;
  wxBound: boolean;
  /** 注销冷冻期截止时间；null = 未申请注销 */
  deleteAt: string | null;
  /** 是否已设置密码（决定个人中心显示「设置密码」还是「修改密码」） */
  passwordSet: boolean;
};

export function fetchAccountBindings(): Promise<AccountBindings> {
  return api<AccountBindings>("/account/bindings");
}

/** 一次性设置用户名（设置后永久不可改，前端弹确认） */
export function setAccountUsername(username: string): Promise<void> {
  return api<void>("/account/username", {
    method: "POST",
    body: JSON.stringify({ username }),
  });
}

/** 用邮箱验证码票据绑定邮箱（已登录） */
export function bindAccountEmail(pendingTicket: string): Promise<void> {
  return api<void>("/account/email/bind", {
    method: "POST",
    body: JSON.stringify({ pendingTicket }),
  });
}

/** 给绑定邮箱发解绑验证码 */
export function sendUnbindEmailCode(): Promise<void> {
  return api<void>("/account/email/unbind/code", { method: "POST" });
}

/** 解绑邮箱：需先通过绑定邮箱的验证码验证 */
export function unbindAccountEmail(code: string): Promise<void> {
  return api<void>("/account/email/unbind", {
    method: "POST",
    body: JSON.stringify({ code }),
  });
}

export function bindAccountWechat(pendingTicket: string): Promise<void> {
  return api<void>("/account/wechat/bind", {
    method: "POST",
    body: JSON.stringify({ pendingTicket }),
  });
}

/** 给解绑微信的验证通道发验证码（短信通道未开通，仅邮箱可用） */
export function sendUnbindWechatCode(provider: "email" | "phone"): Promise<void> {
  return api<void>("/account/wechat/unbind/code", {
    method: "POST",
    body: JSON.stringify({ provider }),
  });
}

/** 解绑微信：需先通过绑定凭据（邮箱）的验证码验证身份 */
export function unbindAccountWechat(provider: "email" | "phone", code: string): Promise<void> {
  return api<void>("/account/wechat/unbind", {
    method: "POST",
    body: JSON.stringify({ provider, code }),
  });
}

/** 申请注销：进入 24 小时冷冻期，返回冷冻期截止时间 */
export function requestAccountDeletion(): Promise<string> {
  return api<string>("/account/deletion", { method: "POST" });
}

/** 撤销注销（冷冻期内） */
export function cancelAccountDeletion(): Promise<void> {
  return api<void>("/account/deletion", { method: "DELETE" });
}

export function bindAccountAlipay(pendingTicket: string): Promise<void> {
  return api<void>("/account/alipay/bind", {
    method: "POST",
    body: JSON.stringify({ pendingTicket }),
  });
}

export function unbindAccountAlipay(): Promise<void> {
  return api<void>("/account/alipay", { method: "DELETE" });
}

/* ===== 短信验证码登录 / 密码登录 / 登录方式开关 ===== */

/** 登录方式开关（登录页渲染 tab 的唯一依据） */
export type AuthMethods = {
  wechat: boolean;
  alipay: boolean;
  emailCode: boolean;
  phoneCode: boolean;
  password: boolean;
};

export function fetchAuthMethods(): Promise<AuthMethods> {
  return api<AuthMethods>("/auth/methods");
}

/** 发送手机验证码（scene: login / bind / password_reset） */
export function sendPhoneCode(phone: string, scene: string): Promise<void> {
  return api<void>("/auth/phone/code", {
    method: "POST",
    body: JSON.stringify({ phone, scene }),
  });
}

/** 手机验证码登录：login 非空 = 直接登录；pendingTicket 非空 = 去选绑定或注册 */
export async function loginByPhoneCode(
  phone: string,
  code: string,
): Promise<EmailLoginOutcome> {
  const out = await api<EmailLoginOutcome>("/auth/phone/login", {
    method: "POST",
    body: JSON.stringify({ phone, code }),
  });
  if (out.login) {
    commit({ token: out.login.token, user: out.login.user });
  }
  return out;
}

/** 用已验证的手机号注册新账号并登录 */
export async function registerByPhone(
  pendingTicket: string,
  nickname?: string,
  inviteCode?: string | null,
): Promise<Auth> {
  const result = await api<{ token: string; user: AccountUser }>("/auth/phone/register", {
    method: "POST",
    body: JSON.stringify({ pendingTicket, nickname, inviteCode }),
  });
  const auth: Auth = { token: result.token, user: result.user };
  commit(auth);
  return auth;
}

/** 仅验证手机号（不登录），给绑定流程签发待定票据 */
export function verifyPhoneCode(phone: string, code: string): Promise<string> {
  return api<string>("/auth/phone/verify", {
    method: "POST",
    body: JSON.stringify({ phone, code }),
  });
}

/** 扫码身份绑定到「已验证手机号」所属的现有账号并登录 */
export async function bindIdentityToPhone(
  identityPendingTicket: string,
  phonePendingTicket: string,
): Promise<Auth> {
  const result = await api<{ token: string; user: AccountUser }>("/auth/identity/bind-to-phone", {
    method: "POST",
    body: JSON.stringify({ identityPendingTicket, phonePendingTicket }),
  });
  const auth: Auth = { token: result.token, user: result.user };
  commit(auth);
  return auth;
}

/** 密码登录：标识符可以是 账号 / 手机号 / 邮箱 */
export async function signInWithPassword(identifier: string, password: string): Promise<Auth> {
  const result = await api<{ token: string; user: AccountUser }>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ username: identifier, password }),
  });
  const auth: Auth = { token: result.token, user: result.user };
  commit(auth);
  return auth;
}

/** 忘记密码：手机验证码验证后重置 */
export function resetPasswordByPhone(phone: string, code: string, newPassword: string): Promise<void> {
  return api<void>("/auth/password/reset", {
    method: "POST",
    body: JSON.stringify({ phone, code, newPassword }),
  });
}

/* ===== 个人中心：手机号与密码 ===== */

/** 给新手机号发绑定验证码 */
export function sendPhoneBindCode(phone: string): Promise<void> {
  return api<void>("/account/phone/bind/code", {
    method: "POST",
    body: JSON.stringify({ phone }),
  });
}

/** 绑定手机号（验证码验证后） */
export function bindAccountPhone(phone: string, code: string): Promise<void> {
  return api<void>("/account/phone/bind", {
    method: "POST",
    body: JSON.stringify({ phone, code }),
  });
}

/** 给绑定手机号发解绑验证码 */
export function sendUnbindPhoneCode(): Promise<void> {
  return api<void>("/account/phone/unbind/code", { method: "POST" });
}

/** 解绑手机号（验证码验证后） */
export function unbindAccountPhone(code: string): Promise<void> {
  return api<void>("/account/phone/unbind", {
    method: "POST",
    body: JSON.stringify({ code }),
  });
}

/** 首次设置密码：用户名已设置直接设；否则带绑定手机号的短信验证码 */
export function setAccountPassword(newPassword: string, code?: string): Promise<void> {
  return api<void>("/account/password/set", {
    method: "POST",
    body: JSON.stringify({ code, newPassword }),
  });
}

/** 修改密码·发邮箱验证码（首选通道） */
export function sendPasswordEmailCode(): Promise<void> {
  return api<void>("/account/password/email-code", { method: "POST" });
}

/** 修改密码·发短信验证码（备选通道） */
export function sendPasswordPhoneCode(): Promise<void> {
  return api<void>("/account/password/phone-code", { method: "POST" });
}

/** 修改密码：channel = email / phone / old（邮箱手机都没绑时的兜底） */
export function changeAccountPassword(payload: {
  channel: "email" | "phone" | "old";
  code?: string;
  oldPassword?: string;
  newPassword: string;
}): Promise<void> {
  return api<void>("/account/password/change", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
