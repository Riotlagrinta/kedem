/**
 * Kédem Android — Settings Gradle
 * Auteur: RIOT-Coder
 * Date: 2026-11-24
 */

pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}

dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}

rootProject.name = "kedem-android"
include(":app")