package com.royjunmauricio.litetone.core.provider

import android.content.Context

/**
 * LiteTone-native plugin metadata. This is deliberately separate from Spotube's
 * Zipline .smplug format: a manifest can be discovered and shown safely without
 * executing arbitrary downloaded code.
 */
enum class PluginInstallState {
    BUILT_IN,
    ENABLED,
    DISABLED,
    INCOMPATIBLE,
    REQUIRES_NATIVE_ADAPTER,
}

data class LiteTonePluginManifest(
    val id: String,
    val name: String,
    val version: String,
    val apiVersion: String,
    val description: String,
    val author: String,
    val license: String,
    val repository: String,
    val categories: Set<String>,
    val capabilities: Set<String>,
    val sourceFormat: String,
    val installState: PluginInstallState,
    val isBuiltIn: Boolean = false,
) {
    val isRunnable: Boolean
        get() = installState == PluginInstallState.BUILT_IN || installState == PluginInstallState.ENABLED
}

/**
 * Safe first runtime boundary for LiteTone. It manages trusted native adapters
 * and manifests, but does not class-load arbitrary APK/JAR/Zipline code.
 */
class PluginRuntime(context: Context) {
    private val preferences = context.applicationContext.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

    fun availablePlugins(): List<LiteTonePluginManifest> = listOf(
        spotifyBuiltIn.copy(installState = if (isEnabled(spotifyBuiltIn.id)) PluginInstallState.ENABLED else PluginInstallState.BUILT_IN),
        sonicLiberationReference.copy(
            installState = if (isEnabled(sonicLiberationReference.id)) {
                PluginInstallState.REQUIRES_NATIVE_ADAPTER
            } else {
                PluginInstallState.INCOMPATIBLE
            },
        ),
    )

    fun setEnabled(pluginId: String, enabled: Boolean) {
        preferences.edit().putBoolean(KEY_ENABLED_PREFIX + pluginId, enabled).apply()
    }

    fun isEnabled(pluginId: String): Boolean = preferences.getBoolean(KEY_ENABLED_PREFIX + pluginId, false)

    /**
     * Only manifests that match the LiteTone API can be accepted by the native
     * registry. Executable plugin payload loading is intentionally not enabled.
     */
    fun checkCompatibility(apiVersion: String): Boolean = apiVersion == NATIVE_API_VERSION

    companion object {
        const val NATIVE_API_VERSION = "1.0"
        private const val PREFS = "litetone_plugin_runtime"
        private const val KEY_ENABLED_PREFIX = "enabled_"

        val spotifyBuiltIn = LiteTonePluginManifest(
            id = "com.royjunmauricio.litetone.spotify",
            name = "Spotify",
            version = "native",
            apiVersion = NATIVE_API_VERSION,
            description = "LiteTone's built-in Spotify account and metadata adapter.",
            author = "LiteTone",
            license = "Spotify developer terms",
            repository = "https://developer.spotify.com/documentation/web-api",
            categories = setOf("Metadata", "Library"),
            capabilities = setOf("Search", "Library sync", "Playlists"),
            sourceFormat = "native-kotlin",
            installState = PluginInstallState.BUILT_IN,
            isBuiltIn = true,
        )

        val sonicLiberationReference = LiteTonePluginManifest(
            id = "io.github.sonic-liberation.spotube-plugin-spotify",
            name = "Spotify · Sonic Liberation",
            version = "1.2.0",
            apiVersion = "0.2.0",
            description = "Spotube metadata/scrobbling plugin reference for compatibility testing.",
            author = "Sonic Liberation",
            license = "AGPL-3.0-or-later",
            repository = "https://github.com/sonic-liberation/spotube-plugin-spotify",
            categories = setOf("Metadata", "Scrobble"),
            capabilities = setOf("Network requests", "Persistent storage", "WebView"),
            sourceFormat = "spotube-smplug/zipline",
            installState = PluginInstallState.INCOMPATIBLE,
        )
    }
}
