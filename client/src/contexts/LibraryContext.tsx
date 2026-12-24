import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { nanoid } from "nanoid";
import type { Track } from "@/lib/music";
import { fetchTrackFile, listDownloads, removeDownload, saveDownload, type DownloadRecord } from "@/lib/offline";

export interface UserPlaylist {
  id: string;
  name: string;
  description?: string;
  trackIds: string[];
  tracks: Record<string, Track>;
  createdAt: number;
}

interface LibraryValue {
  liked: Record<string, Track>;
  isLiked: (id: string) => boolean;
  toggleLike: (track: Track) => void;
  playlists: UserPlaylist[];
  createPlaylist: (name: string, initial?: Track[]) => UserPlaylist;
  renamePlaylist: (id: string, name: string, description?: string) => void;
  deletePlaylist: (id: string) => void;
  addToPlaylist: (id: string, tracks: Track | Track[]) => void;
  removeFromPlaylist: (id: string, trackId: string) => void;
  recent: Track[];
  addRecent: (track: Track) => void;
}

interface DownloadsValue {
  downloads: DownloadRecord[];
  isDownloaded: (id: string) => boolean;
  isDownloading: (id: string) => boolean;
  progress: Record<string, number>;
  download: (track: Track) => Promise<void>;
  remove: (id: string) => Promise<void>;
}

const LibraryContext = createContext<LibraryValue | null>(null);
const DownloadsContext = createContext<DownloadsValue | null>(null);

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function LibraryProvider({ children }: { children: ReactNode }) {
  const [liked, setLiked] = useState<Record<string, Track>>(() => load("wavey:liked", {}));
  const [playlists, setPlaylists] = useState<UserPlaylist[]>(() => load("wavey:playlists", []));
  const [recent, setRecent] = useState<Track[]>(() => load("wavey:recent", []));

  const [downloads, setDownloads] = useState<DownloadRecord[]>([]);
  const [active, setActive] = useState<Record<string, boolean>>({});
  const [progress, setProgress] = useState<Record<string, number>>({});

  useEffect(() => localStorage.setItem("wavey:liked", JSON.stringify(liked)), [liked]);
  useEffect(() => localStorage.setItem("wavey:playlists", JSON.stringify(playlists)), [playlists]);
  useEffect(() => localStorage.setItem("wavey:recent", JSON.stringify(recent.slice(0, 30))), [recent]);

  useEffect(() => {
    listDownloads().then(setDownloads).catch(() => undefined);
  }, []);

  const isLiked = useCallback((id: string) => Boolean(liked[id]), [liked]);

  const toggleLike = useCallback((track: Track) => {
    setLiked(prev => {
      const next = { ...prev };
      if (next[track.id]) {
        delete next[track.id];
        toast("Removed from Liked Songs");
      } else {
        next[track.id] = track;
        toast.success("Added to Liked Songs", { description: track.title });
      }
      return next;
    });
  }, []);

  const createPlaylist = useCallback((name: string, initial: Track[] = []) => {
    const tracks: Record<string, Track> = {};
    for (const t of initial) tracks[t.id] = t;
    const playlist: UserPlaylist = {
      id: nanoid(10),
      name: name.trim() || "New playlist",
      trackIds: initial.map(t => t.id),
      tracks,
      createdAt: Date.now(),
    };
    setPlaylists(prev => [playlist, ...prev]);
    return playlist;
  }, []);

  const renamePlaylist = useCallback((id: string, name: string, description?: string) => {
    setPlaylists(prev =>
      prev.map(p => (p.id === id ? { ...p, name: name.trim() || p.name, description: description ?? p.description } : p)),
    );
  }, []);

  const deletePlaylist = useCallback((id: string) => {
    setPlaylists(prev => prev.filter(p => p.id !== id));
    toast("Playlist deleted");
  }, []);

  const addToPlaylist = useCallback((id: string, tracks: Track | Track[]) => {
    const items = Array.isArray(tracks) ? tracks : [tracks];
    let playlistName = "";
    setPlaylists(prev =>
      prev.map(p => {
        if (p.id !== id) return p;
        playlistName = p.name;
        const newTracks = { ...p.tracks };
        const ids = [...p.trackIds];
        let added = 0;
        for (const t of items) {
          newTracks[t.id] = t;
          if (!ids.includes(t.id)) {
            ids.push(t.id);
            added++;
          }
        }
        return { ...p, tracks: newTracks, trackIds: ids, ...(added ? {} : {}) };
      }),
    );
    toast.success(items.length > 1 ? `Added ${items.length} tracks` : "Added to playlist", {
      description: playlistName,
    });
  }, []);

  const removeFromPlaylist = useCallback((id: string, trackId: string) => {
    setPlaylists(prev =>
      prev.map(p => {
        if (p.id !== id) return p;
        const tracks = { ...p.tracks };
        delete tracks[trackId];
        return { ...p, tracks, trackIds: p.trackIds.filter(t => t !== trackId) };
      }),
    );
  }, []);

  const addRecent = useCallback((track: Track) => {
    setRecent(prev => [track, ...prev.filter(t => t.id !== track.id)].slice(0, 30));
  }, []);

  const isDownloaded = useCallback((id: string) => downloads.some(d => d.track.id === id), [downloads]);
  const isDownloading = useCallback((id: string) => Boolean(active[id]), [active]);

  const download = useCallback(
    async (track: Track) => {
      if (downloads.some(d => d.track.id === track.id) || active[track.id]) return;
      setActive(prev => ({ ...prev, [track.id]: true }));
      setProgress(prev => ({ ...prev, [track.id]: 0 }));
      try {
        const blob = await fetchTrackFile(track.id, (loaded, total) =>
          setProgress(prev => ({ ...prev, [track.id]: total ? Math.min(1, loaded / total) : 0 })),
        );
        await saveDownload(track, blob);
        setDownloads(await listDownloads());
        toast.success("Downloaded for offline", { description: track.title });
      } catch (error) {
        toast.error("Download failed", { description: error instanceof Error ? error.message : undefined });
      } finally {
        setActive(prev => {
          const next = { ...prev };
          delete next[track.id];
          return next;
        });
        setProgress(prev => {
          const next = { ...prev };
          delete next[track.id];
          return next;
        });
      }
    },
    [downloads, active],
  );

  const remove = useCallback(async (id: string) => {
    await removeDownload(id);
    setDownloads(await listDownloads());
    toast("Removed download");
  }, []);

  const libraryValue = useMemo<LibraryValue>(
    () => ({
      liked,
      isLiked,
      toggleLike,
      playlists,
      createPlaylist,
      renamePlaylist,
      deletePlaylist,
      addToPlaylist,
      removeFromPlaylist,
      recent,
      addRecent,
    }),
    [liked, isLiked, toggleLike, playlists, createPlaylist, renamePlaylist, deletePlaylist, addToPlaylist, removeFromPlaylist, recent, addRecent],
  );

  const downloadsValue = useMemo<DownloadsValue>(
    () => ({ downloads, isDownloaded, isDownloading, progress, download, remove }),
    [downloads, isDownloaded, isDownloading, progress, download, remove],
  );

  return (
    <LibraryContext.Provider value={libraryValue}>
      <DownloadsContext.Provider value={downloadsValue}>{children}</DownloadsContext.Provider>
    </LibraryContext.Provider>
  );
}

export function useLibrary() {
  const ctx = useContext(LibraryContext);
  if (!ctx) throw new Error("useLibrary must be used inside LibraryProvider");
  return ctx;
}

export function useDownloads() {
  const ctx = useContext(DownloadsContext);
  if (!ctx) throw new Error("useDownloads must be used inside LibraryProvider");
  return ctx;
}
