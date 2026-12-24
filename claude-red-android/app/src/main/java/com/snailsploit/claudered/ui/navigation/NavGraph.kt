package com.snailsploit.claudered.ui.navigation

import androidx.compose.animation.AnimatedContentTransitionScope
import androidx.compose.animation.core.tween
import androidx.compose.runtime.Composable
import androidx.navigation.NavHostController
import androidx.navigation.NavType
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.navArgument
import com.snailsploit.claudered.ui.screens.about.AboutScreen
import com.snailsploit.claudered.ui.screens.category.CategoryScreen
import com.snailsploit.claudered.ui.screens.detail.DetailScreen
import com.snailsploit.claudered.ui.screens.engagements.AssetEditScreen
import com.snailsploit.claudered.ui.screens.engagements.EngagementDetailScreen
import com.snailsploit.claudered.ui.screens.engagements.EngagementEditScreen
import com.snailsploit.claudered.ui.screens.engagements.EngagementsScreen
import com.snailsploit.claudered.ui.screens.engagements.FindingEditScreen
import com.snailsploit.claudered.ui.screens.engagements.ReportScreen
import com.snailsploit.claudered.ui.screens.favorites.FavoritesScreen
import com.snailsploit.claudered.ui.screens.home.HomeScreen
import com.snailsploit.claudered.ui.screens.notes.NoteEditScreen
import com.snailsploit.claudered.ui.screens.notes.NotesScreen
import com.snailsploit.claudered.ui.screens.search.SearchScreen
import com.snailsploit.claudered.ui.screens.settings.SettingsScreen

private const val DUR = 220

@Composable
fun ClaudeRedNavGraph(navController: NavHostController) {
    NavHost(
        navController = navController,
        startDestination = Routes.HOME,
        enterTransition = {
            slideIntoContainer(AnimatedContentTransitionScope.SlideDirection.Start, tween(DUR))
        },
        exitTransition = {
            slideOutOfContainer(AnimatedContentTransitionScope.SlideDirection.Start, tween(DUR))
        },
        popEnterTransition = {
            slideIntoContainer(AnimatedContentTransitionScope.SlideDirection.End, tween(DUR))
        },
        popExitTransition = {
            slideOutOfContainer(AnimatedContentTransitionScope.SlideDirection.End, tween(DUR))
        },
    ) {
        composable(Routes.HOME) {
            HomeScreen(
                onCategoryClick = { navController.navigate(Routes.category(it)) },
                onSkillClick = { navController.navigate(Routes.detail(it)) },
                onSearchClick = { navController.navigate(Routes.SEARCH) },
                onFavoritesClick = { navController.navigate(Routes.FAVORITES) },
                onNotesClick = { navController.navigate(Routes.NOTES) },
                onEngagementsClick = { navController.navigate(Routes.ENGAGEMENTS) },
                onAboutClick = { navController.navigate(Routes.ABOUT) },
                onSettingsClick = { navController.navigate(Routes.SETTINGS) },
            )
        }

        composable(Routes.SETTINGS) {
            SettingsScreen(onBack = { navController.popBackStack() })
        }

        composable(
            Routes.CATEGORY,
            arguments = listOf(navArgument("categoryId") { type = NavType.StringType }),
        ) {
            CategoryScreen(
                onBack = { navController.popBackStack() },
                onSkillClick = { navController.navigate(Routes.detail(it)) },
            )
        }

        composable(
            Routes.DETAIL,
            arguments = listOf(navArgument("skillId") { type = NavType.StringType }),
        ) {
            DetailScreen(
                onBack = { navController.popBackStack() },
                onAddNote = { skillId -> navController.navigate(Routes.noteEdit(skillId = skillId)) },
            )
        }

        composable(Routes.SEARCH) {
            SearchScreen(
                onBack = { navController.popBackStack() },
                onSkillClick = { navController.navigate(Routes.detail(it)) },
            )
        }

        composable(Routes.FAVORITES) {
            FavoritesScreen(
                onBack = { navController.popBackStack() },
                onSkillClick = { navController.navigate(Routes.detail(it)) },
            )
        }

        composable(Routes.NOTES) {
            NotesScreen(
                onBack = { navController.popBackStack() },
                onNewNote = { navController.navigate(Routes.noteEdit()) },
                onEditNote = { id -> navController.navigate(Routes.noteEdit(noteId = id)) },
            )
        }

        composable(
            Routes.NOTE_EDIT,
            arguments = listOf(
                navArgument("noteId") { type = NavType.LongType; defaultValue = 0L },
                navArgument("skillId") { type = NavType.StringType; defaultValue = "" },
            ),
        ) {
            NoteEditScreen(onDone = { navController.popBackStack() })
        }

        composable(Routes.ABOUT) {
            AboutScreen(onBack = { navController.popBackStack() })
        }

        // --- Engagements ---
        composable(Routes.ENGAGEMENTS) {
            EngagementsScreen(
                onBack = { navController.popBackStack() },
                onNew = { navController.navigate(Routes.engagementEdit()) },
                onOpen = { navController.navigate(Routes.engagementDetail(it)) },
            )
        }

        composable(
            Routes.ENGAGEMENT_EDIT,
            arguments = listOf(
                navArgument("engagementId") { type = NavType.LongType; defaultValue = 0L },
            ),
        ) {
            EngagementEditScreen(onDone = { navController.popBackStack() })
        }

        composable(
            Routes.ENGAGEMENT_DETAIL,
            arguments = listOf(navArgument("engagementId") { type = NavType.LongType }),
        ) {
            EngagementDetailScreen(
                onBack = { navController.popBackStack() },
                onEditEngagement = { navController.navigate(Routes.engagementEdit(it)) },
                onAddAsset = { navController.navigate(Routes.assetEdit(it)) },
                onEditAsset = { eng, asset -> navController.navigate(Routes.assetEdit(eng, asset)) },
                onAddFinding = { navController.navigate(Routes.findingEdit(it)) },
                onEditFinding = { eng, find -> navController.navigate(Routes.findingEdit(eng, find)) },
                onReport = { navController.navigate(Routes.report(it)) },
            )
        }

        composable(
            Routes.ASSET_EDIT,
            arguments = listOf(
                navArgument("engagementId") { type = NavType.LongType },
                navArgument("assetId") { type = NavType.LongType; defaultValue = 0L },
            ),
        ) {
            AssetEditScreen(onDone = { navController.popBackStack() })
        }

        composable(
            Routes.FINDING_EDIT,
            arguments = listOf(
                navArgument("engagementId") { type = NavType.LongType },
                navArgument("findingId") { type = NavType.LongType; defaultValue = 0L },
            ),
        ) {
            FindingEditScreen(onDone = { navController.popBackStack() })
        }

        composable(
            Routes.REPORT,
            arguments = listOf(navArgument("engagementId") { type = NavType.LongType }),
        ) {
            ReportScreen(
                onBack = { navController.popBackStack() },
                onFixAuthorization = { navController.navigate(Routes.engagementEdit(it)) },
            )
        }
    }
}
