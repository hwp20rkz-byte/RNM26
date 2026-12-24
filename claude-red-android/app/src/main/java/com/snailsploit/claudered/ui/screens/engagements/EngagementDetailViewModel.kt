package com.snailsploit.claudered.ui.screens.engagements

import androidx.lifecycle.ViewModel
import androidx.lifecycle.createSavedStateHandle
import androidx.lifecycle.viewModelScope
import androidx.lifecycle.viewmodel.initializer
import androidx.lifecycle.viewmodel.viewModelFactory
import com.snailsploit.claudered.data.EngagementRepository
import com.snailsploit.claudered.data.local.AssetEntity
import com.snailsploit.claudered.data.local.EngagementEntity
import com.snailsploit.claudered.data.local.FindingEntity
import com.snailsploit.claudered.ui.appContainer
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

class EngagementDetailViewModel(
    private val repository: EngagementRepository,
    val engagementId: Long,
) : ViewModel() {

    val engagement = repository.engagement(engagementId)
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), null)

    val assets = repository.assets(engagementId)
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList<AssetEntity>())

    val findings = repository.findings(engagementId)
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList<FindingEntity>())

    fun deleteAsset(id: Long) = viewModelScope.launch { repository.deleteAsset(id) }
    fun deleteFinding(id: Long) = viewModelScope.launch { repository.deleteFinding(id) }

    fun deleteEngagement(onDone: () -> Unit) {
        viewModelScope.launch {
            repository.engagementOnce(engagementId)?.let { repository.deleteEngagement(it) }
            onDone()
        }
    }

    companion object {
        val Factory = viewModelFactory {
            initializer {
                val id = createSavedStateHandle().get<Long>("engagementId") ?: 0L
                EngagementDetailViewModel(appContainer().engagementRepository, id)
            }
        }
    }
}
