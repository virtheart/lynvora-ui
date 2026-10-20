"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BadgeCheck,
  Briefcase,
  Check,
  ChevronDown,
  GraduationCap,
  Link2,
  Megaphone,
  MessagesSquare,
  PenLine,
  QrCode,
  Share2,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import Panel from "@/components/panel";
import { rememberReturnTo, useAuth } from "@/lib/services/auth";
import {
  fetchPartnerCommissions,
  fetchPartnerPayouts,
  fetchPartnerProfile,
  inviteLinkFor,
  readReferral,
  type PartnerCommission,
  type PartnerPayout,
  type PartnerProfile,
  type Referral,
} from "@/lib/services/partner";
import CopyButton from "./copy-button";
import InvitePanel from "./invite-panel";

const BTN_PRIMARY =
  "inline-flex items-center justify-center gap-1.5 rounded-full bg-white px-5 py-2.5 text-sm font-medium text-zinc-900 transition-colors hover:bg-zinc-200";
const BTN_GHOST =
  "inline-flex items-center justify-center gap-1.5 rounded-full border border-white/15 px-5 py-2.5 text-sm text-zinc-200 transition-colors hover:border-white/30 hover:bg-white/5";

const GLOW =
  "radial-gradient(120% 130% at 8% 0%, rgba(37,99,235,0.30), transparent 55%), radial-gradient(90% 100% at 92% 8%, rgba(139,92,246,0.24), transparent 60%), radial-gradient(70% 80% at 60% 110%, rgba(14,165,233,0.16), transparent 65%)";

const GRID =
  "linear-gradient(to right, rgba(255,255,255,0.16) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.16) 1px, transparent 1px)";

/** 归因提示只认一天内的记录：翻出一周前的 ref 还挂条横幅，会让人以为自己在被追踪 */
const REF_BANNER_WINDOW_MS = 24 * 60 * 60 * 1000;

const STEPS = [
  {
    icon: Link2,
    title: "生成专属链接",
    body: "登录后在推广面板拿到 6 位邀请码、专属链接和二维码，跟账号绑定，换设备也不会变。",
  },
  {
    icon: Share2,
    title: "分享给需要的人",
    body: "微信、朋友圈、求职群、同事群都能发；对方打开链接照常浏览岗位并注册，不需要额外步骤。",
  },
  {
    icon: Check,
    title: "累积推广记录",
    body: "好友完成注册即记录一次有效邀请；开通或续费会员并完成支付后，佣金自动进入待结算。",
  },
];

// 等级门槛与费率与后端 PartnerServiceImpl.LEVELS 保持一致；改价改档两边一起改
const PLANS = [
  {
    name: "推广达人",
    requirement: "开通即加入",
    rate: "20%",
    perks: ["专属邀请码与链接", "基础分享文案包", "按月结算推广奖励"],
    featured: false,
  },
  {
    name: "金牌伙伴",
    requirement: "累计 10 位有效注册",
    rate: "25%",
    perks: ["推广达人全部权益", "进阶素材与活动海报", "优先客服通道"],
    featured: true,
  },
  {
    name: "城市合伙人",
    requirement: "累计 50 位，或社群规模 500+",
    rate: "30%",
    perks: ["金牌伙伴全部权益", "1v1 对接与联合活动", "定制邀请落地页"],
    featured: false,
  },
];

const AUDIENCE = [
  {
    icon: GraduationCap,
    title: "在校生 / 应届生",
    body: "同学都在投简历，一次群分享就能帮到一圈人，也顺便攒下自己的第一笔推广记录。",
  },
  {
    icon: Briefcase,
    title: "职场人",
    body: "内推群、前同事群里的求职需求最真实，转个链接比发十句「有需要找我」管用。",
  },
  {
    icon: MessagesSquare,
    title: "社群主理人",
    body: "求职、考公考研、留学归国群都需要靠谱工具，长期置顶一条链接就有持续转化。",
  },
  {
    icon: PenLine,
    title: "内容创作者",
    body: "简历、面试、职业规划这类内容天然适合带链接，读者从「看完」到「用上」只差一步。",
  },
];

const TEMPLATES = [
  {
    tag: "朋友圈",
    text: "最近在用 Lynvora 找工作：岗位匹配、简历修改、投递进度都在一个地方，AI 会替你盯着每一步。用我的邀请链接注册，少走点弯路 → {{link}}",
  },
  {
    tag: "求职群",
    text: "给还在投简历的同学安利一个工具：Lynvora，AI 帮你筛岗位、改简历、跟进度，微信小程序就能直接用。我的专属链接 → {{link}}",
  },
  {
    tag: "一对一私聊",
    text: "你不是在找实习吗？先试试 Lynvora，把简历过一遍 AI 再投，命中率高不少。链接给你 → {{link}}",
  },
];

const FAQ = [
  {
    q: "现在分享就能拿到奖励吗？",
    a: "可以。好友通过你的链接首次注册后，邀请记录立即生效；好友开通或续费会员并完成支付后，佣金按你当时的等级比例进入待结算。",
  },
  {
    q: "什么样的邀请算有效？",
    a: "通过你的链接首次注册 Lynvora 的新用户算一次有效邀请。同一手机号、同一微信或同一设备重复注册不计入；已经注册过的老用户点链接登录，也不会算作你的邀请。",
  },
  {
    q: "奖励怎么计算、什么时候发？",
    a: "按好友会员订单的实付金额乘以你下单时的等级费率计算。佣金先进入待结算，按月结算后进入可提现余额；满 20 元可申请提现，运营在 3 个工作日内打款。订单发生退款时，对应佣金会冲正。",
  },
  {
    q: "可以邀请自己或小号吗？",
    a: "不可以。自邀、批量注册、伪造身份等行为会被剔除推广记录并取消资格，已产生的奖励也会被追回。",
  },
  {
    q: "邀请码会过期或被人抢走吗？",
    a: "邀请码由服务端生成并与你的账号一一绑定，长期有效，不会重复分配给其他人；换设备登录看到的也是同一个码。",
  },
  {
    q: "需要签约才能成为代理吗？",
    a: "不需要。登录即可拿到专属链接并开始累计邀请与佣金；企业合作、校园团队等城市合伙人级别的合作可以联系客服单独对接。",
  },
];

function SectionHead({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description?: string;
}) {
  return (
    <div className="max-w-2xl">
      <p className="text-[11px] font-medium tracking-[0.22em] text-zinc-500 uppercase">{eyebrow}</p>
      <h2 className="mt-2 text-xl font-semibold tracking-tight text-white sm:text-2xl">{title}</h2>
      {description && (
        <p className="mt-2 text-[13px] leading-6 text-zinc-400">{description}</p>
      )}
    </div>
  );
}

function scrollToInvite() {
  document.getElementById("invite-panel")?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function scrollToPlans() {
  document.getElementById("plans")?.scrollIntoView({ behavior: "smooth", block: "start" });
}

/**
 * 推广伙伴（代理）宣传页。
 *
 * <p>匿名可读：先讲清楚「分享能换来什么」，登录墙只挡在「领取专属链接」这一步后面。
 * 登录态读本地 token（服务端拿不到），所以整页是客户端组件；页面本身不进受保护前缀。
 */
export default function AgentView() {
  const auth = useAuth();
  const router = useRouter();
  const [referral, setReferral] = useState<Referral | null>(null);
  const [profile, setProfile] = useState<PartnerProfile | null>(null);
  const [commissions, setCommissions] = useState<PartnerCommission[]>([]);
  const [payouts, setPayouts] = useState<PartnerPayout[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // localStorage 只能在挂载后读：SSR 阶段读不到，直接渲染会 hydration 不一致。
  // 时间判断也放在这里——渲染期调 Date.now() 会被 react-hooks/purity 拦下
  useEffect(() => {
    void (async () => {
      const record = readReferral();
      if (!record) return;
      if (Date.now() - new Date(record.at).getTime() > REF_BANNER_WINDOW_MS) return;
      setReferral(record);
    })();
  }, []);

  // 邀请码与统计都来自服务端：登录态变化时（登录 / 换号 / 退出）重新取一次；
  // 提现成功后也复用它刷新余额与流水。
  const userId = auth?.user.id;
  const loadPanel = useCallback(async () => {
    if (!userId) {
      setProfile(null);
      setCommissions([]);
      setPayouts([]);
      setError("");
      return;
    }
    setLoading(true);
    try {
      const [nextProfile, nextCommissions, nextPayouts] = await Promise.all([
        fetchPartnerProfile(),
        fetchPartnerCommissions(5),
        fetchPartnerPayouts(5),
      ]);
      setProfile(nextProfile);
      setCommissions(nextCommissions);
      setPayouts(nextPayouts);
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "推广面板读取失败");
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    void (async () => {
      await loadPanel();
    })();
  }, [loadPanel]);

  const code = auth ? profile?.inviteCode ?? null : null;
  const link = code ? inviteLinkFor(code) : null;

  const goLogin = () => {
    rememberReturnTo("/agent");
    router.push("/login");
  };

  return (
    <div className="flex flex-col gap-8 p-4 lg:p-8">
      {referral && (
        <div className="flex items-center gap-2 rounded-xl border border-accent/30 bg-accent/10 px-3 py-2 text-[12px] leading-5 text-sky-100">
          <UserPlus size={14} className="shrink-0" />
          <span>
            {"你通过邀请码 "}
            <span className="font-mono tracking-wider">{referral.code}</span>
            {" 的邀请来到 Lynvora。"}
          </span>
        </div>
      )}

      {/* ===== 主视觉 ===== */}
      <section className="relative overflow-hidden rounded-2xl border border-white/10">
        <div aria-hidden className="pointer-events-none absolute inset-0" style={{ backgroundImage: GLOW }} />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.14]"
          style={{
            backgroundImage: GRID,
            backgroundSize: "44px 44px",
            maskImage: "radial-gradient(90% 80% at 18% 0%, #000 10%, transparent 72%)",
            WebkitMaskImage: "radial-gradient(90% 80% at 18% 0%, #000 10%, transparent 72%)",
          }}
        />
        <div className="relative p-6 sm:p-10">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-[11px] text-zinc-200">
            <Megaphone size={12} />
            Lynvora Partner · 代理推广计划
          </span>

          <h1 className="mt-5 max-w-2xl text-3xl leading-[1.18] font-semibold tracking-tight text-white sm:text-5xl sm:leading-[1.12]">
            把 Lynvora 推荐给
            <br />
            正在找工作的那个人。
          </h1>
          <p className="mt-4 max-w-xl text-[13px] leading-6 text-zinc-300/90 sm:text-sm sm:leading-7">
            {"生成专属邀请码与链接，分享给同学、同事和求职社群。好友通过你的链接注册 Lynvora，你就能累积推广记录，并按伙伴等级获得会员返佣。"}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            {auth ? (
              <>
                {link ? (
                  <CopyButton value={link} className={BTN_PRIMARY}>
                    复制我的邀请链接
                  </CopyButton>
                ) : (
                  <button type="button" onClick={scrollToInvite} className={BTN_PRIMARY}>
                    查看我的邀请链接
                    <ArrowRight size={14} />
                  </button>
                )}
                <button type="button" onClick={scrollToInvite} className={BTN_GHOST}>
                  查看推广面板
                </button>
              </>
            ) : (
              <>
                <button type="button" onClick={goLogin} className={BTN_PRIMARY}>
                  登录，获取专属链接
                  <ArrowRight size={14} />
                </button>
                <button type="button" onClick={scrollToPlans} className={BTN_GHOST}>
                  先看奖励规则
                </button>
              </>
            )}
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] text-zinc-400">
            <span className="flex items-center gap-1.5">
              <BadgeCheck size={13} />
              无需申请，登录即得链接
            </span>
            <span className="flex items-center gap-1.5">
              <QrCode size={13} />
              链接、二维码随手转发
            </span>
            <span className="flex items-center gap-1.5">
              <ShieldCheck size={13} />
              只对首次注册生效
            </span>
          </div>
        </div>
      </section>

      {/* ===== 我的推广面板 ===== */}
      <InvitePanel
        profile={profile}
        commissions={commissions}
        payouts={payouts}
        loading={loading}
        error={error}
        onRefresh={() => void loadPanel()}
      />

      {/* ===== 怎么做 ===== */}
      <section>
        <SectionHead
          eyebrow="How it works"
          title="三步开始，不用等开通"
          description="没有申请表单，也没有粉丝量门槛。登录、复制、分享，剩下的交给链接。"
        />
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          {STEPS.map((step, index) => {
            const Icon = step.icon;
            return (
              <Panel key={step.title} className="p-5">
                <p className="font-mono text-[11px] tracking-[0.24em] text-accent">
                  0{index + 1}
                </p>
                <h3 className="mt-2 flex items-center gap-2 text-sm font-medium text-white">
                  <Icon size={15} className="text-zinc-400" />
                  {step.title}
                </h3>
                <p className="mt-2 text-[12px] leading-5 text-zinc-400">{step.body}</p>
              </Panel>
            );
          })}
        </div>
      </section>

      {/* ===== 等级与返佣 ===== */}
      <section id="plans" className="scroll-mt-4">
        <SectionHead
          eyebrow="Rewards"
          title="伙伴等级与返佣"
          description="等级按累计有效邀请自动升级。返佣按好友首次开通会员的实付金额计算，按月结算。"
        />
        <div className="mt-5 grid gap-3 lg:grid-cols-3">
          {PLANS.map((plan) => (
            <Panel
              key={plan.name}
              className={`relative flex flex-col p-5 ${
                plan.featured ? "border-accent/40 bg-accent/[0.07]" : ""
              }`}
            >
              {plan.featured && (
                <span className="absolute top-4 right-4 rounded-full border border-accent/40 bg-accent/15 px-2 py-0.5 text-[10px] text-sky-200">
                  当前推荐
                </span>
              )}
              <h3 className="text-sm font-medium text-white">{plan.name}</h3>
              <p className="mt-1 text-[11px] text-zinc-500">{plan.requirement}</p>
              <div className="mt-4 flex items-baseline gap-1.5">
                <span className="text-3xl leading-9 font-semibold tracking-tight text-white">
                  {plan.rate}
                </span>
                <span className="text-[11px] text-zinc-400">会员返佣</span>
              </div>
              <ul className="mt-4 flex flex-col gap-2 border-t border-white/[0.06] pt-4">
                {plan.perks.map((perk) => (
                  <li key={perk} className="flex items-start gap-2 text-[12px] leading-5 text-zinc-300">
                    <Check size={14} className="mt-0.5 shrink-0 text-accent" />
                    {perk}
                  </li>
                ))}
              </ul>
            </Panel>
          ))}
        </div>
        <p className="mt-3 text-[11px] leading-5 text-zinc-500">
          等级按累计有效邀请自动升级；返佣比例以下单时的等级为准，充值额度订单不计佣。
        </p>
      </section>

      {/* ===== 适合谁 ===== */}
      <section>
        <SectionHead
          eyebrow="Who it's for"
          title="这些人分享起来最顺手"
          description="不需要是 KOL。你身边刚好有人在找工作，这条链接就有意义。"
        />
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {AUDIENCE.map((item) => {
            const Icon = item.icon;
            return (
              <Panel key={item.title} className="p-4">
                <Icon size={18} className="text-zinc-400" />
                <h3 className="mt-3 text-[13px] font-medium text-white">{item.title}</h3>
                <p className="mt-1.5 text-[12px] leading-5 text-zinc-400">{item.body}</p>
              </Panel>
            );
          })}
        </div>
      </section>

      {/* ===== 分享文案 ===== */}
      <section>
        <SectionHead
          eyebrow="Material kit"
          title="直接可用的分享文案"
          description={
            auth
              ? "每条都已经带上你的专属链接，复制就能发。"
              : "登录后这些文案会自动带上你的专属链接；现在复制到的是通用版本。"
          }
        />
        <div className="mt-5 grid gap-3 lg:grid-cols-3">
          {TEMPLATES.map((template) => {
            const text = template.text.replace(
              "{{link}}",
              link ?? "（登录后这里会换成你的专属链接）",
            );
            return (
              <Panel key={template.tag} className="flex flex-col p-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] text-zinc-400">
                    {template.tag}
                  </span>
                  <CopyButton
                    value={text}
                    className="rounded-full px-2 py-1 text-[11px] text-zinc-400 hover:bg-white/[0.06] hover:text-white"
                    copiedLabel="已复制"
                  >
                    复制
                  </CopyButton>
                </div>
                <p className="mt-3 flex-1 text-[12px] leading-6 text-zinc-300">{text}</p>
              </Panel>
            );
          })}
        </div>
      </section>

      {/* ===== 常见问题 ===== */}
      <section>
        <SectionHead eyebrow="FAQ" title="你可能想知道" />
        <div className="mt-4 overflow-hidden rounded-xl border border-white/10">
          {FAQ.map((item, index) => (
            <details
              key={item.q}
              className={`group bg-white/[0.02] px-4 py-3.5 ${
                index > 0 ? "border-t border-white/[0.06]" : ""
              }`}
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[13px] text-zinc-200 [&::-webkit-details-marker]:hidden">
                {item.q}
                <ChevronDown
                  size={15}
                  className="shrink-0 text-zinc-500 transition-transform group-open:rotate-180"
                />
              </summary>
              <p className="mt-2 pr-6 text-[12px] leading-6 text-zinc-400">{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* ===== 结尾 CTA ===== */}
      <section className="relative overflow-hidden rounded-2xl border border-white/10 p-6 text-center sm:p-10">
        <div aria-hidden className="pointer-events-none absolute inset-0" style={{ backgroundImage: GLOW }} />
        <div className="relative">
          <h2 className="text-xl font-semibold tracking-tight text-white sm:text-2xl">
            现在就把链接发出去
          </h2>
          <p className="mx-auto mt-2 max-w-md text-[13px] leading-6 text-zinc-300/90">
            秋招不等人。把 Lynvora 发给正在找工作的朋友，既是帮忙，也是在为自己的推广记录起步。
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            {auth ? (
              link ? (
                <CopyButton value={link} className={BTN_PRIMARY}>
                  复制我的邀请链接
                </CopyButton>
              ) : (
                <button type="button" onClick={scrollToInvite} className={BTN_PRIMARY}>
                  查看我的邀请链接
                </button>
              )
            ) : (
              <button type="button" onClick={goLogin} className={BTN_PRIMARY}>
                登录，获取专属链接
                <ArrowRight size={14} />
              </button>
            )}
            <button type="button" onClick={scrollToInvite} className={BTN_GHOST}>
              查看推广面板
            </button>
          </div>
        </div>
      </section>

      <p className="text-[11px] leading-5 text-zinc-500">
        <span className="text-zinc-400">说明：</span>
        {"推广伙伴已开放：邀请关系在好友首次注册时建立，佣金按会员订单实付金额与下单时等级费率计算，退款会自动冲正。自邀、批量注册、伪造身份等行为不计入推广记录，已产生的奖励会被追回。规则调整会提前在站内公告，最终以《推广伙伴协议》为准。"}
      </p>
    </div>
  );
}
