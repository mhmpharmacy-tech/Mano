package com.example

import com.example.domain.model.AgeBand
import com.example.domain.model.ChildProfileDemo
import com.example.domain.util.LiquidDoseVisualizerEngine
import com.example.domain.util.LiquidFormulationId
import java.util.Calendar
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class ExactClinicalAgeSafetyTest {
  private fun profile(text: String = "", exact: Int? = null) = ChildProfileDemo(
    aliasFa = "synthetic", birthDateOrAgeFa = text,
    ageBand = AgeBand.INFANT_3_12M, weightKgText = "5",
    weightDateFa = "", allergiesFa = "", currentMedsFa = "",
    consentGranted = false, ageMonthsExact = exact,
  )

  @Test fun ageBandDoesNotBecomeClinicalAge() {
    assertNull(LiquidDoseVisualizerEngine.initialAgeMonthsFromProfile(profile()))
    assertNull(LiquidDoseVisualizerEngine.initialAgeMonthsFromProfile(profile("۳ تا ۱۲ ماه")))
    assertNull(LiquidDoseVisualizerEngine.initialAgeMonthsFromProfile(profile("۳ ماه", 6)))
    assertEquals(3, LiquidDoseVisualizerEngine.initialAgeMonthsFromProfile(profile("۳ ماه")))
  }

  @Test fun parserRequiresExactAge() {
    for (raw in listOf("۳ تا ۱۲ ماه", "1 8", "۳-۱۲ ماه", "حدود ۳ ماه", "145", "-1", "", "2.7", "۱۶ سال")) {
      assertNull(raw, LiquidDoseVisualizerEngine.parseAgeMonthsFromText(raw))
    }
    assertEquals(18, LiquidDoseVisualizerEngine.parseAgeMonthsFromText("۱ سال و ۶ ماه"))
    assertEquals(3, LiquidDoseVisualizerEngine.parseAgeMonthsFromText("۳"))
    assertEquals(0, LiquidDoseVisualizerEngine.parseAgeMonthsFromText("۰ ماه"))
  }

  @Test fun birthDateUsesCompletedCalendarMonthsAndRejectsConflict() {
    fun date(year: Int, month: Int, day: Int) = Calendar.getInstance().apply {
      clear()
      set(year, month - 1, day, 12, 0, 0)
    }.timeInMillis
    val birth = date(2026, 1, 31)
    val now = date(2026, 4, 30)
    assertEquals(2, LiquidDoseVisualizerEngine.initialAgeMonthsFromProfile(null, birth, now))
    assertNull(LiquidDoseVisualizerEngine.initialAgeMonthsFromProfile(profile(exact = 3), birth, now))
    assertNull(LiquidDoseVisualizerEngine.initialAgeMonthsFromProfile(null, now + 1, now))
  }

  @Test fun missingOrInvalidClinicalMeasurementsNeverUnlockDose() {
    val formulation = LiquidFormulationId.IBUPROFEN_SYRUP_100_5
    for (age in listOf(null, -1, 145, 3)) {
      val result = LiquidDoseVisualizerEngine.evaluate(formulation, age, 5f)
      assertTrue(result.isBlocked)
    }
    assertTrue(LiquidDoseVisualizerEngine.evaluate(formulation, 6, Float.NaN).isBlocked)
    assertTrue(LiquidDoseVisualizerEngine.evaluate(formulation, 6, Float.POSITIVE_INFINITY).isBlocked)
  }
}
