import type { Track } from "./music";

const DB_NAME = "wavey-offline";
const STORE = "downloads";

export interface DownloadRecord {
  track: Track;
  blob: Blob;
  size: number;
  savedAt: number;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: "track.id" });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb();
  return new Promise<T>((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const req = run(t.objectStore(STORE));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveDownload(track: Track, blob: Blob) {
  const record: DownloadRecord = { track, blob, size: blob.size, savedAt: Date.now() };
  await tx("readwrite", store => store.put(record) as IDBRequest<IDBValidKey>);
}

export async function listDownloads(): Promise<DownloadRecord[]> {
  const all = await tx<DownloadRecord[]>("readonly", store => store.getAll() as IDBRequest<DownloadRecord[]>);
  return all.sort((a, b) => b.savedAt - a.savedAt);
}

export async function removeDownload(id: string) {
  await tx("readwrite", store => store.delete(id) as IDBRequest<undefined>);
}

export async function getDownloadBlob(id: string): Promise<Blob | null> {
  const rec = await tx<DownloadRecord | undefined>("readonly", store => store.get(id) as IDBRequest<DownloadRecord | undefined>);
  return rec?.blob ?? null;
}

/** Fetch a track's original file (full length) through the server for offline storage. */
export async function fetchTrackFile(id: string, onProgress?: (loaded: number, total: number) => void): Promise<Blob> {
  const res = await fetch(`/api/download/${encodeURIComponent(id)}`);
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error || "Download failed");
  }
  const total = Number(res.headers.get("content-length")) || 0;
  if (!res.body) return res.blob();
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let loaded = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    loaded += value.byteLength;
    onProgress?.(loaded, total);
  }
  return new Blob(chunks as BlobPart[], { type: res.headers.get("content-type") || "audio/mpeg" });
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
