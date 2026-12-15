pluginManagement {
    resolutionStrategy {
        eachPlugin {
            if (requested.id.id == "org.jetbrains.kotlin.jvm" && requested.version == "2.2.10") {
                useModule("org.jetbrains.kotlin:kotlin-gradle-plugin:2.2.10")
            }
        }
    }
    repositories {
        // Apache lists Google's official Central mirror: https://maven.apache.org/repository/
        // Limit it to this pinned compiler's dependency graph; retain authenticated HTTPS.
        maven {
            name = "PinnedContractCompilerMirror"
            url = uri("https://maven-central.storage-download.googleapis.com/maven2/")
            content {
                includeVersionByRegex("org[.]jetbrains[.]kotlin", ".*", "2[.]2[.]10")
                includeVersion("org.jetbrains.kotlin", "kotlin-reflect", "1.6.10")
                includeVersionByRegex("org[.]jetbrains[.]kotlinx", "kotlinx-coroutines-.*", "1[.]8[.]0")
                includeVersion("org.jetbrains.intellij.deps", "trove4j", "1.0.20200330")
                includeVersion("org.jetbrains", "annotations", "13.0")
                includeVersion("org.jetbrains", "annotations", "23.0.0")
                includeVersion("com.google.code.gson", "gson", "2.11.0")
                includeVersion("com.google.code.gson", "gson-parent", "2.11.0")
                // Pinned Gson annotation dependency observed failing with Maven HTTP 429.
                includeVersion("com.google.errorprone", "error_prone_annotations", "2.27.0")
                includeVersion("com.google.errorprone", "error_prone_parent", "2.27.0")
            }
        }
        mavenCentral()
        gradlePluginPortal()
    }
}
dependencyResolutionManagement {
    repositories {
        maven {
            name = "PinnedContractRuntimeMirror"
            url = uri("https://maven-central.storage-download.googleapis.com/maven2/")
            content {
                includeVersionByRegex("org[.]jetbrains[.]kotlin", ".*", "2[.]2[.]10")
                // Kotlin build-tools classpath also resolves through project repositories.
                includeVersion("org.jetbrains.kotlin", "kotlin-reflect", "1.6.10")
                includeVersionByRegex("org[.]jetbrains[.]kotlinx", "kotlinx-coroutines-.*", "1[.]8[.]0")
                includeVersionByRegex("org[.]jetbrains[.]kotlinx", "kotlinx-coroutines-.*", "1[.]10[.]2")
                includeVersionByRegex("org[.]jetbrains[.]kotlinx", "kotlinx-serialization-.*", "1[.]9[.]0")
                includeVersion("org.jetbrains", "annotations", "13.0")
                includeVersion("org.jetbrains", "annotations", "23.0.0")
                includeVersion("junit", "junit", "4.13.2")
                includeVersion("org.hamcrest", "hamcrest-core", "1.3")
                // Parent POM is part of the same pinned JUnit dependency; Central returned HTTP 429.
                includeVersion("org.hamcrest", "hamcrest-parent", "1.3")
            }
        }
        mavenCentral()
    }
}
rootProject.name = "mano-independent-adapter-test"
