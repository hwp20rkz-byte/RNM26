package com.snailsploit.claudered.domain

import com.snailsploit.claudered.data.local.AssetEntity
import com.snailsploit.claudered.data.local.EngagementEntity
import com.snailsploit.claudered.data.local.FindingEntity
import com.snailsploit.claudered.data.model.AssetStatus
import com.snailsploit.claudered.data.model.AssetType
import com.snailsploit.claudered.data.model.EngagementStatus
import com.snailsploit.claudered.data.model.FindingStatus
import com.snailsploit.claudered.data.model.Severity
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

sealed interface ReportResult {
    data class Ready(val markdown: String) : ReportResult
    /** The engagement has no written authorization recorded — refuse to generate. */
    data object MissingAuthorization : ReportResult
}

/**
 * Builds a Markdown assessment report from an engagement snapshot.
 * Authorization is mandatory: without it the report is not produced. This mirrors
 * the real-world rule that testing output is only legitimate when the testing was
 * authorized in the first place.
 */
object EngagementReport {

    fun build(
        engagement: EngagementEntity,
        assets: List<AssetEntity>,
        findings: List<FindingEntity>,
    ): ReportResult {
        if (engagement.authorization.isBlank()) return ReportResult.MissingAuthorization

        val sorted = findings.sortedWith(
            compareByDescending<FindingEntity> { Severity.parse(it.severity).rank }
                .thenBy { it.title.lowercase() }
        )
        val counts = Severity.entries.associateWith { sev ->
            findings.count { Severity.parse(it.severity) == sev }
        }

        val sb = StringBuilder()
        sb.appendLine("# ${engagement.name.ifBlank { "Untitled" }} — Security Assessment Report")
        sb.appendLine()
        sb.appendLine("| Field | Value |")
        sb.appendLine("|---|---|")
        sb.appendLine("| Client | ${cell(engagement.client)} |")
        sb.appendLine("| Status | ${EngagementStatus.parse(engagement.status).label} |")
        sb.appendLine("| Window | ${cell(window(engagement))} |")
        sb.appendLine("| Report generated | ${today()} |")
        sb.appendLine("| Findings | ${findings.size} |")
        sb.appendLine()

        sb.appendLine("## 1. Authorization")
        sb.appendLine()
        sb.appendLine(engagement.authorization.trim())
        sb.appendLine()

        sb.appendLine("## 2. Scope")
        sb.appendLine()
        sb.appendLine("**In scope**")
        sb.appendLine()
        sb.appendLine(engagement.scope.ifBlank { "_Not specified._" }.trim())
        sb.appendLine()
        if (engagement.outOfScope.isNotBlank()) {
            sb.appendLine("**Out of scope**")
            sb.appendLine()
            sb.appendLine(engagement.outOfScope.trim())
            sb.appendLine()
        }

        if (engagement.rulesOfEngagement.isNotBlank()) {
            sb.appendLine("## 3. Rules of Engagement")
            sb.appendLine()
            sb.appendLine(engagement.rulesOfEngagement.trim())
            sb.appendLine()
        }

        sb.appendLine("## 4. Executive Summary")
        sb.appendLine()
        sb.appendLine(summaryLine(counts, findings.size))
        sb.appendLine()
        sb.appendLine("| Severity | Count |")
        sb.appendLine("|---|---|")
        Severity.entries.forEach { sev ->
            sb.appendLine("| ${sev.label} | ${counts[sev] ?: 0} |")
        }
        sb.appendLine()

        sb.appendLine("## 5. Asset Inventory")
        sb.appendLine()
        if (assets.isEmpty()) {
            sb.appendLine("_No assets recorded._")
        } else {
            sb.appendLine("| Asset | Type | In scope | Status |")
            sb.appendLine("|---|---|---|---|")
            assets.forEach { a ->
                val id = cell(a.identifier.ifBlank { a.label })
                sb.appendLine(
                    "| $id | ${AssetType.parse(a.type).label} | " +
                        "${if (a.inScope) "Yes" else "No"} | ${AssetStatus.parse(a.status).label} |"
                )
            }
        }
        sb.appendLine()

        sb.appendLine("## 6. Findings")
        sb.appendLine()
        if (sorted.isEmpty()) {
            sb.appendLine("_No findings recorded._")
            sb.appendLine()
        } else {
            sorted.forEachIndexed { i, f ->
                val sev = Severity.parse(f.severity)
                sb.appendLine("### 6.${i + 1} [${sev.label}] ${f.title.ifBlank { "Untitled finding" }}")
                sb.appendLine()
                sb.appendLine("| | |")
                sb.appendLine("|---|---|")
                sb.appendLine("| Severity | ${sev.label} |")
                sb.appendLine("| Status | ${FindingStatus.parse(f.status).label} |")
                if (f.affectedAsset.isNotBlank()) sb.appendLine("| Affected | ${cell(f.affectedAsset)} |")
                if (f.cvss.isNotBlank()) sb.appendLine("| CVSS | ${cell(f.cvss)} |")
                sb.appendLine()
                section(sb, "Description", f.description)
                section(sb, "Impact", f.impact)
                section(sb, "Evidence", f.evidence)
                section(sb, "Remediation", f.remediation)
                if (f.references.isNotBlank()) {
                    sb.appendLine("**References**")
                    sb.appendLine()
                    f.references.lines().map { it.trim() }.filter { it.isNotBlank() }
                        .forEach { sb.appendLine("- $it") }
                    sb.appendLine()
                }
                if (f.linkedSkillId.isNotBlank()) {
                    sb.appendLine("_Methodology reference: ${f.linkedSkillId}_")
                    sb.appendLine()
                }
            }
        }

        sb.appendLine("---")
        sb.appendLine()
        sb.appendLine(
            "_Generated by claude-red (Android) on ${today()}. This report documents an " +
                "authorized security assessment. Distribution is restricted to the client and " +
                "authorized stakeholders._"
        )

        return ReportResult.Ready(sb.toString())
    }

    private fun section(sb: StringBuilder, title: String, body: String) {
        if (body.isBlank()) return
        sb.appendLine("**$title**")
        sb.appendLine()
        sb.appendLine(body.trim())
        sb.appendLine()
    }

    private fun summaryLine(counts: Map<Severity, Int>, total: Int): String {
        if (total == 0) return "No findings were recorded for this engagement."
        val parts = Severity.entries
            .filter { (counts[it] ?: 0) > 0 }
            .joinToString(", ") { "${counts[it]} ${it.label.lowercase()}" }
        val highest = Severity.entries.firstOrNull { (counts[it] ?: 0) > 0 }
        return "A total of $total finding(s) were identified ($parts). " +
            "The highest severity observed is ${highest?.label ?: "n/a"}."
    }

    private fun window(e: EngagementEntity): String = when {
        e.startDate.isNotBlank() && e.endDate.isNotBlank() -> "${e.startDate} – ${e.endDate}"
        e.startDate.isNotBlank() -> e.startDate
        else -> ""
    }

    /** Escape pipe characters so free text does not break Markdown tables. */
    private fun cell(value: String): String =
        value.ifBlank { "—" }.replace("|", "\\|").replace("\n", " ")

    private fun today(): String =
        SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date())
}
