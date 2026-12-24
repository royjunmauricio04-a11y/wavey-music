# Wavey Music — Architecture

## Stack

React 19 + Vite + Tailwind 4 + wouter (client), Express + tRPC (server), Drizzle/MySQL (starter users table, unused by music features). Music data comes from the public Audius API (`https://api.audius.co/v1`), proxied by the server so the browser never hits cross-origin API limits.

## Server

- `server/audius.ts` — Audius client + normalizers (`Track`, `ArtistSummary`, `PlaylistSummary`). Resolves the latest discovery node and caches it.
- `server/routers.ts` — `music` router: `trending`, `underground`, `trendingPlaylists`, `genre`, `search`, `track`, `artist`, `artistTracks`, `artistPlaylists`, `playlist`, `playlistTracks`.
- `server/_core/index.ts` — `/api/download/:id` streams the original file for downloadable tracks (used for offline saving, avoids CORS).

## Client

- `contexts/PlayerContext` — single `<audio>` element; queue, index, shuffle order, repeat mode, volume, current track, play/pause/next/prev/seek; uses an IndexedDB blob URL when a track is downloaded.
- `contexts/LibraryContext` — liked tracks, playlists, recently played (localStorage).
- `lib/offline.ts` — IndexedDB store for downloaded blobs.
- `components/` — `AppShell`, `Sidebar`, `MobileNav`, `PlayerBar`, `NowPlaying` (full-screen + canvas visualizer), `QueuePanel`, `TrackRow`, `TrackCard`, `PlaylistCard`, `ArtistCard`, `SectionRow`, `TrackMenu`, `Logo`.
- `pages/` — Home, Search, Genre, Artist, Playlist, Library, Liked, MyPlaylist, Downloads.

## Design

**Design Movement**: Dark "midnight tide" — Spotify-like structure re-imagined with deep ink backgrounds, glassmorphism panels, and a neon wave motif.

**Core Principles**: Content first (artwork is the hero); persistent, thumb-reachable playback; motion that responds to sound; calm density.

**Color Philosophy**: Ink `#08080D` base, raised surfaces `#111119`, signature **Wave Violet `#7B5CFF`** with an aqua `#2EE6C8` partner for gradients (the "wave"), text near-white with muted grey.

**Layout Paradigm**: Three-zone shell — left rail (navigation + library playlists), scrollable main stage, fixed bottom player; full-width now-playing overlay.

**Signature Elements**: (1) animated wave logo / gradient wave dividers, (2) violet-to-aqua gradient accents, (3) floating pill player bar with blurred backdrop.

**Interaction Philosophy**: Direct — click artwork to open, double-click/hover play buttons, context menus on every track.

**Animation**: 150–250ms ease-out transitions; hover lift on cards; album art subtly scales in full-screen player; bars in the visualizer react to the AnalyserNode.

**Typography System**: Space Grotesk for headings/wordmark, Manrope for body; tight headings, generous list rows.

**Brand Essence**: Ad-free music for everyone who loves discovering new artists — free, fast, fresh. *Energetic, open, honest.*

**Brand Voice**: Short, punchy, friendly. "Press play. No ads, ever." / "Your queue, your rules."

**Wordmark & Logo**: "Wavey" in Space Grotesk Bold with a gradient wave glyph (three stacked sine strokes) replacing the "w" dot motif.

**Signature Brand Color**: Wave Violet `#7B5CFF`.
