package com.snailsploit.claudered.ui.screens.category

import androidx.lifecycle.ViewModel
import androidx.lifecycle.createSavedStateHandle
import androidx.lifecycle.viewModelScope
import androidx.lifecycle.viewmodel.initializer
import androidx.lifecycle.viewmodel.viewModelFactory
import com.snailsploit.claudered.data.SkillRepository
import com.snailsploit.claudered.data.model.CategoryDef
import com.snailsploit.claudered.data.model.Skill
import com.snailsploit.claudered.ui.appContainer
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

data class CategoryUiState(
    val loading: Boolean = true,
    val category: CategoryDef? = null,
    val skills: List<Skill> = emptyList(),
)

class CategoryViewModel(
    private val repository: SkillRepository,
    private val categoryId: String,
) : ViewModel() {

    private val _state = MutableStateFlow(CategoryUiState())
    val state = _state.asStateFlow()

    init {
        viewModelScope.launch {
            val cat = repository.category(categoryId)
            val skills = repository.skillsIn(categoryId)
            _state.value = CategoryUiState(loading = false, category = cat, skills = skills)
        }
    }

    companion object {
        val Factory = viewModelFactory {
            initializer {
                val c = appContainer()
                val id = createSavedStateHandle().get<String>("categoryId").orEmpty()
                CategoryViewModel(c.skillRepository, id)
            }
        }
    }
}
