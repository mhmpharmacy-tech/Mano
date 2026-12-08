package com.example

import com.example.domain.model.AgeBand
import com.example.domain.model.ChildProfileDemo
import com.example.domain.util.LiquidDoseVisualizerEngine
import com.example.domain.util.LiquidFormulationId
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class ExactClinicalAgeSafetyTest {
  private fun profile(text: String = "", exact: Int? = null) = ChildProfileDemo(
    aliasFa = "synthetic", birthDateOrAgeFa = text, ageBand = AgeBand.INFANT_3_12M,
    weightKgText = "5", weightDateFa = "", allergiesFa = "", currentMedsFa = "",
    consentGranted = false, ageMonthsExact = exact,
  )

  @Test
  fun ageBandsAndAmbiguousTextNeverBecomeExactAge() {
    for (raw in listOf("", "۳ تا ۱۲ ماه", "۱ تا ۳ سال", "1 8", "۲ ماه یا ۳ ماه", "سن ۳ ماه", "1405/01/01")) {
      assertNull(raw, LiquidDoseVisualizerEngine.parseAgeMonthsFromText(raw))
      assertNull(raw, LiquidDoseVisualizerEngine.initialAgeMonthsFromProfile(profile(raw)))
    }
    assertNull(LiquidDoseVisualizerEngine.initialAgeMonthsFromProfile(profile(exact = -1)))
    assertNull(LiquidDoseVisualizerEngine.initialAgeMonthsFromProfile(profile("۲ ماه", 3)))
    assertNull(LiquidDoseVisualizerEngine.initialAgeMonthsFromProfile(null, System.currentTimeMillis() + 86400000L))
  }

  @Test
  fun explicitAgeIsPreservedAndUnknownAgeBlocksDose() {
    assertEquals(2, LiquidDoseVisualizerEngine.parseAgeMonthsFromText("۲ ماه"))
    assertEquals(14, LiquidDoseVisualizerEngine.parseAgeMonthsFromText("۱ سال و ۲ ماه"))
    assertEquals(6, LiquidDoseVisualizerEngine.initialAgeMonthsFromProfile(profile(exact = 6)))
    val result = LiquidDoseVisualizerEngine.evaluate(
      LiquidFormulationId.ACETAMINOPHEN_SYRUP_120_5,
      LiquidDoseVisualizerEngine.initialAgeMonthsFromProfile(profile()),
      5f,
    )
    assertTrue(result.isBlocked)
  }
}
