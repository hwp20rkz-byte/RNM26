package com.snailsploit.claudered.ui.screens.engagements

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AddCircleOutline
import androidx.compose.material.icons.filled.ArrowBack
import androidx.compose.material.icons.filled.DeleteOutline
import androidx.compose.material.icons.filled.Description
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import com.snailsploit.claudered.data.model.AssetStatus
import com.snailsploit.claudered.data.model.AssetType
import com.snailsploit.claudered.data.model.EngagementStatus
import com.snailsploit.claudered.data.model.FindingStatus
import com.snailsploit.claudered.data.model.Severity
import com.snailsploit.claudered.ui.components.SectionHeader
import com.snailsploit.claudered.ui.components.SeverityChip

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun EngagementDetailScreen(
    onBack: () -> Unit,
    onEditEngagement: (Long) -> Unit,
    onAddAsset: (Long) -> Unit,
    onEditAsset: (Long, Long) -> Unit,
    onAddFinding: (Long) -> Unit,
    onEditFinding: (Long, Long) -> Unit,
    onReport: (Long) -> Unit,
    viewModel: EngagementDetailViewModel = viewModel(factory = EngagementDetailViewModel.Factory),
) {
    val engagement by viewModel.engagement.collectAsStateWithLifecycle()
    val assets by viewModel.assets.collectAsStateWithLifecycle()
    val findings by viewModel.findings.collectAsStateWithLifecycle()
    var confirmDelete by remember { mutableStateOf(false) }
    val id = viewModel.engagementId

    val sortedFindings = remember(findings) {
        findings.sortedWith(
            compareByDescending<com.snailsploit.claudered.data.local.FindingEntity> {
                Severity.parse(it.severity).rank
            }.thenBy { it.title.lowercase() }
        )
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text(engagement?.name ?: "Engagement", maxLines = 1) },
                navigationIcon = {
                    IconButton(onClick = onBack) { Icon(Icons.Filled.ArrowBack, "Back") }
                },
                actions = {
                    IconButton(onClick = { onEditEngagement(id) }) { Icon(Icons.Filled.Edit, "Edit") }
                    IconButton(onClick = { confirmDelete = true }) {
                        Icon(Icons.Filled.DeleteOutline, "Delete")
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(
                    containerColor = MaterialTheme.colorScheme.background,
                ),
            )
        },
        containerColor = MaterialTheme.colorScheme.background,
    ) { padding ->
        val e = engagement ?: return@Scaffold
        LazyColumn(
            modifier = Modifier.fillMaxSize().padding(padding),
            contentPadding = PaddingValues(start = 12.dp, end = 12.dp, top = 8.dp, bottom = 32.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            item {
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    if (e.client.isNotBlank()) {
                        Text(
                            e.client,
                            style = MaterialTheme.typography.bodyMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                    Text(
                        EngagementStatus.parse(e.status).label.uppercase(),
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.primary,
                        fontFamily = FontFamily.Monospace,
                    )
                }
            }

            // Authorization banner
            item {
                val authorized = e.authorization.isNotBlank()
                Surface(
                    shape = RoundedCornerShape(12.dp),
                    color = if (authorized) MaterialTheme.colorScheme.surfaceContainer
                    else MaterialTheme.colorScheme.errorContainer,
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Column(Modifier.padding(14.dp)) {
                        Text(
                            if (authorized) "Authorization on file" else "No authorization recorded",
                            style = MaterialTheme.typography.titleSmall,
                            fontWeight = FontWeight.SemiBold,
                            color = if (authorized) MaterialTheme.colorScheme.onSurface
                            else MaterialTheme.colorScheme.onErrorContainer,
                        )
                        Text(
                            if (authorized) e.authorization
                            else "Add the written authorization basis before testing or reporting.",
                            style = MaterialTheme.typography.bodySmall,
                            color = if (authorized) MaterialTheme.colorScheme.onSurfaceVariant
                            else MaterialTheme.colorScheme.onErrorContainer,
                            modifier = Modifier.padding(top = 4.dp),
                        )
                    }
                }
            }

            if (e.scope.isNotBlank() || e.outOfScope.isNotBlank()) {
                item {
                    Surface(
                        shape = RoundedCornerShape(12.dp),
                        color = MaterialTheme.colorScheme.surfaceContainer,
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        Column(Modifier.padding(14.dp)) {
                            Text("Scope", style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.SemiBold)
                            if (e.scope.isNotBlank()) Text(
                                e.scope,
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                                modifier = Modifier.padding(top = 4.dp),
                            )
                            if (e.outOfScope.isNotBlank()) Text(
                                "Out of scope: ${e.outOfScope}",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.8f),
                                modifier = Modifier.padding(top = 6.dp),
                            )
                        }
                    }
                }
            }

            item { HeaderWithAdd("Assets", assets.size) { onAddAsset(id) } }
            items(assets, key = { "a_${it.id}" }) { a ->
                RowCard(
                    title = a.identifier.ifBlank { a.label.ifBlank { "(asset)" } },
                    subtitle = "${AssetType.parse(a.type).label} · " +
                        (if (a.inScope) "in scope" else "out of scope") +
                        " · ${AssetStatus.parse(a.status).label}",
                    onClick = { onEditAsset(id, a.id) },
                    onDelete = { viewModel.deleteAsset(a.id) },
                )
            }

            item { HeaderWithAdd("Findings", findings.size) { onAddFinding(id) } }
            items(sortedFindings, key = { "f_${it.id}" }) { f ->
                Surface(
                    onClick = { onEditFinding(id, f.id) },
                    shape = RoundedCornerShape(12.dp),
                    color = MaterialTheme.colorScheme.surfaceContainer,
                    border = androidx.compose.foundation.BorderStroke(
                        1.dp, MaterialTheme.colorScheme.outlineVariant
                    ),
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Row(Modifier.padding(start = 14.dp, top = 12.dp, bottom = 12.dp, end = 4.dp),
                        verticalAlignment = Alignment.CenterVertically) {
                        Column(Modifier.weight(1f)) {
                            SeverityChip(Severity.parse(f.severity))
                            Text(
                                f.title.ifBlank { "(finding)" },
                                style = MaterialTheme.typography.titleSmall,
                                fontWeight = FontWeight.SemiBold,
                                color = MaterialTheme.colorScheme.onSurface,
                                modifier = Modifier.padding(top = 6.dp),
                            )
                            Text(
                                FindingStatus.parse(f.status).label +
                                    (if (f.affectedAsset.isNotBlank()) " · ${f.affectedAsset}" else ""),
                                style = MaterialTheme.typography.labelSmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        }
                        IconButton(onClick = { viewModel.deleteFinding(f.id) }) {
                            Icon(Icons.Filled.DeleteOutline, "Delete",
                                tint = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                    }
                }
            }

            item {
                Spacer(Modifier.height(12.dp))
                FilledTonalButton(
                    onClick = { onReport(id) },
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Icon(Icons.Filled.Description, null, modifier = Modifier.height(18.dp))
                    Text("  Generate report")
                }
            }
        }
    }

    if (confirmDelete) {
        AlertDialog(
            onDismissRequest = { confirmDelete = false },
            title = { Text("Delete engagement?") },
            text = { Text("This permanently removes the engagement and all its assets and findings.") },
            confirmButton = {
                TextButton(onClick = {
                    confirmDelete = false
                    viewModel.deleteEngagement(onBack)
                }) { Text("Delete") }
            },
            dismissButton = { TextButton(onClick = { confirmDelete = false }) { Text("Cancel") } },
        )
    }
}

@Composable
private fun HeaderWithAdd(title: String, count: Int, onAdd: () -> Unit) {
    Row(
        Modifier.fillMaxWidth().padding(top = 8.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically,
    ) {
        SectionHeader(title, trailing = "$count", modifier = Modifier.weight(1f))
        OutlinedButton(onClick = onAdd) {
            Icon(Icons.Filled.AddCircleOutline, null, modifier = Modifier.height(18.dp))
            Text("  Add")
        }
    }
}

@Composable
private fun RowCard(
    title: String,
    subtitle: String,
    onClick: () -> Unit,
    onDelete: () -> Unit,
) {
    Surface(
        onClick = onClick,
        shape = RoundedCornerShape(12.dp),
        color = MaterialTheme.colorScheme.surfaceContainer,
        border = androidx.compose.foundation.BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
        modifier = Modifier.fillMaxWidth(),
    ) {
        Row(
            Modifier.padding(start = 14.dp, top = 10.dp, bottom = 10.dp, end = 4.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Column(Modifier.weight(1f)) {
                Text(
                    title,
                    style = MaterialTheme.typography.titleSmall,
                    color = MaterialTheme.colorScheme.onSurface,
                    fontFamily = FontFamily.Monospace,
                )
                Text(
                    subtitle,
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
            IconButton(onClick = onDelete) {
                Icon(Icons.Filled.DeleteOutline, "Delete",
                    tint = MaterialTheme.colorScheme.onSurfaceVariant)
            }
        }
    }
}
