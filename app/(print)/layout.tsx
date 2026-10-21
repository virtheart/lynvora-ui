/**
 * 打印路由的极简外壳：不带侧栏、页头与玻璃背景。
 * 屏幕上留深色底衬托纸张，打印时由 globals.css 的 @media print 收掉。
 */
export default function PrintLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-dvh bg-zinc-800 text-zinc-100 print:bg-white">{children}</div>;
}
