import type { Metadata } from "next";
import Link from "next/link";
import ContentCard from "@/components/content-card";
import GlassBackground from "@/components/GlassBackground";
import Sidebar from "./(site)/components/sidebar";

export const metadata: Metadata = {
  title: "404 页面不存在",
};

export default function NotFound() {
  return (
    <>
      <GlassBackground className="pointer-events-none fixed inset-0 -z-10" />
      <div className="flex h-dvh gap-3 p-3">
        <Sidebar />
        <main className="min-w-0 flex-1 overflow-y-auto">
          <ContentCard>
            <div className="flex h-full flex-col items-center justify-center gap-5 p-6 text-center">
              <p className="text-6xl font-semibold tracking-tight text-white">
                404
              </p>
              <p className="text-sm text-zinc-400">
                这个地址没有对应的页面，可能链接已经失效。
              </p>
              <div className="mt-1 flex items-center gap-3">
                <Link
                  href="/"
                  className="rounded-full bg-white px-5 py-2.5 text-sm font-medium text-zinc-900 transition-colors hover:bg-zinc-200"
                >
                  回到首页
                </Link>
                <Link
                  href="/chat"
                  className="rounded-full hairline hairline-strong px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-white/10"
                >
                  去聊天
                </Link>
              </div>
            </div>
          </ContentCard>
        </main>
      </div>
    </>
  );
}
