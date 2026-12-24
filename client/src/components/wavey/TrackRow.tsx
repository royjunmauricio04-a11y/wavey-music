import { useLibrary } from "@/contexts/LibraryContext";
import { usePlayer } from "@/contexts/PlayerContext";
import { formatCount, formatDuration, type Track } from "@/lib/music";
import { cn } from "@/lib/utils";
import { CloudDownload, Heart, MoreHorizontal, Pause, Play } from "lucide-react";
import { Link } from "wouter";
import { Equalizer } from "./Equalizer";
import { TrackMenu } from "./TrackMenu";

interface TrackRowProps {
  track: Track;
  index: number;
  tracks: Track[];
  context: string;
  hideAlbum?: boolean;
  onRemove?: () => void;
  removeLabel?: string;
  className?: string;
}

const GRID =
  "grid grid-cols-[2rem_minmax(0,1fr)_2rem_2rem] items-center gap-3 px-2 md:grid-cols-[2.25rem_minmax(0,4fr)_minmax(0,2.5fr)_minmax(0,1.5fr)_2rem_3.25rem_2rem]";

export function TrackRow({ track, index, tracks, context, hideAlbum, onRemove, removeLabel, className }: TrackRowProps) {
  const player = usePlayer();
  const { isLiked, toggleLike } = useLibrary();
  const isCurrent = player.current?.id === track.id;
  const isPlaying = isCurrent && player.isPlaying;
  const liked = isLiked(track.id);

  return (
    <div
      role="row"
      onDoubleClick={() => player.playTracks(tracks, index, context)}
      className={cn(GRID, "group rounded-lg py-1.5 transition-colors", isCurrent ? "bg-wave/10" : "hover:bg-white/5", className)}
    >
      <div className="flex h-9 items-center justify-center text-sm text-muted-foreground">
        <span className={cn("tabular-nums group-hover:hidden", isCurrent && "hidden")}>{index + 1}</span>
        <button
          type="button"
          aria-label={isPlaying ? "Pause" : "Play"}
          onClick={() => (isCurrent ? player.toggle() : player.playTracks(tracks, index, context))}
          className={cn("hidden h-9 w-9 items-center justify-center group-hover:flex", isCurrent && "flex")}
        >
          {isPlaying ? <Pause className="h-4 w-4 fill-current" /> : <Play className="h-4 w-4 fill-current" />}
        </button>
      </div>

      <div className="flex min-w-0 items-center gap-3">
        <div className="h-10 w-10 shrink-0 overflow-hidden rounded-md bg-secondary">
          {track.artwork ? (
            <img src={track.artwork} alt="" className="h-full w-full object-cover" loading="lazy" />
          ) : (
            <div className="wave-gradient h-full w-full opacity-40" />
          )}
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <p className={cn("truncate text-sm font-semibold", isCurrent && "text-wave")}>{track.title}</p>
            {isPlaying && <Equalizer className="h-3 shrink-0" />}
          </div>
          <Link
            href={`/artist/${track.artist.id}`}
            className="block truncate text-xs text-muted-foreground hover:text-foreground hover:underline"
          >
            {track.artist.name}
          </Link>
        </div>
      </div>

      {!hideAlbum && (
        <div className="hidden min-w-0 items-center gap-2 text-xs text-muted-foreground md:flex">
          {track.downloadable && <CloudDownload className="h-3.5 w-3.5 shrink-0 text-aqua" aria-label="Downloadable" />}
          <span className="truncate">{track.genre ?? "Audius"}</span>
        </div>
      )}
      {!hideAlbum && (
        <span className="hidden text-xs tabular-nums text-muted-foreground md:block">{formatCount(track.plays)} plays</span>
      )}
      {hideAlbum && <span className="hidden md:block" />}

      <button
        type="button"
        aria-label={liked ? "Unlike" : "Like"}
        onClick={() => toggleLike(track)}
        className={cn(
          "flex h-8 w-8 items-center justify-center rounded-full transition-opacity",
          liked ? "opacity-100" : "opacity-100 md:opacity-0 md:group-hover:opacity-100",
        )}
      >
        <Heart className={cn("h-4 w-4", liked ? "fill-wave text-wave" : "text-muted-foreground hover:text-foreground")} />
      </button>

      <span className="hidden text-right text-xs tabular-nums text-muted-foreground md:block">
        {formatDuration(track.duration)}
      </span>

      <TrackMenu
        track={track}
        onRemove={onRemove}
        removeLabel={removeLabel}
        trigger={
          <button
            type="button"
            aria-label="More options"
            className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground opacity-70 transition-opacity hover:bg-white/10 hover:text-foreground md:opacity-60 md:group-hover:opacity-100"
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>
        }
      />
    </div>
  );
}

export function TrackRowHeader({ hideAlbum }: { hideAlbum?: boolean }) {
  return (
    <div className={cn(GRID, "mb-1 border-b border-border pb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground")}>
      <span className="text-center">#</span>
      <span>Title</span>
      <span className="hidden md:block">{hideAlbum ? "" : "Genre"}</span>
      <span className="hidden md:block">{hideAlbum ? "" : "Plays"}</span>
      <span />
      <span className="hidden text-right md:block">Time</span>
      <span />
    </div>
  );
}
