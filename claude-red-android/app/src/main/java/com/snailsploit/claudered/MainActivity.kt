package com.snailsploit.claudered

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.produceState
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Modifier
import androidx.navigation.compose.rememberNavController
import com.snailsploit.claudered.data.UserRepository
import com.snailsploit.claudered.ui.navigation.ClaudeRedNavGraph
import com.snailsploit.claudered.ui.screens.disclaimer.DisclaimerScreen
import com.snailsploit.claudered.ui.theme.ClaudeRedTheme
import kotlinx.coroutines.launch

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge()
        super.onCreate(savedInstanceState)
        val userRepository = (application as ClaudeRedApp).container.userRepository
        setContent {
            ClaudeRedTheme {
                Surface(
                    modifier = Modifier.fillMaxSize(),
                    color = MaterialTheme.colorScheme.background,
                ) {
                    ClaudeRedRoot(userRepository)
                }
            }
        }
    }
}

@Composable
private fun ClaudeRedRoot(userRepository: UserRepository) {
    val accepted by produceState<Boolean?>(initialValue = null, userRepository) {
        userRepository.disclaimerAccepted.collect { value = it }
    }
    val scope = rememberCoroutineScope()

    when (accepted) {
        null -> Unit // brief load; splash color already shown
        false -> DisclaimerScreen(onAccept = { scope.launch { userRepository.acceptDisclaimer() } })
        true -> {
            val navController = rememberNavController()
            ClaudeRedNavGraph(navController)
        }
    }
}
