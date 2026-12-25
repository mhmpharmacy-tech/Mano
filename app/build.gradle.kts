import java.security.MessageDigest

plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.compose)
    alias(libs.plugins.kotlin.serialization)
    alias(libs.plugins.google.services)
}


// Build an isolated public-only manifest. The APK privacy gate takes precedence
// even when a byte-identical image is listed in the Web publication registry.
val publicVisualRoot = rootProject.projectDir
val publicVisualRegistry = rootProject.file("src/data/catalog-review/published-product-photos.json")
val studioVisualManifest = rootProject.file("src/data/catalog-review/studio-packshots-manifest.json")
val privateReferenceRegistry = rootProject.file("src/data/catalog-review/family-reference-photos.json")
val excludedPhotoRegistry = rootProject.file("src/data/catalog-review/photo-exclusions.json")
val archivedReviewPackshots = rootProject.file("docs/review/packshots")
val retiredPublicPackshots = rootProject.file("docs/review/retired-public-assets")
val generatedPublicVisuals = layout.buildDirectory.dir("generated/manoPublishedPackageAssets")
val publishedPackageAssets = tasks.register("preparePublishedPackageAssets") {
    inputs.files(publicVisualRegistry, studioVisualManifest, privateReferenceRegistry, excludedPhotoRegistry)
    inputs.dir(archivedReviewPackshots)
    inputs.dir(retiredPublicPackshots)
    inputs.dir(rootProject.file("public/assets/images/published-products"))
    inputs.dir(rootProject.file("public/assets/images/studio-packshots"))
    inputs.files(listOf("sideral-gocce.webp", "irofix-syrup-150.webp").map {
        publicVisualRoot.resolve("public/assets/images/products/$it")
    })
    outputs.dir(generatedPublicVisuals)
    doLast {
        fun sha(file: java.io.File): String = MessageDigest.getInstance("SHA-256")
            .digest(file.readBytes()).joinToString("") { "%02x".format(it.toInt() and 255) }
        fun read(file: java.io.File) = groovy.json.JsonSlurper().parse(file) as Map<*, *>
        fun rows(registry: Map<*, *>, field: String) = (registry[field] as List<*>).map { it as Map<*, *> }
        val review = read(privateReferenceRegistry)
        require(review["status"] == "exact_product_reference_review_only")
        val blocked = rows(review, "entries").map { it["sha256"] as String }.toMutableSet()
        archivedReviewPackshots.listFiles().orEmpty().filter { it.isDirectory }.forEach { dir ->
            dir.listFiles().orEmpty().filter { it.isFile }.forEach { blocked.add(sha(it)) }
        }
        retiredPublicPackshots.walkTopDown().filter { it.isFile && it.extension == "webp" }
            .forEach { blocked.add(sha(it)) }
        require(blocked.isNotEmpty())
        val exclusions = read(excludedPhotoRegistry)
        require(exclusions["schemaVersion"] == 1)
        blocked.addAll(rows(exclusions, "blocked").map { it["sha256"] as String })
        val registry = read(publicVisualRegistry)
        require(registry["schemaVersion"] == 1 && registry["publicationScope"] == "package_visual_only")
        val studioManifest = read(studioVisualManifest)
        require(studioManifest["schemaVersion"] == 1)
        val studioBySha = studioManifest["bySourceSha256"] as Map<*, *>
        val aliases = mapOf(
            "variant:var_iron_sideral" to "/assets/images/products/sideral-gocce.webp",
            "variant:var_iron_irofix_syrup" to "/assets/images/products/irofix-syrup-150.webp"
        )
        val out = generatedPublicVisuals.get().asFile
        check(!out.exists() || out.deleteRecursively())
        val dest = out.resolve("published-package-visuals")
        check(dest.mkdirs())
        val selected = rows(registry, "entries").mapNotNull { row ->
            val key = row["productKey"] as String
            val path = row["path"] as String
            val hash = row["sha256"] as String
            require(Regex("[a-f0-9]{64}").matches(hash))
            val canonical = (key.startsWith("base:") || key.startsWith("family:")) &&
                Regex("/assets/images/published-products/$hash[.](webp|jpg|png)").matches(path)
            val alias = aliases[key] == path
            if ((!canonical && !alias) || hash in blocked) null
            else {
                val source = publicVisualRoot.resolve("public" + path)
                require(source.isFile && sha(source) == hash) { "Public image checksum mismatch: $path" }
                val studioEntry = studioBySha[hash] as? Map<*, *>
                if (studioEntry != null) {
                    val studioPath = studioEntry["studioPath"] as String
                    val studioHash = studioEntry["studioSha256"] as String
                    require(studioEntry["sourceSha256"] == hash &&
                        studioEntry["width"] == 800 && studioEntry["height"] == 800 &&
                        Regex("/assets/images/studio-packshots/(published|representatives|products|catalog|references)/$hash[.]webp").matches(studioPath) &&
                        Regex("[a-f0-9]{64}").matches(studioHash) && studioHash !in blocked
                    ) { "Studio packshot has invalid or restricted provenance for $key" }
                    val studioSource = publicVisualRoot.resolve("public" + studioPath)
                    require(studioSource.isFile && sha(studioSource) == studioHash) {
                        "Studio packshot checksum mismatch: $studioPath"
                    }
                    val target = dest.resolve(studioPath.removePrefix("/assets/images/")).also { it.parentFile.mkdirs() }
                    if (!target.exists()) studioSource.copyTo(target, overwrite = false)
                    row + mapOf("studioPath" to studioPath, "studioSha256" to studioHash)
                } else {
                    source.copyTo(dest.resolve(path.removePrefix("/assets/images/")).also { it.parentFile.mkdirs() }, overwrite = false)
                    row
                }
            }
        }
        require(selected.map { it["productKey"] }.distinct().size == selected.size)
        dest.resolve("registry.json").writeText(groovy.json.JsonOutput.toJson(registry + ("entries" to selected)))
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
