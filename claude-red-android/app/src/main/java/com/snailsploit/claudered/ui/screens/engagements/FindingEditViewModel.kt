package com.snailsploit.claudered.ui.screens.engagements

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.ViewModel
import androidx.lifecycle.createSavedStateHandle
import androidx.lifecycle.viewModelScope
import androidx.lifecycle.viewmodel.initializer
import androidx.lifecycle.viewmodel.viewModelFactory
import com.snailsploit.claudered.data.EngagementRepository
import com.snailsploit.claudered.data.local.FindingEntity
import com.snailsploit.claudered.data.model.FindingStatus
import com.snailsploit.claudered.data.model.Severity
import com.snailsploit.claudered.ui.appContainer
import kotlinx.coroutines.launch

class FindingEditViewModel(
    private val repository: EngagementRepository,
    private val engagementId: Long,
    private val findingId: Long,
) : ViewModel() {

    var title by mutableStateOf("")
    var severityIndex by mutableStateOf(Severity.entries.indexOf(Severity.MEDIUM))
    var statusIndex by mutableStateOf(0)
    var affectedAsset by mutableStateOf("")
    var cvss by mutableStateOf("")
    var description by mutableStateOf("")
    var impact by mutableStateOf("")
    var evidence by mutableStateOf("")
    var remediation by mutableStateOf("")
    var references by mutableStateOf("")
    var linkedSkillId by mutableStateOf("")

    val severityOptions: List<String> = Severity.entries.map { it.label }
    val statusOptions: List<String> = FindingStatus.entries.map { it.label }

    init {
        viewModelScope.launch {
            if (findingId != 0L) {
                repository.findingOnce(findingId)?.let { f ->
                    title = f.title
                    severityIndex = Severity.entries.indexOf(Severity.parse(f.severity))
                    statusIndex = FindingStatus.entries.indexOf(FindingStatus.parse(f.status))
                    affectedAsset = f.affectedAsset
                    cvss = f.cvss
                    description = f.description
                    impact = f.impact
                    evidence = f.evidence
                    remediation = f.remediation
                    references = f.references
                    linkedSkillId = f.linkedSkillId
                }
            }
        }
    }

    val canSave: Boolean get() = title.isNotBlank()

    fun save(onDone: () -> Unit) {
        if (!canSave) return
        viewModelScope.launch {
            repository.saveFinding(
                FindingEntity(
                    id = findingId,
                    engagementId = engagementId,
                    title = title.trim(),
                    severity = Severity.entries[severityIndex].name,
                    status = FindingStatus.entries[statusIndex].name,
                    affectedAsset = affectedAsset.trim(),
                    cvss = cvss.trim(),
                    description = description.trim(),
                    impact = impact.trim(),
                    evidence = evidence.trim(),
                    remediation = remediation.trim(),
                    references = references.trim(),
                    linkedSkillId = linkedSkillId.trim(),
                )
            )
            onDone()
        }
    }

    companion object {
        val Factory = viewModelFactory {
            initializer {
                val h = createSavedStateHandle()
                FindingEditViewModel(
                    appContainer().engagementRepository,
                    h.get<Long>("engagementId") ?: 0L,
                    h.get<Long>("findingId") ?: 0L,
                )
            }
        }
    }
}
