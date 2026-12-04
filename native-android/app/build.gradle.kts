plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("com.google.gms.google-services")
}

android {
    namespace = "app.bitos.mobile"
    compileSdk = 36

    defaultConfig {
        applicationId = "app.bitos.mobile"
        minSdk = 26
        targetSdk = 35
        versionCode = 1
        versionName = "1.0.0"
    }

    signingConfigs {
        val signingKeystore = System.getenv("BITOS_SIGNING_KEYSTORE")
        val signingStorePassword = System.getenv("BITOS_SIGNING_STORE_PASSWORD")
        val signingKeyAlias = System.getenv("BITOS_SIGNING_KEY_ALIAS")
        val signingKeyPassword = System.getenv("BITOS_SIGNING_KEY_PASSWORD")
        if (!signingKeystore.isNullOrBlank() && !signingStorePassword.isNullOrBlank() &&
            !signingKeyAlias.isNullOrBlank() && !signingKeyPassword.isNullOrBlank()) {
            create("bitosCi") {
                storeFile = file(signingKeystore)
                storePassword = signingStorePassword
                keyAlias = signingKeyAlias
                keyPassword = signingKeyPassword
            }
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
    buildTypes {
        getByName("debug") {
            signingConfigs.findByName("bitosCi")?.let { signingConfig = it }
        }
        getByName("release") {
            isMinifyEnabled = false
            signingConfigs.findByName("bitosCi")?.let { signingConfig = it }
        }
    }
    packaging { resources.excludes += "/META-INF/{AL2.0,LGPL2.1}" }
}

dependencies {
    implementation(project(":capacitor-android"))
    implementation(project(":capacitor-app"))
    implementation(project(":capacitor-browser"))
    implementation(project(":capacitor-keyboard"))
    implementation(project(":capacitor-preferences"))
    implementation(project(":capacitor-splash-screen"))
    implementation(project(":capacitor-status-bar"))
    implementation("androidx.appcompat:appcompat:1.7.1")
    implementation("androidx.core:core-ktx:1.16.0")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-play-services:1.10.2")

    implementation("androidx.credentials:credentials:1.3.0")
    implementation("androidx.credentials:credentials-play-services-auth:1.3.0")
    implementation("com.google.android.libraries.identity.googleid:googleid:1.1.1")

}
