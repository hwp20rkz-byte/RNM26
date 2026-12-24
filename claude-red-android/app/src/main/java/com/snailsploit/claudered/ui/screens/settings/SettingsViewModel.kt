package com.snailsploit.claudered.ui.screens.settings

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import androidx.lifecycle.viewmodel.initializer
import androidx.lifecycle.viewmodel.viewModelFactory
import com.snailsploit.claudered.data.EngagementRepository
import com.snailsploit.claudered.data.backup.ImportSummary
import com.snailsploit.claudered.ui.appContainer
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.stateIn

data class SettingsCounts(val engagements: Int, val findings: Int)

class SettingsViewModel(
    private val repository: EngagementRepository,
) : ViewModel() {

    val counts = combine(
        repository.engagements(),
        repository.allFindings(),
    ) { engagements, findings -> SettingsCounts(engagements.size, findings.size) }
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), SettingsCounts(0, 0))

    suspend fun buildExport(): String = repository.exportBundle()

    suspend fun importText(text: String): ImportSummary = repository.importBundle(text)

    suspend fun clearAll() = repository.clearAll()

    companion object {
        val Factory = viewModelFactory {
            initializer { SettingsViewModel(appContainer().engagementRepository) }
        }
    }
}
