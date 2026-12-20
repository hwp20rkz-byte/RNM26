package com.snailsploit.claudered.ui.screens.engagements

import androidx.lifecycle.ViewModel
import androidx.lifecycle.createSavedStateHandle
import androidx.lifecycle.viewModelScope
import androidx.lifecycle.viewmodel.initializer
import androidx.lifecycle.viewmodel.viewModelFactory
import com.snailsploit.claudered.data.EngagementRepository
import com.snailsploit.claudered.domain.EngagementReport
import com.snailsploit.claudered.domain.ReportResult
import com.snailsploit.claudered.ui.appContainer
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

sealed interface ReportUiState {
    data object Loading : ReportUiState
    data object NotFound : ReportUiState
    data class MissingAuthorization(val engagementId: Long) : ReportUiState
    data class Ready(val engagementName: String, val markdown: String) : ReportUiState
}

class ReportViewModel(
    private val repository: EngagementRepository,
    private val engagementId: Long,
) : ViewModel() {

    private val _state = MutableStateFlow<ReportUiState>(ReportUiState.Loading)
    val state = _state.asStateFlow()

    init { generate() }

    fun generate() {
        viewModelScope.launch {
            val data = repository.reportData(engagementId)
            if (data == null) {
                _state.value = ReportUiState.NotFound
                return@launch
            }
            val (engagement, assets, findings) = data
            when (val result = EngagementReport.build(engagement, assets, findings)) {
                is ReportResult.Ready ->
                    _state.value = ReportUiState.Ready(engagement.name, result.markdown)
                ReportResult.MissingAuthorization ->
                    _state.value = ReportUiState.MissingAuthorization(engagementId)
            }
        }
    }

    companion object {
        val Factory = viewModelFactory {
            initializer {
                val id = createSavedStateHandle().get<Long>("engagementId") ?: 0L
                ReportViewModel(appContainer().engagementRepository, id)
            }
        }
    }
}
