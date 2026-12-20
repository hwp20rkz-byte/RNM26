package com.snailsploit.claudered.ui

import androidx.lifecycle.ViewModelProvider.AndroidViewModelFactory.Companion.APPLICATION_KEY
import androidx.lifecycle.viewmodel.CreationExtras
import com.snailsploit.claudered.AppContainer
import com.snailsploit.claudered.ClaudeRedApp

/** Pulls the manual DI container out of CreationExtras for ViewModel factories. */
fun CreationExtras.appContainer(): AppContainer =
    (this[APPLICATION_KEY] as ClaudeRedApp).container
