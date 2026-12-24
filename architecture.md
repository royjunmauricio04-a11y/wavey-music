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

## LiteTone native Android architecture

LiteTone is a native Kotlin/Jetpack Compose Android client in `android-app/`. The existing React/Express application remains preserved as the backend and web legacy surface; it is not wrapped inside the Android app.

### App layers

- `core/model` — provider-neutral `LiteTrack`, `LiteArtist`, `LiteAlbum`, `LitePlaylist`, `LyricsDocument`, `QueueState`, and library models.
- `core/provider` — stable contracts for Metadata, Audio, Lyrics, and Scrobble providers. Providers return normalized models and never leak provider-specific IDs into UI code.
- `data/spotify` — Spotify OAuth Authorization Code with PKCE, token storage, catalog metadata, and current-user library endpoints. Spotify credentials and refresh-token exchange remain server-side where required; Spotify is not treated as an audio source.
- `data/audio` — reserved provider boundary for a future legal audio integration. Audius and Jamendo are not included in the native LiteTone product scope.
- `data/lyrics` — LRCLIB-compatible lyrics lookup with synced LRC parsing and plain-text fallback. Missing or unmatched lyrics are represented as an explicit unavailable state.
- `player` — Media3/ExoPlayer-backed foreground playback service with queue, shuffle, repeat, seek, persistence, media notification, headset controls, and background playback.
- `library` — local Room-backed liked songs, personal playlists, recently played, downloads metadata, and sync merge state.
- `ui` — original LiteTone screens and components: Home, Search, Artist, Album, Playlist, Library, Downloads, full player, queue, lyrics, plugin manager, and Settings.

### Provider contracts

Every provider is independently replaceable and must declare its category, capabilities, authentication requirement, and legal playback/download constraints. Spotify supplies account and catalog metadata; the Spotify Web API does not provide unrestricted song audio streams. Until a separate legal audio implementation is selected, LiteTone must report playback as unavailable rather than fabricate a match or bypass Spotify restrictions.

### Native plugin runtime boundary

LiteTone now has a native plugin registry boundary in `core/provider/PluginRuntime.kt`. It stores trusted manifests, API compatibility, enable state, provider categories, capabilities, source format, and license metadata in app preferences. Built-in Kotlin adapters may be active; downloaded code is not class-loaded automatically.

The Sonic Liberation Spotify project is registered as a compatibility-test reference only. Its `.smplug` package targets Spotube's Zipline plugin host, declares metadata/scrobbling abilities, and is not an Android library that LiteTone can execute directly. The current UI therefore reports it as incompatible or requiring a reviewed native adapter instead of falsely marking it installed. Any future port must preserve its AGPL-3.0-or-later notices and must not extract restricted Spotify audio or bypass Spotify account/Premium restrictions.

### Playback and lyrics behavior

The player is ad-free at the LiteTone application layer. It uses Spotify-supported playback controls where available, but it does not extract or proxy restricted Spotify audio. Lyrics use a synced timeline when an LRC result is available, with a Plain mode and a clear unavailable state otherwise.

### Delivery and quality gate

GitHub Actions builds a real debug APK and publishes it as the rolling `litetone-debug` GitHub Release asset. A feature is not considered complete until it has a real data path, loading/error/empty states, and Android-device validation; a visual placeholder is not presented as finished functionality.
