package com.snailsploit.claudered.ui.screens.engagements

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import androidx.lifecycle.viewmodel.initializer
import androidx.lifecycle.viewmodel.viewModelFactory
import com.snailsploit.claudered.data.EngagementRepository
import com.snailsploit.claudered.data.local.EngagementEntity
import com.snailsploit.claudered.data.model.Severity
import com.snailsploit.claudered.ui.appContainer
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.stateIn

/** An engagement plus a point-in-time summary of its findings for the list view. */
data class EngagementRow(
    val engagement: EngagementEntity,
    val findingCount: Int,
    val openCount: Int,
    val severityCounts: Map<Severity, Int>,
) {
    val topSeverity: Severity? =
        Severity.entries.firstOrNull { (severityCounts[it] ?: 0) > 0 }
}

class EngagementsViewModel(
    private val repository: EngagementRepository,
) : ViewModel() {

    val rows = combine(
        repository.engagements(),
        repository.allFindings(),
    ) { engagements, findings ->
        val byEngagement = findings.groupBy { it.engagementId }
        engagements.map { e ->
            val own = byEngagement[e.id].orEmpty()
            EngagementRow(
                engagement = e,
                findingCount = own.size,
                openCount = own.count { it.status == "OPEN" || it.status == "TRIAGED" },
                severityCounts = own.groupingBy { Severity.parse(it.severity) }.eachCount(),
            )
        }
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())

    companion object {
        val Factory = viewModelFactory {
            initializer { EngagementsViewModel(appContainer().engagementRepository) }
        }
    }
}
