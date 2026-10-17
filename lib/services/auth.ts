"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { api, setTokenProvider, setUnauthorizedHandler } from "@/lib/http";
import type { AccountUser, Auth, WechatQr } from "@/lib/types/account";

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
 * 微信扫码成功后，浏览器被 302 直接送回用户原来在看的那一页，地址上带着一次性 ticket。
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
      window.localStorage.removeItem(RETURN_KEY);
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
