import { Sparkles } from "lucide-react";

/** Slim scrolling announcement strip (messages are edited in Admin → Settings). */
export function Announcement({ messages }: { messages: string[] }) {
  if (!messages.length) return null;
  const row = [...messages, ...messages, ...messages];
  return (
    <div className="relative overflow-hidden bg-coal py-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-mist">
      <div className="flex w-max animate-marquee gap-12 hover:[animation-play-state:paused]">
        {[...row, ...row].map((m, i) => (
          <span key={i} className="flex items-center gap-3 whitespace-nowrap">
            <Sparkles className="size-3 text-flame" />
            {m}
          </span>
        ))}
      </div>
    </div>
  );
}
