package com.royjunmauricio.litetone.core.provider

import com.royjunmauricio.litetone.core.model.AudioCandidate
import com.royjunmauricio.litetone.core.model.LiteTrack

class ProviderRegistry(
    metadataProviders: List<MetadataProvider> = emptyList(),
    audioProviders: List<AudioProvider> = emptyList(),
    lyricsProviders: List<LyricsProvider> = emptyList(),
    scrobbleProviders: List<ScrobbleProvider> = emptyList(),
) {
    val metadata: List<MetadataProvider> = metadataProviders.toList()
    val audio: List<AudioProvider> = audioProviders.toList()
    val lyrics: List<LyricsProvider> = lyricsProviders.toList()
    val scrobble: List<ScrobbleProvider> = scrobbleProviders.toList()

    suspend fun resolveAudio(track: LiteTrack): ProviderResult<List<AudioCandidate>> {
        val candidates = mutableListOf<AudioCandidate>()
        audio.forEach { provider ->
            when (val result = provider.resolve(track)) {
                is ProviderResult.Success -> result.value?.let(candidates::add)
                is ProviderResult.Failure -> Unit
            }
        }
        return ProviderResult.Success(candidates.distinctBy { "${it.providerId}:${it.providerTrackId}" })
    }

    suspend fun search(query: String): ProviderResult<List<LiteTrack>> {
        val results = mutableListOf<LiteTrack>()
        metadata.forEach { provider ->
            when (val result = provider.search(query)) {
                is ProviderResult.Success -> results += result.value
                is ProviderResult.Failure -> Unit
            }
        }
        return ProviderResult.Success(results.distinctBy { it.id })
    }
}
