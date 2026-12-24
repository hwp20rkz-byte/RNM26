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
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.lifecycle.viewmodel.compose.viewModel
import com.snailsploit.claudered.ui.components.Dropdown

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AssetEditScreen(
    onDone: () -> Unit,
    viewModel: AssetEditViewModel = viewModel(factory = AssetEditViewModel.Factory),
) {
    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Asset") },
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
        Column(
            Modifier.fillMaxSize().padding(padding).verticalScroll(rememberScrollState())
                .padding(horizontal = 16.dp, vertical = 8.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            OutlinedTextField(
                value = viewModel.identifier,
                onValueChange = { viewModel.identifier = it },
                label = { Text("Identifier * (IP / CIDR / host / URL / SSID)") },
                singleLine = true,
                isError = viewModel.identifier.isBlank(),
                modifier = Modifier.fillMaxWidth(),
            )
            OutlinedTextField(
                value = viewModel.label,
                onValueChange = { viewModel.label = it },
                label = { Text("Label") },
                singleLine = true,
                modifier = Modifier.fillMaxWidth(),
            )
            Dropdown("Type", viewModel.typeOptions, viewModel.typeIndex,
                { viewModel.typeIndex = it }, Modifier.fillMaxWidth())
            Dropdown("Status", viewModel.statusOptions, viewModel.statusIndex,
                { viewModel.statusIndex = it }, Modifier.fillMaxWidth())
            Row(
                Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text("In scope", style = MaterialTheme.typography.bodyLarge)
                Switch(checked = viewModel.inScope, onCheckedChange = { viewModel.inScope = it })
            }
            OutlinedTextField(
                value = viewModel.notes,
                onValueChange = { viewModel.notes = it },
                label = { Text("Notes") },
                minLines = 3,
                modifier = Modifier.fillMaxWidth().padding(bottom = 24.dp),
            )
        }
    }
}
