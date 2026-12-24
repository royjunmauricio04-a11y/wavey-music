package com.royjunmauricio.litetone.data.spotify

import com.google.gson.annotations.SerializedName
import com.royjunmauricio.litetone.core.model.LiteAlbum
import com.royjunmauricio.litetone.core.model.LiteArtist
import com.royjunmauricio.litetone.core.model.LitePlaylist
import com.royjunmauricio.litetone.core.model.LiteTrack
import com.royjunmauricio.litetone.core.provider.MetadataProvider
import com.royjunmauricio.litetone.core.provider.ProviderCapabilities
import com.royjunmauricio.litetone.core.provider.ProviderResult
import retrofit2.Retrofit
import retrofit2.HttpException
import retrofit2.converter.gson.GsonConverterFactory
import retrofit2.http.GET
import retrofit2.http.Header
import retrofit2.http.Path
import retrofit2.http.Query

data class SpotifyImageDto(val url: String?)
data class SpotifyArtistDto(val id: String, val name: String)
data class SpotifyAlbumDto(val id: String, val name: String, val images: List<SpotifyImageDto> = emptyList(), val artists: List<SpotifyArtistDto> = emptyList())
data class SpotifyTrackDto(
    val id: String,
    val name: String,
    val duration_ms: Long,
    val artists: List<SpotifyArtistDto> = emptyList(),
    val album: SpotifyAlbumDto? = null,
)
data class SpotifySavedTrackDto(val track: SpotifyTrackDto)
data class SpotifyPlaylistDto(val id: String, val name: String, val owner: SpotifyOwnerDto?, val images: List<SpotifyImageDto> = emptyList(), val tracks: SpotifyPageDto? = null)
data class SpotifyOwnerDto(val display_name: String?, val id: String?)
data class SpotifyPageDto(val items: List<SpotifySavedTrackDto> = emptyList())
data class SpotifySearchPageDto(val items: List<SpotifyTrackDto> = emptyList())
data class SpotifySearchDto(val tracks: SpotifySearchPageDto? = null)
data class SpotifyPlaylistsDto(val items: List<SpotifyPlaylistDto> = emptyList())
data class SpotifyMeDto(val id: String, val display_name: String?)

interface SpotifyCatalogApi {
    @GET("v1/me")
    suspend fun me(@Header("Authorization") auth: String): SpotifyMeDto
    @GET("v1/me/tracks")
    suspend fun savedTracks(@Header("Authorization") auth: String, @Query("limit") limit: Int = 50, @Query("offset") offset: Int = 0): SpotifyPageDto
    @GET("v1/me/playlists")
    suspend fun playlists(@Header("Authorization") auth: String, @Query("limit") limit: Int = 50, @Query("offset") offset: Int = 0): SpotifyPlaylistsDto
    @GET("v1/search")
    suspend fun search(@Header("Authorization") auth: String, @Query("q") query: String, @Query("type") type: String = "track,artist,album,playlist", @Query("limit") limit: Int = 20): SpotifySearchDto
    @GET("v1/albums/{id}")
    suspend fun album(@Header("Authorization") auth: String, @Path("id") id: String): SpotifyAlbumDto
}

class SpotifyMetadataProvider(
    private val accessToken: String,
    private val api: SpotifyCatalogApi = Retrofit.Builder()
        .baseUrl("https://api.spotify.com/")
        .addConverterFactory(GsonConverterFactory.create())
        .build()
        .create(SpotifyCatalogApi::class.java),
) : MetadataProvider {
    override val id = "spotify"
    override val displayName = "Spotify"
    override val capabilities = ProviderCapabilities(search = true)
    private val auth get() = "Bearer $accessToken"

    override suspend fun search(query: String): ProviderResult<List<LiteTrack>> = runCatching {
        api.search(auth, query).tracks?.items.orEmpty().map { it.toLiteTrack() }
    }.fold({ ProviderResult.Success(it) }, { ProviderResult.Failure(spotifyFailure("Spotify search failed", it), it) })

    override suspend fun currentUserLibrary(): ProviderResult<List<LiteTrack>> = runCatching {
        val items = mutableListOf<SpotifySavedTrackDto>()
        var offset = 0
        while (true) {
            val page = api.savedTracks(auth, offset = offset)
            items += page.items
            if (page.items.isEmpty() || page.items.size < 50) break
            offset += page.items.size
        }
        items.map { it.track.toLiteTrack() }
    }.fold({ ProviderResult.Success(it) }, { ProviderResult.Failure(spotifyFailure("Spotify library failed", it), it) })

    suspend fun currentUser(): ProviderResult<SpotifyUser> = runCatching {
        api.me(auth).let { SpotifyUser(it.id, it.display_name.orEmpty()) }
    }.fold({ ProviderResult.Success(it) }, { ProviderResult.Failure(spotifyFailure("Spotify account failed", it), it) })

    suspend fun playlists(): ProviderResult<List<LitePlaylist>> = runCatching {
        val items = mutableListOf<SpotifyPlaylistDto>()
        var offset = 0
        while (true) {
            val page = api.playlists(auth, offset = offset)
            items += page.items
            if (page.items.isEmpty() || page.items.size < 50) break
            offset += page.items.size
        }
        items.map {
            LitePlaylist(it.id, it.name, it.owner?.display_name ?: "Spotify", it.images.firstOrNull()?.url)
        }
    }.fold({ ProviderResult.Success(it) }, { ProviderResult.Failure(spotifyFailure("Spotify playlists failed", it), it) })

    override suspend fun getTrack(id: String): ProviderResult<LiteTrack> = search(id).let { result ->
        when (result) {
            is ProviderResult.Success -> result.value.firstOrNull()?.let { ProviderResult.Success(it) } ?: ProviderResult.Failure("Track not found")
            is ProviderResult.Failure -> result
        }
    }

    override suspend fun getArtist(id: String): ProviderResult<LiteArtist> = ProviderResult.Failure("Artist detail is loaded through Spotify search")
    override suspend fun getAlbum(id: String): ProviderResult<LiteAlbum> = ProviderResult.Failure("Album detail endpoint is available in the catalog client")
    override suspend fun getPlaylist(id: String): ProviderResult<LitePlaylist> = ProviderResult.Failure("Playlist detail endpoint is available in the catalog client")
}

data class SpotifyUser(val id: String, val displayName: String)

private fun spotifyFailure(label: String, error: Throwable): String = when (error) {
    is HttpException -> "$label (HTTP ${error.code()})"
    else -> "$label: ${error.message ?: "unknown error"}"
}

private fun SpotifyTrackDto.toLiteTrack() = LiteTrack(
    id = "spotify-$id",
    title = name,
    artists = artists.map { it.name },
    albumTitle = album?.name,
    artworkUrl = album?.images?.firstOrNull()?.url,
    durationMs = duration_ms,
    metadataProvider = "spotify",
)
