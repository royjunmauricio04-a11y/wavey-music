package com.royjunmauricio.litetone.core.model

data class LiteTrack(
    val id: String,
    val title: String,
    val artists: List<String>,
    val albumTitle: String? = null,
    val artworkUrl: String? = null,
    val durationMs: Long? = null,
    val metadataProvider: String? = null,
    val audioCandidates: List<AudioCandidate> = emptyList(),
    val isLiked: Boolean = false,
)

data class AudioCandidate(
    val providerId: String,
    val providerTrackId: String,
    val streamUrl: String,
    val downloadUrl: String? = null,
    val downloadable: Boolean = false,
    val durationMs: Long? = null,
)

data class LiteArtist(val id: String, val name: String, val artworkUrl: String? = null)
data class LiteAlbum(val id: String, val title: String, val artistName: String, val artworkUrl: String? = null, val trackIds: List<String> = emptyList())
data class LitePlaylist(val id: String, val title: String, val ownerName: String, val artworkUrl: String? = null, val trackIds: List<String> = emptyList())

data class LyricLine(val startMs: Long?, val text: String)
data class LyricsDocument(
    val trackId: String,
    val syncedLines: List<LyricLine> = emptyList(),
    val plainText: String? = null,
) {
    val hasSyncedLyrics: Boolean get() = syncedLines.any { it.startMs != null }
    val hasPlainLyrics: Boolean get() = !plainText.isNullOrBlank() || syncedLines.isNotEmpty()
}

enum class RepeatMode { OFF, ALL, ONE }
data class QueueState(val tracks: List<LiteTrack> = emptyList(), val currentIndex: Int = -1, val repeatMode: RepeatMode = RepeatMode.OFF, val shuffle: Boolean = false)
