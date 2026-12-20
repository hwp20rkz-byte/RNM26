package com.snailsploit.claudered.ui.screens.home

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import androidx.lifecycle.viewmodel.initializer
import androidx.lifecycle.viewmodel.viewModelFactory
import com.snailsploit.claudered.data.SkillRepository
import com.snailsploit.claudered.data.UserRepository
import com.snailsploit.claudered.data.model.CategoryDef
import com.snailsploit.claudered.data.model.Skill
import com.snailsploit.claudered.ui.appContainer
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.flow.stateIn

data class HomeUiState(
    val loading: Boolean = true,
    val categories: List<CategoryDef> = emptyList(),
    val skillCount: Int = 0,
    val categoryCount: Int = 0,
    val favoriteCount: Int = 0,
    val recents: List<Skill> = emptyList(),
)

class HomeViewModel(
    skillRepository: SkillRepository,
    userRepository: UserRepository,
) : ViewModel() {

    private val bundleFlow = flow { emit(skillRepository.ensureLoaded()) }

    val uiState = combine(
        bundleFlow,
        userRepository.recentIds(8),
        userRepository.favoriteIds(),
    ) { bundle, recentIds, favoriteIds ->
        val byId = bundle.skills.associateBy { it.id }
        HomeUiState(
            loading = false,
            categories = bundle.categories,
            skillCount = bundle.skills.size,
            categoryCount = bundle.categories.size,
            favoriteCount = favoriteIds.size,
            recents = recentIds.mapNotNull { byId[it] },
        )
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), HomeUiState())

    companion object {
        val Factory = viewModelFactory {
            initializer {
                val c = appContainer()
                HomeViewModel(c.skillRepository, c.userRepository)
            }
        }
    }
}
