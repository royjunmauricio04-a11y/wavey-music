package com.royjunmauricio.litetone

import android.content.Intent
import android.net.Uri
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.ui.graphics.Brush
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Album
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.LibraryMusic
import androidx.compose.material.icons.filled.MusicNote
import androidx.compose.material.icons.filled.Pause
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.QueueMusic
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.filled.SkipNext
import androidx.compose.material.icons.filled.SkipPrevious
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.lifecycleScope
import com.royjunmauricio.litetone.data.spotify.SpotifyController
import com.royjunmauricio.litetone.data.spotify.SpotifyUiState
import com.royjunmauricio.litetone.core.provider.PluginInstallState
import com.royjunmauricio.litetone.core.provider.PluginRuntime
import kotlinx.coroutines.launch

private val Ink = Color(0xFF0C0F12)
private val Panel = Color(0xFF151A1F)
private val PanelSoft = Color(0xFF20262C)
private val Lime = Color(0xFFB9F227)
private val Mist = Color(0xFFB5BEC7)

private data class NavItem(val label: String, val icon: androidx.compose.ui.graphics.vector.ImageVector)
class MainActivity : ComponentActivity() {
    private lateinit var spotify: SpotifyController

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        spotify = SpotifyController(this)
        handleSpotifyIntent(intent)
        setContent { LiteToneApp(spotify) }
        lifecycleScope.launch { spotify.loadLibrary() }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        handleSpotifyIntent(intent)
    }

    private fun handleSpotifyIntent(intent: Intent?) {
        val uri = intent?.data ?: return
        if (uri.scheme == "litetone" && uri.host == "spotify") {
            lifecycleScope.launch { spotify.handleCallback(uri) }
        }
    }
}

@Composable
private fun LiteToneApp(spotify: SpotifyController) {
    var selected by remember { mutableStateOf(0) }
    var playing by remember { mutableStateOf(false) }
    var showPlugins by remember { mutableStateOf(false) }
    var showUpdate by remember { mutableStateOf(false) }
    val spotifyState by spotify.state.collectAsState()
    val context = LocalContext.current
    val nav = listOf(
        NavItem("Home", Icons.Default.Home),
        NavItem("Search", Icons.Default.Search),
        NavItem("Library", Icons.Default.LibraryMusic),
        NavItem("Settings", Icons.Default.Settings),
    )

    MaterialTheme(colorScheme = androidx.compose.material3.darkColorScheme(background = Ink, surface = Panel, primary = Lime)) {
        Surface(modifier = Modifier.fillMaxSize(), color = Ink) {
            Scaffold(
                containerColor = Ink,
                bottomBar = {
                    Column {
                        MiniPlayer(playing, { playing = !playing })
                        NavigationBar(
                            containerColor = Color(0xFF111519),
                            tonalElevation = 0.dp,
                            modifier = Modifier.navigationBarsPadding(),
                        ) {
                            nav.forEachIndexed { index, item ->
                                NavigationBarItem(
                                    selected = selected == index,
                                    onClick = { selected = index },
                                    icon = { Icon(item.icon, contentDescription = item.label) },
                                    label = { Text(item.label, fontSize = 11.sp) },
                                    colors = androidx.compose.material3.NavigationBarItemDefaults.colors(
                                        selectedIconColor = Ink,
                                        selectedTextColor = Lime,
                                        indicatorColor = Lime,
                                        unselectedIconColor = Mist,
                                        unselectedTextColor = Mist,
                                    ),
                                )
                            }
                        }
                    }
                },
            ) { padding ->
                when (selected) {
                    0 -> HomeScreen(padding, playing, { playing = true })
                    1 -> SearchScreen(padding, { playing = true })
                    2 -> LibraryScreen(padding, spotifyState)
                    else -> SettingsScreen(
                        padding = padding,
                        spotifyState = spotifyState,
                        onLogin = { context.startActivity(spotify.loginIntent()) },
                        onRefresh = { context.startActivity(spotify.loginIntent()) },
                        onPlugins = { showPlugins = true },
                        onUpdate = { showUpdate = true },
                    )
                }
            }
        }
    }

    if (showPlugins) {
        PluginManager(
            runtime = remember { PluginRuntime(context) },
            onDismiss = { showPlugins = false },
        )
    }
    if (showUpdate) {
        UpdateDialog(
            onDismiss = { showUpdate = false },
            onDownload = {
                showUpdate = false
                context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse("https://github.com/royjunmauricio04-a11y/wavey-music/releases/download/litetone-debug/LiteTone.apk")))
            },
        )
    }
}

@Composable
private fun HomeScreen(padding: androidx.compose.foundation.layout.PaddingValues, playing: Boolean, onPlay: () -> Unit) {
    LazyColumn(modifier = Modifier.fillMaxSize().background(Brush.verticalGradient(listOf(Color(0xFF17211C), Ink), endY = 720f)).padding(padding).padding(horizontal = 20.dp)) {
        item {
            Spacer(Modifier.height(20.dp))
            Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.fillMaxWidth()) {
                Column(Modifier.weight(1f)) {
                    Text("Good evening", color = Mist, fontSize = 13.sp)
                    Text("Your daily mix", color = Color.White, fontSize = 29.sp, fontWeight = FontWeight.Bold)
                }
                Box(Modifier.size(42.dp).background(Lime.copy(alpha = 0.16f), androidx.compose.foundation.shape.CircleShape), contentAlignment = Alignment.Center) {
                    Icon(Icons.Default.Person, null, tint = Lime)
                }
            }
            Spacer(Modifier.height(24.dp))
            SectionTitle("Made for you", "A calmer way to listen")
            Spacer(Modifier.height(12.dp))
        }
        item { FeatureCard("Your daily mix", "Fresh picks for every moment", Lime, Icons.Default.MusicNote, onPlay) }
        item { Spacer(Modifier.height(26.dp)); SectionTitle("Jump back in", "Saved and recently played") }
        items(listOf("Late Night Drive", "Soft Focus", "Weekend Finds")) { title -> TrackRow(title, "LiteTone selection", onPlay) }
        item { Spacer(Modifier.height(24.dp)); SectionTitle("Made for your mood", "Hand-picked listening") }
        items(listOf("Golden Hour", "Afterglow", "Quiet Motion")) { title -> TrackRow(title, "Open music provider", onPlay) }
        item { Spacer(Modifier.height(28.dp)) }
    }
}

@Composable
private fun SearchScreen(padding: androidx.compose.foundation.layout.PaddingValues, onPlay: () -> Unit) {
    var query by remember { mutableStateOf("") }
    LazyColumn(modifier = Modifier.fillMaxSize().padding(padding).padding(horizontal = 20.dp)) {
        item {
            Spacer(Modifier.height(26.dp))
            Text("Search", color = Color.White, fontSize = 30.sp, fontWeight = FontWeight.Bold)
            Spacer(Modifier.height(16.dp))
            Surface(color = PanelSoft, shape = RoundedCornerShape(18.dp), modifier = Modifier.fillMaxWidth()) {
                Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.padding(horizontal = 16.dp, vertical = 4.dp)) {
                    Icon(Icons.Default.Search, null, tint = Mist)
                    androidx.compose.material3.OutlinedTextField(
                        value = query,
                        onValueChange = { query = it },
                        placeholder = { Text("Songs, artists, albums…", color = Mist) },
                        singleLine = true,
                        colors = androidx.compose.material3.OutlinedTextFieldDefaults.colors(
                            focusedBorderColor = Color.Transparent,
                            unfocusedBorderColor = Color.Transparent,
                            focusedTextColor = Color.White,
                            unfocusedTextColor = Color.White,
                        ),
                        modifier = Modifier.fillMaxWidth(),
                    )
                }
            }
            Spacer(Modifier.height(22.dp))
            if (query.isBlank()) {
                Text("Sign in with Spotify to search your catalog", color = Mist, fontSize = 15.sp)
                Spacer(Modifier.height(16.dp))
            }
        }
        if (query.isNotBlank()) {
            item { Text("Spotify search will appear after account connection", color = Mist, fontSize = 14.sp) }
        }
    }
}

@Composable
private fun LibraryScreen(padding: androidx.compose.foundation.layout.PaddingValues, spotifyState: SpotifyUiState) {
    val sections = when (spotifyState) {
        is SpotifyUiState.SignedIn -> listOf(
            "Liked songs (${spotifyState.likedSongs.size})",
            "Your playlists (${spotifyState.playlists.size})",
            "Recently played",
            "Downloads",
        )
        else -> listOf("Liked songs", "Your playlists", "Recently played", "Downloads")
    }
    LazyColumn(modifier = Modifier.fillMaxSize().padding(padding).padding(horizontal = 20.dp)) {
        item {
            Spacer(Modifier.height(26.dp))
            Text("Your library", color = Color.White, fontSize = 30.sp, fontWeight = FontWeight.Bold)
            Text("Keep the music that matters close.", color = Mist, fontSize = 15.sp)
            Spacer(Modifier.height(22.dp))
        }
        items(sections) { title ->
            Card(colors = CardDefaults.cardColors(containerColor = Panel), shape = RoundedCornerShape(18.dp), modifier = Modifier.fillMaxWidth().padding(vertical = 5.dp)) {
                Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.padding(16.dp)) {
                    Icon(Icons.Default.LibraryMusic, null, tint = Lime, modifier = Modifier.size(28.dp))
                    Text(title, color = Color.White, fontWeight = FontWeight.SemiBold, modifier = Modifier.padding(start = 14.dp))
                }
            }
        }
    }
}

@Composable
private fun SettingsScreen(
    padding: androidx.compose.foundation.layout.PaddingValues,
    spotifyState: SpotifyUiState,
    onLogin: () -> Unit,
    onRefresh: () -> Unit,
    onPlugins: () -> Unit,
    onUpdate: () -> Unit,
) {
    LazyColumn(modifier = Modifier.fillMaxSize().padding(padding).padding(horizontal = 20.dp)) {
        item {
            Spacer(Modifier.height(26.dp))
            Text("Settings", color = Color.White, fontSize = 30.sp, fontWeight = FontWeight.Bold)
            Text("Shape LiteTone around your listening.", color = Mist, fontSize = 15.sp)
            Text("LiteTone v${BuildConfig.VERSION_NAME}", color = Lime, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
            Spacer(Modifier.height(22.dp))
            Card(colors = CardDefaults.cardColors(containerColor = Panel), shape = RoundedCornerShape(20.dp), modifier = Modifier.fillMaxWidth()) {
                Column(Modifier.padding(18.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Default.Person, null, tint = Lime, modifier = Modifier.size(30.dp))
                        Column(Modifier.padding(start = 14.dp)) {
                            Text("Spotify account", color = Color.White, fontWeight = FontWeight.Bold)
                            Text(
                                when (spotifyState) {
                                    is SpotifyUiState.SignedIn -> "Signed in as ${spotifyState.user.displayName}"
                                    is SpotifyUiState.SigningIn -> "Connecting to Spotify…"
                                    is SpotifyUiState.Error -> spotifyState.message
                                    SpotifyUiState.SignedOut -> "Connect to sync playlists and albums"
                                },
                                color = Mist,
                                fontSize = 13.sp,
                            )
                        }
                    }
                    Spacer(Modifier.height(16.dp))
                    OutlinedButton(
                        onClick = if (spotifyState is SpotifyUiState.SignedIn) onRefresh else onLogin,
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        Text(if (spotifyState is SpotifyUiState.SignedIn) "Refresh library" else "Connect Spotify")
                    }
                }
            }
            Spacer(Modifier.height(12.dp))
            Card(colors = CardDefaults.cardColors(containerColor = Panel), shape = RoundedCornerShape(20.dp), modifier = Modifier.fillMaxWidth().clickable { onPlugins() }) {
                Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.padding(18.dp)) {
                    Icon(Icons.Default.QueueMusic, null, tint = Lime, modifier = Modifier.size(30.dp))
                    Column(Modifier.padding(start = 14.dp)) {
                        Text("Plugin Manager", color = Color.White, fontWeight = FontWeight.Bold)
                        Text("Metadata · Audio · Lyrics · Scrobble", color = Mist, fontSize = 13.sp)
                    }
                }
            }
            Spacer(Modifier.height(12.dp))
            Card(colors = CardDefaults.cardColors(containerColor = Color(0xFF243329)), shape = RoundedCornerShape(20.dp), modifier = Modifier.fillMaxWidth().clickable { onUpdate() }) {
                Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.padding(18.dp)) {
                    Icon(Icons.Default.Album, null, tint = Lime, modifier = Modifier.size(30.dp))
                    Column(Modifier.weight(1f).padding(start = 14.dp)) {
                        Text("Download update", color = Color.White, fontWeight = FontWeight.Bold)
                        Text("Get the latest LiteTone APK from GitHub", color = Mist, fontSize = 13.sp)
                    }
                    Icon(Icons.Default.SkipNext, null, tint = Lime)
                }
            }
        }
    }
}

@Composable
private fun UpdateDialog(onDismiss: () -> Unit, onDownload: () -> Unit) {
    AlertDialog(
        onDismissRequest = onDismiss,
        containerColor = Panel,
        title = { Text("LiteTone update", color = Color.White, fontWeight = FontWeight.Bold) },
        text = { Text("Download the latest APK from the official LiteTone GitHub release. Android will ask you to confirm the installation.", color = Mist) },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Later", color = Mist) } },
        confirmButton = { TextButton(onClick = onDownload) { Text("Download update", color = Lime) } },
    )
}

@Composable
private fun PluginManager(runtime: PluginRuntime, onDismiss: () -> Unit) {
    var refreshKey by remember { mutableStateOf(0) }
    val plugins = remember(refreshKey) { runtime.availablePlugins() }
    AlertDialog(
        onDismissRequest = onDismiss,
        containerColor = Panel,
        title = { Text("Plugin Manager", color = Color.White, fontWeight = FontWeight.Bold) },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text("Native adapters only. LiteTone will not execute an untrusted .smplug file.", color = Mist, fontSize = 13.sp)
                plugins.forEach { plugin ->
                    val accent = if (plugin.isRunnable) Lime else Color(0xFFE2AD5B)
                    Surface(color = PanelSoft, shape = RoundedCornerShape(14.dp), modifier = Modifier.fillMaxWidth()) {
                        Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.padding(12.dp)) {
                            Box(Modifier.size(38.dp).background(accent, RoundedCornerShape(12.dp)), contentAlignment = Alignment.Center) {
                                Icon(Icons.Default.MusicNote, null, tint = Color.White)
                            }
                            Column(Modifier.weight(1f).padding(start = 12.dp)) {
                                Text(plugin.categories.joinToString(" · "), color = Mist, fontSize = 12.sp)
                                Text(plugin.name, color = Color.White, fontWeight = FontWeight.Bold)
                                Text(
                                    when (plugin.installState) {
                                        PluginInstallState.BUILT_IN, PluginInstallState.ENABLED -> "Active native adapter"
                                        PluginInstallState.DISABLED -> "Disabled"
                                        PluginInstallState.INCOMPATIBLE -> "Spotube .smplug — not loadable here"
                                        PluginInstallState.REQUIRES_NATIVE_ADAPTER -> "Registered reference — native port required"
                                    },
                                    color = Mist,
                                    fontSize = 11.sp,
                                )
                                if (!plugin.isBuiltIn) {
                                    Text("AGPL-3.0-or-later · ${plugin.sourceFormat}", color = Mist, fontSize = 10.sp)
                                }
                            }
                            if (plugin.isBuiltIn) {
                                Text("Built-in", color = Lime, fontSize = 11.sp)
                            } else {
                                TextButton(onClick = {
                                    runtime.setEnabled(plugin.id, !runtime.isEnabled(plugin.id))
                                    refreshKey++
                                }) {
                                    Text(if (runtime.isEnabled(plugin.id)) "Remove" else "Add", color = accent)
                                }
                            }
                        }
                    }
                }
                Text(
                    "Sonic Liberation is added as a compatibility test entry only. It uses Spotube Zipline APIs and cannot run until a reviewed LiteTone-native adapter or compatible runtime is implemented.",
                    color = Mist,
                    fontSize = 11.sp,
                )
            }
        },
        confirmButton = { TextButton(onClick = onDismiss) { Text("Done", color = Lime) } },
    )
}

@Composable
private fun MiniPlayer(playing: Boolean, onToggle: () -> Unit) {
    Surface(color = Color(0xFF1C2526), modifier = Modifier.fillMaxWidth()) {
        Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.padding(horizontal = 16.dp, vertical = 9.dp)) {
            Box(Modifier.size(48.dp).background(Brush.linearGradient(listOf(Lime, Color(0xFF597A58))), RoundedCornerShape(12.dp)), contentAlignment = Alignment.Center) {
                Icon(Icons.Default.Album, null, tint = Ink, modifier = Modifier.size(27.dp))
            }
            Column(Modifier.weight(1f).padding(start = 12.dp)) {
                Text("Nothing playing", color = Color.White, fontWeight = FontWeight.SemiBold, fontSize = 13.sp)
                Text("Choose a song to start", color = Mist, fontSize = 11.sp)
            }
            IconButton(onClick = onToggle) { Icon(if (playing) Icons.Default.Pause else Icons.Default.PlayArrow, null, tint = Color.White) }
            IconButton(onClick = {}) { Icon(Icons.Default.SkipNext, null, tint = Mist) }
        }
    }
}

@Composable
private fun SectionTitle(title: String, subtitle: String) {
    Column {
        Text(title, color = Color.White, fontSize = 20.sp, fontWeight = FontWeight.Bold)
        Text(subtitle, color = Mist, fontSize = 13.sp)
    }
}

@Composable
private fun FeatureCard(title: String, subtitle: String, accent: Color, icon: androidx.compose.ui.graphics.vector.ImageVector, onPlay: () -> Unit) {
    Card(colors = CardDefaults.cardColors(containerColor = Color.Transparent), shape = RoundedCornerShape(24.dp), modifier = Modifier.fillMaxWidth().clickable { onPlay() }) {
        Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.background(Brush.linearGradient(listOf(Color(0xFF4E693F), Color(0xFF1D2C25))), RoundedCornerShape(24.dp)).padding(20.dp)) {
            Box(Modifier.size(68.dp).background(Color.White.copy(alpha = 0.16f), RoundedCornerShape(20.dp)), contentAlignment = Alignment.Center) { Icon(icon, null, tint = Color.White, modifier = Modifier.size(34.dp)) }
            Column(Modifier.weight(1f).padding(start = 16.dp)) {
                Text(title, color = Color.White, fontSize = 20.sp, fontWeight = FontWeight.Bold)
                Text(subtitle, color = Color.White.copy(alpha = 0.72f), fontSize = 13.sp)
            }
            Box(Modifier.size(42.dp).background(Color.White, androidx.compose.foundation.shape.CircleShape), contentAlignment = Alignment.Center) {
                Icon(Icons.Default.PlayArrow, null, tint = Ink, modifier = Modifier.size(26.dp))
            }
        }
    }
}

@Composable
private fun TrackRow(title: String, subtitle: String, onPlay: () -> Unit) {
    Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.fillMaxWidth().clickable { onPlay() }.padding(vertical = 10.dp)) {
        Box(Modifier.size(50.dp).background(Color(0xFF242C31), RoundedCornerShape(14.dp)), contentAlignment = Alignment.Center) { Icon(Icons.Default.MusicNote, null, tint = Lime) }
        Column(Modifier.weight(1f).padding(start = 12.dp)) {
            Text(title, color = Color.White, fontWeight = FontWeight.SemiBold)
            Text(subtitle, color = Mist, fontSize = 12.sp)
        }
        IconButton(onClick = onPlay) { Icon(Icons.Default.PlayArrow, null, tint = Lime) }
    }
}
