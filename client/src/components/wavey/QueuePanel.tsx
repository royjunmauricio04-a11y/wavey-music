import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { usePlayer } from "@/contexts/PlayerContext";
import { formatDuration } from "@/lib/music";
import { cn } from "@/lib/utils";
import { ArrowDown, ArrowUp, Play, X } from "lucide-react";
import { Equalizer } from "./Equalizer";

export function QueuePanel({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const player = usePlayer();
  const upcoming = player.queue.slice(player.currentIndex + 1);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="flex w-full max-w-md flex-col gap-0 border-l border-border bg-card p-0 sm:max-w-sm">
        <SheetHeader className="border-b border-border px-5 py-4">
          <div className="flex items-center justify-between">
            <SheetTitle className="font-display text-lg">Queue</SheetTitle>
            {upcoming.length > 0 && (
              <button
                type="button"
                onClick={player.clearQueue}
                className="text-xs font-semibold text-muted-foreground hover:text-foreground"
              >
                Clear upcoming
              </button>
            )}
          </div>
        </SheetHeader>
        <div className="flex-1 overflow-y-auto thin-scroll px-3 py-3">
          {player.current ? (
            <>
              <p className="px-2 pb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Now playing
              </p>
              <QueueItem
                track={player.current}
                playing={player.isPlaying}
                onPlay={() => void player.audio?.play()}
              />
              <p className="px-2 pb-2 pt-5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Next up
              </p>
              {upcoming.length === 0 && (
                <p className="px-2 py-6 text-center text-sm text-muted-foreground">
                  Nothing queued. Add tracks with the ⋯ menu.
                </p>
              )}
              {upcoming.map((track, i) => {
                const index = player.currentIndex + 1 + i;
                return (
                  <QueueItem
                    key={`${track.id}-${index}`}
                    track={track}
                    index={index}
                    onPlay={() => player.jumpTo(index)}
                    onRemove={() => player.removeFromQueue(index)}
                    onUp={i > 0 ? () => player.moveInQueue(index, -1) : undefined}
                    onDown={i < upcoming.length - 1 ? () => player.moveInQueue(index, 1) : undefined}
                  />
                );
              })}
            </>
          ) : (
            <p className="px-2 py-10 text-center text-sm text-muted-foreground">Your queue is empty.</p>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

function QueueItem({
  track,
  index,
  playing,
  onPlay,
  onRemove,
  onUp,
  onDown,
}: {
  track: NonNullable<ReturnType<typeof usePlayer>["current"]>;
  index?: number;
  playing?: boolean;
  onPlay: () => void;
  onRemove?: () => void;
  onUp?: () => void;
  onDown?: () => void;
}) {
  return (
    <div className={cn("group flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-white/5", playing && "bg-wave/10")}>
      <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-md bg-secondary">
        {track.artwork ? (
          <img src={track.artwork} alt="" className="h-full w-full object-cover" />
        ) : (
          <div className="wave-gradient h-full w-full opacity-40" />
        )}
        {index !== undefined && (
          <button
            type="button"
            aria-label="Play now"
            onClick={onPlay}
            className="absolute inset-0 hidden items-center justify-center bg-black/50 group-hover:flex"
          >
            <Play className="h-4 w-4 fill-current" />
          </button>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2 truncate text-sm font-semibold">
          <span className="truncate">{track.title}</span>
          {playing && <Equalizer className="h-3 shrink-0" />}
        </p>
        <p className="truncate text-xs text-muted-foreground">{track.artist.name}</p>
      </div>
      <span className="hidden text-xs tabular-nums text-muted-foreground sm:block">{formatDuration(track.duration)}</span>
      {onRemove && (
        <div className="flex items-center">
          <button type="button" aria-label="Move up" disabled={!onUp} onClick={onUp} className="flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground opacity-60 hover:bg-white/10 hover:text-foreground disabled:opacity-20">
            <ArrowUp className="h-3.5 w-3.5" />
          </button>
          <button type="button" aria-label="Move down" disabled={!onDown} onClick={onDown} className="flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground opacity-60 hover:bg-white/10 hover:text-foreground disabled:opacity-20">
            <ArrowDown className="h-3.5 w-3.5" />
          </button>
          <button type="button" aria-label="Remove" onClick={onRemove} className="flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground opacity-60 hover:bg-white/10 hover:text-foreground">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
