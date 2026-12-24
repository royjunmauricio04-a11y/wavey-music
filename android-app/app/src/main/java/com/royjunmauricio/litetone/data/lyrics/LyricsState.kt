package com.royjunmauricio.litetone.data.lyrics

import com.royjunmauricio.litetone.core.model.LiteTrack
import com.royjunmauricio.litetone.core.model.LyricsDocument
import com.royjunmauricio.litetone.core.provider.ProviderResult
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

sealed interface LyricsState {
    data object Idle : LyricsState
    data object Loading : LyricsState
    data class Ready(val track: LiteTrack, val document: LyricsDocument) : LyricsState
    data class Empty(val track: LiteTrack) : LyricsState
    data class Error(val track: LiteTrack, val message: String) : LyricsState
}

class LyricsStateHolder(private val provider: LrclibLyricsProvider) {
    private val _state = MutableStateFlow<LyricsState>(LyricsState.Idle)
    val state: StateFlow<LyricsState> = _state.asStateFlow()

    suspend fun load(track: LiteTrack) {
        _state.value = LyricsState.Loading
        when (val result = provider.lyricsFor(track)) {
            is ProviderResult.Success -> _state.value = result.value?.let { LyricsState.Ready(track, it) } ?: LyricsState.Empty(track)
            is ProviderResult.Failure -> _state.value = LyricsState.Error(track, result.message)
        }
    }
}
