import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { streamSrc, type Track } from "@/lib/music";
import { getDownloadBlob } from "@/lib/offline";

export type RepeatMode = "off" | "all" | "one";

interface PlayerState {
  queue: Track[];
  originalQueue: Track[];
  currentIndex: number;
  current: Track | null;
  isPlaying: boolean;
  isLoading: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  muted: boolean;
  shuffle: boolean;
  repeat: RepeatMode;
  playingFrom: string;
  audio: HTMLAudioElement | null;
}

interface PlayerActions {
  playTracks: (tracks: Track[], startIndex?: number, context?: string) => void;
  playTrack: (track: Track, context?: string) => void;
  toggle: () => void;
  next: (auto?: boolean) => void;
  previous: () => void;
  seek: (time: number) => void;
  setVolume: (v: number) => void;
  toggleMute: () => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  playNext: (track: Track) => void;
  addToQueue: (track: Track | Track[]) => void;
  removeFromQueue: (index: number) => void;
  moveInQueue: (index: number, direction: -1 | 1) => void;
  clearQueue: () => void;
  jumpTo: (index: number) => void;
}

type PlayerContextValue = PlayerState & PlayerActions;

const PlayerContext = createContext<PlayerContextValue | null>(null);

function shuffleArray<T>(arr: T[]): T[] {
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function PlayerProvider({ children }: { children: ReactNode }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  if (typeof window !== "undefined" && !audioRef.current) {
    audioRef.current = new Audio();
    audioRef.current.preload = "auto";
  }

  const [queue, setQueue] = useState<Track[]>(() => loadJson<Track[]>("wavey:queue", []));
  const [originalQueue, setOriginalQueue] = useState<Track[]>(() => loadJson<Track[]>("wavey:queue:orig", []));
  const [currentIndex, setCurrentIndex] = useState(() => {
    const q = loadJson<Track[]>("wavey:queue", []);
    const id = localStorage.getItem("wavey:current");
    return id ? q.findIndex(t => t.id === id) : -1;
  });
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(() => loadJson<number>("wavey:volume", 0.8));
  const [muted, setMuted] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState<RepeatMode>(() => loadJson<RepeatMode>("wavey:repeat", "off"));
  const [playingFrom, setPlayingFrom] = useState("Wavey");
  const [audioReady, setAudioReady] = useState(false);
  const objectUrlRef = useRef<string | null>(null);
  const requestRef = useRef(0);

  const current = currentIndex >= 0 && currentIndex < queue.length ? queue[currentIndex] : null;
  const currentId = current?.id ?? null;

  const queueRef = useRef(queue);
  const indexRef = useRef(currentIndex);
  const repeatRef = useRef(repeat);
  const shuffleRef = useRef(shuffle);
  useEffect(() => {
    queueRef.current = queue;
  }, [queue]);
  useEffect(() => {
    indexRef.current = currentIndex;
  }, [currentIndex]);
  useEffect(() => {
    repeatRef.current = repeat;
  }, [repeat]);
  useEffect(() => {
    shuffleRef.current = shuffle;
  }, [shuffle]);

  // Persist queue + settings
  useEffect(() => {
    localStorage.setItem("wavey:queue", JSON.stringify(queue.slice(0, 200)));
  }, [queue]);
  useEffect(() => {
    if (current) localStorage.setItem("wavey:current", current.id);
  }, [current]);
  useEffect(() => {
    localStorage.setItem("wavey:queue:orig", JSON.stringify(originalQueue.slice(0, 200)));
  }, [originalQueue]);
  useEffect(() => localStorage.setItem("wavey:volume", JSON.stringify(volume)), [volume]);
  useEffect(() => localStorage.setItem("wavey:repeat", JSON.stringify(repeat)), [repeat]);

  // Audio element wiring
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = volume;
    audio.muted = muted;
    const onTime = () => setCurrentTime(audio.currentTime);
    const onMeta = () => setDuration(audio.duration || 0);
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onWaiting = () => setIsLoading(true);
    const onPlaying = () => setIsLoading(false);
    const onError = () => {
      setIsLoading(false);
      if (audio.src) toast.error("This track couldn't be played. Skipping…");
    };
    audio.addEventListener("timeupdate", onTime);
    audio.addEventListener("loadedmetadata", onMeta);
    audio.addEventListener("durationchange", onMeta);
    audio.addEventListener("play", onPlay);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("waiting", onWaiting);
    audio.addEventListener("playing", onPlaying);
    audio.addEventListener("error", onError);
    setAudioReady(true);
    return () => {
      audio.removeEventListener("timeupdate", onTime);
      audio.removeEventListener("loadedmetadata", onMeta);
      audio.removeEventListener("durationchange", onMeta);
      audio.removeEventListener("play", onPlay);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("waiting", onWaiting);
      audio.removeEventListener("playing", onPlaying);
      audio.removeEventListener("error", onError);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
      audioRef.current.muted = muted;
    }
  }, [volume, muted]);

  // Load + play the current track (offline blob if downloaded, otherwise full-length stream)
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !audioReady || !current) return;
    const requestId = ++requestRef.current;
    setIsLoading(true);
    setCurrentTime(0);
    setDuration(current.duration || 0);

    let cancelled = false;
    (async () => {
      let src = streamSrc(current.id);
      try {
        const blob = await getDownloadBlob(current.id);
        if (blob) {
          if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
          objectUrlRef.current = URL.createObjectURL(blob);
          src = objectUrlRef.current;
        }
      } catch {
        /* offline storage unavailable — stream instead */
      }
      if (cancelled || requestId !== requestRef.current) return;
      audio.src = src;
      // Autoplay only when the user started playback; a restored track waits for a tap.
      if (!autoplayRef.current) {
        audio.load();
        setIsLoading(false);
        return;
      }
      try {
        await audio.play();
      } catch {
        setIsPlaying(false);
      }
    })();

    if ("mediaSession" in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: current.title,
        artist: current.artist.name,
        album: current.genre ?? "Wavey",
        artwork: current.artworkLarge
          ? [
              { src: current.artwork ?? current.artworkLarge, sizes: "150x150", type: "image/jpeg" },
              { src: current.artworkLarge, sizes: "1000x1000", type: "image/jpeg" },
            ]
          : [],
      });
    }

    return () => {
      cancelled = true;
    };
  }, [currentId, audioReady]); // eslint-disable-line react-hooks/exhaustive-deps

  const autoplayRef = useRef(false);
  useEffect(() => {
    autoplayRef.current = true;
  }, []);

  const next = useCallback(
    (auto = false) => {
      const q = queueRef.current;
      const idx = indexRef.current;
      if (q.length === 0 || idx < 0) return;
      const repeat = repeatRef.current;
      if (auto && repeat === "one" && audioRef.current) {
        audioRef.current.currentTime = 0;
        void audioRef.current.play().catch(() => undefined);
        return;
      }
      if (idx + 1 < q.length) setCurrentIndex(idx + 1);
      else if (repeat === "all" || !auto) setCurrentIndex(0);
      if (auto) void audioRef.current?.play().catch(() => undefined);
    },
    [],
  );

  // End of track → advance
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const onEnded = () => next(true);
    audio.addEventListener("ended", onEnded);
    return () => audio.removeEventListener("ended", onEnded);
  }, [next]);

  const previous = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.currentTime > 3) {
      audio.currentTime = 0;
      return;
    }
    const idx = indexRef.current;
    setCurrentIndex(idx > 0 ? idx - 1 : repeatRef.current === "all" ? Math.max(queueRef.current.length - 1, 0) : 0);
  }, []);

  // Media Session actions (lock screen / hardware keys)
  useEffect(() => {
    if (!("mediaSession" in navigator)) return;
    navigator.mediaSession.setActionHandler("play", () => void audioRef.current?.play());
    navigator.mediaSession.setActionHandler("pause", () => audioRef.current?.pause());
    navigator.mediaSession.setActionHandler("nexttrack", () => next(false));
    navigator.mediaSession.setActionHandler("previoustrack", previous);
    navigator.mediaSession.setActionHandler("seekto", e => {
      if (e.seekTime != null && audioRef.current) audioRef.current.currentTime = e.seekTime;
    });
  }, [next, previous]);

  const playTracks = useCallback((tracks: Track[], startIndex = 0, context?: string) => {
    const playable = tracks.filter(t => t.streamable);
    if (playable.length === 0) {
      toast.error("Nothing playable here yet.");
      return;
    }
    const start = tracks[startIndex];
    const index = Math.max(playable.findIndex(t => t.id === start?.id), 0);
    if (shuffle) {
      const rest = playable.filter((_, i) => i !== index);
      setQueue([playable[index], ...shuffleArray(rest)]);
      setCurrentIndex(0);
    } else {
      setQueue(playable);
      setCurrentIndex(index);
    }
    setOriginalQueue(playable);
    if (context) setPlayingFrom(context);
    setTimeout(() => void audioRef.current?.play().catch(() => undefined), 0);
  }, [shuffle]);

  const playTrack = useCallback(
    (track: Track, context?: string) => {
      const q = queueRef.current;
      const idx = indexRef.current;
      const exists = q.findIndex(t => t.id === track.id);
      if (exists >= 0) {
        setCurrentIndex(exists);
        if (context) setPlayingFrom(context);
        void audioRef.current?.play().catch(() => undefined);
        return;
      }
      const nextQueue = [...q.slice(0, idx + 1), track, ...q.slice(idx + 1)];
      setQueue(nextQueue);
      setOriginalQueue(nextQueue);
      setCurrentIndex(idx + 1);
      if (context) setPlayingFrom(context);
      setTimeout(() => void audioRef.current?.play().catch(() => undefined), 0);
    },
    [],
  );

  const toggle = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (!audio.src) return;
    if (audio.paused) void audio.play().catch(() => undefined);
    else audio.pause();
  }, []);

  const seek = useCallback((time: number) => {
    if (audioRef.current && Number.isFinite(time)) {
      audioRef.current.currentTime = time;
      setCurrentTime(time);
    }
  }, []);

  const setVolume = useCallback((v: number) => {
    setVolumeState(Math.min(1, Math.max(0, v)));
    if (v > 0) setMuted(false);
  }, []);

  const toggleMute = useCallback(() => setMuted(m => !m), []);

  const toggleShuffle = useCallback(() => {
    const enabled = !shuffleRef.current;
    const queue = queueRef.current;
    const currentIndex = indexRef.current;
    const cur = currentIndex >= 0 ? queue[currentIndex] : null;
    if (enabled) {
      const base = originalQueue.length ? originalQueue : queue;
      const rest = base.filter(t => t.id !== cur?.id);
      const shuffled = cur ? [cur, ...shuffleArray(rest)] : shuffleArray(base);
      setQueue(shuffled);
      setCurrentIndex(cur ? 0 : -1);
    } else if (originalQueue.length) {
      const idx = cur ? originalQueue.findIndex(t => t.id === cur.id) : -1;
      setQueue(originalQueue);
      setCurrentIndex(idx);
    }
    setShuffle(enabled);
  }, [originalQueue]);

  const cycleRepeat = useCallback(() => {
    setRepeat(r => (r === "off" ? "all" : r === "all" ? "one" : "off"));
  }, []);

  const playNext = useCallback((track: Track) => {
    const q = queueRef.current;
    const insertAt = indexRef.current + 1;
    const without = q.filter((t, i) => !(t.id === track.id && i >= insertAt));
    setQueue([...without.slice(0, insertAt), track, ...without.slice(insertAt)]);
    toast.success("Playing next", { description: track.title });
  }, []);

  const addToQueue = useCallback((track: Track | Track[]) => {
    const items = Array.isArray(track) ? track : [track];
    setQueue(q => [...q, ...items]);
    setOriginalQueue(q => [...q, ...items]);
    toast.success(items.length > 1 ? `Added ${items.length} tracks to queue` : "Added to queue", {
      description: items.length === 1 ? items[0].title : undefined,
    });
  }, []);

  const removeFromQueue = useCallback((index: number) => {
    setQueue(queueRef.current.filter((_, i) => i !== index));
    if (index < indexRef.current) setCurrentIndex(indexRef.current - 1);
  }, []);

  const moveInQueue = useCallback((index: number, direction: -1 | 1) => {
    const q = queueRef.current;
    const target = index + direction;
    if (target < 0 || target >= q.length || index <= indexRef.current) return;
    const out = q.slice();
    [out[index], out[target]] = [out[target], out[index]];
    setQueue(out);
  }, []);

  const clearQueue = useCallback(() => {
    setQueue(queueRef.current.slice(0, indexRef.current + 1));
    setOriginalQueue(queueRef.current.slice(0, indexRef.current + 1));
  }, []);

  const jumpTo = useCallback((index: number) => {
    setCurrentIndex(index);
  }, []);

  const value = useMemo<PlayerContextValue>(
    () => ({
      queue,
      originalQueue,
      currentIndex,
      current,
      isPlaying,
      isLoading,
      currentTime,
      duration,
      volume,
      muted,
      shuffle,
      repeat,
      playingFrom,
      audio: audioRef.current,
      playTracks,
      playTrack,
      toggle,
      next,
      previous,
      seek,
      setVolume,
      toggleMute,
      toggleShuffle,
      cycleRepeat,
      playNext,
      addToQueue,
      removeFromQueue,
      moveInQueue,
      clearQueue,
      jumpTo,
    }),
    [
      queue, originalQueue, currentIndex, current, isPlaying, isLoading, currentTime, duration,
      volume, muted, shuffle, repeat, playingFrom,
      playTracks, playTrack, toggle, next, previous, seek, setVolume, toggleMute, toggleShuffle,
      cycleRepeat, playNext, addToQueue, removeFromQueue, moveInQueue, clearQueue, jumpTo,
    ],
  );

  return <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>;
}

export function usePlayer() {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error("usePlayer must be used inside PlayerProvider");
  return ctx;
}
