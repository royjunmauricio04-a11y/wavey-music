import { TRPCError } from "@trpc/server";

const APP_NAME = "WaveyMusic";
const DEFAULT_BASE = "https://api.audius.co";
const ROOT_URL = process.env.AUDIUS_API_URL || DEFAULT_BASE;

let cachedBase: { url: string; at: number } | null = null;

async function getBase(): Promise<string> {
  if (cachedBase && Date.now() - cachedBase.at < 10 * 60_000) return cachedBase.url;
  try {
    const res = await fetch(`${ROOT_URL}/`, { signal: AbortSignal.timeout(8000) });
    const body = (await res.json()) as { data?: string[] };
    const url = body.data?.[0] ?? ROOT_URL;
    cachedBase = { url, at: Date.now() };
    return url;
  } catch {
    return cachedBase?.url ?? ROOT_URL;
  }
}

async function audiusGet<T>(path: string, params: Record<string, string | number | undefined> = {}): Promise<T> {
  const base = await getBase();
  const url = new URL(`${base}/v1${path}`);
  url.searchParams.set("app_name", APP_NAME);
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== "") url.searchParams.set(k, String(v));
  }
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(url, {
        signal: AbortSignal.timeout(12000),
        headers: { Accept: "application/json" },
      });
      if (res.status === 404) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Not found on Audius" });
      }
      if (!res.ok) throw new Error(`Audius HTTP ${res.status}`);
      return (await res.json()) as T;
    } catch (error) {
      lastError = error;
      if (error instanceof TRPCError) throw error;
      cachedBase = null;
    }
  }
  console.error("[Audius] request failed", path, lastError);
  throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Music service unavailable" });
}

/* ---------- raw shapes (only fields we use) ---------- */
type ImageMap = Record<string, string> | null | undefined;

interface RawUser {
  id: string;
  name?: string;
  handle?: string;
  bio?: string | null;
  profile_picture?: ImageMap;
  cover_photo?: ImageMap;
  is_verified?: boolean;
  follower_count?: number;
  track_count?: number;
  playlist_count?: number;
}

interface RawTrack {
  id: string;
  title: string;
  duration: number;
  genre?: string | null;
  mood?: string | null;
  play_count?: number;
  favorite_count?: number;
  repost_count?: number;
  release_date?: string | null;
  created_at?: string | null;
  is_downloadable?: boolean;
  artwork?: ImageMap;
  description?: string | null;
  user: RawUser;
  access?: { stream?: boolean; download?: boolean };
  is_streamable?: boolean;
}

interface RawPlaylist {
  id: string;
  playlist_name: string;
  description?: string | null;
  total_play_count?: number;
  is_album?: boolean;
  artwork?: ImageMap;
  user: RawUser;
  playlist_contents?: { track_id: string }[];
}

/* ---------- normalized shapes ---------- */
export interface ArtistSummary {
  id: string;
  name: string;
  handle: string;
  avatar: string | null;
  cover: string | null;
  verified: boolean;
  followers: number;
  trackCount: number;
  bio: string | null;
}

export interface Track {
  id: string;
  title: string;
  duration: number;
  genre: string | null;
  mood: string | null;
  plays: number;
  favorites: number;
  releaseDate: string | null;
  downloadable: boolean;
  streamable: boolean;
  artwork: string | null;
  artworkLarge: string | null;
  description: string | null;
  url: string;
  artist: { id: string; name: string; handle: string; avatar: string | null };
}

export interface PlaylistSummary {
  id: string;
  name: string;
  description: string | null;
  plays: number;
  isAlbum: boolean;
  artwork: string | null;
  trackCount: number;
  owner: { id: string; name: string; handle: string };
}

/* ---------- helpers ---------- */
function pickImage(map: ImageMap, sizes: string[]): string | null {
  if (!map) return null;
  for (const size of sizes) if (map[size]) return map[size];
  const values = Object.values(map).filter(v => typeof v === "string" && v.startsWith("http"));
  return values[0] ?? null;
}

const small = ["150x150"];
const large = ["1000x1000", "480x480", "150x150"];

function normUser(u: RawUser): ArtistSummary {
  return {
    id: u.id,
    name: u.name || u.handle || "Unknown artist",
    handle: u.handle || "",
    avatar: pickImage(u.profile_picture, ["480x480", "150x150", "1000x1000"]),
    cover: pickImage(u.cover_photo, ["640x", "2000x"]),
    verified: Boolean(u.is_verified),
    followers: u.follower_count ?? 0,
    trackCount: u.track_count ?? 0,
    bio: u.bio ?? null,
  };
}

function normTrack(t: RawTrack): Track {
  return {
    id: t.id,
    title: t.title || "Untitled",
    duration: t.duration || 0,
    genre: t.genre || null,
    mood: t.mood || null,
    plays: t.play_count ?? 0,
    favorites: t.favorite_count ?? 0,
    releaseDate: t.release_date ?? t.created_at ?? null,
    downloadable: Boolean(t.is_downloadable && t.access?.download !== false),
    streamable: t.is_streamable !== false && t.access?.stream !== false,
    artwork: pickImage(t.artwork, small),
    artworkLarge: pickImage(t.artwork, large),
    description: t.description ?? null,
    url: t.user?.handle ? `https://audius.co/${t.user.handle}/${t.user.handle}-${t.id}` : `https://audius.co/track/${t.id}`,
    artist: {
      id: t.user?.id ?? "",
      name: t.user?.name || t.user?.handle || "Unknown artist",
      handle: t.user?.handle ?? "",
      avatar: pickImage(t.user?.profile_picture, ["150x150"]),
    },
  };
}

function normPlaylist(p: RawPlaylist): PlaylistSummary {
  return {
    id: p.id,
    name: p.playlist_name,
    description: p.description ?? null,
    plays: p.total_play_count ?? 0,
    isAlbum: Boolean(p.is_album),
    artwork: pickImage(p.artwork, ["480x480", "1000x1000", "150x150"]),
    trackCount: p.playlist_contents?.length ?? 0,
    owner: { id: p.user?.id ?? "", name: p.user?.name || p.user?.handle || "", handle: p.user?.handle ?? "" },
  };
}

function dedupeTracks(tracks: Track[]): Track[] {
  const seen = new Set<string>();
  return tracks.filter(t => {
    if (seen.has(t.id) || !t.streamable) return false;
    seen.add(t.id);
    return true;
  });
}

const NON_SONG_TERMS = /\b(beat|instrumental|type\s*beat|karaoke|acapella|a\s*cappella|remix|mix|mixtape|dj\s*set|podcast|meditation|soundscape|soundtrack|loop|sample|freestyle)\b/i;

function songOnly(tracks: Track[]): Track[] {
  return tracks.filter(track => {
    const text = `${track.title} ${track.description ?? ""}`;
    return track.duration >= 90 && !NON_SONG_TERMS.test(text);
  });
}

/* ---------- public API ---------- */
type List<T> = { data: T[] };

export async function trendingTracks(opts: { genre?: string; time?: "week" | "month" | "year" | "allTime"; limit?: number } = {}) {
  const body = await audiusGet<List<RawTrack>>("/tracks/trending", {
    genre: opts.genre,
    time: opts.time ?? "week",
    limit: opts.limit ?? 50,
  });
  return songOnly(dedupeTracks(body.data.map(normTrack)));
}

export async function latestTracks(opts: { genre?: string; limit?: number } = {}) {
  const body = await audiusGet<List<RawTrack>>("/tracks/latest", {
    genre: opts.genre,
    limit: opts.limit ?? 40,
  });
  return songOnly(dedupeTracks(body.data.map(normTrack)));
}

export async function undergroundTracks(limit = 30) {
  const body = await audiusGet<List<RawTrack>>("/tracks/trending/underground", { limit });
  return songOnly(dedupeTracks(body.data.map(normTrack)));
}

export async function trendingPlaylists(limit = 12) {
  const body = await audiusGet<List<RawPlaylist>>("/playlists/trending", { time: "week", limit });
  return body.data.map(normPlaylist);
}

export async function searchAll(query: string, limit = 24) {
  const [tracks, users, playlists] = await Promise.all([
    audiusGet<List<RawTrack>>("/tracks/search", { query, limit }),
    audiusGet<List<RawUser>>("/users/search", { query, limit: 8 }),
    audiusGet<List<RawPlaylist>>("/playlists/search", { query, limit: 8 }),
  ]);
  return {
    tracks: dedupeTracks(tracks.data.map(normTrack)),
    artists: users.data.map(normUser),
    playlists: playlists.data.map(normPlaylist),
  };
}

export async function getTrack(id: string) {
  const body = await audiusGet<List<RawTrack>>(`/tracks/${encodeURIComponent(id)}`);
  const raw = body.data?.[0];
  if (!raw) throw new TRPCError({ code: "NOT_FOUND", message: "Track not found" });
  return normTrack(raw);
}

/** Raw stream URL for a track — the full-length stream, never the 30s preview. */
export async function getStreamUrl(id: string) {
  const base = await getBase();
  const url = new URL(`${base}/v1/tracks/${encodeURIComponent(id)}/stream`);
  url.searchParams.set("app_name", APP_NAME);
  const res = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(12000) });
  const location = res.headers.get("location");
  if (res.status >= 300 && res.status < 400 && location) {
    await res.body?.cancel().catch(() => undefined);
    return location;
  }
  await res.body?.cancel().catch(() => undefined);
  throw new TRPCError({ code: "NOT_FOUND", message: "Track is not streamable" });
}

export async function getDownloadUrl(id: string) {
  const body = await audiusGet<List<{ download?: { url?: string } | null; is_downloadable?: boolean }>>(
    `/tracks/${encodeURIComponent(id)}/download`,
  );
  const url = body.data?.[0]?.download?.url;
  if (!url) throw new TRPCError({ code: "NOT_FOUND", message: "Download not available for this track" });
  return url;
}

export async function getArtist(id: string) {
  const body = await audiusGet<List<RawUser>>(`/users/${encodeURIComponent(id)}`);
  const raw = body.data?.[0];
  if (!raw) throw new TRPCError({ code: "NOT_FOUND", message: "Artist not found" });
  return normUser(raw);
}

export async function artistTracks(id: string, limit = 50) {
  const body = await audiusGet<List<RawTrack>>(`/users/${encodeURIComponent(id)}/tracks`, {
    limit,
    sort_method: "date",
    sort_direction: "desc",
  });
  return dedupeTracks(body.data.map(normTrack));
}

export async function artistPlaylists(id: string) {
  const body = await audiusGet<List<RawPlaylist>>(`/users/${encodeURIComponent(id)}/playlists`);
  return body.data.map(normPlaylist);
}

export async function getPlaylist(id: string) {
  const body = await audiusGet<List<RawPlaylist>>(`/playlists/${encodeURIComponent(id)}`);
  const raw = body.data?.[0];
  if (!raw) throw new TRPCError({ code: "NOT_FOUND", message: "Playlist not found" });
  return normPlaylist(raw);
}

export async function playlistTracks(id: string) {
  const body = await audiusGet<List<RawTrack>>(`/playlists/${encodeURIComponent(id)}/tracks`);
  return dedupeTracks(body.data.map(normTrack));
}
