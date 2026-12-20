package com.snailsploit.claudered.data.local

import androidx.room.Dao
import androidx.room.Delete
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.Update
import kotlinx.coroutines.flow.Flow

@Dao
interface EngagementDao {

    // Engagements
    @Query("SELECT * FROM engagements ORDER BY updatedAt DESC")
    fun engagements(): Flow<List<EngagementEntity>>

    @Query("SELECT * FROM engagements WHERE id = :id")
    fun engagement(id: Long): Flow<EngagementEntity?>

    @Query("SELECT * FROM engagements WHERE id = :id")
    suspend fun engagementOnce(id: Long): EngagementEntity?

    @Insert
    suspend fun insertEngagement(e: EngagementEntity): Long

    @Update
    suspend fun updateEngagement(e: EngagementEntity)

    @Delete
    suspend fun deleteEngagement(e: EngagementEntity)

    // Assets
    @Query("SELECT * FROM assets WHERE engagementId = :engagementId ORDER BY createdAt ASC")
    fun assets(engagementId: Long): Flow<List<AssetEntity>>

    @Query("SELECT * FROM assets WHERE engagementId = :engagementId ORDER BY createdAt ASC")
    suspend fun assetsOnce(engagementId: Long): List<AssetEntity>

    @Query("SELECT * FROM assets WHERE id = :id")
    suspend fun assetOnce(id: Long): AssetEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertAsset(a: AssetEntity): Long

    @Query("DELETE FROM assets WHERE id = :id")
    suspend fun deleteAsset(id: Long)

    // Findings
    @Query("SELECT * FROM findings WHERE engagementId = :engagementId")
    fun findings(engagementId: Long): Flow<List<FindingEntity>>

    @Query("SELECT * FROM findings WHERE engagementId = :engagementId")
    suspend fun findingsOnce(engagementId: Long): List<FindingEntity>

    @Query("SELECT * FROM findings WHERE id = :id")
    suspend fun findingOnce(id: Long): FindingEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertFinding(f: FindingEntity): Long

    @Query("DELETE FROM findings WHERE id = :id")
    suspend fun deleteFinding(id: Long)
}
