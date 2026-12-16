package com.example

import com.example.ui.screens.matchesAtlasSearch
import com.example.ui.screens.normalizeAtlasSearch
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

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
}
