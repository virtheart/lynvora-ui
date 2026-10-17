import {
  isPending,
  stageLabel,
  type Application,
} from "@/lib/types/progress";
import { STAGE_DOT } from "./stage-badge";

// 时间线只有已发生和已排期两态：日期在未来就是待进行，不需要另设一个「下一步」字段
export default function ApplicationTimeline({ app }: { app: Application }) {
  const last = app.events.length - 1;

  return (
    <ol className="mt-4 border-t border-white/[0.06] pt-4">
      {app.events.map((event, index) => {
        const pending = isPending(event);
        return (
          <li
            key={`${event.at}-${index}`}
            className="relative flex gap-3 pb-4 last:pb-0"
          >
            {index < last && (
              <span
                aria-hidden
                className="absolute top-4 left-[5px] h-full w-px bg-white/10"
              />
            )}
            <span
              aria-hidden
              className={`mt-1 h-[11px] w-[11px] shrink-0 rounded-full bg-zinc-950 ${
                pending
                  ? "border border-dashed border-accent"
                  : "border-2 " + STAGE_DOT[event.stage]
              }`}
            />
            <div className="min-w-0 flex-1">
              <p
                className={`text-sm ${pending ? "text-accent" : "text-white"}`}
              >
                {stageLabel(event.stage)}
                {event.step && ` · ${event.step}`}
                {pending ? "（待进行）" : index === last && "（最近）"}
              </p>
              {event.note && (
                <p className="mt-0.5 text-xs text-zinc-400">{event.note}</p>
              )}
            </div>
            <span className="shrink-0 text-xs tabular-nums text-zinc-500">
              {event.at}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
