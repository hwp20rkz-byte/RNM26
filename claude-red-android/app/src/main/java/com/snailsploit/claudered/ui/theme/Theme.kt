package com.snailsploit.claudered.ui.theme

import android.app.Activity
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.SideEffect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.LocalView
import androidx.core.view.WindowCompat

private val DarkColors = darkColorScheme(
    primary = Red50,
    onPrimary = Color.White,
    primaryContainer = Red40,
    onPrimaryContainer = Red90,
    secondary = Amber50,
    onSecondary = Color(0xFF261A00),
    tertiary = Red80,
    background = Ink,
    onBackground = InkOnSurface,
    surface = InkSurface,
    onSurface = InkOnSurface,
    surfaceVariant = InkSurfaceHigh,
    onSurfaceVariant = InkOnSurfaceVar,
    surfaceContainerLowest = Ink,
    surfaceContainerLow = InkSurfaceLow,
    surfaceContainer = InkSurface,
    surfaceContainerHigh = InkSurfaceHigh,
    surfaceContainerHighest = InkSurfaceHighest,
    outline = InkOutline,
    outlineVariant = InkOutline,
    error = Color(0xFFFF6B6B),
)

private val LightColors = lightColorScheme(
    primary = Red40,
    onPrimary = Color.White,
    primaryContainer = Red90,
    onPrimaryContainer = Red40,
    secondary = Amber50,
    onSecondary = Color(0xFF261A00),
    tertiary = Red50,
    background = Paper,
    onBackground = PaperOnSurface,
    surface = PaperSurface,
    onSurface = PaperOnSurface,
    surfaceVariant = PaperSurfaceHigh,
    onSurfaceVariant = PaperOnSurfaceVar,
    surfaceContainerLowest = Color.White,
    surfaceContainerLow = PaperSurfaceLow,
    surfaceContainer = PaperSurfaceLow,
    surfaceContainerHigh = PaperSurfaceHigh,
    surfaceContainerHighest = PaperSurfaceHighest,
    outline = PaperOutline,
    outlineVariant = PaperOutline,
    error = Color(0xFFB3261E),
)

@Composable
fun ClaudeRedTheme(
    darkTheme: Boolean = isSystemInDarkTheme(),
    content: @Composable () -> Unit,
) {
    val colorScheme = if (darkTheme) DarkColors else LightColors
    val view = LocalView.current
    if (!view.isInEditMode) {
        SideEffect {
            val window = (view.context as Activity).window
            WindowCompat.getInsetsController(window, view).isAppearanceLightStatusBars = !darkTheme
        }
    }
    MaterialTheme(
        colorScheme = colorScheme,
        typography = AppTypography,
        content = content,
    )
}
