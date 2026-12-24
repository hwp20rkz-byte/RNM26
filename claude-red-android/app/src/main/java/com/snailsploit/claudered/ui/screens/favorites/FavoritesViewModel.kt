package com.snailsploit.claudered.ui.screens.favorites

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import androidx.lifecycle.viewmodel.initializer
import androidx.lifecycle.viewmodel.viewModelFactory
import com.snailsploit.claudered.data.SkillRepository
import com.snailsploit.claudered.data.UserRepository
import com.snailsploit.claudered.data.model.Skill
import com.snailsploit.claudered.ui.appContainer
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

class FavoritesViewModel(
    skillRepository: SkillRepository,
    private val userRepository: UserRepository,
) : ViewModel() {

    private val bundleFlow = flow { emit(skillRepository.ensureLoaded()) }

    val favorites = combine(bundleFlow, userRepository.favoriteIds()) { bundle, ids ->
        val byId = bundle.skills.associateBy { it.id }
        ids.mapNotNull { byId[it] }
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList<Skill>())

    fun remove(id: String) {
        viewModelScope.launch { userRepository.setFavorite(id, false) }
    }

    companion object {
        val Factory = viewModelFactory {
            initializer {
                val c = appContainer()
                FavoritesViewModel(c.skillRepository, c.userRepository)
            }
        }
    }
}
