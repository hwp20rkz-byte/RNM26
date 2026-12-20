package com.snailsploit.claudered.ui.screens.engagements

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import androidx.lifecycle.viewmodel.initializer
import androidx.lifecycle.viewmodel.viewModelFactory
import com.snailsploit.claudered.data.EngagementRepository
import com.snailsploit.claudered.data.local.EngagementEntity
import com.snailsploit.claudered.ui.appContainer
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.stateIn

class EngagementsViewModel(
    private val repository: EngagementRepository,
) : ViewModel() {

    val engagements = repository.engagements()
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList<EngagementEntity>())

    companion object {
        val Factory = viewModelFactory {
            initializer { EngagementsViewModel(appContainer().engagementRepository) }
        }
    }
}
