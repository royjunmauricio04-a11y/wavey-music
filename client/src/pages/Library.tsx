import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { LocalPlaylistCard, SectionRow, TrackCard } from "@/components/wavey/Cards";
import { NotFound, PageHeader } from "@/components/wavey/PageHeader";
import { TrackRow, TrackRowHeader } from "@/components/wavey/TrackRow";
import { useDownloads, useLibrary } from "@/contexts/LibraryContext";
import { formatBytes } from "@/lib/offline";
import { formatDuration, totalDuration, type Track } from "@/lib/music";
import { Download, Heart, Loader2, Pencil, Plus, Trash2, X } from "lucide-react";
import { useState } from "react";
import { Link, useLocation, useParams } from "wouter";
import { toast } from "sonner";

export function LibraryPage() {
  const library = useLibrary();
  const { downloads } = useDownloads();
  const [, navigate] = useLocation();
  const [name, setName] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const liked = Object.values(library.liked).reverse();

  const create = () => {
    if (!name.trim()) return;
    const p = library.createPlaylist(name);
    setName("");
    setDialogOpen(false);
    navigate(`/library/playlist/${p.id}`);
  };

  return (
    <div className="mx-auto max-w-[1600px] px-4 pb-16 pt-4 sm:px-6 lg:pt-8">
      <div className="mb-8 flex items-center justify-between">
        <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">Your Library</h1>
        <button
          type="button"
          onClick={() => setDialogOpen(true)}
          className="flex items-center gap-2 rounded-full bg-wave px-4 py-2 text-sm font-semibold text-white"
        >
          <Plus className="h-4 w-4" /> New playlist
        </button>
      </div>

      <div className="mb-10 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Link href="/library/liked" className="group overflow-hidden rounded-xl bg-card transition-transform hover:scale-[1.01]">
          <div className="wave-gradient flex aspect-square items-center justify-center">
            <Heart className="h-1/3 w-1/3 fill-white text-white" />
          </div>
          <div className="p-3">
            <p className="truncate text-sm font-semibold">Liked Songs</p>
            <p className="text-xs text-muted-foreground">{liked.length} songs</p>
          </div>
        </Link>
        <Link href="/downloads" className="group overflow-hidden rounded-xl bg-card transition-transform hover:scale-[1.01]">
          <div className="flex aspect-square items-center justify-center bg-aqua/15">
            <Download className="h-1/3 w-1/3 text-aqua" />
          </div>
          <div className="p-3">
            <p className="truncate text-sm font-semibold">Downloads</p>
            <p className="text-xs text-muted-foreground">{downloads.length} offline tracks</p>
          </div>
        </Link>
      </div>

      {library.playlists.length > 0 && (
        <SectionRow title="Playlists">
          {library.playlists.map(p => (
            <LocalPlaylistCard
              key={p.id}
              id={p.id}
              name={p.name}
              cover={p.trackIds[0] ? p.tracks[p.trackIds[0]]?.artwork : null}
              subtitle={`${p.trackIds.length} songs`}
            />
          ))}
        </SectionRow>
      )}

      {library.recent.length > 0 && (
        <SectionRow title="Recently played">
          {library.recent.map(track => (
            <TrackCard key={track.id} track={track} tracks={library.recent} context="Recently played" />
          ))}
        </SectionRow>
      )}

      {library.playlists.length === 0 && library.recent.length === 0 && liked.length === 0 && (
        <div className="rounded-xl border border-dashed border-border p-10 text-center">
          <p className="font-display text-lg font-semibold">Your library is empty</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Like songs with the heart icon and create playlists — they're saved on this device.
          </p>
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-display">Create playlist</DialogTitle>
          </DialogHeader>
          <Input
            autoFocus
            placeholder="Playlist name"
            value={name}
            onChange={e => setName(e.target.value)}
            onKeyDown={e => e.key === "Enter" && create()}
          />
          <DialogFooter>
            <button type="button" onClick={create} disabled={!name.trim()} className="rounded-full bg-wave px-5 py-2 text-sm font-semibold text-white disabled:opacity-50">
              Create
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function EditPlaylistDialog({
  open,
  onOpenChange,
  initialName,
  initialDescription,
  onSave,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  initialName: string;
  initialDescription: string;
  onSave: (name: string, description: string) => void;
}) {
  const [name, setName] = useState(initialName);
  const [desc, setDesc] = useState(initialDescription);
  return (
    <Dialog
      open={open}
      onOpenChange={o => {
        onOpenChange(o);
        if (o) {
          setName(initialName);
          setDesc(initialDescription);
        }
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="font-display">Edit details</DialogTitle>
        </DialogHeader>
        <Input value={name} onChange={e => setName(e.target.value)} placeholder="Name" />
        <Input value={desc} onChange={e => setDesc(e.target.value)} placeholder="Description (optional)" />
        <DialogFooter>
          <button
            type="button"
            disabled={!name.trim()}
            onClick={() => {
              onSave(name, desc);
              onOpenChange(false);
            }}
            className="rounded-full bg-wave px-5 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            Save
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function LikedSongsPage() {
  const { liked, toggleLike } = useLibrary();
  const tracks = Object.values(liked).reverse();
  const context = "Liked Songs";
  return (
    <div className="mx-auto max-w-[1600px] px-4 sm:px-6">
      <PageHeader
        kicker="Playlist"
        title="Liked Songs"
        image={
          <div className="wave-gradient flex h-44 w-44 shrink-0 items-center justify-center rounded-xl shadow-2xl sm:h-56 sm:w-56">
            <Heart className="h-20 w-20 fill-white text-white" />
          </div>
        }
        meta={<span>{tracks.length} songs · {totalDuration(tracks)}</span>}
        tracks={tracks}
        context={context}
      />
      <div className="pb-16">
        {tracks.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border p-10 text-center">
            <p className="font-display text-lg font-semibold">Songs you like will appear here</p>
            <p className="mt-1 text-sm text-muted-foreground">Tap the heart on any track to save it.</p>
          </div>
        ) : (
          <>
            <TrackRowHeader />
            {tracks.map((track, i) => (
              <TrackRow
                key={track.id}
                track={track}
                index={i}
                tracks={tracks}
                context={context}
                onRemove={() => toggleLike(track)}
                removeLabel="Remove from Liked Songs"
              />
            ))}
          </>
        )}
      </div>
    </div>
  );
}

export function MyPlaylistPage() {
  const { id } = useParams<{ id: string }>();
  const library = useLibrary();
  const playlist = library.playlists.find(p => p.id === id);
  const [editOpen, setEditOpen] = useState(false);
  const [, navigate] = useLocation();

  if (!playlist) return <NotFound />;
  const tracks = playlist.trackIds.map(t => playlist.tracks[t]).filter((t): t is Track => Boolean(t));
  const context = `Playlist: ${playlist.name}`;
  const cover = tracks.find(t => t.artwork)?.artwork ?? null;

  const deletePlaylist = () => {
    if (window.confirm(`Delete "${playlist.name}"? This can't be undone.`)) {
      library.deletePlaylist(playlist.id);
      navigate("/library");
    }
  };

  return (
    <div className="mx-auto max-w-[1600px] px-4 sm:px-6">
      <PageHeader
        kicker="Your playlist"
        title={playlist.name}
        image={
          <div className="h-44 w-44 shrink-0 overflow-hidden rounded-xl bg-secondary shadow-2xl sm:h-56 sm:w-56">
            {cover ? (
              <img src={cover} alt="" className="h-full w-full object-cover" />
            ) : (
              <div className="wave-gradient flex h-full w-full items-center justify-center">
                <span className="font-display text-6xl font-bold text-white/90">{playlist.name.slice(0, 1).toUpperCase()}</span>
              </div>
            )}
          </div>
        }
        description={playlist.description}
        meta={
          <span>
            Created by you · {tracks.length} songs · {totalDuration(tracks)}
          </span>
        }
        tracks={tracks}
        context={context}
        extraActions={
          <>
            <button
              type="button"
              onClick={() => setEditOpen(true)}
              className="flex h-10 w-10 items-center justify-center rounded-full text-muted-foreground hover:bg-white/10 hover:text-foreground"
              aria-label="Edit playlist"
              title="Edit details"
            >
              <Pencil className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={deletePlaylist}
              className="flex h-10 w-10 items-center justify-center rounded-full text-muted-foreground hover:bg-white/10 hover:text-destructive"
              aria-label="Delete playlist"
              title="Delete playlist"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </>
        }
      />
      <div className="pb-16">
        {tracks.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border p-10 text-center">
            <p className="font-display text-lg font-semibold">This playlist is empty</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Add songs from any track's ⋯ menu → <b>Add to playlist</b>.
            </p>
            <Link href="/" className="mt-4 inline-block rounded-full bg-wave px-5 py-2 text-sm font-semibold text-white">
              Browse music
            </Link>
          </div>
        ) : (
          <>
            <TrackRowHeader />
            {tracks.map((track, i) => (
              <TrackRow
                key={track.id}
                track={track}
                index={i}
                tracks={tracks}
                context={context}
                onRemove={() => library.removeFromPlaylist(playlist.id, track.id)}
                removeLabel="Remove from this playlist"
              />
            ))}
          </>
        )}
      </div>
      <EditPlaylistDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        initialName={playlist.name}
        initialDescription={playlist.description ?? ""}
        onSave={(name, description) => {
          library.renamePlaylist(playlist.id, name, description);
          toast.success("Playlist updated");
        }}
      />
    </div>
  );
}

export function DownloadsPage() {
  const { downloads, remove, progress } = useDownloads();
  const tracks = downloads.map(d => d.track);
  const totalSize = downloads.reduce((s, d) => s + d.size, 0);
  return (
    <div className="mx-auto max-w-[1600px] px-4 sm:px-6">
      <PageHeader
        kicker="Offline"
        title="Downloads"
        image={
          <div className="flex h-44 w-44 shrink-0 items-center justify-center rounded-xl bg-aqua/15 shadow-2xl sm:h-56 sm:w-56">
            <Download className="h-20 w-20 text-aqua" />
          </div>
        }
        meta={<span>{downloads.length} tracks · {formatBytes(totalSize)} on this device</span>}
        tracks={tracks}
        context="Downloads"
      />
      <div className="pb-16">
        {downloads.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border p-10 text-center">
            <p className="font-display text-lg font-semibold">No downloads yet</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Tracks with the cloud icon can be downloaded from the ⋯ menu and played offline.
            </p>
          </div>
        ) : (
          downloads.map(({ track, size }, i) => (
            <div key={track.id} className="group flex items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-white/5">
              <span className="w-6 text-center text-xs text-muted-foreground">{i + 1}</span>
              <div className="h-10 w-10 overflow-hidden rounded-md bg-secondary">
                {track.artwork && <img src={track.artwork} alt="" className="h-full w-full object-cover" />}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{track.title}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {track.artist.name} · {formatDuration(track.duration)}
                </p>
              </div>
              <span className="hidden text-xs text-muted-foreground sm:block">{formatBytes(size)}</span>
              <button
                type="button"
                onClick={() => remove(track.id)}
                className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground hover:text-destructive"
                aria-label="Remove download"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ))
        )}
        {Object.keys(progress).length > 0 && (
          <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
            <Loader2 className="h-3.5 w-3.5 animate-spin" /> Downloading {Object.values(progress).map(p => `${Math.round(p * 100)}%`).join(", ")}
          </div>
        )}
      </div>
    </div>
  );
}
