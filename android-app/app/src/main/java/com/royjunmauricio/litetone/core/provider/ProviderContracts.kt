package com.royjunmauricio.litetone.core.provider

import com.royjunmauricio.litetone.core.model.AudioCandidate
import com.royjunmauricio.litetone.core.model.LiteAlbum
import com.royjunmauricio.litetone.core.model.LiteArtist
import com.royjunmauricio.litetone.core.model.LitePlaylist
import com.royjunmauricio.litetone.core.model.LiteTrack
import com.royjunmauricio.litetone.core.model.LyricsDocument

sealed interface ProviderResult<out T> {
    data class Success<T>(val value: T) : ProviderResult<T>
    data class Failure(val message: String, val cause: Throwable? = null) : ProviderResult<Nothing>
}

data class ProviderCapabilities(
    val search: Boolean = false,
    val streaming: Boolean = false,
    val downloads: Boolean = false,
    val syncedLyrics: Boolean = false,
    val scrobbling: Boolean = false,
)

interface LiteProvider {
    val id: String
    val displayName: String
    val capabilities: ProviderCapabilities
}

interface MetadataProvider : LiteProvider {
    suspend fun search(query: String): ProviderResult<List<LiteTrack>>
    suspend fun getTrack(id: String): ProviderResult<LiteTrack>
    suspend fun getArtist(id: String): ProviderResult<LiteArtist>
    suspend fun getAlbum(id: String): ProviderResult<LiteAlbum>
    suspend fun getPlaylist(id: String): ProviderResult<LitePlaylist>
    suspend fun currentUserLibrary(): ProviderResult<List<LiteTrack>>
}

interface AudioProvider : LiteProvider {
    suspend fun resolve(track: LiteTrack): ProviderResult<AudioCandidate?>
}

interface LyricsProvider : LiteProvider {
    suspend fun lyricsFor(track: LiteTrack): ProviderResult<LyricsDocument?>
}

interface ScrobbleProvider : LiteProvider {
    suspend fun scrobble(track: LiteTrack, playedAtMs: Long): ProviderResult<Unit>
}
