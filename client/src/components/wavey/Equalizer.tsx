import { cn } from "@/lib/utils";

export function Equalizer({ className, playing = true }: { className?: string; playing?: boolean }) {
  return (
    <span className={cn("flex h-3 items-end gap-[2px]", className)} aria-hidden>
      {[0, 0.25, 0.5, 0.15].map((delay, i) => (
        <span
          key={i}
          className={cn("w-[3px] rounded-sm bg-wave", playing ? "eq-bar" : "h-1")}
          style={playing ? { height: "100%", animationDelay: `${delay}s` } : undefined}
        />
      ))}
    </span>
  );
}
