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

      {/* 扫码入口：小程序码由后台上传，App 下载码前端生成（指向 /download 落地页分流 iOS/安卓） */}
      <FadeContent blur delay={300} duration={900} className="w-full px-8 pb-24">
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
    </div>
  );
}
