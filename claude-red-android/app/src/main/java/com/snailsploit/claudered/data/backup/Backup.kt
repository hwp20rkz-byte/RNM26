package com.snailsploit.claudered.data.backup

import com.snailsploit.claudered.data.local.AssetEntity
import com.snailsploit.claudered.data.local.EngagementEntity
import com.snailsploit.claudered.data.local.FindingEntity
import kotlinx.serialization.Serializable
import kotlinx.serialization.decodeFromString
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json

/**
 * Portable, offline backup format for the operator's engagement workspace.
 *
 * The export is a single self-contained JSON document: engagements each carry
 * their own assets and findings, so relationships survive a round-trip without
 * depending on database row ids. On import, fresh ids are allocated and the
 * records are re-linked, so a backup can be restored into any install.
 */
@Serializable
data class BackupBundle(
    val format: String = FORMAT,
    val version: Int = VERSION,
    val exportedAt: Long = 0L,
    val engagements: List<BackupEngagement> = emptyList(),
) {
    companion object {
        const val FORMAT = "claude-red.engagements"
        const val VERSION = 1
    }
}

@Serializable
data class BackupEngagement(
    val name: String,
    val client: String = "",
    val status: String = "PLANNING",
    val scope: String = "",
    val outOfScope: String = "",
    val authorization: String = "",
    val rulesOfEngagement: String = "",
    val startDate: String = "",
    val endDate: String = "",
    val createdAt: Long = 0L,
    val updatedAt: Long = 0L,
    val assets: List<BackupAsset> = emptyList(),
    val findings: List<BackupFinding> = emptyList(),
)

@Serializable
data class BackupAsset(
    val identifier: String,
    val label: String = "",
    val type: String = "HOST",
    val inScope: Boolean = true,
    val status: String = "NOT_STARTED",
    val notes: String = "",
    val createdAt: Long = 0L,
)

@Serializable
data class BackupFinding(
    val title: String,
    val severity: String = "MEDIUM",
    val status: String = "OPEN",
    val affectedAsset: String = "",
    val cvss: String = "",
    val description: String = "",
    val impact: String = "",
    val evidence: String = "",
    val remediation: String = "",
    val references: String = "",
    val linkedSkillId: String = "",
    val createdAt: Long = 0L,
    val updatedAt: Long = 0L,
)

/** Outcome of an import, for user-facing feedback. */
data class ImportSummary(val engagements: Int, val assets: Int, val findings: Int)

object BackupSerialization {
    val json = Json {
        prettyPrint = true
        ignoreUnknownKeys = true
        encodeDefaults = true
    }

    fun encode(bundle: BackupBundle): String = json.encodeToString(bundle)

    fun decode(text: String): BackupBundle = json.decodeFromString(text)
}

// --- Entity <-> backup mapping -------------------------------------------------

fun EngagementEntity.toBackup(assets: List<AssetEntity>, findings: List<FindingEntity>) =
    BackupEngagement(
        name = name,
        client = client,
        status = status,
        scope = scope,
        outOfScope = outOfScope,
        authorization = authorization,
        rulesOfEngagement = rulesOfEngagement,
        startDate = startDate,
        endDate = endDate,
        createdAt = createdAt,
        updatedAt = updatedAt,
        assets = assets.map { it.toBackup() },
        findings = findings.map { it.toBackup() },
    )

fun AssetEntity.toBackup() = BackupAsset(
    identifier = identifier,
    label = label,
    type = type,
    inScope = inScope,
    status = status,
    notes = notes,
    createdAt = createdAt,
)

fun FindingEntity.toBackup() = BackupFinding(
    title = title,
    severity = severity,
    status = status,
    affectedAsset = affectedAsset,
    cvss = cvss,
    description = description,
    impact = impact,
    evidence = evidence,
    remediation = remediation,
    references = references,
    linkedSkillId = linkedSkillId,
    createdAt = createdAt,
    updatedAt = updatedAt,
)

/** Build an [EngagementEntity] from a backup record (id left 0 for autogenerate). */
fun BackupEngagement.toEntity() = EngagementEntity(
    name = name,
    client = client,
    status = status,
    scope = scope,
    outOfScope = outOfScope,
    authorization = authorization,
    rulesOfEngagement = rulesOfEngagement,
    startDate = startDate,
    endDate = endDate,
    createdAt = createdAt.takeIf { it > 0 } ?: System.currentTimeMillis(),
    updatedAt = updatedAt.takeIf { it > 0 } ?: System.currentTimeMillis(),
)

fun BackupAsset.toEntity(engagementId: Long) = AssetEntity(
    engagementId = engagementId,
    identifier = identifier,
    label = label,
    type = type,
    inScope = inScope,
    status = status,
    notes = notes,
    createdAt = createdAt.takeIf { it > 0 } ?: System.currentTimeMillis(),
)

fun BackupFinding.toEntity(engagementId: Long) = FindingEntity(
    engagementId = engagementId,
    title = title,
    severity = severity,
    status = status,
    affectedAsset = affectedAsset,
    cvss = cvss,
    description = description,
    impact = impact,
    evidence = evidence,
    remediation = remediation,
    references = references,
    linkedSkillId = linkedSkillId,
    createdAt = createdAt.takeIf { it > 0 } ?: System.currentTimeMillis(),
    updatedAt = updatedAt.takeIf { it > 0 } ?: System.currentTimeMillis(),
)
