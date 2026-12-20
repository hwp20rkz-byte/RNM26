package com.snailsploit.claudered.data.local

import androidx.room.Entity
import androidx.room.ForeignKey
import androidx.room.Index
import androidx.room.PrimaryKey

/**
 * An authorized testing engagement. [authorization] is the written basis for
 * testing (client approval, contract / RoE reference, authorized window) and is
 * required before a report can be generated.
 */
@Entity(tableName = "engagements")
data class EngagementEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val name: String,
    val client: String = "",
    val status: String = "PLANNING",          // EngagementStatus.name
    val scope: String = "",                     // in-scope targets, free text
    val outOfScope: String = "",
    val authorization: String = "",             // REQUIRED for report: who/what authorizes this
    val rulesOfEngagement: String = "",
    val startDate: String = "",                 // yyyy-MM-dd (free text)
    val endDate: String = "",
    val createdAt: Long = System.currentTimeMillis(),
    val updatedAt: Long = System.currentTimeMillis(),
)

@Entity(
    tableName = "assets",
    foreignKeys = [
        ForeignKey(
            entity = EngagementEntity::class,
            parentColumns = ["id"],
            childColumns = ["engagementId"],
            onDelete = ForeignKey.CASCADE,
        )
    ],
    indices = [Index("engagementId")],
)
data class AssetEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val engagementId: Long,
    val identifier: String,                     // IP / CIDR / hostname / URL / SSID
    val label: String = "",
    val type: String = "HOST",                  // AssetType.name
    val inScope: Boolean = true,
    val status: String = "NOT_STARTED",         // AssetStatus.name
    val notes: String = "",
    val createdAt: Long = System.currentTimeMillis(),
)

@Entity(
    tableName = "findings",
    foreignKeys = [
        ForeignKey(
            entity = EngagementEntity::class,
            parentColumns = ["id"],
            childColumns = ["engagementId"],
            onDelete = ForeignKey.CASCADE,
        )
    ],
    indices = [Index("engagementId")],
)
data class FindingEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val engagementId: Long,
    val title: String,
    val severity: String = "MEDIUM",            // Severity.name
    val status: String = "OPEN",                // FindingStatus.name
    val affectedAsset: String = "",
    val cvss: String = "",                       // optional vector or score, free text
    val description: String = "",
    val impact: String = "",
    val evidence: String = "",                   // reproduction / proof (text, operator-entered)
    val remediation: String = "",
    val references: String = "",                 // newline-separated links
    val linkedSkillId: String = "",             // optional claude-red skill id
    val createdAt: Long = System.currentTimeMillis(),
    val updatedAt: Long = System.currentTimeMillis(),
)
