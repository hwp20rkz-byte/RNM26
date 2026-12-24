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
import com.snailsploit.claudered.data.local.AssetEntity
import com.snailsploit.claudered.data.model.AssetStatus
import com.snailsploit.claudered.data.model.AssetType
import com.snailsploit.claudered.ui.appContainer
import kotlinx.coroutines.launch

class AssetEditViewModel(
    private val repository: EngagementRepository,
    private val engagementId: Long,
    private val assetId: Long,
) : ViewModel() {

    var identifier by mutableStateOf("")
    var label by mutableStateOf("")
    var typeIndex by mutableStateOf(0)
    var inScope by mutableStateOf(true)
    var statusIndex by mutableStateOf(0)
    var notes by mutableStateOf("")

    val typeOptions: List<String> = AssetType.entries.map { it.label }
    val statusOptions: List<String> = AssetStatus.entries.map { it.label }

    init {
        viewModelScope.launch {
            if (assetId != 0L) {
                repository.assetOnce(assetId)?.let { a ->
                    identifier = a.identifier
                    label = a.label
                    typeIndex = AssetType.entries.indexOf(AssetType.parse(a.type))
                    inScope = a.inScope
                    statusIndex = AssetStatus.entries.indexOf(AssetStatus.parse(a.status))
                    notes = a.notes
                }
            }
        }
    }

    val canSave: Boolean get() = identifier.isNotBlank()

    fun save(onDone: () -> Unit) {
        if (!canSave) return
        viewModelScope.launch {
            repository.saveAsset(
                AssetEntity(
                    id = assetId,
                    engagementId = engagementId,
                    identifier = identifier.trim(),
                    label = label.trim(),
                    type = AssetType.entries[typeIndex].name,
                    inScope = inScope,
                    status = AssetStatus.entries[statusIndex].name,
                    notes = notes.trim(),
                )
            )
            onDone()
        }
    }

    companion object {
        val Factory = viewModelFactory {
            initializer {
                val h = createSavedStateHandle()
                AssetEditViewModel(
                    appContainer().engagementRepository,
                    h.get<Long>("engagementId") ?: 0L,
                    h.get<Long>("assetId") ?: 0L,
                )
            }
        }
    }
}
