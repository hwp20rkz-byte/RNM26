package com.snailsploit.claudered.ui.screens.notes

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import androidx.lifecycle.viewmodel.initializer
import androidx.lifecycle.viewmodel.viewModelFactory
import com.snailsploit.claudered.data.SkillRepository
import com.snailsploit.claudered.data.UserRepository
import com.snailsploit.claudered.data.local.NoteEntity
import com.snailsploit.claudered.ui.appContainer
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

data class NoteItem(val note: NoteEntity, val skillTitle: String?)

class NotesViewModel(
    skillRepository: SkillRepository,
    private val userRepository: UserRepository,
) : ViewModel() {

    private val bundleFlow = flow { emit(skillRepository.ensureLoaded()) }

    val notes = combine(bundleFlow, userRepository.allNotes()) { bundle, notes ->
        val byId = bundle.skills.associateBy { it.id }
        notes.map { NoteItem(it, it.skillId?.let { id -> byId[id]?.title }) }
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList<NoteItem>())

    fun delete(note: NoteEntity) {
        viewModelScope.launch { userRepository.deleteNote(note) }
    }

    companion object {
        val Factory = viewModelFactory {
            initializer {
                val c = appContainer()
                NotesViewModel(c.skillRepository, c.userRepository)
            }
        }
    }
}
