import { PlaylistCard } from "@/components/wavey/Cards";
import { NotFound, PageError, PageHeader, PageLoading } from "@/components/wavey/PageHeader";
import { TrackRow, TrackRowHeader } from "@/components/wavey/TrackRow";
import { trpc } from "@/lib/trpc";
import { formatCount } from "@/lib/music";
import { BadgeCheck } from "lucide-react";
import { useParams } from "wouter";

export default function ArtistPage() {
  const { id } = useParams<{ id: string }>();
  const { data, isLoading, error, refetch } = trpc.music.artist.useQuery({ id });

  if (isLoading) return <PageLoading />;
  if (error?.data?.code === "NOT_FOUND") return <NotFound />;
  if (error || !data) return <PageError onRetry={() => refetch()} />;

  const { artist, tracks, playlists } = data;

  return (
    <div>
      {artist.cover && (
        <div className="relative h-56 overflow-hidden sm:h-72">
          <img src={artist.cover} alt="" className="h-full w-full object-cover opacity-60" />
          <div className="absolute inset-0 bg-gradient-to-b from-transparent to-background" />
        </div>
      )}
      <div className="mx-auto max-w-[1600px] px-4 sm:px-6">
        <PageHeader
          kicker={artist.verified ? "Verified artist" : "Artist"}
          title={artist.name}
          image={
            <div className="h-36 w-36 shrink-0 overflow-hidden rounded-full bg-secondary shadow-2xl sm:h-48 sm:w-48">
              {artist.avatar ? (
                <img src={artist.avatar} alt={artist.name} className="h-full w-full object-cover" />
              ) : (
                <div className="wave-gradient h-full w-full opacity-50" />
              )}
            </div>
          }
          meta={
            <span className="flex flex-wrap items-center justify-center gap-x-2 sm:justify-start">
              {artist.verified && (
                <span className="flex items-center gap-1 text-aqua">
                  <BadgeCheck className="h-4 w-4" /> Verified
                </span>
              )}
              <span>@{artist.handle}</span>
              <span>·</span>
              <span>{formatCount(artist.followers)} followers</span>
              <span>·</span>
              <span>{tracks.length} tracks</span>
            </span>
          }
          description={artist.bio}
          tracks={tracks}
          context={`${artist.name} tracks`}
        />

        <section className="pb-10">
          <h2 className="mb-3 font-display text-xl font-bold">Tracks</h2>
          {tracks.length === 0 ? (
            <p className="text-sm text-muted-foreground">This artist hasn't published any streamable tracks yet.</p>
          ) : (
            <div className="rounded-xl bg-card/40 p-2">
              <TrackRowHeader />
              {tracks.map((track, i) => (
                <TrackRow key={track.id} track={track} index={i} tracks={tracks} context={`${artist.name} tracks`} />
              ))}
            </div>
          )}
        </section>

        {playlists.length > 0 && (
          <section className="pb-16">
            <h2 className="mb-3 font-display text-xl font-bold">Playlists & albums</h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
              {playlists.map(p => (
                <div key={p.id} className="w-full [&>a]:w-full">
                  <PlaylistCard playlist={p} />
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
