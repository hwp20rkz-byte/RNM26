package com.snailsploit.claudered.data

import android.content.Context
import com.snailsploit.claudered.data.local.AppDatabase
import com.snailsploit.claudered.data.local.AssetEntity
import com.snailsploit.claudered.data.local.EngagementDao
import com.snailsploit.claudered.data.local.EngagementEntity
import com.snailsploit.claudered.data.local.FindingEntity
import com.snailsploit.claudered.data.backup.BackupBundle
import com.snailsploit.claudered.data.backup.BackupSerialization
import com.snailsploit.claudered.data.backup.ImportSummary
import com.snailsploit.claudered.data.backup.toBackup
import com.snailsploit.claudered.data.backup.toEntity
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

    // Dashboard: findings across all engagements, for list-level severity summaries
    fun allFindings(): Flow<List<FindingEntity>> = dao.allFindings()

    // Backup / restore -------------------------------------------------------
    /** Serialize the entire engagement workspace to a portable JSON document. */
    suspend fun exportBundle(): String {
        val engagements = dao.allEngagementsOnce()
        val assetsByEng = dao.allAssetsOnce().groupBy { it.engagementId }
        val findingsByEng = dao.allFindingsOnce().groupBy { it.engagementId }
        val bundle = BackupBundle(
            exportedAt = now(),
            engagements = engagements.map { e ->
                e.toBackup(
                    assets = assetsByEng[e.id].orEmpty(),
                    findings = findingsByEng[e.id].orEmpty(),
                )
            },
        )
        return BackupSerialization.encode(bundle)
    }

    /**
     * Restore engagements from a backup document. Records are ADDED (not merged
     * by id), so importing never overwrites existing engagements. Throws if the
     * document is not a recognisable backup.
     */
    suspend fun importBundle(text: String): ImportSummary {
        val bundle = BackupSerialization.decode(text)
        require(bundle.format == BackupBundle.FORMAT) {
            "Not a claude-red engagement backup."
        }
        var assets = 0
        var findings = 0
        bundle.engagements.forEach { be ->
            val newId = dao.insertEngagement(be.toEntity())
            be.assets.forEach { dao.upsertAsset(it.toEntity(newId)); assets++ }
            be.findings.forEach { dao.upsertFinding(it.toEntity(newId)); findings++ }
        }
        return ImportSummary(bundle.engagements.size, assets, findings)
    }

    /** Remove every engagement (assets and findings cascade). Irreversible. */
    suspend fun clearAll() = dao.clearEngagements()

    // Report inputs (point-in-time snapshot)
    suspend fun reportData(engagementId: Long): Triple<EngagementEntity, List<AssetEntity>, List<FindingEntity>>? {
        val e = dao.engagementOnce(engagementId) ?: return null
        return Triple(e, dao.assetsOnce(engagementId), dao.findingsOnce(engagementId))
    }

    private fun now() = System.currentTimeMillis()
}
