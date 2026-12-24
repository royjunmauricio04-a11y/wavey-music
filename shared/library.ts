import type { Track } from "../client/src/lib/music";

export interface SyncedPlaylist {
  id: string;
  name: string;
  description?: string;
  trackIds: string[];
  tracks: Record<string, Track>;
  createdAt: number;
}

export interface LibraryData {
  liked: Record<string, Track>;
  playlists: SyncedPlaylist[];
  recent: Track[];
}

/**
 * Merge two libraries without losing anything: liked tracks are unioned (remote wins on
 * conflict), playlists are unioned by id (remote wins for the same id), and recently
 * played is de-duplicated by track id, newest first.
 */
export function mergeLibraries(local: LibraryData, remote: LibraryData): LibraryData {
  const liked = { ...local.liked };
  for (const [id, t] of Object.entries(remote.liked)) liked[id] = t;

  const byId = new Map(local.playlists.map(p => [p.id, p]));
  for (const p of remote.playlists) byId.set(p.id, p);
  const playlists = Array.from(byId.values()).sort((a, b) => b.createdAt - a.createdAt);

  const recentIds = new Set<string>();
  const recent = [...remote.recent, ...local.recent]
    .filter(t => {
      if (recentIds.has(t.id)) return false;
      recentIds.add(t.id);
      return true;
    })
    .slice(0, 30);

  return { liked, playlists, recent };
}
