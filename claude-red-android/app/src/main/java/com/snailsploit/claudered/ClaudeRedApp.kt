package com.snailsploit.claudered

import android.app.Application
import android.content.Context
import com.snailsploit.claudered.data.EngagementRepository
import com.snailsploit.claudered.data.SkillRepository
import com.snailsploit.claudered.data.UserRepository

/** Lightweight manual DI container — no framework needed for an app this size. */
class AppContainer(context: Context) {
    val skillRepository = SkillRepository(context.applicationContext)
    val userRepository = UserRepository(context.applicationContext)
    val engagementRepository = EngagementRepository(context.applicationContext)
}

class ClaudeRedApp : Application() {
    lateinit var container: AppContainer
        private set

    override fun onCreate() {
        super.onCreate()
        container = AppContainer(this)
    }
}
