# Wavey Music — Requirements

Wavey Music is an ad-free, Spotify/Spotube-style music streaming web app. All music is free, creator-uploaded content from the public Audius catalog (no login, no payment, full-length tracks — never 30-second previews).

## Functional requirements

1. **Home feed**: trending tracks (week/month), trending playlists, trending underground tracks, and genre/mood rows (Electronic, Hip-Hop/Rap, Lo-Fi, House, Techno, R&B/Soul, Pop, Rock, Ambient).
2. **Search**: one query box returning tabs for Tracks, Artists, and Playlists with instant (debounced) results.
3. **Detail pages**: Track info via player; Artist page (tracks + playlists, play-all); Playlist page (cover, owner, track list, play-all); Genre page.
4. **Player (persistent)**: play/pause, next/previous, seek bar, volume/mute, shuffle, repeat (off / all / one), keyboard shortcuts (space, arrows), full-screen now-playing view with animated audio visualizer and large artwork, and a Lyrics placeholder that explains availability.
5. **Queue**: side panel listing now playing + upcoming tracks, with play-now, remove, clear, and reorder (move up/down); "Play next" and "Add to queue" from any track menu.
6. **Library** (stored in the browser): Liked songs, user-created playlists (create, rename, delete, add/remove tracks), recently played.
7. **Downloads**: tracks marked downloadable by the artist can be downloaded and stored offline (IndexedDB); offline tracks play from local storage and are listed on a Downloads page.
8. **Responsive layout**: Spotify-like shell (sidebar, main view, bottom player) that collapses to a mobile layout with bottom navigation.

## Constraints

- Music playback happens in the user's browser; no server-side audio hosting.
- No accounts required; library data lives in the browser (localStorage + IndexedDB).

## Accounts and install

9. **Login (optional)**: Manus login works today; Google login is wired (`startLogin("google")`) but can only be enabled on a paid plan (platform `requires_membership`). Library features work without login.
10. **Cloud sync**: signed-in users' liked songs, playlists and recently played are stored in the `user_libraries` table (one JSON document per user) and merged with the device copy on login; a different account on the same device replaces the local copy with its cloud copy.
11. **Installable Android app (PWA)**: manifest, maskable icons and a shell service worker make Wavey installable via Chrome's "Install app" / "Add to Home screen".

## LiteTone Android direction

LiteTone is the focused native Android product built around the existing Wavey backend. It uses the Spotube-style provider idea without copying Spotube's branding, screens, or implementation.

12. **Original design**: dark charcoal surfaces, mint-lime accent, rounded album cards, compact bottom player, and a clean four-tab navigation: Home, Search, Library, and Settings.
13. **Core features only**: Spotify account metadata/library sync, search, artist/album/playlist pages, liked songs, personal playlists, queue, shuffle/repeat, lyrics when available, and full-length playback through configured audio providers.
14. **No AI features**: LiteTone does not include AI recommendations, chat, generation, or other AI-powered product features.
15. **Provider plugins**: Metadata, Audio, Lyrics, and Scrobble providers are separate modules. Spotify supplies account/catalog metadata and the user's authenticated account; no Audius or Jamendo plugin is included in the native LiteTone scope. Any future audio provider requires its own legal and technical integration.
16. **Android delivery**: a native LiteTone project and GitHub Actions workflow will produce a real installable APK; the existing backend, database, and GitHub repository remain preserved.
