import { TRPCError } from "@trpc/server";
import type { Track } from "./audius";

const API_URL = "https://api.jamendo.com/v3.0";
const TRACK_PREFIX = "jamendo-";

type JamendoResponse<T> = { results: T[]; headers?: { results_count?: number } };

type JamendoTrack = {
  id: number;
  name: string;
  duration: number;
  artist_id: number;
  artist_name: string;
  album_name?: string;
  album_id?: number;
  image?: string;
  album_image?: string;
  audio?: string;
  audiodownload?: string;
  audiodownload_allowed?: boolean;
  releasedate?: string;
  license_ccurl?: string;
  musicinfo?: { vocalinstrumental?: string };
};

function clientId(): string {
  const value = process.env.JAMENDO_CLIENT_ID;
  if (!value) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Open music source is not configured" });
  return value;
}

export function isConfigured(): boolean {
  return Boolean(process.env.JAMENDO_CLIENT_ID);
}

async function jamendoGet<T>(params: Record<string, string | number | undefined>): Promise<T> {
  const url = new URL(`${API_URL}/tracks/`);
  url.searchParams.set("client_id", clientId());
  url.searchParams.set("format", "json");
  url.searchParams.set("audioformat", "mp32");
  url.searchParams.set("imagesize", "500");
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") url.searchParams.set(key, String(value));
  }
  const response = await fetch(url, { signal: AbortSignal.timeout(12000), headers: { Accept: "application/json" } });
  if (!response.ok) throw new Error(`Jamendo HTTP ${response.status}`);
  return (await response.json()) as T;
}

function prefixed(id: number): string {
  return `${TRACK_PREFIX}${id}`;
}

function rawId(id: string): number {
  const value = id.startsWith(TRACK_PREFIX) ? id.slice(TRACK_PREFIX.length) : "";
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) throw new TRPCError({ code: "BAD_REQUEST", message: "Invalid Jamendo track id" });
  return parsed;
}

function normalize(track: JamendoTrack): Track {
  const id = prefixed(track.id);
  return {
    id,
    title: track.name || "Untitled",
    duration: track.duration || 0,
    genre: null,
    mood: null,
    plays: 0,
    favorites: 0,
    releaseDate: track.releasedate ?? null,
    downloadable: Boolean(track.audiodownload_allowed && track.audiodownload),
    streamable: Boolean(track.audio),
    artwork: track.image ?? track.album_image ?? null,
    artworkLarge: track.album_image ?? track.image ?? null,
    description: track.album_name ? `From ${track.album_name}` : null,
    url: `https://www.jamendo.com/track/${track.id}`,
    artist: {
      id: `jamendo-artist-${track.artist_id}`,
      name: track.artist_name || "Unknown artist",
      handle: "",
      avatar: null,
    },
  };
}

function unique(tracks: Track[]): Track[] {
  const seen = new Set<string>();
  return tracks.filter(track => {
    if (seen.has(track.id) || !track.streamable || track.duration < 60) return false;
    seen.add(track.id);
    return true;
  });
}

export async function latestTracks(limit = 24): Promise<Track[]> {
  const body = await jamendoGet<JamendoResponse<JamendoTrack>>({
    limit,
    order: "releasedate_desc",
    type: "single albumtrack",
    vocalinstrumental: "vocal",
  });
  return unique(body.results.map(normalize));
}

export async function searchTracks(query: string, limit = 16): Promise<Track[]> {
  const [byName, byArtist] = await Promise.all([
    jamendoGet<JamendoResponse<JamendoTrack>>({ namesearch: query, limit, type: "single albumtrack" }),
    jamendoGet<JamendoResponse<JamendoTrack>>({ artist_name: query, limit, type: "single albumtrack" }),
  ]);
  return unique([...byName.results, ...byArtist.results].map(normalize)).slice(0, limit);
}

export async function getTrack(id: string): Promise<Track> {
  const body = await jamendoGet<JamendoResponse<JamendoTrack>>({ id: rawId(id), include: "musicinfo" });
  const track = body.results[0];
  if (!track) throw new TRPCError({ code: "NOT_FOUND", message: "Jamendo track not found" });
  return normalize(track);
}

export async function getStreamUrl(id: string): Promise<string> {
  const track = await getTrack(id);
  const body = await jamendoGet<JamendoResponse<JamendoTrack>>({ id: rawId(track.id) });
  const audio = body.results[0]?.audio;
  if (!audio) throw new TRPCError({ code: "NOT_FOUND", message: "Jamendo track is not streamable" });
  return audio;
}

export async function getDownloadUrl(id: string): Promise<string> {
  const body = await jamendoGet<JamendoResponse<JamendoTrack>>({ id: rawId(id), audiodlformat: "mp32" });
  const track = body.results[0];
  if (!track?.audiodownload_allowed || !track.audiodownload) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Jamendo download not available for this track" });
  }
  return track.audiodownload;
}

export function isJamendoId(id: string): boolean {
  return id.startsWith(TRACK_PREFIX);
}
