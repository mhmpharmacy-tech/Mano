pluginManagement {
    // Resolve the pinned Compose implementation directly when its marker artifact
    // is unavailable. No compiler version change or additional repository.
    resolutionStrategy {
        eachPlugin {
            if (requested.id.id == "org.jetbrains.kotlin.plugin.compose") {
                useModule("org.jetbrains.kotlin:compose-compiler-gradle-plugin:${requireNotNull(requested.version)}")
            }
        }
    }
    repositories {
        google {
            content {
                includeGroupByRegex("com\\.android.*")
                includeGroupByRegex("com\\.google.*")
                includeGroupByRegex("androidx.*")
            }
        }
        // Fallback for the exact pinned Compose plugin when Maven Central is unavailable.
        // Do not change Kotlin versions or expose other dependency coordinates to this mirror.
        mavenCentral()
        maven {
            name = "PinnedComposeCentralMirror"
            url = uri("https://maven-central.storage-download.googleapis.com/maven2/")
            content {
                includeVersion("org.jetbrains.kotlin", "compose-compiler-gradle-plugin", "2.2.10")
            }
        }
        // Alternative Google-hosted Central endpoint already used below for
        // Robolectric. Restrict this fallback to the identical pinned module.
        maven {
            name = "PinnedComposeStorageCentralMirror"
            url = uri("https://storage-download.googleapis.com/maven-central/maven2/")
            content {
                includeVersion("org.jetbrains.kotlin", "compose-compiler-gradle-plugin", "2.2.10")
            }
        }
        gradlePluginPortal()
    }
}

dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        // Use Google's Maven Central mirror for the large, pinned Robolectric test runtime.
        maven {
            name = "RobolectricCentralMirror"
            url = uri("https://storage-download.googleapis.com/maven-central/maven2/")
            content {
                includeVersion("org.robolectric", "nativeruntime-dist-compat", "1.0.16")
            }
        }
        mavenCentral()
    }
}

rootProject.name = "ManoKids"
include(":app")
