package com.example

import com.example.ui.screens.categoryLabels
import com.example.ui.screens.nativeAtlasCompareGroup
import org.json.JSONObject
import org.junit.Assert.assertNull
import com.example.ui.screens.nativeAtlasCategoryIcons
import com.example.ui.screens.nativeAtlasShelves
import com.example.ui.screens.matchesAtlasSearch
import com.example.ui.screens.resolveNativeAtlasName
import com.example.ui.screens.compareAtlasText
import com.example.ui.screens.AtlasTextDifference
import com.example.ui.screens.normalizeAtlasSearch
import com.example.ui.screens.searchNativeAtlasKeys
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34])
class ProductAtlasNativeSearchTest {
    @Test fun comparisonRequiresTheMatchingSharedReviewEntry() {
        val key = "family:test"
        val source = JSONObject().put("key", key).put("group", "medicine")
        assertEquals("medicine", nativeAtlasCompareGroup(key, "medicine", source))
        assertNull(nativeAtlasCompareGroup(key, "supplement", source))
        assertNull(nativeAtlasCompareGroup(key, "medicine", null))
        assertNull(nativeAtlasCompareGroup("family:different", "medicine", source))
        assertNull(nativeAtlasCompareGroup(key, "medicine", source.put("packageIdentificationOnly", true)))
        val retired = "family:oseltamivir-mahhakim-60"
        assertNull(nativeAtlasCompareGroup(retired, "medicine", JSONObject().put("key", retired).put("group", "medicine")))
    }

    @Test fun visualShelvesCoverEachRealCategoryExactlyOnce() {
        val shelfCategories = nativeAtlasShelves.flatMap { it.second }
        assertEquals(shelfCategories.size, shelfCategories.toSet().size)
        assertEquals(categoryLabels.keys.filter { it.isNotEmpty() }.toSet(), shelfCategories.toSet())
        assertEquals(shelfCategories.toSet(), nativeAtlasCategoryIcons.keys)
        assertTrue(nativeAtlasCategoryIcons.values.all { it.isNotBlank() })
    }

    @Test fun normalizesPersianArabicAndLatinVariants() {
        assertEquals("کودک 120", normalizeAtlasSearch("كودك ١٢٠"))
        assertTrue(matchesAtlasSearch("قطره آهن پدیا بست", "پدیابست"))
        assertTrue(matchesAtlasSearch("Vitamin D3 ۳۰ mL", "vitamin 30"))
    }
    @Test fun numericSearchDoesNotMatchWrongStrength() {
        assertFalse(matchesAtlasSearch("شربت ۱۲۵۰ میلی‌گرم", "125"))
        assertFalse(matchesAtlasSearch("شربت ۲۵۰ mg/5 mL", "125"))
        assertTrue(matchesAtlasSearch("شربت ۲۵۰ mg/5 mL", "250"))
    }
    @Test fun comparisonDoesNotTreatMissingOrDifferentStrengthAsMatch() {
        assertEquals(AtlasTextDifference.UNKNOWN, compareAtlasText("", ""))
        assertEquals(AtlasTextDifference.UNKNOWN, compareAtlasText("نامشخص", "نامشخص"))
        assertEquals(AtlasTextDifference.DIFFERENT_TEXT, compareAtlasText("30 mg/5 mL", "60 mg/5 mL"))
        assertEquals(AtlasTextDifference.DIFFERENT_TEXT, compareAtlasText("کرم", "پماد"))
        assertEquals(AtlasTextDifference.SAME_TEXT, compareAtlasText("۳۰ mg/5 mL", "30 mg/5 mL"))
    }
    @Test fun retiredNanSearchNeverSubstitutesLfButDirectLfSearchStillWorks() {
        val files = mapOf(
            "published-package-visuals/registry.json" to """{"schemaVersion":1,"publicationScope":"package_visual_only","entries":[]}""",
            "unified-product-review.json" to """{"items":[
                {"key":"base:nan-al110","name":"شیر خشک NAN AL 110","group":"formula"},
                {"key":"family:nan-expertpro-lf","name":"شیرخشک NAN Expertpro LF بدون لاکتوز — مستقل از AL 110","group":"special_formula"},
                {"key":"family:phenolglycerin-hannan-10","name":"Hannan LF","group":"medicine"},
                {"key":"family:pulmicort-cobel-neb-025","name":"Pulmicort","group":"medicine","reportedIdentity":{"strength":"0.25 mg/mL"}}
            ]}""",
            "owner-catalog-scope-v71.json" to """{"excludedKeys":["base:nan-al110"]}"""
        )
        val lf = "family:nan-expertpro-lf"
        listOf("NAN AL 110", "NAN-AL-110", "نان ال ۱۱۰", "شیر خشک نان ال ۱۱۰ نستله", "AL110", "ال ١١٠").forEach { q ->
            assertEquals(q, emptyList<String>(), searchNativeAtlasKeys(q) { files.getValue(it) })
            assertEquals(q, emptyList<String>(), searchNativeAtlasKeys(q, "special_formula") { files.getValue(it) })
        }
        listOf("NAN Expertpro LF", "NAN LF", "NAN-LF", "نان ال اف", "نان ال‌اف").forEach { q ->
            assertEquals(q, listOf(lf), searchNativeAtlasKeys(q) { files.getValue(it) })
        }
        assertFalse(searchNativeAtlasKeys("NAN AL 110 400 g") { files.getValue(it) }.contains(lf))
        assertEquals(listOf("family:pulmicort-cobel-neb-025"), searchNativeAtlasKeys("Pulmicort") { files.getValue(it) })
        assertEquals("شیرخشک NAN Expertpro LF بدون لاکتوز", resolveNativeAtlasName(lf) { files.getValue(it) })
    }

    @Test fun catalogLookupIncludesTextOnlyAndExcludesRemovedProducts() {
        val files = mapOf(
            "published-package-visuals/registry.json" to """{"schemaVersion":1,"publicationScope":"package_visual_only","entries":[]}""",
            "unified-product-review.json" to """{"items":[{"key":"base:sample","name":"نمونه","group":"medicine"},{"key":"family:removed","name":"Removed","group":"medicine"}]}""",
            "owner-catalog-scope-v71.json" to """{"excludedKeys":["family:removed"]}"""
        )
        assertEquals("نمونه", resolveNativeAtlasName("base:sample") { files.getValue(it) })
        assertEquals(null, resolveNativeAtlasName("family:removed") { files.getValue(it) })
        assertEquals(null, resolveNativeAtlasName("base:unknown") { files.getValue(it) })
    }
}
