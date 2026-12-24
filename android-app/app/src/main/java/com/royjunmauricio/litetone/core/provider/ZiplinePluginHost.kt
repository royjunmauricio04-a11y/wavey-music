package com.royjunmauricio.litetone.core.provider

import app.cash.zipline.Zipline
import app.cash.zipline.loader.DefaultFreshnessCheckerNotFresh
import app.cash.zipline.loader.LoadResult
import app.cash.zipline.loader.ManifestVerifier
import app.cash.zipline.loader.ZiplineLoader
import kotlinx.coroutines.CoroutineDispatcher
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.withContext
import okhttp3.OkHttpClient
import okio.ByteString.Companion.decodeHex

/**
 * Signed-only Zipline host boundary for LiteTone.
 *
 * This host is intentionally limited to trusted plugin manifests. It does not
 * use NO_SIGNATURE_CHECKS and it does not expose Spotify audio or credentials
 * to a plugin. A plugin loaded here still needs a LiteTone adapter before it can
 * affect the app's MetadataProvider or ScrobbleProvider registry.
 */
class LiteToneZiplineHost(
    private val loaderDispatcher: CoroutineDispatcher = Dispatchers.IO.limitedParallelism(1),
    private val httpClient: OkHttpClient = OkHttpClient(),
) {
    private val scopeJob = SupervisorJob()
    private var loadedZipline: Zipline? = null

    suspend fun loadSignedPlugin(
        pluginId: String,
        manifestUrl: String,
        trustedEd25519PublicKeyHex: String,
    ): Zipline {
        require(manifestUrl.startsWith("https://")) {
            "Zipline plugin manifests must use HTTPS"
        }
        require(trustedEd25519PublicKeyHex.length == 64 && trustedEd25519PublicKeyHex.all { it in "0123456789abcdefABCDEF" }) {
            "A 32-byte Ed25519 public key in hex is required"
        }

        val verifier = ManifestVerifier.Builder()
            .addEd25519("litetone", trustedEd25519PublicKeyHex.decodeHex())
            .build()
        val loader = ZiplineLoader(loaderDispatcher, verifier, httpClient)

        val result = withContext(loaderDispatcher) {
            loader.loadOnce(pluginId, DefaultFreshnessCheckerNotFresh, manifestUrl)
        }
        val zipline = when (result) {
            is LoadResult.Success -> result.zipline
            is LoadResult.Failure -> throw IllegalStateException(
                "Zipline plugin failed signature/loading checks: ${result.exception.message}",
                result.exception,
            )
        }
        loadedZipline?.close()
        loadedZipline = zipline
        return zipline
    }

    fun close() {
        loadedZipline?.close()
        loadedZipline = null
        scopeJob.cancel()
    }
}
