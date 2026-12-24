import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CardSkeletonRow, PlaylistCard, SectionRow, TrackCard } from "@/components/wavey/Cards";
import { TrackRow, TrackRowHeader } from "@/components/wavey/TrackRow";
import { usePlayer } from "@/contexts/PlayerContext";
import { useLibrary } from "@/contexts/LibraryContext";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import { Play } from "lucide-react";
import { useState } from "react";
import { Link } from "wouter";

const HOME_GENRES = ["Electronic", "Hip-Hop/Rap", "Lo-Fi", "House"];

function greeting() {
  const h = new Date().getHours();
  if (h < 5) return "Late night vibes";
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

export default function Home() {
  const player = usePlayer();
  const { recent } = useLibrary();
  const [range, setRange] = useState<"week" | "month">("week");
  const latest = trpc.music.latest.useQuery();
  const trending = trpc.music.trending.useQuery({ time: range });
  const playlists = trpc.music.trendingPlaylists.useQuery();
  const underground = trpc.music.underground.useQuery();
  const e1 = trpc.music.genre.useQuery({ genre: HOME_GENRES[0] });
  const e2 = trpc.music.genre.useQuery({ genre: HOME_GENRES[1] });
  const e3 = trpc.music.genre.useQuery({ genre: HOME_GENRES[2] });
  const e4 = trpc.music.genre.useQuery({ genre: HOME_GENRES[3] });

  const topTracks = trending.data?.slice(0, 12) ?? [];
  const quickPicks = Array.from(
    new Map([...(recent ?? []).slice(0, 4), ...topTracks].map(t => [t.id, t])).values(),
  ).slice(0, 8);

  return (
    <div className="mx-auto max-w-[1600px] px-4 pb-16 pt-2 sm:px-6 lg:pt-6">
      <h1 className="mb-5 font-display text-3xl font-bold tracking-tight sm:text-4xl">{greeting()}</h1>

      {/* Quick picks */}
      <div className="mb-10 grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
        {quickPicks.map(track => {
          const isCurrent = player.current?.id === track.id;
          return (
            <button
              key={track.id}
              type="button"
              onClick={() =>
                isCurrent ? player.toggle() : player.playTracks(quickPicks, quickPicks.indexOf(track), "Quick picks")
              }
              className={cn(
                "group flex items-center gap-3 overflow-hidden rounded-lg bg-card pr-3 text-left transition-colors hover:bg-accent",
                isCurrent && "bg-wave/15",
              )}
            >
              <div className="h-14 w-14 shrink-0 overflow-hidden bg-secondary sm:h-16 sm:w-16">
                {track.artwork ? (
                  <img src={track.artwork} alt="" className="h-full w-full object-cover" loading="lazy" />
                ) : (
                  <div className="wave-gradient h-full w-full opacity-40" />
                )}
              </div>
              <span className="min-w-0 flex-1 truncate text-sm font-semibold">{track.title}</span>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-wave text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100 max-sm:opacity-100">
                <Play className="h-4 w-4 fill-current" />
              </span>
            </button>
          );
        })}
      </div>

      {/* Latest releases */}
      <SectionRow title="Latest releases" subtitle="New uploads from Audius artists">
        {latest.isLoading && <CardSkeletonRow count={5} />}
        {latest.data?.map(track => (
          <TrackCard key={track.id} track={track} tracks={latest.data ?? []} context="Latest releases" />
        ))}
      </SectionRow>

      {/* Trending tracks */}
      <section className="mb-10">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold tracking-tight sm:text-2xl">Trending now</h2>
            <p className="text-sm text-muted-foreground">The tracks the Audius community is playing most</p>
          </div>
          <Tabs value={range} onValueChange={v => setRange(v as "week" | "month")}>
            <TabsList>
              <TabsTrigger value="week">This week</TabsTrigger>
              <TabsTrigger value="month">This month</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
        {trending.isLoading ? (
          <ListSkeleton />
        ) : trending.error ? (
          <ErrorBox onRetry={() => trending.refetch()} />
        ) : (
          <div className="rounded-xl bg-card/40 p-2">
            <TrackRowHeader />
            {topTracks.map((track, i) => (
              <TrackRow key={track.id} track={track} index={i} tracks={trending.data ?? []} context="Trending now" />
            ))}
          </div>
        )}
      </section>

      {/* Trending playlists */}
      <SectionRow
        title="Trending playlists"
        subtitle="Curated by the community"
        action={
          playlists.data && playlists.data.length > 0 ? (
            <Link href={`/playlist/${playlists.data[0].id}`} className="text-xs font-semibold text-muted-foreground hover:text-foreground">
              Show all
            </Link>
          ) : null
        }
      >
        {playlists.isLoading && <CardSkeletonRow count={5} />}
        {playlists.data?.map(p => (
          <PlaylistCard key={p.id} playlist={p} />
        ))}
      </SectionRow>

      {/* Continue listening */}
      {recent.length > 0 && (
        <SectionRow title="Jump back in" subtitle="Recently played">
          {recent.slice(0, 10).map(track => (
            <TrackCard key={track.id} track={track} tracks={recent} context="Recently played" />
          ))}
        </SectionRow>
      )}

      {/* Underground */}
      <SectionRow title="Underground rising" subtitle="Hidden gems before they blow up">
        {underground.isLoading && <CardSkeletonRow count={5} />}
        {underground.data?.map(track => (
          <TrackCard key={track.id} track={track} tracks={underground.data ?? []} context="Underground rising" />
        ))}
      </SectionRow>

      {[
        { name: HOME_GENRES[0], q: e1, label: "Fresh electronic" },
        { name: HOME_GENRES[1], q: e2, label: "Hip-hop heat" },
        { name: HOME_GENRES[2], label: "Lo-fi lounge" },
        { name: HOME_GENRES[3], label: "House party" },
      ]
        .filter(row => !row.q || (row.q.data?.length ?? 0) > 0)
        .map(row => (
          <SectionRow
            key={row.label}
            title={row.label}
            action={
              row.name && (
                <Link href={`/genre/${encodeURIComponent(row.name)}`} className="text-xs font-semibold text-muted-foreground hover:text-foreground">
                  More
                </Link>
              )
            }
          >
            {row.q?.isLoading && <CardSkeletonRow count={5} />}
            {row.q?.data?.slice(0, 12).map(track => (
              <TrackCard key={track.id} track={track} tracks={row.q!.data ?? []} context={row.label} />
            ))}
          </SectionRow>
        ))}
    </div>
  );
}

export function ListSkeleton() {
  return (
    <div className="space-y-2">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="flex animate-pulse items-center gap-3 px-2">
          <div className="h-10 w-10 rounded-md bg-secondary" />
          <div className="flex-1 space-y-2">
            <div className="h-3 w-1/3 rounded bg-secondary" />
            <div className="h-3 w-1/5 rounded bg-secondary" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ErrorBox({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="rounded-xl border border-border bg-card p-6 text-center">
      <p className="mb-3 text-sm text-muted-foreground">Couldn't load music right now.</p>
      <button type="button" onClick={onRetry} className="rounded-full bg-wave px-5 py-2 text-sm font-semibold text-white">
        Try again
      </button>
    </div>
  );
}
