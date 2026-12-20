package com.snailsploit.claudered.ui.screens.engagements

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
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
fun EngagementEditScreen(
    onDone: () -> Unit,
    viewModel: EngagementEditViewModel = viewModel(factory = EngagementEditViewModel.Factory),
) {
    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Engagement") },
                navigationIcon = {
                    IconButton(onClick = onDone) { Icon(Icons.Filled.ArrowBack, "Back") }
                },
                actions = {
                    IconButton(onClick = { viewModel.save(onDone) }, enabled = viewModel.canSave) {
                        Icon(
                            Icons.Filled.Check,
                            "Save",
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
        Column(
            Modifier
                .fillMaxSize()
                .padding(padding)
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 16.dp, vertical = 8.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            OutlinedTextField(
                value = viewModel.name,
                onValueChange = { viewModel.name = it },
                label = { Text("Engagement name *") },
                singleLine = true,
                isError = viewModel.name.isBlank(),
                modifier = Modifier.fillMaxWidth(),
            )
            OutlinedTextField(
                value = viewModel.client,
                onValueChange = { viewModel.client = it },
                label = { Text("Client / org") },
                singleLine = true,
                modifier = Modifier.fillMaxWidth(),
            )
            Dropdown(
                label = "Status",
                options = viewModel.statusOptions,
                selectedIndex = viewModel.statusIndex,
                onSelected = { viewModel.statusIndex = it },
                modifier = Modifier.fillMaxWidth(),
            )
            Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                OutlinedTextField(
                    value = viewModel.startDate,
                    onValueChange = { viewModel.startDate = it },
                    label = { Text("Start (yyyy-mm-dd)") },
                    singleLine = true,
                    modifier = Modifier.weight(1f),
                )
                OutlinedTextField(
                    value = viewModel.endDate,
                    onValueChange = { viewModel.endDate = it },
                    label = { Text("End") },
                    singleLine = true,
                    modifier = Modifier.weight(1f),
                )
            }

            Text(
                "Authorization is required before a report can be generated.",
                style = MaterialTheme.typography.labelMedium,
                color = MaterialTheme.colorScheme.primary,
                modifier = Modifier.padding(top = 4.dp),
            )
            OutlinedTextField(
                value = viewModel.authorization,
                onValueChange = { viewModel.authorization = it },
                label = { Text("Authorization basis *") },
                placeholder = { Text("Who authorized this, contract / RoE ref, approved window") },
                textStyle = MaterialTheme.typography.bodyMedium.copy(fontFamily = FontFamily.Monospace),
                minLines = 3,
                modifier = Modifier.fillMaxWidth(),
            )
            OutlinedTextField(
                value = viewModel.scope,
                onValueChange = { viewModel.scope = it },
                label = { Text("In scope") },
                placeholder = { Text("Targets, networks, apps, SSIDs in scope") },
                minLines = 3,
                modifier = Modifier.fillMaxWidth(),
            )
            OutlinedTextField(
                value = viewModel.outOfScope,
                onValueChange = { viewModel.outOfScope = it },
                label = { Text("Out of scope") },
                minLines = 2,
                modifier = Modifier.fillMaxWidth(),
            )
            OutlinedTextField(
                value = viewModel.rulesOfEngagement,
                onValueChange = { viewModel.rulesOfEngagement = it },
                label = { Text("Rules of engagement") },
                minLines = 2,
                modifier = Modifier.fillMaxWidth().padding(bottom = 24.dp),
            )
        }
    }
}
