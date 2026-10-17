export default function DetailList({ items }: { items: string[] }) {
  return (
    <ul className="flex flex-col gap-2">
      {items.map((item) => (
        <li key={item} className="flex gap-2.5 text-sm leading-6 text-zinc-300">
          <span
            aria-hidden
            className="mt-[10px] h-1 w-1 shrink-0 rounded-full bg-zinc-500"
          />
          {item}
        </li>
      ))}
    </ul>
  );
}
