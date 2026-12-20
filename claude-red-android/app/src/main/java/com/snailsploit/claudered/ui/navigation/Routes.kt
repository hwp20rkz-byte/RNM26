package com.snailsploit.claudered.ui.navigation

import android.net.Uri

/** Type-light route table for Navigation Compose. */
object Routes {
    const val HOME = "home"
    const val SEARCH = "search"
    const val FAVORITES = "favorites"
    const val NOTES = "notes"
    const val ABOUT = "about"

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
}
