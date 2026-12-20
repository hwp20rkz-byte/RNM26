package com.snailsploit.claudered.data.model

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

/**
 * Root structure of assets/skills.json (generated from the claude-red SKILL.md corpus).
 */
@Serializable
data class SkillsBundle(
    val meta: BundleMeta,
    val categories: List<CategoryDef>,
    val skills: List<Skill>,
)

@Serializable
data class BundleMeta(
    val source: String = "",
    val license: String = "",
    val skillCount: Int = 0,
    val categoryCount: Int = 0,
    val generated: String = "",
)

@Serializable
data class CategoryDef(
    val id: String,
    val title: String,
    val blurb: String = "",
    val count: Int = 0,
)

@Serializable
data class Skill(
    val id: String,
    val name: String,
    val title: String,
    val category: String,
    val description: String,
    val body: String,
    @SerialName("chars") val chars: Int = 0,
)

/** A search hit with a context snippet and a coarse relevance score. */
data class SearchResult(
    val skill: Skill,
    val score: Int,
    val snippet: String,
    val matchField: MatchField,
)

enum class MatchField { TITLE, DESCRIPTION, BODY }
