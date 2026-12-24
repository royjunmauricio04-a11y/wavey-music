import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArtistCard, PlaylistCard } from "@/components/wavey/Cards";
import { TrackRow, TrackRowHeader } from "@/components/wavey/TrackRow";
import { trpc } from "@/lib/trpc";
import { Search as SearchIcon, X } from "lucide-react";
import { useEffect, useState } from "react";
import { ErrorBox, ListSkeleton } from "./Home";

const CATEGORIES = [
  { name: "Electronic", from: "#7B5CFF", to: "#2EE6C8" },
  { name: "Hip-Hop/Rap", from: "#FF6B6B", to: "#FFB347" },
  { name: "Lo-Fi", from: "#4A6CF7", to: "#7B5CFF" },
  { name: "House", from: "#2EE6C8", to: "#3B82F6" },
  { name: "Techno", from: "#111827", to: "#7B5CFF" },
  { name: "R&B/Soul", from: "#C026D3", to: "#F43F5E" },
  { name: "Pop", from: "#F43F5E", to: "#FBBF24" },
  { name: "Rock", from: "#64748B", to: "#0F172A" },
  { name: "Ambient", from: "#0EA5E9", to: "#5EEAD4" },
];

export default function Search() {
  const [raw, setRaw] = useState("");
  const [query, setQuery] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setQuery(raw.trim()), 300);
    return () => clearTimeout(t);
  }, [raw]);
  const results = trpc.music.search.useQuery({ query }, { enabled: query.length > 0, placeholderData: prev => prev });

  return (
    <div className="mx-auto max-w-5xl px-4 pb-16 pt-4 sm:px-6 lg:pt-8">
      <label className="relative mb-6 block">
        <SearchIcon className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
        <input
          value={raw}
          onChange={e => setRaw(e.target.value)}
          placeholder="Songs, artists, playlists…"
          className="h-12 w-full rounded-full border border-transparent bg-card pl-12 pr-12 text-base outline-none transition-colors placeholder:text-muted-foreground focus:border-wave/60"
          autoFocus
        />
        {raw && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => setRaw("")}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </label>

      {!query ? (
        <>
          <h2 className="mb-4 font-display text-2xl font-bold">Browse all</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {CATEGORIES.map(c => (
              <a
                key={c.name}
                href={`/genre/${encodeURIComponent(c.name)}`}
                className="relative aspect-[1.8/1] overflow-hidden rounded-xl p-4 font-display text-lg font-bold transition-transform hover:scale-[1.02]"
                style={{ background: `linear-gradient(135deg, ${c.from}, ${c.to})` }}
              >
                {c.name}
              </a>
            ))}
          </div>
        </>
      ) : results.isLoading ? (
        <ListSkeleton />
      ) : results.error ? (
        <ErrorBox onRetry={() => results.refetch()} />
      ) : (
        <Tabs defaultValue="tracks">
          <TabsList className="mb-5">
            <TabsTrigger value="tracks">Songs</TabsTrigger>
            <TabsTrigger value="artists">Artists</TabsTrigger>
            <TabsTrigger value="playlists">Playlists</TabsTrigger>
          </TabsList>
          <TabsContent value="tracks">
            {results.data?.tracks.length ? (
              <div className="rounded-xl bg-card/40 p-2">
                <TrackRowHeader />
                {results.data.tracks.map((track, i) => (
                  <TrackRow key={track.id} track={track} index={i} tracks={results.data!.tracks} context={`Search: ${query}`} />
                ))}
              </div>
            ) : (
              <Empty query={query} />
            )}
          </TabsContent>
          <TabsContent value="artists">
            {results.data?.artists.length ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                {results.data.artists.map(a => (
                  <div key={a.id} className="w-full [&>a]:w-full">
                    <ArtistCard artist={a} />
                  </div>
                ))}
              </div>
            ) : (
              <Empty query={query} />
            )}
          </TabsContent>
          <TabsContent value="playlists">
            {results.data?.playlists.length ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                {results.data.playlists.map(p => (
                  <div key={p.id} className="w-full [&>a]:w-full">
                    <PlaylistCard playlist={p} />
                  </div>
                ))}
              </div>
            ) : (
              <Empty query={query} />
            )}
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}

function Empty({ query }: { query: string }) {
  return (
    <div className="rounded-xl border border-dashed border-border p-10 text-center">
      <p className="font-display text-lg font-semibold">No matches for “{query}”</p>
      <p className="mt-1 text-sm text-muted-foreground">Try a different spelling or a genre like "lofi".</p>
    </div>
  );
}
