package com.snailsploit.claudered.data

import android.content.Context
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.preferencesDataStore
import com.snailsploit.claudered.data.local.AppDatabase
import com.snailsploit.claudered.data.local.FavoriteEntity
import com.snailsploit.claudered.data.local.NoteEntity
import com.snailsploit.claudered.data.local.RecentEntity
import com.snailsploit.claudered.data.local.UserDao
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

private val Context.dataStore by preferencesDataStore(name = "claude_red_prefs")

/** User-owned state: favorites, recently viewed, notes, and first-run disclaimer. */
class UserRepository(private val context: Context) {

    private val dao: UserDao = AppDatabase.get(context).userDao()
    private val disclaimerKey = booleanPreferencesKey("disclaimer_accepted")

    val disclaimerAccepted: Flow<Boolean> =
        context.dataStore.data.map { it[disclaimerKey] ?: false }

    suspend fun acceptDisclaimer() {
        context.dataStore.edit { it[disclaimerKey] = true }
    }

    // Favorites
    fun favoriteIds(): Flow<List<String>> = dao.favoriteIds()
    fun isFavorite(id: String): Flow<Boolean> = dao.isFavorite(id)
    suspend fun setFavorite(id: String, favorite: Boolean) {
        if (favorite) dao.addFavorite(FavoriteEntity(id)) else dao.removeFavorite(id)
    }

    // Recents
    fun recentIds(limit: Int = 12): Flow<List<String>> = dao.recentIds(limit)
    suspend fun markViewed(id: String) = dao.touchRecent(RecentEntity(id))
    suspend fun clearRecents() = dao.clearRecents()

    // Notes
    fun allNotes(): Flow<List<NoteEntity>> = dao.allNotes()
    fun notesForSkill(id: String): Flow<List<NoteEntity>> = dao.notesForSkill(id)
    suspend fun note(id: Long): NoteEntity? = dao.note(id)

    suspend fun saveNote(id: Long?, skillId: String?, title: String, body: String) {
        if (id == null || id == 0L) {
            dao.insertNote(NoteEntity(skillId = skillId, title = title, body = body))
        } else {
            val existing = dao.note(id) ?: return
            dao.updateNote(
                existing.copy(title = title, body = body, updatedAt = System.currentTimeMillis())
            )
        }
    }

    suspend fun deleteNote(note: NoteEntity) = dao.deleteNote(note)
}
