package com.example

import com.example.ui.screens.matchesAtlasSearch
import com.example.ui.screens.resolveNativeAtlasName
import com.example.ui.screens.compareAtlasText
import com.example.ui.screens.AtlasTextDifference
import com.example.ui.screens.normalizeAtlasSearch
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
