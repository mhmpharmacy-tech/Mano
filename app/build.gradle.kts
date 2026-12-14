plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.compose)
    alias(libs.plugins.kotlin.serialization)
    alias(libs.plugins.google.services)
}


 // Only the already-public visual registry and its public package assets are shared
 // with regular Android builds. Never add the private catalog-review tree to main.
val publishedPackageAssets = tasks.register<org.gradle.api.tasks.Sync>("preparePublishedPackageAssets") {
    into(layout.buildDirectory.dir("generated/manoPublishedPackageAssets"))
    from(rootProject.file("src/data/catalog-review/published-product-photos.json")) {
        into("published-package-visuals")
        rename { "registry.json" }
    }
    from(rootProject.file("public/assets/images/published-products")) {
        include("*.png", "*.webp", "*.jpg")
        into("published-package-visuals/published-products")
    }
    from(rootProject.file("public/assets/images/products")) {
        // VivaKids remains excluded: its exact hash is still review-only in the standard APK gate.
        include("sideral-gocce.webp", "irofix-syrup-150.webp")
        into("published-package-visuals/products")
    }
}
tasks.matching { it.name.startsWith("merge") && it.name.endsWith("Assets") }.configureEach {
    dependsOn(publishedPackageAssets)
}

android {
    namespace = "com.example"
    compileSdk = 36

    defaultConfig {
        applicationId = "com.aistudio.manokids.rnkvpx"
        minSdk = 26
        targetSdk = 36
        versionCode = 18
        versionName = "18.0"
        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
        buildConfigField("String", "CARE_REVIEW_ORIGIN", "\"\"")
        buildConfigField("boolean", "CARE_REVIEW_BUILD", "false")
    }

    buildTypes {
        create("internalReview") {
            initWith(getByName("debug"))
            applicationIdSuffix = ".review"
            versionNameSuffix = "-review"
            matchingFallbacks += listOf("debug")
            val origin = providers.gradleProperty("manoCareOrigin").orNull.orEmpty()
            val pattern = Regex("https://(?:care-review[.]invalid|[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?[.]manokid[.](?:ir|com))(?::[0-9]{1,5})?")
            require(origin.isEmpty() || (pattern.matches(origin) &&
                (origin.substringAfterLast(':').toIntOrNull()?.let { it in 1..65535 } ?: true))) {
                "Private care origin must be an approved HTTPS subdomain or synthetic review host"
            }
            buildConfigField("String", "CARE_REVIEW_ORIGIN", "\"$origin\"")
            buildConfigField("boolean", "CARE_REVIEW_BUILD", "true")
        }
        release {
            isMinifyEnabled = false
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }

    sourceSets.getByName("main").assets.srcDir(layout.buildDirectory.dir("generated/manoPublishedPackageAssets").get().asFile)
    sourceSets.getByName("main").assets.srcDir(rootProject.file("src/data/feature-glyphs"))
    sourceSets.getByName("main").assets.srcDir(rootProject.file("src/data/clinical-rules"))
    sourceSets.getByName("internalReview").assets.srcDir(rootProject.file("src/data/catalog-review"))
    // Archived sources are isolated from regular builds, not registered as product photos.
    sourceSets.getByName("internalReview").assets.srcDir(rootProject.file("docs/review/packshots"))

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    buildFeatures {
        compose = true
        buildConfig = true
    }

    testOptions {
        unitTests {
            isIncludeAndroidResources = true
            // Robolectric decodes the expanded catalog's drawable resources in the test JVM.
            // Bound memory and isolate test classes without excluding any safety tests.
            all {
                it.maxHeapSize = "2048m"
                it.maxParallelForks = 1
                it.forkEvery = 1
            }
        }
    }
}

dependencies {
    implementation(libs.androidx.core.ktx)
    implementation(libs.androidx.activity.compose)
    implementation(libs.androidx.lifecycle.runtime.compose)
    implementation(libs.androidx.lifecycle.viewmodel.compose)
    implementation(platform(libs.androidx.compose.bom))
    implementation(libs.androidx.compose.ui)
    implementation(libs.androidx.compose.ui.graphics)
    implementation(libs.androidx.compose.ui.tooling.preview)
    implementation(libs.androidx.compose.material3)
    implementation(libs.androidx.compose.material.icons.extended)
    implementation(libs.androidx.navigation.compose)
    implementation(libs.kotlinx.serialization.json)

    implementation(platform(libs.firebase.bom))
    implementation(libs.firebase.ai)
    implementation(libs.firebase.firestore)
    implementation(libs.firebase.auth)
    implementation(libs.firebase.functions)
    implementation(libs.firebase.appcheck.debug)
    implementation(libs.firebase.appcheck.recaptcha)

    implementation(libs.androidx.credentials)
    implementation(libs.androidx.credentials.play.services.auth)
    implementation(libs.googleid)

    implementation(libs.androidx.datastore.preferences)
    implementation(libs.androidx.work.runtime.ktx)
    implementation(libs.zxing.core)

    testImplementation(libs.junit)
    testImplementation(libs.robolectric)
    testImplementation(platform(libs.androidx.compose.bom))
    testImplementation(libs.androidx.compose.ui.test.junit4)
    debugImplementation(libs.androidx.compose.ui.test.manifest)
}
