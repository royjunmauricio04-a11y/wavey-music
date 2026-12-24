import { Slider } from "@/components/ui/slider";
import { useLibrary } from "@/contexts/LibraryContext";
import { usePlayer } from "@/contexts/PlayerContext";
import { useAnalyser } from "@/hooks/useAnalyser";
import { formatCount, formatDuration } from "@/lib/music";
import { cn } from "@/lib/utils";
import {
  ChevronDown,
  CloudDownload,
  ExternalLink,
  Heart,
  ListMusic,
  MoreHorizontal,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "wouter";
import { TrackMenu } from "./TrackMenu";

export function NowPlaying({ open, onClose, onOpenQueue }: { open: boolean; onClose: () => void; onOpenQueue: () => void }) {
  const player = usePlayer();
  const { isLiked, toggleLike } = useLibrary();
  const track = player.current;
  const duration = player.duration || track?.duration || 0;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-ink animate-in fade-in slide-in-from-bottom-6 duration-300">
      {/* Background: blurred artwork */}
      <div className="absolute inset-0 -z-10">
        {track?.artworkLarge ? (
          <img src={track.artworkLarge} alt="" className="h-full w-full scale-125 object-cover opacity-30 blur-3xl" />
        ) : (
          <div className="wave-gradient h-full w-full opacity-20 blur-3xl" />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-ink/60 via-ink/80 to-ink" />
      </div>

      <header className="flex items-center justify-between px-4 pb-2 pt-[max(1rem,env(safe-area-inset-top))] sm:px-8">
        <button
          type="button"
          onClick={onClose}
          className="flex h-10 w-10 items-center justify-center rounded-full text-muted-foreground hover:bg-white/10 hover:text-foreground"
          aria-label="Close full screen player"
        >
          <ChevronDown className="h-6 w-6" />
        </button>
        <div className="text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">Playing from</p>
          <p className="font-display text-sm font-semibold">{player.playingFrom}</p>
        </div>
        <div className="flex items-center">
          <button
            type="button"
            onClick={onOpenQueue}
            className="flex h-10 w-10 items-center justify-center rounded-full text-muted-foreground hover:bg-white/10 hover:text-foreground"
            aria-label="Open queue"
          >
            <ListMusic className="h-5 w-5" />
          </button>
        </div>
      </header>

      {!track ? (
        <div className="flex flex-1 items-center justify-center">
          <p className="text-muted-foreground">Nothing is playing yet.</p>
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col items-center gap-6 overflow-y-auto px-5 pb-8 sm:px-8 lg:flex-row lg:items-stretch lg:justify-center lg:gap-16 lg:px-16">
          <div className="flex w-full max-w-md flex-col justify-center gap-6 lg:max-w-xl">
            <div className="relative mx-auto aspect-square w-full max-w-[min(78vw,28rem)] overflow-hidden rounded-3xl shadow-2xl shadow-black/60 lg:max-w-[32rem]">
              {track.artworkLarge ? (
                <img src={track.artworkLarge} alt={track.title} className="h-full w-full object-cover" />
              ) : (
                <div className="wave-gradient h-full w-full opacity-60" />
              )}
            </div>
            <Visualizer audio={player.audio} playing={player.isPlaying} className="hidden h-16 lg:block" />
          </div>

          <div className="flex w-full max-w-md flex-col gap-5 lg:max-w-md lg:justify-center">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <h1 className="truncate text-2xl font-bold tracking-tight sm:text-3xl">{track.title}</h1>
                <Link
                  href={`/artist/${track.artist.id}`}
                  onClick={onClose}
                  className="mt-1 block truncate text-lg text-muted-foreground hover:text-foreground hover:underline"
                >
                  {track.artist.name}
                </Link>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  aria-label={isLiked(track.id) ? "Unlike" : "Like"}
                  onClick={() => toggleLike(track)}
                  className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-white/10"
                >
                  <Heart className={cn("h-6 w-6", isLiked(track.id) ? "fill-wave text-wave" : "text-muted-foreground")} />
                </button>
                <TrackMenu
                  track={track}
                  trigger={
                    <button type="button" aria-label="Track options" className="flex h-10 w-10 items-center justify-center rounded-full text-muted-foreground hover:bg-white/10">
                      <MoreHorizontal className="h-6 w-6" />
                    </button>
                  }
                />
              </div>
            </div>

            <Visualizer audio={player.audio} playing={player.isPlaying} className="h-12 lg:hidden" />

            <div>
              <Slider
                value={[Math.min(player.currentTime, duration || 0)]}
                max={duration || 1}
                step={0.5}
                onValueChange={v => player.seek(v[0])}
                aria-label="Seek"
              />
              <div className="mt-1 flex justify-between text-xs tabular-nums text-muted-foreground">
                <span>{formatDuration(player.currentTime)}</span>
                <span>{formatDuration(duration)}</span>
              </div>
            </div>

            <div className="flex items-center justify-center gap-4 sm:gap-6">
              <button type="button" aria-label="Shuffle" onClick={player.toggleShuffle} className={cn("relative p-2", player.shuffle ? "text-wave" : "text-muted-foreground")}>
                <Shuffle className="h-5 w-5" />
                {player.shuffle && <span className="absolute -bottom-0.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-wave" />}
              </button>
              <button type="button" aria-label="Previous" onClick={player.previous} className="p-2">
                <SkipBack className="h-7 w-7 fill-current" />
              </button>
              <button
                type="button"
                aria-label={player.isPlaying ? "Pause" : "Play"}
                onClick={player.toggle}
                className="flex h-16 w-16 items-center justify-center rounded-full bg-foreground text-background transition-transform hover:scale-105 active:scale-95"
              >
                {player.isPlaying ? <Pause className="h-7 w-7 fill-current" /> : <Play className="ml-1 h-7 w-7 fill-current" />}
              </button>
              <button type="button" aria-label="Next" onClick={() => player.next(false)} className="p-2">
                <SkipForward className="h-7 w-7 fill-current" />
              </button>
              <button
                type="button"
                aria-label="Repeat"
                onClick={player.cycleRepeat}
                className={cn("relative p-2", player.repeat !== "off" ? "text-wave" : "text-muted-foreground")}
              >
                {player.repeat === "one" ? <Repeat1 className="h-5 w-5" /> : <Repeat className="h-5 w-5" />}
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button type="button" aria-label="Mute" onClick={player.toggleMute} className="p-1 text-muted-foreground hover:text-foreground">
                {player.muted || player.volume === 0 ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
              </button>
              <Slider
                value={[player.muted ? 0 : player.volume * 100]}
                max={100}
                onValueChange={v => player.setVolume(v[0] / 100)}
                aria-label="Volume"
                className="flex-1"
              />
            </div>

            <div className="rounded-2xl border border-border bg-card/60 p-4 backdrop-blur">
              <div className="mb-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                {track.genre && <span className="rounded-full bg-white/5 px-2 py-0.5">{track.genre}</span>}
                {track.mood && <span className="rounded-full bg-white/5 px-2 py-0.5">{track.mood}</span>}
                <span>{formatCount(track.plays)} plays</span>
                <span>·</span>
                <span>{formatCount(track.favorites)} likes</span>
                {track.downloadable && (
                  <span className="flex items-center gap-1 rounded-full bg-aqua/10 px-2 py-0.5 text-aqua">
                    <CloudDownload className="h-3 w-3" /> Free download
                  </span>
                )}
              </div>
              {track.description && (
                <p className="line-clamp-3 text-xs leading-relaxed text-muted-foreground">{track.description}</p>
              )}
              <a
                href={track.url}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-wave hover:underline"
              >
                Support this artist on Audius <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Visualizer({ audio, playing, className }: { audio: HTMLAudioElement | null; playing: boolean; className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const analyser = useAnalyser(audio);
  const playingRef = useRef(playing);
  playingRef.current = playing;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let raf = 0;
    const bins = new Uint8Array(128);
    const draw = (t: number) => {
      const dpr = window.devicePixelRatio || 1;
      const { width, height } = canvas.getBoundingClientRect();
      if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
        canvas.width = width * dpr;
        canvas.height = height * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      const count = 48;
      if (analyser) analyser.getByteFrequencyData(bins as Uint8Array<ArrayBuffer>);
      const gap = width / count;
      for (let i = 0; i < count; i++) {
        let v: number;
        if (analyser) {
          v = bins[Math.floor((i / count) * 96)] / 255;
        } else {
          v = playingRef.current ? 0.3 + 0.3 * Math.abs(Math.sin(t / 400 + i * 0.4) * Math.cos(t / 900 + i * 0.13)) : 0.06;
        }
        const h = Math.max(3, v * height);
        const grad = ctx.createLinearGradient(0, height - h, 0, height);
        grad.addColorStop(0, "#2EE6C8");
        grad.addColorStop(1, "#7B5CFF");
        ctx.fillStyle = grad;
        const x = i * gap + gap * 0.2;
        const w = gap * 0.6;
        const y = height - h;
        const r = Math.min(w / 2, 4);
        ctx.beginPath();
        ctx.roundRect(x, y, w, h, r);
        ctx.fill();
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [analyser]);

  return <canvas ref={canvasRef} className={cn("w-full", className)} aria-hidden />;
}
