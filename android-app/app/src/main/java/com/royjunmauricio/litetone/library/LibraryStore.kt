package com.royjunmauricio.litetone.library

import android.content.Context
import com.google.gson.Gson
import com.google.gson.reflect.TypeToken
import com.royjunmauricio.litetone.core.model.LitePlaylist
import com.royjunmauricio.litetone.core.model.LiteTrack

class LibraryStore(context: Context) {
    private val preferences = context.applicationContext.getSharedPreferences("litetone_library", Context.MODE_PRIVATE)
    private val gson = Gson()
    private val trackType = object : TypeToken<List<LiteTrack>>() {}.type
    private val playlistType = object : TypeToken<List<LitePlaylist>>() {}.type

    fun likedSongs(): List<LiteTrack> = read("liked", trackType)
    fun playlists(): List<LitePlaylist> = read("playlists", playlistType)
    fun recentlyPlayed(): List<LiteTrack> = read("recent", trackType)

    fun setLiked(track: LiteTrack, liked: Boolean) {
        val updated = likedSongs().filterNot { it.id == track.id }.let { if (liked) listOf(track) + it else it }
        write("liked", updated)
    }

    fun recordPlayed(track: LiteTrack) {
        write("recent", (listOf(track) + recentlyPlayed().filterNot { it.id == track.id }).take(100))
    }

    fun createPlaylist(title: String, ownerName: String = "You"): LitePlaylist {
        val playlist = LitePlaylist("local-${System.currentTimeMillis()}", title.trim(), ownerName)
        write("playlists", playlists() + playlist)
        return playlist
    }

    fun deletePlaylist(id: String) = write("playlists", playlists().filterNot { it.id == id })

    fun updatePlaylist(playlist: LitePlaylist) {
        write("playlists", playlists().map { if (it.id == playlist.id) playlist else it })
    }

    private fun <T> read(key: String, type: java.lang.reflect.Type): List<T> = try {
        gson.fromJson<List<T>>(preferences.getString(key, "[]"), type) ?: emptyList()
    } catch (_: Exception) {
        emptyList()
    }

    private fun <T> write(key: String, value: T) {
        preferences.edit().putString(key, gson.toJson(value)).apply()
    }
}
