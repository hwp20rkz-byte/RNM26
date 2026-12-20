package com.snailsploit.claudered.ui

import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.CompareArrows
import androidx.compose.material.icons.filled.Api
import androidx.compose.material.icons.filled.Bluetooth
import androidx.compose.material.icons.filled.BugReport
import androidx.compose.material.icons.filled.Build
import androidx.compose.material.icons.filled.Cloud
import androidx.compose.material.icons.filled.Code
import androidx.compose.material.icons.filled.DeveloperBoard
import androidx.compose.material.icons.filled.Dns
import androidx.compose.material.icons.filled.Fingerprint
import androidx.compose.material.icons.filled.Hub
import androidx.compose.material.icons.filled.Key
import androidx.compose.material.icons.filled.Lan
import androidx.compose.material.icons.filled.Language
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.Memory
import androidx.compose.material.icons.filled.PhoneAndroid
import androidx.compose.material.icons.filled.Psychology
import androidx.compose.material.icons.filled.Radar
import androidx.compose.material.icons.filled.Security
import androidx.compose.material.icons.filled.Terminal
import androidx.compose.material.icons.filled.VerifiedUser
import androidx.compose.material.icons.filled.Wifi
import androidx.compose.ui.graphics.vector.ImageVector

/** Maps a category id to an icon for consistent visual identity across screens. */
fun categoryIcon(id: String): ImageVector = when (id) {
    "active-directory" -> Icons.Filled.Dns
    "ai" -> Icons.Filled.Psychology
    "api" -> Icons.Filled.Api
    "auth" -> Icons.Filled.Key
    "cicd" -> Icons.Filled.Build
    "cloud" -> Icons.Filled.Cloud
    "container" -> Icons.Filled.Hub
    "crypto" -> Icons.Filled.Lock
    "exploit-dev" -> Icons.Filled.Memory
    "forensics" -> Icons.Filled.Fingerprint
    "fuzzing" -> Icons.Filled.BugReport
    "infrastructure" -> Icons.Filled.Terminal
    "iot" -> Icons.Filled.DeveloperBoard
    "mobile" -> Icons.Filled.PhoneAndroid
    "network" -> Icons.Filled.Lan
    "post-exploitation" -> Icons.Filled.CompareArrows
    "privesc" -> Icons.Filled.VerifiedUser
    "recon" -> Icons.Filled.Radar
    "social-engineering" -> Icons.Filled.Language
    "supply-chain" -> Icons.Filled.Code
    "utility" -> Icons.Filled.Build
    "web" -> Icons.Filled.Language
    "wireless" -> Icons.Filled.Wifi
    else -> Icons.Filled.Security
}
