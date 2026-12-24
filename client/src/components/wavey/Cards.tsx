import { usePlayer } from "@/contexts/PlayerContext";
import type { ArtistSummary, PlaylistSummary, Track } from "@/lib/music";
import { cn } from "@/lib/utils";
import { BadgeCheck, CloudDownload, Play } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "wouter";
import { Equalizer } from "./Equalizer";
import { TrackMenu } from "./TrackMenu";

function PlayFab({ onClick, className }: { onClick: (e: React.MouseEvent) => void; className?: string }) {
  return (
    <button
      type="button"
      aria-label="Play"
      onClick={e => {
        e.preventDefault();
        e.stopPropagation();
        onClick(e);
      }}
      className={cn(
        "absolute bottom-3 right-3 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-wave text-white shadow-lg shadow-wave/40 transition-all duration-200 hover:scale-105 active:scale-95",
        "translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 max-md:translate-y-0 max-md:opacity-100",
        className,
      )}
    >
      <Play className="h-5 w-5 fill-current" />
    </button>
  );
}

export function TrackCard({ track, tracks, context }: { track: Track; tracks: Track[]; context: string }) {
  const player = usePlayer();
  const isCurrent = player.current?.id === track.id;
  const index = Math.max(tracks.findIndex(t => t.id === track.id), 0);
  return (
    <Link
      href={`/artist/${track.artist.id}`}
      className="group relative block w-40 shrink-0 rounded-xl bg-card p-3 transition-colors hover:bg-accent sm:w-44"
    >
      <div className="relative mb-3 aspect-square overflow-hidden rounded-lg bg-secondary">
        {track.artwork ? (
          <img src={track.artwork} alt="" className="h-full w-full object-cover" loading="lazy" />
        ) : (
          <div className="wave-gradient h-full w-full opacity-40" />
        )}
        <PlayFab onClick={() => player.playTracks(tracks, index, context)} />
        {track.downloadable && (
          <span className="absolute left-2 top-2 rounded-full bg-black/60 p-1.5 backdrop-blur">
            <CloudDownload className="h-3.5 w-3.5 text-aqua" aria-label="Downloadable" />
          </span>
        )}
      </div>
      <p className={cn("truncate text-sm font-semibold", isCurrent && "text-wave")}>{track.title}</p>
      <p className="truncate text-xs text-muted-foreground">{track.artist.name}</p>
      <div className="absolute right-2 top-2 z-20 opacity-0 transition-opacity group-hover:opacity-100">
        <TrackMenu
          track={track}
          trigger={
            <button type="button" className="rounded-full bg-black/60 p-1.5 backdrop-blur" aria-label="Track options">
              <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="currentColor">
                <circle cx="5" cy="12" r="2" />
                <circle cx="12" cy="12" r="2" />
                <circle cx="19" cy="12" r="2" />
              </svg>
            </button>
          }
        />
      </div>
    </Link>
  );
}

export function PlaylistCard({ playlist }: { playlist: PlaylistSummary }) {
  return (
    <Link
      href={`/playlist/${playlist.id}`}
      className="group block w-40 shrink-0 rounded-xl bg-card p-3 transition-colors hover:bg-accent sm:w-44"
    >
      <div className="mb-3 aspect-square overflow-hidden rounded-lg bg-secondary">
        {playlist.artwork ? (
          <img src={playlist.artwork} alt="" className="h-full w-full object-cover" loading="lazy" />
        ) : (
          <div className="wave-gradient h-full w-full opacity-40" />
        )}
      </div>
      <p className="truncate text-sm font-semibold">{playlist.name}</p>
      <p className="truncate text-xs text-muted-foreground">
        {playlist.isAlbum ? "Album" : "Playlist"} · {playlist.owner.name}
      </p>
    </Link>
  );
}

export function ArtistCard({ artist }: { artist: ArtistSummary }) {
  return (
    <Link
      href={`/artist/${artist.id}`}
      className="group block w-40 shrink-0 rounded-xl bg-card p-3 text-center transition-colors hover:bg-accent sm:w-44"
    >
      <div className="mx-auto mb-3 aspect-square overflow-hidden rounded-full bg-secondary">
        {artist.avatar ? (
          <img src={artist.avatar} alt="" className="h-full w-full object-cover" loading="lazy" />
        ) : (
          <div className="wave-gradient h-full w-full opacity-40" />
        )}
      </div>
      <p className="flex items-center justify-center gap-1 truncate text-sm font-semibold">
        <span className="truncate">{artist.name}</span>
        {artist.verified && <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-aqua" />}
      </p>
      <p className="truncate text-xs text-muted-foreground">Artist</p>
    </Link>
  );
}

export function LocalPlaylistCard({
  id,
  name,
  cover,
  subtitle,
}: {
  id: string;
  name: string;
  cover?: string | null;
  subtitle: string;
}) {
  return (
    <Link
      href={`/library/playlist/${id}`}
      className="group block w-40 shrink-0 rounded-xl bg-card p-3 transition-colors hover:bg-accent sm:w-44"
    >
      <div className="mb-3 aspect-square overflow-hidden rounded-lg bg-secondary">
        {cover ? (
          <img src={cover} alt="" className="h-full w-full object-cover" loading="lazy" />
        ) : (
          <div className="wave-gradient flex h-full w-full items-center justify-center opacity-70">
            <span className="font-display text-4xl font-bold text-white/90">{name.slice(0, 1).toUpperCase()}</span>
          </div>
        )}
      </div>
      <p className="truncate text-sm font-semibold">{name}</p>
      <p className="truncate text-xs text-muted-foreground">{subtitle}</p>
    </Link>
  );
}

export function SectionRow({
  title,
  subtitle,
  action,
  children,
}: {
  title: ReactNode;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="mb-10">
      <div className="mb-4 flex items-end justify-between gap-4">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-bold tracking-tight sm:text-2xl">{title}</h2>
          {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
        </div>
        {action}
      </div>
      <div className="no-scrollbar -mx-1 flex gap-3 overflow-x-auto px-1 pb-2 sm:gap-4">{children}</div>
    </section>
  );
}

export function CardSkeletonRow({ count = 6 }: { count?: number }) {
  return (
    <div className="flex gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="w-40 shrink-0 animate-pulse rounded-xl bg-card p-3 sm:w-44">
          <div className="mb-3 aspect-square rounded-lg bg-secondary" />
          <div className="mb-2 h-3 w-3/4 rounded bg-secondary" />
          <div className="h-3 w-1/2 rounded bg-secondary" />
        </div>
      ))}
    </div>
  );
}

export function NowPlayingHint() {
  const { isPlaying } = usePlayer();
  return <Equalizer playing={isPlaying} />;
}
