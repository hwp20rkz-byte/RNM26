package com.snailsploit.claudered.data.local

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "favorites")
data class FavoriteEntity(
    @PrimaryKey val skillId: String,
    val addedAt: Long = System.currentTimeMillis(),
)

@Entity(tableName = "recents")
data class RecentEntity(
    @PrimaryKey val skillId: String,
    val viewedAt: Long = System.currentTimeMillis(),
)

/**
 * Operator engagement notes. A note can be attached to a specific skill
 * (skillId != null) or be a free-standing engagement log (skillId == null).
 */
@Entity(tableName = "notes")
data class NoteEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val skillId: String? = null,
    val title: String,
    val body: String,
    val createdAt: Long = System.currentTimeMillis(),
    val updatedAt: Long = System.currentTimeMillis(),
)
