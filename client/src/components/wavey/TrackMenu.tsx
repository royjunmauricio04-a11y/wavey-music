import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useDownloads, useLibrary } from "@/contexts/LibraryContext";
import { usePlayer } from "@/contexts/PlayerContext";
import type { Track } from "@/lib/music";
import {
  Check,
  Download,
  ExternalLink,
  Heart,
  ListEnd,
  ListPlus,
  ListStart,
  Loader2,
  Plus,
  Share2,
  Trash2,
  UserRound,
} from "lucide-react";
import { Link } from "wouter";
import { toast } from "sonner";

interface Props {
  track: Track;
  trigger: React.ReactNode;
  onRemove?: () => void;
  removeLabel?: string;
}

export function TrackMenu({ track, trigger, onRemove, removeLabel = "Remove from this playlist" }: Props) {
  const player = usePlayer();
  const library = useLibrary();
  const { isDownloaded, isDownloading, download } = useDownloads();
  const liked = library.isLiked(track.id);

  const share = async () => {
    try {
      await navigator.clipboard.writeText(track.url);
      toast.success("Link copied");
    } catch {
      toast(track.url);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>{trigger}</DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuItem onClick={() => player.playNext(track)}>
          <ListStart className="h-4 w-4" /> Play next
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => player.addToQueue(track)}>
          <ListEnd className="h-4 w-4" /> Add to queue
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => library.toggleLike(track)}>
          <Heart className={liked ? "h-4 w-4 fill-wave text-wave" : "h-4 w-4"} />
          {liked ? "Remove from Liked Songs" : "Add to Liked Songs"}
        </DropdownMenuItem>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            <ListPlus className="h-4 w-4" /> Add to playlist
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="max-h-72 w-52 overflow-y-auto">
            <DropdownMenuItem
              onClick={() => {
                const name = window.prompt("New playlist name", track.title);
                if (name) {
                  const p = library.createPlaylist(name, [track]);
                  toast.success("Playlist created", { description: p.name });
                }
              }}
            >
              <Plus className="h-4 w-4" /> New playlist
            </DropdownMenuItem>
            {library.playlists.length > 0 && <DropdownMenuSeparator />}
            {library.playlists.map(p => (
              <DropdownMenuItem key={p.id} onClick={() => library.addToPlaylist(p.id, track)}>
                <span className="flex h-4 w-4 items-center justify-center">
                  {p.trackIds.includes(track.id) && <Check className="h-4 w-4 text-aqua" />}
                </span>
                <span className="truncate">{p.name}</span>
              </DropdownMenuItem>
            ))}
            {library.playlists.length === 0 && (
              <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
                No playlists yet
              </DropdownMenuLabel>
            )}
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        {track.downloadable && (
          <DropdownMenuItem
            disabled={isDownloaded(track.id) || isDownloading(track.id)}
            onClick={() => void download(track)}
          >
            {isDownloading(track.id) ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            {isDownloaded(track.id) ? "Downloaded" : isDownloading(track.id) ? "Downloading…" : "Download"}
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href={`/artist/${track.artist.id}`}>
            <UserRound className="h-4 w-4" /> Go to artist
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <a href={track.url} target="_blank" rel="noreferrer">
            <ExternalLink className="h-4 w-4" /> Open on Audius
          </a>
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => void share()}>
          <Share2 className="h-4 w-4" /> Copy link
        </DropdownMenuItem>
        {onRemove && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={onRemove} className="text-destructive focus:text-destructive">
              <Trash2 className="h-4 w-4" /> {removeLabel}
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
