"use client";

import Link from "next/link";
import FadeContent from "@/components/FadeContent";
import { useAuth } from "@/lib/services/auth";

/**
 * 首页主视觉：一句话说清产品 + 按登录态给 CTA。
 *
 * <p>未登录的主按钮去岗位市场（/jobs 是获客入口，匿名可看，不该先撞登录墙）；
 * 已登录的直接进应用。文案讲的是产品本身——AI 求职助手，不是演示用的着色器。
 */
export default function HeroSection() {
  const auth = useAuth();

  return (
    <main className="flex flex-1 flex-col items-center justify-center px-8 pb-24 text-center">
      <FadeContent blur delay={150} duration={900} className="flex flex-col items-center">
        <h1 className="max-w-3xl text-5xl font-semibold leading-tight tracking-tight sm:text-6xl">
          让 AI 替你盯完求职的每一步。
        </h1>
        <p className="mt-6 max-w-xl text-lg leading-8 text-zinc-400">
          岗位匹配、简历修改、投递进展——Lynvora 用一个 AI
          助手把这些串起来。微信小程序、抖音小程序和 App 数据同步，换设备不丢进度。
        </p>
        <div className="mt-10 flex items-center gap-4">
          {auth ? (
            <>
              <Link
                href="/chat"
                className="rounded-full bg-white px-6 py-3 text-sm font-medium text-zinc-900 transition-colors hover:bg-zinc-200"
              >
                进入应用
              </Link>
              <Link
                href="/account"
                className="rounded-full hairline hairline-strong px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-white/10"
              >
                我的账户
              </Link>
            </>
          ) : (
            <>
              <Link
                href="/jobs"
                className="rounded-full bg-white px-6 py-3 text-sm font-medium text-zinc-900 transition-colors hover:bg-zinc-200"
              >
                去看看岗位
              </Link>
              <Link
                href="/login"
                className="rounded-full hairline hairline-strong px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-white/10"
              >
                登录
              </Link>
            </>
          )}
        </div>
      </FadeContent>
    </main>
  );
}
