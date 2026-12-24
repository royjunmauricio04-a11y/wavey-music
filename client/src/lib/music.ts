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

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) seconds = 0;
  const s = Math.floor(seconds % 60);
  const m = Math.floor((seconds / 60) % 60);
  const h = Math.floor(seconds / 3600);
  const ss = s.toString().padStart(2, "0");
  if (h > 0) return `${h}:${m.toString().padStart(2, "0")}:${ss}`;
  return `${m}:${ss}`;
}

export function formatCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n >= 10_000_000 ? 0 : 1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(n >= 10_000 ? 0 : 1)}K`;
  return String(n);
}

export function totalDuration(tracks: Track[]): string {
  const total = tracks.reduce((sum, t) => sum + (t.duration || 0), 0);
  const h = Math.floor(total / 3600);
  const m = Math.round((total % 3600) / 60);
  return h > 0 ? `${h} hr ${m} min` : `${m} min`;
}

export function streamSrc(id: string): string {
  return `/api/stream/${encodeURIComponent(id)}`;
}
