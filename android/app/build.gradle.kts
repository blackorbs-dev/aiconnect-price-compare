import org.jetbrains.kotlin.gradle.dsl.JvmTarget

plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.compose)
}

kotlin {
    compilerOptions {
        jvmTarget = JvmTarget.JVM_17
    }
}

// The live demo's address, from gradle.properties or -PdemoUrl=...
val demoUrl = providers.gradleProperty("demoUrl").get()

android {
    namespace = "dev.blackorbs.pricecompare.shell"
    compileSdk {
        version = release(37)
    }

    defaultConfig {
        applicationId = "dev.blackorbs.pricecompare.shell"
        minSdk = 26
        targetSdk = 36
        versionCode = 1
        versionName = "0.1.0"
        buildConfigField("String", "DEMO_URL", "\"$demoUrl\"")
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            // A test harness, never published: the release build is signed with the debug key, whose certificate
            // fingerprint the site's assetlinks.json lists for the Trusted Web Activity.
            signingConfig = signingConfigs.getByName("debug")
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    buildFeatures {
        compose = true
        buildConfig = true
    }
}

dependencies {
    implementation(libs.androidx.core.ktx)
    implementation(libs.androidx.activity.compose)
    implementation(platform(libs.androidx.compose.bom))
    implementation(libs.androidx.compose.ui)
    implementation(libs.androidx.compose.material3)
    implementation(libs.androidx.browser)
}
