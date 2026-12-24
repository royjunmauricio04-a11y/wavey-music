# LiteTone provider research notes

## Sonic Liberation Spotube Spotify plugin
- Repository: https://github.com/sonic-liberation/spotube-plugin-spotify
- Official repo page states it is an unofficial Spotify metadata plugin for Spotube.
- README says it compiles to a `.smplug` package using `./gradlew :spotube_plugin_spotify:packageDevelopmentPlugin`.
- Repository license is AGPL-3.0-or-later.
- This is a Spotube/Zipline plugin format, not a native LiteTone Kotlin provider library.

## Official/current provider references
- Spotify app docs: https://developer.spotify.com/personal/documentation/web-api/concepts/apps
  - Spotify Web API app owner needs Premium.
  - Personal tier supports up to five allowlisted users.
  - Apps require registered Redirect URIs; Android package/bundle fields are for Android/iOS development.
- SoundCloud developer docs: https://developers.soundcloud.com/docs
  - OAuth and client-credentials flows are documented.
  - Public tracks may be streamed through SoundCloud transcoded streams when playable.
  - Custom-player streaming requires attribution; blocked/preview tracks exist.
- TIDAL developer overview: https://developer.tidal.com/documentation/api-sdk/api-sdk-overview
  - API provides search/metadata.
  - TIDAL says the official Player module is the only allowed third-party playback path and supports previews.
- Apple MusicKit Android: https://developer.apple.com/musickit/android/
  - Official Android MusicKit exists; requires Apple Music subscriber/account access for playback.
- Free Music Archive app developers: https://freemusicarchive.org/app-developers
  - FMA API is shut down.
  - No hotlinking; app developers must host music themselves and follow Creative Commons conditions, or contact FMA.
- Internet Archive APIs: https://archive.org/developers/index-apis.html
  - Metadata and media/item APIs are available, but catalog is archive/open-content oriented, not a Spotify-scale licensed catalog.
- Feed.fm Music API: https://www.feed.fm/music-api
  - Pre-cleared licensed music for commercial apps.
  - Feed Radio provides full-length curated streams; Feed Clips provides 60-second clips.
  - Requires requesting API access and commercial licensing path.
- Deezer developer portal: https://developers.deezer.com/
  - API/SDK documentation exists, but access and playback depend on Deezer terms and developer approval.
- Qobuz API search result indicates partner-only access; do not treat as generally available without direct partner approval.
