package com.snailsploit.claudered.ui.screens.engagements

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowBack
import androidx.compose.material.icons.filled.Check
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.unit.dp
import androidx.lifecycle.viewmodel.compose.viewModel
import com.snailsploit.claudered.ui.components.Dropdown

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun FindingEditScreen(
    onDone: () -> Unit,
    viewModel: FindingEditViewModel = viewModel(factory = FindingEditViewModel.Factory),
) {
    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Finding") },
                navigationIcon = {
                    IconButton(onClick = onDone) { Icon(Icons.Filled.ArrowBack, "Back") }
                },
                actions = {
                    IconButton(onClick = { viewModel.save(onDone) }, enabled = viewModel.canSave) {
                        Icon(
                            Icons.Filled.Check, "Save",
                            tint = if (viewModel.canSave) MaterialTheme.colorScheme.primary
                            else MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(
                    containerColor = MaterialTheme.colorScheme.background,
                ),
            )
        },
        containerColor = MaterialTheme.colorScheme.background,
    ) { padding ->
        val mono = MaterialTheme.typography.bodyMedium.copy(fontFamily = FontFamily.Monospace)
        Column(
            Modifier.fillMaxSize().padding(padding).verticalScroll(rememberScrollState())
                .padding(horizontal = 16.dp, vertical = 8.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            OutlinedTextField(
                value = viewModel.title,
                onValueChange = { viewModel.title = it },
                label = { Text("Title *") },
                isError = viewModel.title.isBlank(),
                modifier = Modifier.fillMaxWidth(),
            )
            Dropdown("Severity", viewModel.severityOptions, viewModel.severityIndex,
                { viewModel.severityIndex = it }, Modifier.fillMaxWidth())
            Dropdown("Status", viewModel.statusOptions, viewModel.statusIndex,
                { viewModel.statusIndex = it }, Modifier.fillMaxWidth())
            OutlinedTextField(
                value = viewModel.affectedAsset,
                onValueChange = { viewModel.affectedAsset = it },
                label = { Text("Affected asset") },
                singleLine = true,
                modifier = Modifier.fillMaxWidth(),
            )
            OutlinedTextField(
                value = viewModel.cvss,
                onValueChange = { viewModel.cvss = it },
                label = { Text("CVSS (score or vector)") },
                singleLine = true,
                textStyle = mono,
                modifier = Modifier.fillMaxWidth(),
            )
            OutlinedTextField(
                value = viewModel.description,
                onValueChange = { viewModel.description = it },
                label = { Text("Description") },
                minLines = 3,
                modifier = Modifier.fillMaxWidth(),
            )
            OutlinedTextField(
                value = viewModel.impact,
                onValueChange = { viewModel.impact = it },
                label = { Text("Impact") },
                minLines = 2,
                modifier = Modifier.fillMaxWidth(),
            )
            OutlinedTextField(
                value = viewModel.evidence,
                onValueChange = { viewModel.evidence = it },
                label = { Text("Evidence / reproduction") },
                textStyle = mono,
                minLines = 3,
                modifier = Modifier.fillMaxWidth(),
            )
            OutlinedTextField(
                value = viewModel.remediation,
                onValueChange = { viewModel.remediation = it },
                label = { Text("Remediation") },
                minLines = 2,
                modifier = Modifier.fillMaxWidth(),
            )
            OutlinedTextField(
                value = viewModel.references,
                onValueChange = { viewModel.references = it },
                label = { Text("References (one per line)") },
                textStyle = mono,
                minLines = 2,
                modifier = Modifier.fillMaxWidth(),
            )
            OutlinedTextField(
                value = viewModel.linkedSkillId,
                onValueChange = { viewModel.linkedSkillId = it },
                label = { Text("Linked skill id (optional)") },
                placeholder = { Text("e.g. web/offensive-sqli") },
                singleLine = true,
                textStyle = mono,
                modifier = Modifier.fillMaxWidth().padding(bottom = 24.dp),
            )
        }
    }
}
