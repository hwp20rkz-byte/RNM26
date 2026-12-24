package com.snailsploit.claudered.data

import android.content.Context
import com.snailsploit.claudered.data.model.CategoryDef
import com.snailsploit.claudered.data.model.MatchField
import com.snailsploit.claudered.data.model.SearchResult
import com.snailsploit.claudered.data.model.Skill
import com.snailsploit.claudered.data.model.SkillsBundle
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.Json

/**
 * Loads the bundled, fully-offline skill corpus from assets and serves queries.
 * The corpus is small enough (79 docs) to keep in memory and search linearly.
 */
class SkillRepository(private val appContext: Context) {

    private val json = Json { ignoreUnknownKeys = true }
    private val loadMutex = Mutex()

    @Volatile
    private var bundle: SkillsBundle? = null
    private var byId: Map<String, Skill> = emptyMap()
    private var byCategory: Map<String, List<Skill>> = emptyMap()

    suspend fun ensureLoaded(): SkillsBundle = bundle ?: loadMutex.withLock {
        bundle ?: withContext(Dispatchers.IO) {
            val raw = appContext.assets.open(ASSET_NAME)
                .bufferedReader(Charsets.UTF_8)
                .use { it.readText() }
            val parsed = json.decodeFromString(SkillsBundle.serializer(), raw)
            byId = parsed.skills.associateBy { it.id }
            byCategory = parsed.skills.groupBy { it.category }
            bundle = parsed
            parsed
        }
    }

    suspend fun categories(): List<CategoryDef> = ensureLoaded().categories

    suspend fun allSkills(): List<Skill> = ensureLoaded().skills

    suspend fun skill(id: String): Skill? {
        ensureLoaded()
        return byId[id]
    }

    suspend fun skillsIn(categoryId: String): List<Skill> {
        ensureLoaded()
        return byCategory[categoryId].orEmpty().sortedBy { it.title.lowercase() }
    }

    suspend fun category(id: String): CategoryDef? =
        ensureLoaded().categories.firstOrNull { it.id == id }

    /**
     * Ranked full-text search over title, description and body.
     * Returns at most [limit] results ordered by relevance.
     */
    suspend fun search(query: String, limit: Int = 60): List<SearchResult> {
        val q = query.trim()
        if (q.length < 2) return emptyList()
        val bundle = ensureLoaded()
        val terms = q.lowercase().split(WHITESPACE).filter { it.isNotBlank() }
        if (terms.isEmpty()) return emptyList()

        return withContext(Dispatchers.Default) {
            val results = ArrayList<SearchResult>()
            for (skill in bundle.skills) {
                val title = skill.title.lowercase()
                val catTitle = categoryTitle(skill.category).lowercase()
                val desc = skill.description.lowercase()
                val body = skill.body.lowercase()

                var score = 0
                var allTermsHit = true
                for (term in terms) {
                    var hit = false
                    if (title.contains(term)) { score += 100; hit = true }
                    if (title.startsWith(term)) score += 40
                    if (catTitle.contains(term)) { score += 25; hit = true }
                    if (desc.contains(term)) { score += 20; hit = true }
                    if (body.contains(term)) { score += 5; hit = true }
                    if (!hit) allTermsHit = false
                }
                if (!allTermsHit || score == 0) continue

                val field: MatchField
                val snippet: String
                when {
                    terms.any { title.contains(it) } -> {
                        field = MatchField.TITLE
                        snippet = skill.description.take(160)
                    }
                    terms.any { desc.contains(it) } -> {
                        field = MatchField.DESCRIPTION
                        snippet = snippetAround(skill.description, terms)
                    }
                    else -> {
                        field = MatchField.BODY
                        snippet = snippetAround(skill.body, terms)
                    }
                }
                results.add(SearchResult(skill, score, snippet, field))
            }
            results.sortWith(
                compareByDescending<SearchResult> { it.score }
                    .thenBy { it.skill.title.lowercase() }
            )
            if (results.size > limit) results.subList(0, limit) else results
        }
    }

    private suspend fun categoryTitle(id: String): String =
        ensureLoaded().categories.firstOrNull { it.id == id }?.title ?: id

    private fun snippetAround(text: String, terms: List<String>): String {
        val lower = text.lowercase()
        var idx = -1
        for (t in terms) {
            val i = lower.indexOf(t)
            if (i >= 0 && (idx == -1 || i < idx)) idx = i
        }
        if (idx < 0) return text.take(160).trim()
        val start = (idx - 60).coerceAtLeast(0)
        val end = (idx + 120).coerceAtMost(text.length)
        val prefix = if (start > 0) "…" else ""
        val suffix = if (end < text.length) "…" else ""
        return (prefix + text.substring(start, end).replace('\n', ' ').trim() + suffix)
    }

    companion object {
        private const val ASSET_NAME = "skills.json"
        private val WHITESPACE = Regex("\\s+")
    }
}
