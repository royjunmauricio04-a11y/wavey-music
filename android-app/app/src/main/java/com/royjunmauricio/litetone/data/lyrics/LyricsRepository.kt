package com.royjunmauricio.litetone.data.lyrics

import com.google.gson.annotations.SerializedName
import com.royjunmauricio.litetone.core.model.LiteTrack
import com.royjunmauricio.litetone.core.model.LyricLine
import com.royjunmauricio.litetone.core.model.LyricsDocument
import com.royjunmauricio.litetone.core.provider.LyricsProvider
import com.royjunmauricio.litetone.core.provider.ProviderCapabilities
import com.royjunmauricio.litetone.core.provider.ProviderResult
import retrofit2.Retrofit
import retrofit2.converter.gson.GsonConverterFactory
import retrofit2.http.GET
import retrofit2.http.Query

data class LrcResponse(
    @SerializedName("syncedLyrics") val syncedLyrics: String?,
    @SerializedName("plainLyrics") val plainLyrics: String?,
)

interface LrcApi {
    @GET("api/get")
    suspend fun get(
        @Query("track_name") trackName: String,
        @Query("artist_name") artistName: String,
        @Query("album_name") albumName: String? = null,
        @Query("duration") durationSeconds: Int? = null,
    ): LrcResponse?
}

class LrclibLyricsProvider(
    private val api: LrcApi = Retrofit.Builder()
        .baseUrl("https://lrclib.net/")
        .addConverterFactory(GsonConverterFactory.create())
        .build()
        .create(LrcApi::class.java),
) : LyricsProvider {
    override val id: String = "lrclib"
    override val displayName: String = "LRCLIB"
    override val capabilities = ProviderCapabilities(search = true, syncedLyrics = true)

    override suspend fun lyricsFor(track: LiteTrack): ProviderResult<LyricsDocument?> {
        return try {
            val response = api.get(
                trackName = track.title,
                artistName = track.artists.firstOrNull().orEmpty(),
                albumName = track.albumTitle,
                durationSeconds = track.durationMs?.div(1000)?.toInt(),
            )
            if (response == null) {
                ProviderResult.Success(null)
            } else {
                ProviderResult.Success(
                    LyricsDocument(
                        trackId = track.id,
                        syncedLines = parseLrc(response.syncedLyrics.orEmpty()),
                        plainText = response.plainLyrics?.takeIf { it.isNotBlank() },
                    ),
                )
            }
        } catch (error: Exception) {
            ProviderResult.Failure("Lyrics request failed", error)
        }
    }
}

private val lrcLine = Regex("^\\[(\\d{1,3}):(\\d{2})(?:\\.(\\d{1,3}))?\\](.*)$")

fun parseLrc(source: String): List<LyricLine> = source.lineSequence().mapNotNull { line ->
    val match = lrcLine.matchEntire(line.trim()) ?: return@mapNotNull null
    val minutes = match.groupValues[1].toLongOrNull() ?: return@mapNotNull null
    val seconds = match.groupValues[2].toLongOrNull() ?: return@mapNotNull null
    val fraction = match.groupValues[3]
    val fractionMs = when (fraction.length) {
        1 -> (fraction.toLongOrNull() ?: 0L) * 100L
        2 -> (fraction.toLongOrNull() ?: 0L) * 10L
        3 -> fraction.toLongOrNull() ?: 0L
        else -> 0L
    }
    LyricLine((minutes * 60_000L) + (seconds * 1_000L) + fractionMs, match.groupValues[4].trim())
}.sortedBy { it.startMs }.toList()
