import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useDownloads, useLibrary } from "@/contexts/LibraryContext";
import { usePlayer } from "@/contexts/PlayerContext";
import { cn } from "@/lib/utils";
import { Download, Heart, Home, Library, ListMusic, Plus, Search } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { Logo } from "./Logo";
import { AccountButton } from "./Account";
import { NowPlaying } from "./NowPlaying";
import { PlayerBar } from "./PlayerBar";
import { QueuePanel } from "./QueuePanel";

const NAV = [
  { href: "/", label: "Home", icon: Home, exact: true },
  { href: "/search", label: "Search", icon: Search },
  { href: "/library", label: "Library", icon: Library },
];

function useNavActive(href: string, exact?: boolean) {
  const [location] = useLocation();
  return exact ? location === href : location === href || location.startsWith(`${href}/`);
}

function NavItem({ href, label, icon: Icon, exact, onClick }: (typeof NAV)[number] & { onClick?: () => void }) {
  const active = useNavActive(href, exact);
  return (
    <Link
      href={href}
      onClick={onClick}
      className={cn(
        "flex items-center gap-4 rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors",
        active ? "bg-white/10 text-foreground" : "text-muted-foreground hover:text-foreground",
      )}
    >
      <Icon className={cn("h-5 w-5", active && "text-wave")} />
      {label}
    </Link>
  );
}

function Sidebar() {
  const library = useLibrary();
  const { downloads } = useDownloads();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [name, setName] = useState("");
  const [, navigate] = useLocation();

  const submit = () => {
    if (!name.trim()) return;
    const p = library.createPlaylist(name);
    setName("");
    setDialogOpen(false);
    navigate(`/library/playlist/${p.id}`);
  };

  return (
    <aside className="hidden h-full w-[17rem] shrink-0 flex-col gap-2 p-2 lg:flex">
      <div className="rounded-xl bg-sidebar px-4 py-4">
        <Link href="/">
          <Logo />
        </Link>
        <nav className="mt-4 flex flex-col gap-1">
          {NAV.map(item => (
            <NavItem key={item.href} {...item} />
          ))}
        </nav>
      </div>
      <div className="flex min-h-0 flex-1 flex-col rounded-xl bg-sidebar px-3 py-3">
        <div className="flex items-center justify-between px-1 pb-2">
          <span className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
            <Library className="h-4 w-4" /> Your library
          </span>
          <button
            type="button"
            onClick={() => setDialogOpen(true)}
            className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground hover:bg-white/10 hover:text-foreground"
            aria-label="Create playlist"
            title="Create playlist"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
        <div className="no-scrollbar flex-1 overflow-y-auto">
          <SidebarLink href="/library/liked" icon={<div className="wave-gradient flex h-10 w-10 items-center justify-center rounded-md"><Heart className="h-4 w-4 fill-white text-white" /></div>} title="Liked Songs" subtitle={`${Object.keys(library.liked).length} songs`} />
          <SidebarLink href="/downloads" icon={<div className="flex h-10 w-10 items-center justify-center rounded-md bg-aqua/15 text-aqua"><Download className="h-4 w-4" /></div>} title="Downloads" subtitle={`${downloads.length} offline`} />
          {library.playlists.map(p => (
            <SidebarLink
              key={p.id}
              href={`/library/playlist/${p.id}`}
              icon={
                p.trackIds.length && p.tracks[p.trackIds[0]]?.artwork ? (
                  <img src={p.tracks[p.trackIds[0]].artwork!} alt="" className="h-10 w-10 rounded-md object-cover" />
                ) : (
                  <div className="wave-gradient flex h-10 w-10 items-center justify-center rounded-md font-display text-sm font-bold text-white">
                    {p.name.slice(0, 1).toUpperCase()}
                  </div>
                )
              }
              title={p.name}
              subtitle={`Playlist · ${p.trackIds.length} songs`}
            />
          ))}
          {library.playlists.length === 0 && (
            <p className="px-2 py-4 text-xs text-muted-foreground">
              Create playlists and they'll show up here. Everything is saved on this device.
            </p>
          )}
        </div>
        <p className="px-2 pt-3 text-[11px] leading-relaxed text-muted-foreground/60">
          Free, full-length music from independent artists on Audius. No ads. Ever.
        </p>
        <div className="mt-3 border-t border-border pt-3">
          <AccountButton syncState={library.syncState} />
        </div>
      </div>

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
            onKeyDown={e => e.key === "Enter" && submit()}
          />
          <DialogFooter>
            <button type="button" onClick={submit} className="rounded-full bg-wave px-5 py-2 text-sm font-semibold text-white disabled:opacity-50" disabled={!name.trim()}>
              Create
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </aside>
  );
}

function SidebarLink({ href, icon, title, subtitle }: { href: string; icon: ReactNode; title: string; subtitle: string }) {
  const active = useNavActive(href, true);
  return (
    <Link href={href} className={cn("flex items-center gap-3 rounded-lg p-2 transition-colors", active ? "bg-white/10" : "hover:bg-white/5")}>
      <span className="shrink-0">{icon}</span>
      <span className="min-w-0">
        <span className={cn("block truncate text-sm font-semibold", active && "text-wave")}>{title}</span>
        <span className="block truncate text-xs text-muted-foreground">{subtitle}</span>
      </span>
    </Link>
  );
}

function MobileNav() {
  const [location] = useLocation();
  const items = [
    { href: "/", label: "Home", icon: Home },
    { href: "/search", label: "Search", icon: Search },
    { href: "/library", label: "Library", icon: Library },
  ];
  return (
    <nav className="pb-safe flex border-t border-border bg-background lg:hidden">
      {items.map(({ href, label, icon: Icon }) => {
        const active = href === "/" ? location === "/" : location.startsWith(href);
        return (
          <Link key={href} href={href} className={cn("flex flex-1 flex-col items-center gap-1 py-2.5 text-[11px] font-semibold", active ? "text-foreground" : "text-muted-foreground")}>
            <Icon className={cn("h-5 w-5", active && "text-wave")} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const player = usePlayer();
  const library = useLibrary();
  const [nowPlayingOpen, setNowPlayingOpen] = useState(false);
  const [queueOpen, setQueueOpen] = useState(false);
  const [location] = useLocation();
  const scrollRef = useRef<HTMLElement>(null);

  // Record history
  const currentId = player.current?.id;
  useEffect(() => {
    if (player.current) library.addRecent(player.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentId]);

  // Scroll to top on navigation
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [location]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) return;
      if (e.code === "Space") {
        e.preventDefault();
        player.toggle();
      } else if (e.key === "ArrowRight" && e.shiftKey) {
        player.next(false);
      } else if (e.key === "ArrowLeft" && e.shiftKey) {
        player.previous();
      } else if (e.key === "ArrowRight" && player.audio) {
        player.seek(player.audio.currentTime + 5);
      } else if (e.key === "ArrowLeft" && player.audio) {
        player.seek(player.audio.currentTime - 5);
      } else if (e.key === "m") {
        player.toggleMute();
      } else if (e.key === "s") {
        player.toggleShuffle();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [player]);

  const [showHint, setShowHint] = useState(false);
  useEffect(() => {
    setShowHint(true);
    const t = setTimeout(() => setShowHint(false), 6000);
    return () => clearTimeout(t);
  }, []);

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-ink">
      <div className="flex min-h-0 flex-1">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col p-0 lg:py-2 lg:pr-2">
          <main ref={scrollRef} className="thin-scroll relative min-h-0 flex-1 overflow-y-auto rounded-none bg-background lg:rounded-xl lg:bg-gradient-to-b lg:from-card lg:to-background">
            {/* Mobile header */}
            <div className="sticky top-0 z-30 flex items-center justify-between bg-background/80 px-4 py-3 backdrop-blur lg:hidden">
              <Link href="/">
                <Logo />
              </Link>
              <button
                type="button"
                onClick={() => setNowPlayingOpen(true)}
                className="flex h-9 items-center gap-2 rounded-full bg-white/10 px-3 text-xs font-semibold"
              >
                <ListMusic className="h-4 w-4 text-wave" />
                {player.current ? "Now playing" : "Player"}
              </button>
            </div>
            <div className="mx-4 mb-2 flex items-center justify-between rounded-xl bg-sidebar px-2 py-1.5 lg:hidden">
              <span className="pl-1 text-xs font-semibold text-muted-foreground">Your account</span>
              <div className="w-44">
                <AccountButton syncState={library.syncState} />
              </div>
            </div>
            {showHint && !player.current && (
              <div className="mx-auto mt-2 max-w-5xl px-4">
                <p className="rounded-lg bg-wave/10 px-4 py-2 text-center text-xs text-muted-foreground">
                  Playing full-length tracks from Audius · keyboard: Space play/pause, Shift+←/→ skip
                </p>
              </div>
            )}
            {children}
          </main>
        </div>
      </div>

      <PlayerBar onOpenNowPlaying={() => setNowPlayingOpen(true)} onOpenQueue={() => setQueueOpen(true)} />
      <MobileNav />

      <NowPlaying open={nowPlayingOpen} onClose={() => setNowPlayingOpen(false)} onOpenQueue={() => setQueueOpen(true)} />
      <QueuePanel open={queueOpen} onOpenChange={setQueueOpen} />
    </div>
  );
}
