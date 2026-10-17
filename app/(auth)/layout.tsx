import Image from "next/image";
import Link from "next/link";
import GlassBackground from "@/components/GlassBackground";

const POINTS = [
  "按公司、性质、城市多选筛岗位，看到能被你筛干净的那一批",
  "投出去的每一家都在同一条时间线上：笔试、面试、谈薪、签约",
  "在岗位详情里直接记进展，不用来回切页面",
];

// 登录页单独一套外壳：左边讲清这个产品管什么，右边只放一张卡，别把表单铺满屏
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-dvh text-white">
      <GlassBackground className="pointer-events-none fixed inset-0 -z-10" />

      <section className="hidden w-[46%] flex-col justify-between border-r border-white/[0.06] p-12 lg:flex">
        <Link href="/" className="flex w-fit items-center gap-3">
          <Image src="/logo.png" alt="Lynvora" width={28} height={28} priority />
          <span className="text-lg font-semibold tracking-tight">Lynvora</span>
        </Link>

        <div>
          <h1 className="max-w-md text-3xl leading-tight font-semibold tracking-tight">
            秋招要记的东西太多，
            <br />
            至少投递进展别靠脑子。
          </h1>
          <ul className="mt-8 flex flex-col gap-3.5">
            {POINTS.map((point) => (
              <li key={point} className="flex gap-3 text-sm leading-6 text-zinc-400">
                <span aria-hidden className="mt-2.5 h-1 w-1 shrink-0 rounded-full bg-accent" />
                {point}
              </li>
            ))}
          </ul>
        </div>

        <Link href="/" className="text-xs text-zinc-500 transition-colors hover:text-white">
          返回官网
        </Link>
      </section>

      <main className="flex min-w-0 flex-1 flex-col items-center justify-center gap-6 p-6">
        {/* 窄屏没有左侧品牌区，logo 得跟着表单上来 */}
        <Link href="/" className="flex items-center gap-2.5 lg:hidden">
          <Image src="/logo.png" alt="Lynvora" width={24} height={24} priority />
          <span className="text-base font-semibold tracking-tight">Lynvora</span>
        </Link>
        {children}
      </main>
    </div>
  );
}
