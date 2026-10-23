import type { ReactNode } from "react";

// 四个页面共用同一套页头层级（小标题 / 大标题 / 说明 + 右侧挂件），别再各写一遍
export default function PageHeader({
  eyebrow,
  title,
  description,
  aside,
}: {
  eyebrow: string;
  title: string;
  description: string;
  aside?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0">
        <p className="text-[11px] font-medium tracking-[0.22em] text-zinc-500 uppercase">
          {eyebrow}
        </p>
        <h1 className="mt-1.5 text-2xl leading-8 font-semibold tracking-tight break-words text-white sm:mt-2 sm:text-4xl sm:leading-10">
          {title}
        </h1>
        <p className="mt-1.5 text-[13px] text-zinc-400 sm:mt-2 sm:text-sm">{description}</p>
      </div>
      {aside}
    </header>
  );
}
