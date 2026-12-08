package com.example

import com.example.domain.util.ChildSex
import com.example.domain.util.GrowthMetric
import com.example.ui.components.assessExplicitGrowthMeasurement
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Test

class NativeWhoGrowthInputGateTest {
  @Test fun requiresExplicitSexAgeMeasurementAndConfirmation() {
    val metric = GrowthMetric.WEIGHT_FOR_AGE
    assertNull(assessExplicitGrowthMeasurement(metric, null, "12", "9", true))
    assertNull(assessExplicitGrowthMeasurement(metric, ChildSex.BOY, "", "9", true))
    assertNull(assessExplicitGrowthMeasurement(metric, ChildSex.BOY, "12", "", true))
    assertNull(assessExplicitGrowthMeasurement(metric, ChildSex.BOY, "12", "9", false))
    assertNotNull(assessExplicitGrowthMeasurement(metric, ChildSex.BOY, "۱۲", "۹", true))
  }

  @Test fun rejectsAmbiguousAndOutOfRangeMeasurements() {
    val metric = GrowthMetric.HEIGHT_FOR_AGE
    for (age in listOf("۱ ۸", "3 تا 6", "-1", "61", "NaN")) {
      assertNull(assessExplicitGrowthMeasurement(metric, ChildSex.GIRL, age, "75", true))
    }
    for (value in listOf("۷ ۵", "0", "141", "NaN")) {
      assertNull(assessExplicitGrowthMeasurement(metric, ChildSex.GIRL, "12", value, true))
    }
    assertNull(assessExplicitGrowthMeasurement(metric, ChildSex.GIRL, "24", "87", false))
    assertNotNull(assessExplicitGrowthMeasurement(metric, ChildSex.GIRL, "24", "87", true))
  }
}
