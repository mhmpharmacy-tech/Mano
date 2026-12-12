package com.example

import android.app.Application
import android.graphics.Bitmap
import com.example.ui.components.isPreservedPackshotFolder
import com.example.ui.components.applyIranVisualDecisions
import com.example.ui.components.iranVisualLabel
import com.example.ui.components.validatedIranPackshots
import java.io.ByteArrayOutputStream
import java.math.BigInteger
import java.security.MessageDigest
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], application = Application::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class IranPackshotReferencesTest {
    private val flags = listOf(
        "photoApproved", "clinicalApproved", "labelVerified", "runtimeImported", "productionDisplayAllowed"
    )
    private val key = "family:synthetic-30"
    private val image by lazy {
        ByteArrayOutputStream().use {
            val bitmap = Bitmap.createBitmap(256, 300, Bitmap.Config.ARGB_8888)
            check(bitmap.compress(Bitmap.CompressFormat.PNG, 100, it))
            bitmap.recycle()
            it.toByteArray()
        }
    }
    private val sha by lazy {
        BigInteger(1, MessageDigest.getInstance("SHA-256").digest(image)).toString(16).padStart(64, '0')
    }
    private fun pin() = JSONObject().put("productKey", key).put("sha256", sha)
        .put("file", "$sha.png").put("width", 256).put("height", 300)

    private fun closed(row: JSONObject) = row.apply { flags.forEach { put(it, false) } }
    private fun row() = closed(pin().put("origin", "iran_package_reference"))
    private fun registry(entry: JSONObject) = JSONObject().put("schemaVersion", 1)
        .put("entries", JSONArray().put(entry))
    private fun manifest(entry: JSONObject = row()) =
        closed(registry(entry).put("mode", "private_iran_reference_review_only"))

    private fun valid(
        overlay: JSONObject = manifest(),
        pins: JSONObject = registry(pin()),
        members: Set<String> = setOf(key),
        bytes: ByteArray = image
    ) = validatedIranPackshots(overlay, pins, members) { bytes }.isNotEmpty()

    @Test fun detailAndCompactOnlyAcceptThePinnedMemberAndFile() {
        assertTrue(isPreservedPackshotFolder("20261212-iranprivate"))
        assertTrue(isPreservedPackshotFolder("20261212-accepted-iran"))
        assertFalse(isPreservedPackshotFolder("../20261212-iranprivate"))
        val reads = mutableListOf<String>()
        val entries = validatedIranPackshots(manifest(), registry(pin()), setOf("family:other", key)) {
            reads.add(it)
            image
        }
        assertEquals(listOf("20261212-iranprivate/$sha.png"), reads)
        assertEquals(key, entries.single().getString("productKey"))
        assertFalse(valid(members = setOf("family:synthetic-60")))
        assertFalse(valid(pins = registry(pin()).put("entries", JSONArray())))
        assertFalse(valid(pins = registry(pin().put("productKey", "family:other"))))
        assertFalse(valid(manifest(row().put("representativeFor", JSONArray().put(key)))))
        val recall = "family:synthetic-recall-review"
        assertFalse(valid(manifest(row().put("productKey", recall)),
            registry(pin().put("productKey", recall)), setOf(recall)))
    }

    @Test fun persistentLibraryUsesItsOwnAssetsAndRejectsArbitraryFolders() {
        val reads = mutableListOf<String>()
        val result = validatedIranPackshots(manifest(), registry(pin()), setOf(key), "20261212-accepted-iran") {
            reads.add(it)
            image
        }
        assertEquals(listOf("20261212-accepted-iran/$sha.png"), reads)
        assertEquals(key, result.single().getString("productKey"))
        assertTrue(validatedIranPackshots(manifest(), registry(pin()), setOf(key), "../other") { image }.isEmpty())
    }

    @Test fun closedReviewFlagsAndSchemaAreRequired() {
        for (flag in flags) {
            assertFalse(valid(manifest().put(flag, true)))
            assertFalse(valid(manifest(row().put(flag, "false"))))
            assertFalse(valid(manifest(row().apply { remove(flag) })))
        }
        assertFalse(valid(manifest().put("mode", "private_bulk_packshot_review_only")))
        assertFalse(valid(manifest().put("schemaVersion", "1")))
        assertFalse(valid(pins = registry(pin()).put("schemaVersion", 2)))
        assertFalse(valid(manifest(row().put("origin", "processed_source_candidate"))))
    }

    @Test fun tamperedBytesDimensionsAndFilenamesNeverPass() {
        assertFalse(valid(bytes = image + byteArrayOf(0)))
        assertFalse(valid(manifest(row().put("width", 255))))
        for ((field, value) in listOf(
            "width" to 251, "height" to 4097, "height" to "300", "file" to "../$sha.png",
            "file" to "$sha.jpg", "file" to "other.png", "sha256" to "0".repeat(64)
        )) {
            assertFalse(valid(manifest(row().put(field, value)), registry(pin().put(field, value))))
        }
    }

    @Test fun duplicateKeysAndCrossProductImageReuseAreRejected() {
        for (extra in listOf(row(), row().put("productKey", "family:other"))) {
            assertFalse(valid(manifest().apply { getJSONArray("entries").put(extra) }))
            assertFalse(valid(pins = registry(pin()).apply { getJSONArray("entries").put(extra) }))
        }
    }
    private fun visualReview(approved: Boolean = true, kind: String = "photographic_reference"): JSONObject {
        val reviewRow = pin().put("visualMatchApproved", approved).put("visualKind", kind)
            .put("noteFa", "Synthetic visual decision").put("sourcePage", "https://example.invalid/page")
            .put("sourceImage", "https://example.invalid/image.png")
        flags.forEach { reviewRow.put(it, false) }
        return registry(reviewRow).put("mode", "private_visual_review_only")
            .put("criteriaSource", "docs/catalog-package-photos.md").put("reviewedBy", "Synthetic fixture")
            .put("reviewedOn", "2026-12-12").put("criteria", JSONArray().put("synthetic"))
            .apply { flags.forEach { put(it, false) } }
    }

    @Test fun visualAcceptancePreservesClinicalGatesAndImageClassification() {
        val raw = validatedIranPackshots(manifest(), registry(pin()), setOf(key)) { image }
        for (kind in listOf("photographic_reference", "manufacturer_visual")) {
            val result = applyIranVisualDecisions(raw, visualReview(kind = kind)).single()
            assertTrue(result.getBoolean("visualMatchApproved"))
            flags.forEach { assertEquals(false, result.opt(it)) }
            assertEquals(sha, result.getString("sha256"))
            assertTrue(iranVisualLabel(result).contains(if(kind == "manufacturer_visual") "تصویر سازنده" else "عکس بسته‌بندی"))
        }
        assertFalse(raw.single().has("visualMatchApproved"))
        val held = applyIranVisualDecisions(raw, visualReview(false, "held")).single()
        assertFalse(held.getBoolean("visualMatchApproved"))
        assertEquals("در انتظار تطبیق", iranVisualLabel(held))
    }

    @Test fun changedVisualDecisionsNeverAuthorizeAnotherMemberOrOpenGates() {
        val raw = validatedIranPackshots(manifest(), registry(pin()), setOf(key)) { image }
        val bad = listOf(
            visualReview().put("clinicalApproved", true),
            visualReview().put("mode", "public_display"),
            visualReview(kind = "real_photograph"),
            visualReview(false, "photographic_reference"),
            visualReview().apply { getJSONArray("entries").getJSONObject(0).put("sha256", "0".repeat(64)) },
            visualReview().apply { getJSONArray("entries").getJSONObject(0).put("productKey", "family:other") },
            visualReview().apply { getJSONArray("entries").getJSONObject(0).put("photoApproved", true) },
            visualReview().apply { getJSONArray("entries").getJSONObject(0).put("visualMatchApproved", "true") },
            visualReview().apply { getJSONArray("entries").put(getJSONArray("entries").getJSONObject(0)) }
        )
        bad.forEach { assertTrue(applyIranVisualDecisions(raw, it).isEmpty()) }
    }

}
