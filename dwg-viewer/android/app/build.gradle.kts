plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "app.dwginspector"
    compileSdk = 35

    defaultConfig {
        applicationId = "app.dwginspector"
        minSdk = 26
        targetSdk = 35
        versionCode = 1
        versionName = "1.0.0"
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            // Подпись релиза настраивается отдельно (keystore не хранится в репозитории)
            signingConfig = signingConfigs.getByName("debug")
        }
    }

    buildFeatures { buildConfig = true }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }

    // Веб-часть приложения (просмотрщик, анализатор, экспорт) — общая с браузерной версией
    sourceSets["main"].assets.srcDirs("../../web")

    androidResources {
        // wasm и шрифты не сжимать: читаются потоком через WebViewAssetLoader
        noCompress += listOf("wasm", "ttf", "woff2")
        ignoreAssetsPattern = "!_*:!.*"
    }
}

dependencies {
    implementation("androidx.activity:activity-ktx:1.10.1")
    implementation("androidx.core:core-ktx:1.16.0")
    implementation("androidx.webkit:webkit:1.14.0")
}
