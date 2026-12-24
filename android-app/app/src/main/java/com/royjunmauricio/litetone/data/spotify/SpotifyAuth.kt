package com.royjunmauricio.litetone.data.spotify

import android.net.Uri
import android.util.Base64
import com.google.gson.annotations.SerializedName
import java.security.MessageDigest
import java.security.SecureRandom
import retrofit2.Retrofit
import retrofit2.converter.gson.GsonConverterFactory
import retrofit2.http.Field
import retrofit2.http.FormUrlEncoded
import retrofit2.http.POST

data class SpotifyTokenResponse(
    @SerializedName("access_token") val accessToken: String,
    @SerializedName("token_type") val tokenType: String,
    @SerializedName("expires_in") val expiresIn: Long,
    @SerializedName("refresh_token") val refreshToken: String?,
    @SerializedName("scope") val scope: String?,
)

interface SpotifyTokenApi {
    @FormUrlEncoded
    @POST("api/token")
    suspend fun exchangeCode(
        @Field("grant_type") grantType: String = "authorization_code",
        @Field("code") code: String,
        @Field("redirect_uri") redirectUri: String,
        @Field("client_id") clientId: String,
        @Field("code_verifier") codeVerifier: String,
    ): SpotifyTokenResponse
}

data class SpotifyPkceSession(val verifier: String, val challenge: String, val state: String)

data class SpotifyAuthConfig(val clientId: String, val redirectUri: String = "litetone://spotify/callback")

class SpotifyAuthManager(
    private val config: SpotifyAuthConfig,
    private val tokenApi: SpotifyTokenApi = Retrofit.Builder()
        .baseUrl("https://accounts.spotify.com/")
        .addConverterFactory(GsonConverterFactory.create())
        .build()
        .create(SpotifyTokenApi::class.java),
) {
    fun createSession(): SpotifyPkceSession {
        val verifier = randomUrlSafe(64)
        val digest = MessageDigest.getInstance("SHA-256").digest(verifier.toByteArray())
        val challenge = Base64.encodeToString(digest, Base64.URL_SAFE or Base64.NO_WRAP or Base64.NO_PADDING)
        return SpotifyPkceSession(verifier, challenge, randomUrlSafe(24))
    }

    fun authorizationUri(session: SpotifyPkceSession): Uri = Uri.parse("https://accounts.spotify.com/authorize")
        .buildUpon()
        .appendQueryParameter("client_id", config.clientId)
        .appendQueryParameter("response_type", "code")
        .appendQueryParameter("redirect_uri", config.redirectUri)
        .appendQueryParameter("scope", SCOPES)
        .appendQueryParameter("code_challenge_method", "S256")
        .appendQueryParameter("code_challenge", session.challenge)
        .appendQueryParameter("state", session.state)
        .build()

    suspend fun exchangeCode(code: String, session: SpotifyPkceSession): SpotifyTokenResponse = tokenApi.exchangeCode(
        code = code,
        redirectUri = config.redirectUri,
        clientId = config.clientId,
        codeVerifier = session.verifier,
    )

    private fun randomUrlSafe(length: Int): String {
        val bytes = ByteArray(length)
        SecureRandom().nextBytes(bytes)
        return Base64.encodeToString(bytes, Base64.URL_SAFE or Base64.NO_WRAP or Base64.NO_PADDING)
    }

    companion object { const val SCOPES = "user-read-private user-read-email user-library-read playlist-read-private playlist-read-collaborative" }
}
