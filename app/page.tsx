import Link from "next/link";
import FadeContent from "@/components/FadeContent";
import HexHeroBackground from "@/components/hex-hero-background";
import SiteHeader from "@/components/site-header";
import HeroSection from "@/components/hero-section";
import EntryQrCards from "@/components/entry-qr-cards";

export default function Page() {
  return (
    <div className="relative flex min-h-dvh flex-col text-white">
      <HexHeroBackground />

      <FadeContent duration={600} className="w-full">
        <SiteHeader />
      </FadeContent>

      <HeroSection />

      {/* 扫码入口：小程序码由后台上传，App 下载码前端生成（指向 /download 落地页分流 iOS/安卓）。
          手机端整块隐藏——要扫码的那台设备不在这块屏幕前；换成 /download 直链，
          平板与桌面才展示二维码（hidden sm: = 只有 < 640px 的手机不展示）。 */}
      <FadeContent blur delay={300} duration={900} className="hidden w-full px-8 pb-24 sm:block">
        <section className="mx-auto max-w-3xl">
          <h2 className="text-center text-2xl font-semibold tracking-tight">扫码使用 Lynvora</h2>
          <p className="mx-auto mt-2 max-w-md text-center text-sm leading-6 text-zinc-400">
            微信、抖音小程序即开即用；App 支持 iOS 与安卓，扫码按手机自动分流。
          </p>
          <div className="mt-8">
            <EntryQrCards />
          </div>
        </section>
      </FadeContent>

      {/* 手机端没有「扫码给另一台设备」的场景，但下载 App 的需求还在：直链去落地页自行分流 */}
      <FadeContent blur delay={300} duration={900} className="w-full px-8 pb-24 sm:hidden">
        <section className="mx-auto max-w-3xl text-center">
          <h2 className="text-2xl font-semibold tracking-tight">下载 Lynvora App</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-zinc-400">
            iOS 与安卓自动识别；小程序请在微信 / 抖音内搜索「Lynvora」。
          </p>
          <Link
            href="/download"
            className="mt-6 inline-block rounded-full bg-white px-6 py-3 text-sm font-medium text-zinc-900 transition-colors hover:bg-zinc-200"
          >
            下载 App
          </Link>
        </section>
      </FadeContent>
    </div>
  );
}
