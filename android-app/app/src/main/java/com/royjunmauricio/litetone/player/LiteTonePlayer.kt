package com.royjunmauricio.litetone.player

import android.content.Context
import androidx.media3.common.MediaItem
import androidx.media3.common.Player
import androidx.media3.exoplayer.ExoPlayer
import com.royjunmauricio.litetone.core.model.AudioCandidate
import com.royjunmauricio.litetone.core.model.LiteTrack
import com.royjunmauricio.litetone.core.model.QueueState
import com.royjunmauricio.litetone.core.model.RepeatMode
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

class LiteTonePlayer(context: Context) : Player.Listener {
    private val exoPlayer = ExoPlayer.Builder(context.applicationContext).build()
    private val _state = MutableStateFlow(QueueState())
    val state: StateFlow<QueueState> = _state.asStateFlow()

    init {
        exoPlayer.addListener(this)
    }

    fun play(track: LiteTrack, candidate: AudioCandidate) {
        val item = MediaItem.Builder()
            .setMediaId(track.id)
            .setUri(candidate.streamUrl)
            .setTag(track)
            .build()
        exoPlayer.setMediaItem(item)
        exoPlayer.prepare()
        exoPlayer.play()
        _state.value = QueueState(listOf(track), 0, _state.value.repeatMode, _state.value.shuffle)
    }

    fun replaceQueue(tracks: List<Pair<LiteTrack, AudioCandidate>>, startIndex: Int = 0) {
        exoPlayer.setMediaItems(tracks.map { (track, candidate) ->
            MediaItem.Builder().setMediaId(track.id).setUri(candidate.streamUrl).setTag(track).build()
        }, startIndex, 0L)
        exoPlayer.prepare()
        exoPlayer.play()
        _state.value = QueueState(tracks.map { it.first }, startIndex, _state.value.repeatMode, _state.value.shuffle)
    }

    fun togglePlayPause() { if (exoPlayer.isPlaying) exoPlayer.pause() else exoPlayer.play() }
    fun next() { exoPlayer.seekToNextMediaItem() }
    fun previous() { exoPlayer.seekToPreviousMediaItem() }
    fun seekTo(positionMs: Long) { exoPlayer.seekTo(positionMs) }
    fun setShuffle(enabled: Boolean) { exoPlayer.shuffleModeEnabled = enabled; _state.value = _state.value.copy(shuffle = enabled) }
    fun setRepeat(mode: RepeatMode) {
        exoPlayer.repeatMode = when (mode) {
            RepeatMode.OFF -> Player.REPEAT_MODE_OFF
            RepeatMode.ALL -> Player.REPEAT_MODE_ALL
            RepeatMode.ONE -> Player.REPEAT_MODE_ONE
        }
        _state.value = _state.value.copy(repeatMode = mode)
    }
    fun clearQueue() { exoPlayer.clearMediaItems(); _state.value = QueueState() }
    fun release() { exoPlayer.removeListener(this); exoPlayer.release() }

    override fun onMediaItemTransition(mediaItem: MediaItem?, reason: Int) {
        val index = exoPlayer.currentMediaItemIndex
        _state.value = _state.value.copy(currentIndex = index)
    }
}
