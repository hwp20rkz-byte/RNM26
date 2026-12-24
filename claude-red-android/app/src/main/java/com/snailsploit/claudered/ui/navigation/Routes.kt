package com.snailsploit.claudered.ui.navigation

import android.net.Uri

/** Type-light route table for Navigation Compose. */
object Routes {
    const val HOME = "home"
    const val SEARCH = "search"
    const val FAVORITES = "favorites"
    const val NOTES = "notes"
    const val ABOUT = "about"
    const val SETTINGS = "settings"

    const val CATEGORY = "category/{categoryId}"
    fun category(id: String) = "category/${Uri.encode(id)}"

    const val DETAIL = "skill/{skillId}"
    fun detail(id: String) = "skill/${Uri.encode(id)}"

    const val NOTE_EDIT = "note?noteId={noteId}&skillId={skillId}"
    fun noteEdit(noteId: Long? = null, skillId: String? = null): String {
        val n = noteId ?: 0L
        val s = skillId?.let { Uri.encode(it) } ?: ""
        return "note?noteId=$n&skillId=$s"
    }

    // --- Engagements (authorized operator workflow) ---
    const val ENGAGEMENTS = "engagements"

    const val ENGAGEMENT_EDIT = "engagement/edit?engagementId={engagementId}"
    fun engagementEdit(engagementId: Long = 0L) = "engagement/edit?engagementId=$engagementId"

    const val ENGAGEMENT_DETAIL = "engagement/view/{engagementId}"
    fun engagementDetail(engagementId: Long) = "engagement/view/$engagementId"

    const val ASSET_EDIT = "asset/edit?engagementId={engagementId}&assetId={assetId}"
    fun assetEdit(engagementId: Long, assetId: Long = 0L) =
        "asset/edit?engagementId=$engagementId&assetId=$assetId"

    const val FINDING_EDIT = "finding/edit?engagementId={engagementId}&findingId={findingId}"
    fun findingEdit(engagementId: Long, findingId: Long = 0L) =
        "finding/edit?engagementId=$engagementId&findingId=$findingId"

    const val REPORT = "report/{engagementId}"
    fun report(engagementId: Long) = "report/$engagementId"
}
