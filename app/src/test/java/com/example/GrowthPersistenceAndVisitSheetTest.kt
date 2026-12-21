package com.example

import com.example.domain.model.AgeBand
import com.example.domain.model.ChildProfileDemo
import com.example.domain.model.GrowthMeasurement
import com.example.domain.util.ChildG6pdStatus
import com.example.domain.util.ChildSex
import com.example.domain.util.ClinicalVisitSheetEngine
import com.example.domain.util.FeverDoseTimelineEngine
import com.example.domain.util.GrowthMetric
import com.example.ui.components.extractPlottableTrendPoints
import kotlinx.serialization.json.Json
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class GrowthPersistenceAndVisitSheetTest {
  private val json = Json { ignoreUnknownKeys = true }

  @Test
  fun legacyGrowthMeasurementDeserializesSafelyWithoutNewFields() {
    val legacyPayload = """{"id":"legacy-1","weightKg":9.4,"heightCm":74.0,"recordedAtMs":1700000000000}"""
    val decoded = json.decodeFromString(GrowthMeasurement.serializer(), legacyPayload)

    assertEquals("legacy-1", decoded.id)
    assertEquals(9.4, decoded.weightKg, 1e-6)
    assertEquals(74.0, decoded.heightCm ?: 0.0, 1e-6)
    assertNull(decoded.headCircumferenceCm)
    assertNull(decoded.ageMonthsAtMeasurement)
    assertNull(decoded.sexId)
    assertTrue(decoded.summaryFa().contains("وزن"))
    assertTrue(decoded.summaryFa().contains("قد"))
  }

  @Test
  fun fullGrowthMeasurementRoundTripsWithHeadCircumferenceAndAge() {
    val original = GrowthMeasurement(
      id = "hc-1",
      weightKg = 7.8,
      heightCm = 67.5,
      recordedAtMs = 1710000000000L,
      headCircumferenceCm = 43.3,
      ageMonthsAtMeasurement = 6.0,
      sexId = ChildSex.BOY.id,
    )
    val encoded = json.encodeToString(GrowthMeasurement.serializer(), original)
    val decoded = json.decodeFromString(GrowthMeasurement.serializer(), encoded)

    assertEquals(original, decoded)
    val summary = decoded.summaryFa()
    assertTrue(summary.contains("دور سر"))
    assertTrue(summary.contains("۴۳.۳"))
    assertTrue(summary.contains("سن ۶ ماه"))
  }

  @Test
  fun extractPlottableTrendPointsFiltersLegacySexAndHeadCircumferenceBounds() {
    val history = listOf(
      // Legacy record missing sexId and age -> must never be guessed or plotted
      GrowthMeasurement(id = "legacy", weightKg = 8.0, heightCm = 70.0, headCircumferenceCm = 42.0),
      // Wrong sex -> excluded for boy
      GrowthMeasurement(
        id = "girl-pt",
        weightKg = 7.2,
        heightCm = 66.0,
        headCircumferenceCm = 42.2,
        ageMonthsAtMeasurement = 6.0,
        sexId = ChildSex.GIRL.id,
      ),
      // Boy valid 12m
      GrowthMeasurement(
        id = "boy-12m",
        weightKg = 9.6,
        heightCm = 75.7,
        headCircumferenceCm = 46.1,
        ageMonthsAtMeasurement = 12.0,
        sexId = ChildSex.BOY.id,
      ),
      // Boy valid 3m (earlier age, tests chronological sorting)
      GrowthMeasurement(
        id = "boy-3m",
        weightKg = 6.4,
        heightCm = 61.4,
        headCircumferenceCm = 40.5,
        ageMonthsAtMeasurement = 3.0,
        sexId = ChildSex.BOY.id,
      ),
      // Out of WHO 0-24m range for head circumference, valid for weight/height
      GrowthMeasurement(
        id = "boy-30m",
        weightKg = 13.3,
        heightCm = 92.4,
        headCircumferenceCm = 49.0,
        ageMonthsAtMeasurement = 30.0,
        sexId = ChildSex.BOY.id,
      ),
      // Out of valid cm range (28..56) for head circumference
      GrowthMeasurement(
        id = "boy-invalid-hc",
        weightKg = 8.5,
        headCircumferenceCm = 62.0,
        ageMonthsAtMeasurement = 9.0,
        sexId = ChildSex.BOY.id,
      ),
    )

    val boyHc = extractPlottableTrendPoints(history, GrowthMetric.HEAD_CIRCUMFERENCE_FOR_AGE, ChildSex.BOY)
    assertEquals(listOf(3.0 to 40.5, 12.0 to 46.1), boyHc)

    val boyWeight = extractPlottableTrendPoints(history, GrowthMetric.WEIGHT_FOR_AGE, ChildSex.BOY)
    assertEquals(listOf(3.0 to 6.4, 9.0 to 8.5, 12.0 to 9.6, 30.0 to 13.3), boyWeight)

    val girlHc = extractPlottableTrendPoints(history, GrowthMetric.HEAD_CIRCUMFERENCE_FOR_AGE, ChildSex.GIRL)
    assertEquals(listOf(6.0 to 42.2), girlHc)

    assertTrue(extractPlottableTrendPoints(history, GrowthMetric.WEIGHT_FOR_AGE, null).isEmpty())
  }

  @Test
  fun visitSheetUsesLatestPersistedGrowthAndHeadCircumferenceWhenProfileFieldsBlank() {
    val older = GrowthMeasurement(
      id = "g-old",
      weightKg = 7.4,
      heightCm = 66.0,
      headCircumferenceCm = 42.5,
      ageMonthsAtMeasurement = 5.0,
      sexId = ChildSex.BOY.id,
      recordedAtMs = 1710000000000L,
    )
    val newer = GrowthMeasurement(
      id = "g-new",
      weightKg = 9.1,
      heightCm = 74.2,
      headCircumferenceCm = 45.4,
      ageMonthsAtMeasurement = 10.0,
      sexId = ChildSex.BOY.id,
      recordedAtMs = 1720000000000L,
    )
    val profile = ChildProfileDemo(
      aliasFa = "آراد",
      birthDateOrAgeFa = "۱۰ ماه",
      ageBand = AgeBand.INFANT_3_12M,
      weightKgText = "",
      weightDateFa = "",
      allergiesFa = "",
      currentMedsFa = "",
      consentGranted = true,
      ageMonthsExact = 10,
    )
    val sheet = ClinicalVisitSheetEngine.build(
      profile = profile,
      g6pdStatus = ChildG6pdStatus.UNKNOWN,
      timelineSnapshot = FeverDoseTimelineEngine.buildSnapshot(nowMs = 1720000000000L),
      growthHistory = listOf(older, newer),
      nowMs = 1720000000000L,
    )

    assertTrue(sheet.weightDisplayFa.contains("۹.۱"))
    assertTrue(sheet.heightDisplayFa.contains("۷۴.۲"))
    assertTrue(sheet.headCircumferenceDisplayFa.contains("۴۵.۴"))
    assertTrue(sheet.identityFields.any { it.labelFa == "دور سر ثبت‌شده" && it.valueFa.contains("۴۵.۴") })
    assertEquals(2, sheet.growthSummaryLinesFa.size)
    assertTrue(sheet.plainTextFa.contains("دور سر"))
    assertTrue(sheet.plainTextFa.contains("۴۵.۴"))
  }
}
