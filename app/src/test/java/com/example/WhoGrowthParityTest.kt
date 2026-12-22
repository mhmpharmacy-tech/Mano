package com.example

import com.example.domain.util.ChildSex
import com.example.domain.util.GrowthMetric
import com.example.domain.util.WhoGrowthStandardsEngine
import com.example.domain.util.WhoReferenceData
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class WhoGrowthParityTest {
  @Test fun allArchivedReferenceRowsAndRoundedZValuesAgree() {
    val tables = mapOf(
      "weightBoys" to WhoReferenceData.weightBoys,
      "weightGirls" to WhoReferenceData.weightGirls,
      "lengthBoys" to WhoReferenceData.lengthBoys,
      "lengthGirls" to WhoReferenceData.lengthGirls,
      "heightBoys" to WhoReferenceData.heightBoys,
      "heightGirls" to WhoReferenceData.heightGirls,
    )
    val input = requireNotNull(javaClass.classLoader?.getResourceAsStream("who-published-zscores.csv"))
    val rows = input.bufferedReader().use { it.readLines().drop(1).filter(String::isNotBlank) }
    assertEquals(246, rows.size)
    val seen = mutableSetOf<Pair<String, Double>>()
    var compared = 0
    for (line in rows) {
      val fields = line.split(',')
      assertEquals(12, fields.size)
      val name = fields[0]
      val age = fields[1].toDouble()
      assertTrue(seen.add(name to age))
      val lms = requireNotNull(tables.getValue(name).singleOrNull { it.ageMonths == age })
      assertEquals(fields[2].toDouble(), lms.l, 1e-10)
      assertEquals(fields[3].toDouble(), lms.m, 1e-10)
      assertEquals(fields[4].toDouble(), lms.s, 1e-10)
      for (z in -3..3) {
        val expected = fields[z + 8].toDouble()
        assertEquals("$name age=$age z=$z", expected, WhoGrowthStandardsEngine.valueForZ(lms, z.toDouble()), 0.051)
        compared++
      }
    }
    assertEquals(1722, compared)
    assertEquals(tables.values.sumOf { it.size }, seen.size)
  }

  @Test fun separatesRecumbentLengthAndStandingHeightAt24Months() {
    for (sex in ChildSex.entries) {
      val length = if (sex == ChildSex.BOY) WhoReferenceData.lengthBoys else WhoReferenceData.lengthGirls
      val height = if (sex == ChildSex.BOY) WhoReferenceData.heightBoys else WhoReferenceData.heightGirls
      val before = WhoGrowthStandardsEngine.interpolateLms(GrowthMetric.HEIGHT_FOR_AGE, sex, 23.999)
      val at = WhoGrowthStandardsEngine.interpolateLms(GrowthMetric.HEIGHT_FOR_AGE, sex, 24.0)
      assertEquals(length.last().m, before.m, 0.01)
      assertEquals(height.first().m, at.m, 1e-10)
      assertEquals(0.7, before.m - at.m, 0.02)
    }
  }

  @Test fun invalidMeasurementsAndOutOfRangeAgeReturnNoAssessment() {
    for (age in listOf(-1.0, 60.001, Double.NaN, Double.POSITIVE_INFINITY)) {
      assertNull(WhoGrowthStandardsEngine.evaluate(GrowthMetric.WEIGHT_FOR_AGE, ChildSex.BOY, age, 9.0))
    }
    for (value in listOf(0.0, 40.001, Double.NaN, Double.POSITIVE_INFINITY)) {
      assertNull(WhoGrowthStandardsEngine.evaluate(GrowthMetric.WEIGHT_FOR_AGE, ChildSex.BOY, 12.0, value))
    }
  }

  @Test fun referenceMedianProducesApproximateFiftiethPercentile() {
    for (metric in GrowthMetric.entries) for (sex in ChildSex.entries) {
      val ages = listOf(0.0, 12.5, 23.999, 24.0, 60.0).filter { it <= metric.maxAgeMonths }
      for (age in ages) {
        val lms = WhoGrowthStandardsEngine.interpolateLms(metric, sex, age)
        val result = WhoGrowthStandardsEngine.evaluate(metric, sex, age, lms.m)
        assertNotNull(result)
        assertEquals(0.0, result!!.zScore, 1e-10)
        assertEquals(50.0, result.percentile, 0.1)
      }
    }
  }

  @Test fun headCircumferenceIsStrictlyBoundedTo0Through24Months() {
    assertEquals(25, WhoReferenceData.headCircumferenceBoys.size)
    assertEquals(25, WhoReferenceData.headCircumferenceGirls.size)
    assertEquals(34.4618, WhoReferenceData.headCircumferenceBoys.first().m, 1e-4)
    assertEquals(48.2515, WhoReferenceData.headCircumferenceBoys.last().m, 1e-4)
    assertEquals(33.8787, WhoReferenceData.headCircumferenceGirls.first().m, 1e-4)
    assertEquals(47.1822, WhoReferenceData.headCircumferenceGirls.last().m, 1e-4)
    assertNotNull(WhoGrowthStandardsEngine.evaluate(GrowthMetric.HEAD_CIRCUMFERENCE_FOR_AGE, ChildSex.BOY, 0.0, 34.4618))
    assertNotNull(WhoGrowthStandardsEngine.evaluate(GrowthMetric.HEAD_CIRCUMFERENCE_FOR_AGE, ChildSex.GIRL, 24.0, 47.1822))
    assertNull(WhoGrowthStandardsEngine.evaluate(GrowthMetric.HEAD_CIRCUMFERENCE_FOR_AGE, ChildSex.BOY, 24.1, 48.3))
    assertNull(WhoGrowthStandardsEngine.evaluate(GrowthMetric.HEAD_CIRCUMFERENCE_FOR_AGE, ChildSex.GIRL, 36.0, 49.0))
    assertNull(WhoGrowthStandardsEngine.evaluate(GrowthMetric.HEAD_CIRCUMFERENCE_FOR_AGE, ChildSex.BOY, 6.0, 20.0))
    assertNull(WhoGrowthStandardsEngine.evaluate(GrowthMetric.HEAD_CIRCUMFERENCE_FOR_AGE, ChildSex.BOY, 6.0, 60.0))
  }

  @Test fun curveGenerationHasBoundedStepAndOrderedReferenceLines() {
    for (metric in GrowthMetric.entries) for (sex in ChildSex.entries) {
      val curves = WhoGrowthStandardsEngine.buildCurves(metric, sex)
      assertEquals(0.0, curves.agesMonths.first(), 0.0)
      assertEquals(metric.maxAgeMonths, curves.agesMonths.last(), 0.0)
      for (i in curves.agesMonths.indices) {
        assertTrue(curves.p3[i] < curves.p15[i] && curves.p15[i] < curves.p50[i] &&
          curves.p50[i] < curves.p85[i] && curves.p85[i] < curves.p97[i])
      }
    }
    for (step in listOf(0.0, -1.0, Double.NaN, Double.POSITIVE_INFINITY, 0.0001)) {
      assertTrue(runCatching { WhoGrowthStandardsEngine.buildCurves(GrowthMetric.WEIGHT_FOR_AGE, ChildSex.BOY, stepMonths = step) }.isFailure)
    }
  }
  @Test fun lengthCurveNeverCrossesStandingHeightBoundary() {
    val end = 23.999999
    val curve = WhoGrowthStandardsEngine.buildCurves(GrowthMetric.HEIGHT_FOR_AGE, ChildSex.BOY, 0.0, end, 1.0)
    assertEquals(end, curve.agesMonths.last(), 0.0)
    assertTrue(curve.agesMonths.all { it < 24.0 })
    assertTrue(curve.agesMonths.zipWithNext().all { (a, b) -> a < b })
  }
}
