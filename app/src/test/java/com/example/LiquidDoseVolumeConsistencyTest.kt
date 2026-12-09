package com.example

import com.example.domain.util.LiquidDoseVisualizerEngine as Engine
import com.example.domain.util.LiquidFormulationId as Form
import org.junit.Assert.*
import org.junit.Test

class LiquidDoseVolumeConsistencyTest {
  @Test fun invalidOrMismatchedConcentrationFailsClosed() {
    for (value in listOf(0f, -1f, 0.1f, 1f, 100f, Float.NaN, Float.POSITIVE_INFINITY)) {
      val result = Engine.evaluate(Form.ACETAMINOPHEN_SYRUP_120_5, 24, 12f, value)
      assertTrue(result.isBlocked)
      assertEquals(0f, result.recommendedMl, 0f)
    }
    assertFalse(Engine.evaluate(Form.ACETAMINOPHEN_SYRUP_120_5, 24, 12f, 24f).isBlocked)
  }

  @Test fun largeTargetIsNotSilentlyClippedToSyringeCapacity() {
    for (form in listOf(Form.ACETAMINOPHEN_DROPS_100, Form.ACETAMINOPHEN_SYRUP_120_5, Form.IBUPROFEN_SYRUP_100_5)) {
      val result = Engine.evaluate(form, 120, 40f)
      assertTrue(form.id, result.isBlocked)
      assertEquals(0f, result.recommendedMl, 0f)
    }
  }

  @Test fun displayedMassAlwaysMatchesRepresentedVolumeAndReferenceBounds() {
    for (form in Form.entries) {
      for (weight in (3..40).map { it.toFloat() }) {
        val result = Engine.evaluate(form, 72, weight)
        if (result.isBlocked) continue
        assertEquals(result.recommendedMl * form.mgPerMl, result.recommendedMg, 0.11f)
        assertTrue(result.minSafeMl <= result.recommendedMl)
        assertTrue(result.recommendedMl <= result.maxSafeMl)
        assertTrue(result.maxSafeMl <= form.maxSyringeMl)
        if (result.isWeightBased) {
          val limit = if (form.ingredientKey == "ACETAMINOPHEN") 500f else 400f
          assertTrue(result.recommendedMg >= minOf(weight * form.minMgPerKg, limit) - 0.11f)
          assertTrue(result.recommendedMg <= minOf(weight * form.maxMgPerKg, limit) + 0.11f)
        }
      }
    }
    assertEquals(2.5f, Engine.evaluate(Form.CETIRIZINE_SYRUP_5_5, 36, 12f).recommendedMg, 0f)
  }

  @Test fun ambiguousCombinedAgeIsRejected() {
    assertNull(Engine.parseAgeMonthsFromText("۱ سال و ۲۴ ماه"))
    assertNull(Engine.parseAgeMonthsFromText("و ۳ ماه"))
    assertEquals(18, Engine.parseAgeMonthsFromText("۱ سال و ۶ ماه"))
  }
}
