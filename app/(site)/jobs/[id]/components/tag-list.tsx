import { NOT_SPECIFIED } from "@/lib/types/jobs-fields";

/** 一串短标签的统一长相：技能、福利、专业都用它，别在各处各写一份边框 */
export default function TagList({ items }: { items: string[] }) {
  if (items.length === 0) {
    return <span className="text-sm text-zinc-600 italic">{NOT_SPECIFIED}</span>;
  }
  return (
    <span className="flex flex-wrap gap-1.5">
      {items.map((item) => (
        <span
          key={item}
          className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] text-zinc-300"
        >
          {item}
        </span>
      ))}
    </span>
  );
}
