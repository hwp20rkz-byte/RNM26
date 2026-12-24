package com.snailsploit.claudered.ui.screens.detail

import androidx.lifecycle.ViewModel
import androidx.lifecycle.createSavedStateHandle
import androidx.lifecycle.viewModelScope
import androidx.lifecycle.viewmodel.initializer
import androidx.lifecycle.viewmodel.viewModelFactory
import com.snailsploit.claudered.data.SkillRepository
import com.snailsploit.claudered.data.UserRepository
import com.snailsploit.claudered.data.local.NoteEntity
import com.snailsploit.claudered.data.model.Skill
import com.snailsploit.claudered.ui.appContainer
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

class DetailViewModel(
    private val skillRepository: SkillRepository,
    private val userRepository: UserRepository,
    val skillId: String,
) : ViewModel() {

    private val _skill = MutableStateFlow<Skill?>(null)
    val skill = _skill.asStateFlow()

    private val _sourceUrl = MutableStateFlow<String?>(null)
    val sourceUrl = _sourceUrl.asStateFlow()

    val isFavorite = userRepository.isFavorite(skillId)
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), false)

    val notes = userRepository.notesForSkill(skillId)
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList<NoteEntity>())

    init {
        viewModelScope.launch {
            val bundle = skillRepository.ensureLoaded()
            val s = bundle.skills.firstOrNull { it.id == skillId }
            _skill.value = s
            if (s != null) {
                val base = bundle.meta.source.trimEnd('/')
                _sourceUrl.value = "$base/blob/main/Skills/${s.category}/${s.name}/SKILL.md"
                userRepository.markViewed(skillId)
            }
        }
    }

    fun toggleFavorite() {
        viewModelScope.launch {
            userRepository.setFavorite(skillId, !isFavorite.value)
        }
    }

    companion object {
        val Factory = viewModelFactory {
            initializer {
                val c = appContainer()
                val id = createSavedStateHandle().get<String>("skillId").orEmpty()
                DetailViewModel(c.skillRepository, c.userRepository, id)
            }
        }
    }
}
