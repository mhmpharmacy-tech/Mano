package com.example

import android.app.Application
import com.example.ui.components.readPublishedNativeVisual
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.annotation.Config
import java.security.MessageDigest

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], application = Application::class)
class PublishedNativePackageVisualTest {
    private val bytes = byteArrayOf(1, 2, 3)
    private val hash = MessageDigest.getInstance("SHA-256").digest(bytes).joinToString("") { "%02x".format(it.toInt() and 255) }
    private fun row() = JSONObject().put("productKey", "family:synthetic").put("name", "Synthetic")
        .put("path", "/assets/images/published-products/$hash.png").put("sha256", hash)
        .put("visualKind", "reference_reconstruction").put("publicationAuthorizedOn", "2026-12-14")
        .put("clinicalApprovalGranted", false).put("labelTextVerified", false)
    private fun registry(vararg rows: JSONObject) = JSONObject().put("schemaVersion", 1)
        .put("publicationScope", "package_visual_only").put("entries", JSONArray(rows.toList()))

    @Test fun exactKeyAndHashAreRequired() {
        val result = readPublishedNativeVisual(registry(row()), "family", "synthetic") { path ->
            assertEquals("published-package-visuals/published-products/$hash.png", path)
            bytes
        }
        assertNotNull(result)
        assertTrue(result!!.caption.contains("متن برچسب معتبر نیست"))
        assertNull(readPublishedNativeVisual(registry(row()), "base", "synthetic") { bytes })
        assertNull(readPublishedNativeVisual(registry(row()), "family", "synthetic") { byteArrayOf(4) })
        assertNull(readPublishedNativeVisual(registry(row(), row()), "family", "synthetic") { bytes })
        assertNull(readPublishedNativeVisual(registry(row().put("clinicalApprovalGranted", true)), "family", "synthetic") { bytes })
        assertNull(readPublishedNativeVisual(registry(row().put("path", "/assets/images/products/other.png")), "family", "synthetic") { bytes })
        assertNull(readPublishedNativeVisual(registry(row().put("labelTextVerified", true)), "family", "synthetic") { bytes })
    }

    @Test fun productionAssetsMatchEveryCanonicalPublicEntryAndExplicitAlias() {
        val assets = RuntimeEnvironment.getApplication().assets
        val registry = assets.open("published-package-visuals/registry.json").bufferedReader().use { JSONObject(it.readText()) }
        fun lookup(origin: String, id: String) = readPublishedNativeVisual(registry, origin, id) { assets.open(it).use { input -> input.readBytes() } }
        val entries = registry.getJSONArray("entries")
        for (i in 0 until entries.length()) {
            val entry = entries.getJSONObject(i)
            val key = entry.getString("productKey")
            val origin = key.substringBefore(':')
            val id = key.substringAfter(':')
            if (origin == "base" || origin == "family") {
                assertEquals(key, lookup(origin, id)?.productKey)
            }
        }
        val includedKeys = (0 until entries.length()).map { entries.getJSONObject(it).getString("productKey") }.toSet()
        for ((origin, id, target) in listOf(
            Triple("base", "pharmanutra-sideral-gocce", "variant:var_iron_sideral"),
            Triple("family", "dayonix-irofix-syrup-150", "variant:var_iron_irofix_syrup"),
            Triple("base", "kharazmi-calcicare", "family:kharazmi-calcicare-200")
        )) {
            if (target in includedKeys) assertNotNull("Missing authorized alias $origin:$id", lookup(origin, id))
            else assertNull(lookup(origin, id))
        }
        // The review-only VivaKids hash must never be shipped by the standard visual path.
        assertFalse(assets.list("published-package-visuals/products").orEmpty().contains("vivakids-multivitamin-drops-30.webp"))
        assertNull(lookup("family", "vivakids-multivitamin-drops-30"))
        assertNull(lookup("family", "fefol-kids-immunity-120"))
        assertNull(lookup("family", "bb-cold-goldaru"))
        // Regular Irofix was explicitly published on 2026-12-15; verify its exact
        // reconstruction rather than treating it as an unapproved private asset.
        val regular = lookup("family", "dayonix-irofix-drops-30")
        assertNotNull("Missing owner-authorized regular Irofix visual", regular)
        assertEquals("family:dayonix-irofix-drops-30", regular!!.productKey)
        assertEquals("0c553d12c06b03ce5d0e63121b54bfebd6597e6ad393948843f0b8202ff4bda2", regular.sha256)
        assertTrue(regular.assetPath.startsWith("published-package-visuals/studio-packshots/"))
        assertEquals("reference_reconstruction", regular.kind)
        assertTrue(regular.caption.contains("متن برچسب معتبر نیست"))
        assertNull(lookup("base", "dayonix-irofix-drops-30"))
        assertNull(lookup("family", "dayonix-irofix-forte-drops-30"))
        assertNotEquals(regular.sha256, lookup("family", "dayonix-irofix-syrup-150")?.sha256)
    }
}
