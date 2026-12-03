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
        mavenCentral()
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
