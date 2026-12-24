import { useAuth } from "@/_core/hooks/useAuth";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { startLogin } from "@/const";
import { cn } from "@/lib/utils";
import { CloudOff, LogOut, Loader2, Check } from "lucide-react";
import { useState, type ReactNode } from "react";

export type SyncState = "local" | "syncing" | "synced" | "saving" | "error";

export function useAccount() {
  const { user, loading, logout } = useAuth();
  return { user, loading, logout };
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.4 29.3 35.5 24 35.5c-6.4 0-11.5-5.1-11.5-11.5S17.6 12.5 24 12.5c2.9 0 5.6 1.1 7.6 2.9l5.7-5.7C33.6 6.1 29 4.5 24 4.5 13.2 4.5 4.5 13.2 4.5 24S13.2 43.5 24 43.5 43.5 34.8 43.5 24c0-1.2-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.8 14.7l6.6 4.8C15.1 15.1 19.2 12.5 24 12.5c2.9 0 5.6 1.1 7.6 2.9l5.7-5.7C33.6 6.1 29 4.5 24 4.5 16.3 4.5 9.7 8.9 6.8 14.7z" />
      <path fill="#4CAF50" d="M24 43.5c4.9 0 9.4-1.9 12.8-4.9l-5.9-5c-1.9 1.4-4.4 2.4-6.9 2.4-5.3 0-9.7-3.1-11.3-7.5l-6.6 5.1C9.6 39 16.2 43.5 24 43.5z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.1-4.1 5.4l5.9 5c4.1-3.8 6.4-9.4 6.4-15.4 0-1.2-.1-2.4-.4-3.5z" />
    </svg>
  );
}

function ManusMark() {
  return (
    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-foreground font-display text-[11px] font-bold text-background">
      M
    </span>
  );
}

export function LoginDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const inFrame = typeof window !== "undefined" && window.self !== window.top;
  const go = (provider: "google" | "manus") => {
    if (inFrame && provider === "google") return;
    startLogin(provider);
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">Log in to Wavey</DialogTitle>
          <DialogDescription>
            Sync your liked songs and playlists across devices. Your library still works without an account.
          </DialogDescription>
        </DialogHeader>
        <div className="mt-2 flex flex-col gap-3">
          <button
            type="button"
            onClick={() => go("google")}
            disabled={inFrame}
            className="flex h-12 items-center justify-center gap-3 rounded-full bg-white font-semibold text-[#1f1f1f] transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            <GoogleMark /> Continue with Google
          </button>
          <button
            type="button"
            onClick={() => go("manus")}
            className="flex h-12 items-center justify-center gap-3 rounded-full border border-border bg-secondary font-semibold text-foreground hover:bg-accent"
          >
            <ManusMark /> Continue with Manus
          </button>
          {inFrame && (
            <p className="text-xs text-muted-foreground">
              Google sign-in can't open inside this embedded preview. Open the site in a new tab to use Google, or use Manus
              login here.
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function SyncBadge({ state, className }: { state: SyncState; className?: string }) {
  const label =
    state === "synced" ? "Synced to your account" : state === "saving" ? "Saving…" : state === "syncing" ? "Syncing…" : state === "error" ? "Sync failed" : "Saved on this device";
  return (
    <span className={cn("flex items-center gap-1.5 text-[11px] text-muted-foreground", className)} title={label}>
      {state === "synced" && <Check className="h-3 w-3 text-aqua" />}
      {(state === "saving" || state === "syncing") && <Loader2 className="h-3 w-3 animate-spin" />}
      {(state === "error" || state === "local") && <CloudOff className="h-3 w-3" />}
      {label}
    </span>
  );
}

export function AccountButton({ syncState, children }: { syncState?: SyncState; children?: ReactNode }) {
  const { user, loading, logout } = useAccount();
  const [open, setOpen] = useState(false);

  if (loading) return <div className="h-11 animate-pulse rounded-full bg-white/5" />;

  if (!user) {
    return (
      <>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-full border border-border text-sm font-semibold hover:bg-white/5"
        >
          Log in
        </button>
        <LoginDialog open={open} onOpenChange={setOpen} />
        {children}
      </>
    );
  }

  const initials = (user.name || user.email || "U").slice(0, 1).toUpperCase();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" className="flex w-full items-center gap-3 rounded-lg p-1.5 text-left hover:bg-white/5">
          <span className="wave-gradient flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-display text-sm font-bold text-white">
            {initials}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold">{user.name || "Listener"}</span>
            {syncState && <SyncBadge state={syncState} />}
          </span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel className="font-normal">
          <p className="truncate text-sm font-semibold">{user.name || "Listener"}</p>
          {user.email && <p className="truncate text-xs text-muted-foreground">{user.email}</p>}
          {user.loginMethod && <p className="mt-1 text-[11px] text-muted-foreground">Signed in with {user.loginMethod === "google" ? "Google" : user.loginMethod === "github" ? "GitHub" : user.loginMethod}</p>}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => void logout()}>
          <LogOut className="h-4 w-4" /> Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
