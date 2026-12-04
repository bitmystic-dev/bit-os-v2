pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}

dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.PREFER_SETTINGS)
    repositories {
        google()
        mavenCentral()
    }
}

rootProject.name = "BitOS"
include(":app")
include(":capacitor-android")
project(":capacitor-android").projectDir = file("../node_modules/@capacitor/android/capacitor")
include(":capacitor-app")
project(":capacitor-app").projectDir = file("../node_modules/@capacitor/app/android")
include(":capacitor-browser")
project(":capacitor-browser").projectDir = file("../node_modules/@capacitor/browser/android")
include(":capacitor-keyboard")
project(":capacitor-keyboard").projectDir = file("../node_modules/@capacitor/keyboard/android")
include(":capacitor-preferences")
project(":capacitor-preferences").projectDir = file("../node_modules/@capacitor/preferences/android")
include(":capacitor-splash-screen")
project(":capacitor-splash-screen").projectDir = file("../node_modules/@capacitor/splash-screen/android")
include(":capacitor-status-bar")
project(":capacitor-status-bar").projectDir = file("../node_modules/@capacitor/status-bar/android")
