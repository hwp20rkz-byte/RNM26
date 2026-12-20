package com.snailsploit.claudered.data.local

import androidx.room.Dao
import androidx.room.Delete
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.Update
import kotlinx.coroutines.flow.Flow

@Dao
interface UserDao {

    // ---- Favorites ----
    @Query("SELECT skillId FROM favorites ORDER BY addedAt DESC")
    fun favoriteIds(): Flow<List<String>>

    @Query("SELECT EXISTS(SELECT 1 FROM favorites WHERE skillId = :id)")
    fun isFavorite(id: String): Flow<Boolean>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun addFavorite(fav: FavoriteEntity)

    @Query("DELETE FROM favorites WHERE skillId = :id")
    suspend fun removeFavorite(id: String)

    // ---- Recently viewed ----
    @Query("SELECT skillId FROM recents ORDER BY viewedAt DESC LIMIT :limit")
    fun recentIds(limit: Int): Flow<List<String>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun touchRecent(recent: RecentEntity)

    @Query("DELETE FROM recents")
    suspend fun clearRecents()

    // ---- Notes ----
    @Query("SELECT * FROM notes ORDER BY updatedAt DESC")
    fun allNotes(): Flow<List<NoteEntity>>

    @Query("SELECT * FROM notes WHERE skillId = :skillId ORDER BY updatedAt DESC")
    fun notesForSkill(skillId: String): Flow<List<NoteEntity>>

    @Query("SELECT * FROM notes WHERE id = :id")
    suspend fun note(id: Long): NoteEntity?

    @Insert
    suspend fun insertNote(note: NoteEntity): Long

    @Update
    suspend fun updateNote(note: NoteEntity)

    @Delete
    suspend fun deleteNote(note: NoteEntity)
}
