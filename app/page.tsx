import Image from "next/image";
import Link from "next/link";
import FadeContent from "@/components/FadeContent";
import HexHeroBackground from "@/components/hex-hero-background";

export default function Page() {
  return (
    <div className="relative flex min-h-dvh flex-col text-white">
      <HexHeroBackground />

      <FadeContent duration={600} className="w-full">
        <header className="flex items-center justify-between px-8 py-6">
          <div className="flex items-center gap-3">
            <Image src="/logo.png" alt="Lynvora" width={28} height={28} priority />
            <span className="text-lg font-semibold tracking-tight">Lynvora</span>
          </div>
          <nav className="flex items-center gap-6 text-sm text-zinc-300">
            <Link href="/chat" className="transition-colors hover:text-white">
              进入应用
            </Link>
            <Link href="/login" className="transition-colors hover:text-white">
              登录
            </Link>
          </nav>
        </header>
      </FadeContent>

      <main className="flex flex-1 flex-col items-center justify-center px-8 pb-24 text-center">
        <FadeContent blur delay={150} duration={900} className="flex flex-col items-center">
          <h1 className="max-w-3xl text-5xl font-semibold leading-tight tracking-tight sm:text-6xl">
            让界面拥有真实材质。
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-zinc-400">
            Lynvora 用 WebGPU 着色器实时渲染玻璃、流体与光，每一帧都在你的 GPU 上计算。
          </p>
          <div className="mt-10 flex items-center gap-4">
            <Link
              href="/chat"
              className="rounded-full bg-white px-6 py-3 text-sm font-medium text-zinc-900 transition-colors hover:bg-zinc-200"
            >
              开始使用
            </Link>
            <Link
              href="/login"
              className="rounded-full border border-white/25 px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-white/10"
            >
              登录
            </Link>
          </div>
        </FadeContent>
      </main>
    </div>
  );
}
