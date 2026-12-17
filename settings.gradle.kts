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
        // Exact-version fallback for the marker AND implementation; no other
        // coordinates are allowed through these existing HTTPS mirrors.
        listOf(
            "https://maven-central.storage-download.googleapis.com/maven2/",
            "https://storage-download.googleapis.com/maven-central/maven2/"
        ).forEachIndexed { index, endpoint ->
            maven {
                name = "PinnedKotlinMarkerMirror" + index
                url = uri(endpoint)
                content {
                    includeVersion("org.jetbrains.kotlin.plugin.compose", "org.jetbrains.kotlin.plugin.compose.gradle.plugin", "2.2.10")
                    includeVersion("org.jetbrains.kotlin", "compose-compiler-gradle-plugin", "2.2.10")
                    includeVersion("org.jetbrains.kotlin.plugin.serialization", "org.jetbrains.kotlin.plugin.serialization.gradle.plugin", "2.2.10")
                    includeVersion("org.jetbrains.kotlin", "kotlin-serialization", "2.2.10")
                    includeVersion("org.jetbrains.kotlin", "kotlin-gradle-plugins-bom", "2.2.10")
                    includeVersion("org.apache.httpcomponents", "httpmime", "4.5.6")
                    includeVersion("com.google.protobuf", "protobuf-java", "3.25.5")
                    includeVersion("com.google.protobuf", "protobuf-java-util", "3.25.5")
                    includeVersion("com.google.code.gson", "gson", "2.11.0")
                    includeVersion("com.google.crypto.tink", "tink", "1.7.0")
                    // Exact parent POMs identified in the Android CI HTTP 429 logs.
                    includeVersion("com.google.protobuf", "protobuf-parent", "3.25.5")
                    // The parent imports this BOM; Central returned HTTP 429 in Android CI.
                    includeVersion("com.google.protobuf", "protobuf-bom", "3.25.5")
                    includeVersion("com.google.code.gson", "gson-parent", "2.11.0")
                    includeVersion("org.sonatype.oss", "oss-parent", "7")
                }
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
