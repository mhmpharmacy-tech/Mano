pluginManagement {
    // Use the canonical Gradle plugin marker for the pinned Kotlin version.
    // The previous direct useModule override repeatedly failed before compilation.
    repositories {
        google {
            content {
                includeGroupByRegex("com\\.android.*")
                includeGroupByRegex("com\\.google.*")
                includeGroupByRegex("androidx.*")
            }
        }
        // Resolve Kotlin plugin markers and implementation through the official portal.
        gradlePluginPortal {
            content {
                includeGroupByRegex("org\\.jetbrains\\.kotlin.*")
            }
        }
        mavenCentral()
        // Exact-version fallback for the marker AND implementation; no other
        // coordinates are allowed through these existing HTTPS mirrors.
        listOf(
            "https://maven-central.storage-download.googleapis.com/maven2/",
            "https://storage-download.googleapis.com/maven-central/maven2/"
        ).forEachIndexed { index, endpoint ->
            maven {
                name = "PinnedComposeMarkerMirror" + index
                url = uri(endpoint)
                content {
                    includeVersion("org.jetbrains.kotlin.plugin.compose", "org.jetbrains.kotlin.plugin.compose.gradle.plugin", "2.2.10")
                    includeVersion("org.jetbrains.kotlin", "compose-compiler-gradle-plugin", "2.2.10")
                }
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
