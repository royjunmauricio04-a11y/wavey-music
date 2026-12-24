import { usePlayer } from "@/contexts/PlayerContext";
import type { Track } from "@/lib/music";
import { cn } from "@/lib/utils";
import { Loader2, MoreHorizontal, Pause, Play, Shuffle } from "lucide-react";
import type { ReactNode } from "react";
import NotFound from "@/pages/NotFound";

interface PageHeaderProps {
  kicker?: string;
  title: string;
  image?: ReactNode;
  meta?: ReactNode;
  description?: ReactNode;
  tracks: Track[];
  context: string;
  extraActions?: ReactNode;
}

export function PageHeader({ kicker, title, image, meta, description, tracks, context, extraActions }: PageHeaderProps) {
  const player = usePlayer();
  const isThisPlaying =
    player.isPlaying && tracks.length > 0 && tracks.some(t => t.id === player.current?.id) && player.playingFrom === context;

  return (
    <header className="flex flex-col items-center gap-6 pb-8 pt-6 text-center sm:flex-row sm:items-end sm:text-left lg:pt-10">
      {image}
      <div className="min-w-0 flex-1">
        {kicker && <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">{kicker}</p>}
        <h1 className="mt-1 break-words font-display text-4xl font-bold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
          {title}
        </h1>
        {description && <div className="mt-3 line-clamp-3 max-w-2xl text-sm text-muted-foreground">{description}</div>}
        {meta && <div className="mt-3 text-sm text-muted-foreground">{meta}</div>}
      </div>
      <div className="flex shrink-0 items-center gap-3">
        {extraActions}
        <button
          type="button"
          disabled={tracks.length === 0}
          onClick={() => {
            if (isThisPlaying) player.toggle();
            else player.playTracks(tracks, 0, context);
          }}
          className={cn(
            "flex h-14 w-14 items-center justify-center rounded-full bg-wave text-white shadow-xl shadow-wave/30 transition-transform hover:scale-105 active:scale-95 disabled:opacity-40",
          )}
          aria-label={isThisPlaying ? "Pause" : "Play"}
        >
          {player.isLoading && tracks.some(t => t.id === player.current?.id) ? (
            <Loader2 className="h-6 w-6 animate-spin" />
          ) : isThisPlaying ? (
            <Pause className="h-6 w-6 fill-current" />
          ) : (
            <Play className="ml-1 h-6 w-6 fill-current" />
          )}
        </button>
        <button
          type="button"
          disabled={tracks.length === 0}
          onClick={() => {
            if (!player.shuffle) player.toggleShuffle();
            player.playTracks(tracks, Math.floor(Math.random() * tracks.length), context);
          }}
          className="flex h-11 w-11 items-center justify-center rounded-full border border-border text-muted-foreground hover:text-foreground disabled:opacity-40"
          aria-label="Shuffle play"
          title="Shuffle play"
        >
          <Shuffle className="h-5 w-5" />
        </button>
      </div>
    </header>
  );
}

export function PageLoading() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <Loader2 className="h-8 w-8 animate-spin text-wave" />
    </div>
  );
}

export function PageError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 text-center">
      <p className="text-muted-foreground">Something went wrong while loading this page.</p>
      <button type="button" onClick={onRetry} className="rounded-full bg-wave px-5 py-2 text-sm font-semibold text-white">
        Try again
      </button>
    </div>
  );
}

export { NotFound, MoreHorizontal };
