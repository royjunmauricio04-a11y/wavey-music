import { NotFound, PageError, PageHeader, PageLoading } from "@/components/wavey/PageHeader";
import { TrackRow, TrackRowHeader } from "@/components/wavey/TrackRow";
import { formatCount, totalDuration } from "@/lib/music";
import { trpc } from "@/lib/trpc";
import { Link, useParams } from "wouter";

export function PlaylistPage() {
  const { id } = useParams<{ id: string }>();
  const { data, isLoading, error, refetch } = trpc.music.playlist.useQuery({ id });

  if (isLoading) return <PageLoading />;
  if (error?.data?.code === "NOT_FOUND") return <NotFound />;
  if (error || !data) return <PageError onRetry={() => refetch()} />;

  const { playlist, tracks } = data;
  const context = `Playlist: ${playlist.name}`;

  return (
    <div className="mx-auto max-w-[1600px] px-4 sm:px-6">
      <PageHeader
        kicker={playlist.isAlbum ? "Album" : "Playlist"}
        title={playlist.name}
        image={
          <div className="h-44 w-44 shrink-0 overflow-hidden rounded-xl bg-secondary shadow-2xl sm:h-56 sm:w-56">
            {playlist.artwork ? (
              <img src={playlist.artwork} alt="" className="h-full w-full object-cover" />
            ) : (
              <div className="wave-gradient h-full w-full opacity-50" />
            )}
          </div>
        }
        description={playlist.description}
        meta={
          <span>
            <Link href={`/artist/${playlist.owner.id}`} className="font-semibold text-foreground hover:underline">
              {playlist.owner.name}
            </Link>
            {" · "}
            {tracks.length} songs · {totalDuration(tracks)} · {formatCount(playlist.plays)} plays
          </span>
        }
        tracks={tracks}
        context={context}
      />
      <div className="pb-16">
        <TrackRowHeader />
        {tracks.map((track, i) => (
          <TrackRow key={`${track.id}-${i}`} track={track} index={i} tracks={tracks} context={context} onRemove={undefined} />
        ))}
        {tracks.length === 0 && <p className="py-6 text-sm text-muted-foreground">This playlist is empty.</p>}
      </div>
    </div>
  );
}

export function GenrePage() {
  const params = useParams<{ name: string }>();
  const name = decodeURIComponent(params.name ?? "");
  const { data, isLoading, error, refetch } = trpc.music.genre.useQuery({ genre: name });

  if (isLoading) return <PageLoading />;
  if (error || !data) return <PageError onRetry={() => refetch()} />;

  return (
    <div className="mx-auto max-w-[1600px] px-4 sm:px-6">
      <PageHeader
        kicker="Genre"
        title={name}
        image={<div className="wave-gradient flex h-44 w-44 shrink-0 items-center justify-center rounded-xl shadow-2xl sm:h-56 sm:w-56"><span className="font-display text-6xl font-bold text-white/90">{name.slice(0, 1)}</span></div>}
        meta={<span>{data.length} trending tracks · this month</span>}
        tracks={data}
        context={`${name} genre`}
      />
      <div className="pb-16">
        <TrackRowHeader />
        {data.map((track, i) => (
          <TrackRow key={track.id} track={track} index={i} tracks={data} context={`${name} genre`} />
        ))}
      </div>
    </div>
  );
}
