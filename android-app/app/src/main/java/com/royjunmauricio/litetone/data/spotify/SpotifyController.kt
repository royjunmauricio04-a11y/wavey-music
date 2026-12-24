package com.royjunmauricio.litetone.data.spotify

import android.content.Context
import android.content.Intent
import android.net.Uri
import androidx.core.content.edit
import com.royjunmauricio.litetone.BuildConfig
import com.royjunmauricio.litetone.core.model.LitePlaylist
import com.royjunmauricio.litetone.core.model.LiteTrack
import com.royjunmauricio.litetone.core.provider.ProviderResult
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

sealed interface SpotifyUiState {
    data object SignedOut : SpotifyUiState
    data object SigningIn : SpotifyUiState
    data class SignedIn(val user: SpotifyUser, val likedSongs: List<LiteTrack> = emptyList(), val playlists: List<LitePlaylist> = emptyList()) : SpotifyUiState
    data class Error(val message: String) : SpotifyUiState
}

class SpotifyController(context: Context) {
    private val appContext = context.applicationContext
    private val prefs = appContext.getSharedPreferences("spotify_session", Context.MODE_PRIVATE)
    private val auth = SpotifyAuthManager(SpotifyAuthConfig(BuildConfig.SPOTIFY_CLIENT_ID))
    private var pkce: SpotifyPkceSession? = restorePkce()
    private val _state = MutableStateFlow<SpotifyUiState>(if (prefs.getString("access_token", null).isNullOrBlank()) SpotifyUiState.SignedOut else SpotifyUiState.SigningIn)
    val state: StateFlow<SpotifyUiState> = _state.asStateFlow()

    fun loginIntent(): Intent {
        pkce = auth.createSession()
        prefs.edit {
            putString("pkce_verifier", pkce?.verifier)
            putString("pkce_state", pkce?.state)
        }
        _state.value = SpotifyUiState.SigningIn
        return Intent(Intent.ACTION_VIEW, auth.authorizationUri(pkce!!))
    }

    suspend fun handleCallback(uri: Uri): Boolean {
        val error = uri.getQueryParameter("error")
        if (error != null) {
            clearPkce()
            _state.value = SpotifyUiState.Error("Spotify login cancelled")
            return false
        }
        val code = uri.getQueryParameter("code") ?: return false
        val session = pkce ?: return false
        if (uri.getQueryParameter("state") != session.state) {
            clearPkce()
            _state.value = SpotifyUiState.Error("Spotify login could not be verified")
            return false
        }
        return try {
            val token = auth.exchangeCode(code, session)
            prefs.edit {
                putString("access_token", token.accessToken)
                token.refreshToken?.let { putString("refresh_token", it) }
            }
            clearPkce()
            loadLibrary()
            true
        } catch (error: Exception) {
            clearPkce()
            _state.value = SpotifyUiState.Error("Spotify login failed: ${error.message ?: "try again"}")
            false
        }
    }

    suspend fun loadLibrary() {
        val token = prefs.getString("access_token", null)
        if (token.isNullOrBlank()) {
            _state.value = SpotifyUiState.SignedOut
            return
        }
        val provider = SpotifyMetadataProvider(token)
        val user = when (val result = provider.currentUser()) {
            is ProviderResult.Success -> result.value
            is ProviderResult.Failure -> {
                _state.value = SpotifyUiState.Error(result.message)
                return
            }
        }
        val tracks = when (val result = provider.currentUserLibrary()) {
            is ProviderResult.Success -> result.value
            is ProviderResult.Failure -> emptyList()
        }
        val playlists = when (val result = provider.playlists()) {
            is ProviderResult.Success -> result.value
            is ProviderResult.Failure -> emptyList()
        }
        _state.value = SpotifyUiState.SignedIn(user, tracks, playlists)
    }

    fun logout() {
        prefs.edit { clear() }
        pkce = null
        _state.value = SpotifyUiState.SignedOut
    }

    private fun restorePkce(): SpotifyPkceSession? {
        val verifier = prefs.getString("pkce_verifier", null) ?: return null
        val state = prefs.getString("pkce_state", null) ?: return null
        return SpotifyPkceSession(verifier = verifier, challenge = "", state = state)
    }

    private fun clearPkce() {
        pkce = null
        prefs.edit {
            remove("pkce_verifier")
            remove("pkce_state")
        }
    }
}
