"use client";

import { api } from "@/lib/http";
import type { AccountUser } from "@/lib/types/account";
import type {
  CompanyOption,
  CompanyRow,
  DashboardOverview,
  PageResult,
  PositionRow,
  RoleRow,
} from "@/lib/types/console";

/**
 * 后台接口：账号、角色、招录主体、岗位的增删改查。
 *
 * <p>与 types/console.ts 的形状契约配对：那边声明「数据长什么样」，这边负责「怎么取」。
 * 请求统一走 @/lib/http 的 api，不要在这里直接 fetch。
 */

/** 账号分页。keyword 走后端昵称/登录名的模糊匹配，空则不传（不传比传空串少一次歧义） */
export function fetchUsers(keyword: string, pageNum: number, pageSize = 20) {
  const query = keyword.trim() ? `&keyword=${encodeURIComponent(keyword.trim())}` : "";
  return api<PageResult<AccountUser>>(`/user?pageNum=${pageNum}&pageSize=${pageSize}${query}`);
}

/** 启用/禁用账号。禁用可逆，不是删除 */
export function setUserEnabled(id: string, enabled: boolean) {
  return api<void>(`/user/${id}/status?enabled=${enabled}`, { method: "PATCH" });
}

export function fetchRoles() {
  return api<RoleRow[]>("/role");
}

export function createRole(body: { code: string; name: string; remark?: string }) {
  return api<RoleRow>("/role", { method: "POST", body: JSON.stringify(body) });
}

/** 某人当前启用中的角色码 */
export function fetchUserRoles(userId: string) {
  return api<string[]>(`/user/${userId}/roles`);
}

export function grantUserRole(userId: string, roleId: string) {
  return api<void>(`/user/${userId}/roles/${roleId}`, { method: "POST" });
}

export function revokeUserRole(userId: string, roleId: string) {
  return api<void>(`/user/${userId}/roles/${roleId}`, { method: "DELETE" });
}

export function fetchCompanies(keyword: string, pageNum: number, pageSize = 20) {
  const query = keyword.trim() ? `&keyword=${encodeURIComponent(keyword.trim())}` : "";
  return api<PageResult<CompanyRow>>(`/company?pageNum=${pageNum}&pageSize=${pageSize}${query}`);
}

/** 岗位表单的下拉用：只给启用中的主体，字段精简 */
export function fetchCompanyOptions() {
  return api<CompanyOption[]>("/company/options");
}

export function upsertCompany(body: Partial<CompanyRow>) {
  return api<CompanyRow>("/company", { method: "POST", body: JSON.stringify(body) });
}

export function setCompanyStatus(id: string, status: number) {
  return api<void>(`/company/${id}/status?status=${status}`, { method: "PATCH" });
}

export function removeCompany(id: string) {
  return api<void>(`/company/${id}`, { method: "DELETE" });
}

export function fetchPositions(keyword: string, pageNum: number, pageSize = 20) {
  const query = keyword.trim() ? `&keyword=${encodeURIComponent(keyword.trim())}` : "";
  return api<PageResult<PositionRow>>(`/position?pageNum=${pageNum}&pageSize=${pageSize}${query}`);
}

export function upsertPosition(body: Partial<PositionRow>) {
  return api<PositionRow>("/position", { method: "POST", body: JSON.stringify(body) });
}

export function setPositionStatus(id: string, status: number) {
  return api<void>(`/position/${id}/status?status=${status}`, { method: "PATCH" });
}

export function removePosition(id: string) {
  return api<void>(`/position/${id}`, { method: "DELETE" });
}

/**
 * 仪表盘：一个请求拿一屏。
 *
 * <p>金额与计数在这里统一 Number() 归一化——后端全局把 Long 序列化成字符串
 * （雪花 ID 防精度丢失），统计字段虽然已经改用 int，但只要哪天有人加了个 long，
 * 前端不会在 `+` 的地方静默拼成字符串。归一化只做一次，页面拿到的就是纯数字。
 */
export async function fetchDashboard(days: 7 | 30): Promise<DashboardOverview> {
  const raw = await api<DashboardOverview>(`/admin/dashboard?days=${days}`);
  const n = (value: unknown) => Number(value ?? 0);
  return {
    generatedAt: String(raw.generatedAt ?? ""),
    days: n(raw.days),
    kpi: {
      userTotal: n(raw.kpi.userTotal),
      newUsers: n(raw.kpi.newUsers),
      prevNewUsers: n(raw.kpi.prevNewUsers),
      newUsersToday: n(raw.kpi.newUsersToday),
      newUsersYesterday: n(raw.kpi.newUsersYesterday),
      paidAmount: n(raw.kpi.paidAmount),
      prevPaidAmount: n(raw.kpi.prevPaidAmount),
      paidAmountToday: n(raw.kpi.paidAmountToday),
      paidAmountYesterday: n(raw.kpi.paidAmountYesterday),
      paidOrders: n(raw.kpi.paidOrders),
      activeMembers: n(raw.kpi.activeMembers),
      membersExpiring7d: n(raw.kpi.membersExpiring7d),
      renewRemindMembers: n(raw.kpi.renewRemindMembers),
    },
    points: (raw.points ?? []).map((point) => ({
      date: String(point.date),
      users: n(point.users),
      revenue: n(point.revenue),
    })),
    funnel: {
      registered: n(raw.funnel.registered),
      profiled: n(raw.funnel.profiled),
      chatted: n(raw.funnel.chatted),
      applied: n(raw.funnel.applied),
      paid: n(raw.funnel.paid),
    },
    ai: {
      turns: n(raw.ai.turns),
      credits: n(raw.ai.credits),
      revenue: n(raw.ai.revenue),
      cost: n(raw.ai.cost),
      profit: n(raw.ai.profit),
      costEstimated: raw.ai.costEstimated === true,
      models: (raw.ai.models ?? []).map((model) => ({
        code: String(model.code),
        name: String(model.name),
        turns: n(model.turns),
        credits: n(model.credits),
        cost: n(model.cost),
      })),
    },
    content: {
      positionsOnline: n(raw.content.positionsOnline),
      closing7d: n(raw.content.closing7d),
      expiredOnline: n(raw.content.expiredOnline),
      companies: n(raw.content.companies),
      cities: n(raw.content.cities),
      newPositions7d: n(raw.content.newPositions7d),
    },
    attention: (raw.attention ?? []).map((item) => ({
      key: String(item.key),
      level: item.level,
      count: n(item.count),
      detail: String(item.detail ?? ""),
    })),
    recent: (raw.recent ?? []).map((item) => ({
      type: item.type,
      at: String(item.at),
      title: String(item.title),
      detail: String(item.detail ?? ""),
    })),
  };
}
