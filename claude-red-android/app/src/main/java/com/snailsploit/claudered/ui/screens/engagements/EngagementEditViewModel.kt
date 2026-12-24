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
import com.snailsploit.claudered.data.local.EngagementEntity
import com.snailsploit.claudered.data.model.EngagementStatus
import com.snailsploit.claudered.ui.appContainer
import kotlinx.coroutines.launch

class EngagementEditViewModel(
    private val repository: EngagementRepository,
    private val engagementId: Long,
) : ViewModel() {

    var name by mutableStateOf("")
    var client by mutableStateOf("")
    var statusIndex by mutableStateOf(0)
    var scope by mutableStateOf("")
    var outOfScope by mutableStateOf("")
    var authorization by mutableStateOf("")
    var rulesOfEngagement by mutableStateOf("")
    var startDate by mutableStateOf("")
    var endDate by mutableStateOf("")
    var loaded by mutableStateOf(false)
        private set

    val statusOptions: List<String> = EngagementStatus.entries.map { it.label }

    init {
        viewModelScope.launch {
            if (engagementId != 0L) {
                repository.engagementOnce(engagementId)?.let { e ->
                    name = e.name
                    client = e.client
                    statusIndex = EngagementStatus.entries.indexOf(EngagementStatus.parse(e.status))
                    scope = e.scope
                    outOfScope = e.outOfScope
                    authorization = e.authorization
                    rulesOfEngagement = e.rulesOfEngagement
                    startDate = e.startDate
                    endDate = e.endDate
                }
            }
            loaded = true
        }
    }

    val canSave: Boolean get() = name.isNotBlank()

    fun save(onDone: () -> Unit) {
        if (!canSave) return
        viewModelScope.launch {
            val existing = if (engagementId != 0L) repository.engagementOnce(engagementId) else null
            val entity = (existing ?: EngagementEntity(name = name)).copy(
                id = engagementId,
                name = name.trim(),
                client = client.trim(),
                status = EngagementStatus.entries[statusIndex].name,
                scope = scope.trim(),
                outOfScope = outOfScope.trim(),
                authorization = authorization.trim(),
                rulesOfEngagement = rulesOfEngagement.trim(),
                startDate = startDate.trim(),
                endDate = endDate.trim(),
            )
            repository.saveEngagement(entity)
            onDone()
        }
    }

    companion object {
        val Factory = viewModelFactory {
            initializer {
                val id = createSavedStateHandle().get<Long>("engagementId") ?: 0L
                EngagementEditViewModel(appContainer().engagementRepository, id)
            }
        }
    }
}
