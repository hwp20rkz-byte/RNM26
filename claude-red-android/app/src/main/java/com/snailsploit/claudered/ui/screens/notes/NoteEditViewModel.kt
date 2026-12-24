package com.snailsploit.claudered.ui.screens.notes

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.ViewModel
import androidx.lifecycle.createSavedStateHandle
import androidx.lifecycle.viewModelScope
import androidx.lifecycle.viewmodel.initializer
import androidx.lifecycle.viewmodel.viewModelFactory
import com.snailsploit.claudered.data.UserRepository
import com.snailsploit.claudered.ui.appContainer
import kotlinx.coroutines.launch

class NoteEditViewModel(
    private val userRepository: UserRepository,
    private val noteId: Long,
    private val skillId: String?,
) : ViewModel() {

    var title by mutableStateOf("")
        private set
    var body by mutableStateOf("")
        private set
    var loaded by mutableStateOf(false)
        private set

    private var boundSkillId: String? = skillId

    init {
        viewModelScope.launch {
            if (noteId != 0L) {
                userRepository.note(noteId)?.let {
                    title = it.title
                    body = it.body
                    boundSkillId = it.skillId
                }
            }
            loaded = true
        }
    }

    fun onTitleChange(v: String) { title = v }
    fun onBodyChange(v: String) { body = v }

    fun save(onDone: () -> Unit) {
        viewModelScope.launch {
            userRepository.saveNote(
                id = if (noteId == 0L) null else noteId,
                skillId = boundSkillId,
                title = title.ifBlank { "Untitled note" },
                body = body,
            )
            onDone()
        }
    }

    fun delete(onDone: () -> Unit) {
        viewModelScope.launch {
            if (noteId != 0L) {
                userRepository.note(noteId)?.let { userRepository.deleteNote(it) }
            }
            onDone()
        }
    }

    companion object {
        val Factory = viewModelFactory {
            initializer {
                val c = appContainer()
                val handle = createSavedStateHandle()
                val id = when (val raw = handle.get<Any?>("noteId")) {
                    is Long -> raw
                    is Int -> raw.toLong()
                    is String -> raw.toLongOrNull() ?: 0L
                    else -> 0L
                }
                val skill = handle.get<String>("skillId")?.takeIf { it.isNotBlank() }
                NoteEditViewModel(c.userRepository, id, skill)
            }
        }
    }
}
