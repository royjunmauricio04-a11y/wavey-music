import { Slider } from "@/components/ui/slider";
import { useLibrary } from "@/contexts/LibraryContext";
import { usePlayer } from "@/contexts/PlayerContext";
import { formatDuration } from "@/lib/music";
import { cn } from "@/lib/utils";
import {
  Heart,
  ListMusic,
  Loader2,
  Maximize2,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume1,
  Volume2,
  VolumeX,
} from "lucide-react";
import { Link } from "wouter";

function IconButton({
  label,
  active,
  onClick,
  disabled,
  children,
  className,
}: {
  label: string;
  active?: boolean;
  onClick?: () => void;
  disabled?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "relative flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-foreground disabled:opacity-40",
        active && "text-wave hover:text-wave",
        className,
      )}
    >
      {children}
      {active && <span className="absolute -bottom-0.5 h-1 w-1 rounded-full bg-wave" />}
    </button>
  );
}

export function PlayerBar({ onOpenNowPlaying, onOpenQueue }: { onOpenNowPlaying: () => void; onOpenQueue: () => void }) {
  const player = usePlayer();
  const { isLiked, toggleLike } = useLibrary();
  const track = player.current;
  const duration = player.duration || track?.duration || 0;
  const VolIcon = player.muted || player.volume === 0 ? VolumeX : player.volume < 0.5 ? Volume1 : Volume2;

  return (
    <div className="glass relative z-40 border-t border-border">
      {/* Mobile progress line */}
      <div className="absolute inset-x-0 top-0 h-0.5 bg-white/10 md:hidden">
        <div className="h-full wave-gradient" style={{ width: `${duration ? (player.currentTime / duration) * 100 : 0}%` }} />
      </div>

      <div className="grid h-[72px] grid-cols-[1fr_auto] items-center gap-3 px-3 md:h-[88px] md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_minmax(0,1fr)] md:px-4">
        {/* Left: track info */}
        {track ? (
          <button type="button" onClick={onOpenNowPlaying} className="flex min-w-0 items-center gap-3 text-left">
            <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-md bg-secondary md:h-14 md:w-14">
              {track.artwork ? (
                <img src={track.artwork} alt="" className="h-full w-full object-cover" />
              ) : (
                <div className="wave-gradient h-full w-full opacity-50" />
              )}
              <span className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity hover:opacity-100">
                <Maximize2 className="h-5 w-5" />
              </span>
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{track.title}</p>
              <Link
                href={`/artist/${track.artist.id}`}
                onClick={e => e.stopPropagation()}
                className="block truncate text-xs text-muted-foreground hover:underline"
              >
                {track.artist.name}
              </Link>
              <p className="hidden truncate text-[11px] text-muted-foreground/70 md:block">From {player.playingFrom}</p>
            </div>
            <span
              role="button"
              tabIndex={0}
              aria-label="Like"
              onClick={e => {
                e.stopPropagation();
                toggleLike(track);
              }}
              onKeyDown={e => e.key === "Enter" && toggleLike(track)}
              className="ml-1 hidden shrink-0 md:block"
            >
              <Heart className={cn("h-4 w-4", isLiked(track.id) ? "fill-wave text-wave" : "text-muted-foreground")} />
            </span>
          </button>
        ) : (
          <div className="min-w-0 text-sm text-muted-foreground">
            <p className="font-display text-base font-semibold text-foreground">Press play. No ads, ever.</p>
            <p className="hidden text-xs md:block">Pick a track from Home or Search to start listening.</p>
          </div>
        )}

        {/* Center: controls (desktop) */}
        <div className="hidden flex-col items-center gap-1.5 md:flex">
          <div className="flex items-center gap-2">
            <IconButton label={player.shuffle ? "Turn off shuffle" : "Shuffle"} active={player.shuffle} onClick={player.toggleShuffle}>
              <Shuffle className="h-4 w-4" />
            </IconButton>
            <IconButton label="Previous" onClick={player.previous} disabled={!track}>
              <SkipBack className="h-5 w-5 fill-current" />
            </IconButton>
            <button
              type="button"
              aria-label={player.isPlaying ? "Pause" : "Play"}
              disabled={!track}
              onClick={player.toggle}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-foreground text-background transition-transform hover:scale-105 active:scale-95 disabled:opacity-40"
            >
              {player.isLoading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : player.isPlaying ? (
                <Pause className="h-5 w-5 fill-current" />
              ) : (
                <Play className="ml-0.5 h-5 w-5 fill-current" />
              )}
            </button>
            <IconButton label="Next" onClick={() => player.next(false)} disabled={!track}>
              <SkipForward className="h-5 w-5 fill-current" />
            </IconButton>
            <IconButton
              label={player.repeat === "off" ? "Enable repeat" : player.repeat === "all" ? "Repeat one" : "Turn off repeat"}
              active={player.repeat !== "off"}
              onClick={player.cycleRepeat}
            >
              {player.repeat === "one" ? <Repeat1 className="h-4 w-4" /> : <Repeat className="h-4 w-4" />}
            </IconButton>
          </div>
          <div className="flex w-full max-w-[34rem] items-center gap-2">
            <span className="w-10 text-right text-[11px] tabular-nums text-muted-foreground">
              {formatDuration(player.currentTime)}
            </span>
            <Slider
              value={[Math.min(player.currentTime, duration || 0)]}
              max={duration || 1}
              step={0.5}
              onValueChange={v => player.seek(v[0])}
              disabled={!track}
              className="flex-1"
              aria-label="Seek"
            />
            <span className="w-10 text-[11px] tabular-nums text-muted-foreground">{formatDuration(duration)}</span>
          </div>
        </div>

        {/* Mobile controls */}
        <div className="flex items-center gap-1 md:hidden">
          <button
            type="button"
            aria-label={player.isPlaying ? "Pause" : "Play"}
            disabled={!track}
            onClick={player.toggle}
            className="flex h-11 w-11 items-center justify-center rounded-full text-foreground disabled:opacity-40"
          >
            {player.isLoading ? (
              <Loader2 className="h-6 w-6 animate-spin" />
            ) : player.isPlaying ? (
              <Pause className="h-6 w-6 fill-current" />
            ) : (
              <Play className="h-6 w-6 fill-current" />
            )}
          </button>
          <button type="button" aria-label="Next" disabled={!track} onClick={() => player.next(false)} className="flex h-11 w-11 items-center justify-center">
            <SkipForward className="h-6 w-6 fill-current" />
          </button>
        </div>

        {/* Right: volume + queue (desktop) */}
        <div className="hidden items-center justify-end gap-1 md:flex">
          <IconButton label={player.muted ? "Unmute" : "Mute"} onClick={player.toggleMute}>
            <VolIcon className="h-4 w-4" />
          </IconButton>
          <Slider
            value={[player.muted ? 0 : player.volume * 100]}
            max={100}
            onValueChange={v => player.setVolume(v[0] / 100)}
            className="w-24"
            aria-label="Volume"
          />
          <IconButton label="Queue" onClick={onOpenQueue}>
            <ListMusic className="h-4 w-4" />
          </IconButton>
          <IconButton label="Full screen" onClick={onOpenNowPlaying}>
            <Maximize2 className="h-4 w-4" />
          </IconButton>
        </div>
      </div>
    </div>
  );
}
