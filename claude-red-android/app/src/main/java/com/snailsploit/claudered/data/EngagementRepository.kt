package com.snailsploit.claudered.data

import android.content.Context
import com.snailsploit.claudered.data.local.AppDatabase
import com.snailsploit.claudered.data.local.AssetEntity
import com.snailsploit.claudered.data.local.EngagementDao
import com.snailsploit.claudered.data.local.EngagementEntity
import com.snailsploit.claudered.data.local.FindingEntity
import kotlinx.coroutines.flow.Flow

/** CRUD for authorized-engagement records: engagements, assets and findings. */
class EngagementRepository(context: Context) {

    private val dao: EngagementDao = AppDatabase.get(context).engagementDao()

    // Engagements
    fun engagements(): Flow<List<EngagementEntity>> = dao.engagements()
    fun engagement(id: Long): Flow<EngagementEntity?> = dao.engagement(id)
    suspend fun engagementOnce(id: Long): EngagementEntity? = dao.engagementOnce(id)

    suspend fun saveEngagement(e: EngagementEntity): Long {
        return if (e.id == 0L) {
            dao.insertEngagement(e.copy(createdAt = now(), updatedAt = now()))
        } else {
            dao.updateEngagement(e.copy(updatedAt = now()))
            e.id
        }
    }

    suspend fun deleteEngagement(e: EngagementEntity) = dao.deleteEngagement(e)

    // Assets
    fun assets(engagementId: Long): Flow<List<AssetEntity>> = dao.assets(engagementId)
    suspend fun assetOnce(id: Long): AssetEntity? = dao.assetOnce(id)
    suspend fun saveAsset(a: AssetEntity): Long = dao.upsertAsset(a)
    suspend fun deleteAsset(id: Long) = dao.deleteAsset(id)

    // Findings
    fun findings(engagementId: Long): Flow<List<FindingEntity>> = dao.findings(engagementId)
    suspend fun findingOnce(id: Long): FindingEntity? = dao.findingOnce(id)
    suspend fun saveFinding(f: FindingEntity): Long =
        dao.upsertFinding(f.copy(updatedAt = now()))
    suspend fun deleteFinding(id: Long) = dao.deleteFinding(id)

    // Report inputs (point-in-time snapshot)
    suspend fun reportData(engagementId: Long): Triple<EngagementEntity, List<AssetEntity>, List<FindingEntity>>? {
        val e = dao.engagementOnce(engagementId) ?: return null
        return Triple(e, dao.assetsOnce(engagementId), dao.findingsOnce(engagementId))
    }

    private fun now() = System.currentTimeMillis()
}
