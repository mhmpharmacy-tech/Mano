package com.example

import com.example.domain.util.AcademyTrackerMode
import com.example.domain.util.MedicationAcademyGroup
import com.example.domain.util.MedicationUseAcademyCatalog
import com.example.domain.util.OpenedBottleCategory
import com.example.domain.util.OpenedBottleStatus
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class MedicationUseAcademyTest {

  @Test
  fun catalogSplitsSpraysSuspensionsEyeEarAndMultivitaminClearly() {
    val ids = MedicationUseAcademyCatalog.GUIDES.map { it.id }.toSet()
    assertTrue(ids.contains("inhaler_spacer"))
    assertTrue(ids.contains("nasal_spray"))
    assertTrue(ids.contains("antibiotic_suspension"))
    assertTrue(ids.contains("eye_drops"))
    assertTrue(ids.contains("ear_drops"))
    assertTrue(ids.contains("multivitamin_drops"))
    assertTrue(ids.contains("vitamin_ad_d3"))
    assertTrue(ids.contains("oral_syringe_dropper"))

    assertEquals(2, MedicationUseAcademyCatalog.guidesForGroup(MedicationAcademyGroup.SPRAYS).size)
    assertEquals(1, MedicationUseAcademyCatalog.guidesForGroup(MedicationAcademyGroup.SUSPENSIONS).size)
    assertEquals(2, MedicationUseAcademyCatalog.guidesForGroup(MedicationAcademyGroup.EYE_EAR).size)
    assertEquals(2, MedicationUseAcademyCatalog.guidesForGroup(MedicationAcademyGroup.VITAMINS).size)
    assertEquals(1, MedicationUseAcademyCatalog.guidesForGroup(MedicationAcademyGroup.MEASURING).size)
  }

  @Test
  fun trackersAndTimersAreConfiguredForHighRiskForms() {
    val suspension = MedicationUseAcademyCatalog.GUIDES.first { it.id == "antibiotic_suspension" }
    assertEquals(AcademyTrackerMode.SUSPENSION, suspension.trackerMode)
    assertTrue(suspension.timers.isEmpty())
    assertTrue(suspension.checklistStepsFa.any { it.contains("دوباره آب اضافه نکنید") })
    assertTrue(suspension.checklistStepsFa.none { it.contains("خط نشان") || it.contains("دو مرحله") })
    assertTrue(suspension.storageSummaryFa.orEmpty().contains("همین بطری"))

    val eyeDrops = MedicationUseAcademyCatalog.GUIDES.first { it.id == "eye_drops" }
    assertEquals(AcademyTrackerMode.OPENED_BOTTLE, eyeDrops.trackerMode)
    assertEquals(OpenedBottleCategory.EYE_DROPS, eyeDrops.openedBottleCategory)
    assertTrue(eyeDrops.timers.any { it.seconds == 60 })
    assertTrue(eyeDrops.timers.any { it.seconds == 300 })

    val inhaler = MedicationUseAcademyCatalog.GUIDES.first { it.id == "inhaler_spacer" }
    val seal = inhaler.checklistStepsFa.indexOfFirst { it.contains("بدون نشت") }
    val puff = inhaler.checklistStepsFa.indexOfFirst { it.contains("یک پاف بزنید") }
    assertTrue(seal >= 0 && puff > seal)
    assertTrue(inhaler.timers.isEmpty())
    assertTrue(inhaler.cautionsFa.any { it.contains("ارزیابی فوری") })
  }

  @Test
  fun countdownFormatterOutputsPersianDigitsMmSs() {
    assertEquals("۰۰:۰۵", MedicationUseAcademyCatalog.formatCountdownMmSsFa(5))
    assertEquals("۰۱:۰۰", MedicationUseAcademyCatalog.formatCountdownMmSsFa(60))
    assertEquals("۰۵:۰۰", MedicationUseAcademyCatalog.formatCountdownMmSsFa(300))
    assertEquals("۰۰:۰۰", MedicationUseAcademyCatalog.formatCountdownMmSsFa(-4))
  }

  @Test
  fun openedBottleRecordRequiresLeafletConfirmationAndEvaluatesStatuses() {
    val nowMs = 1_760_000_000_000L
    val unconfirmed = MedicationUseAcademyCatalog.createOpenedBottleRecord(
      category = OpenedBottleCategory.EYE_DROPS,
      nameFa = "قطره چشمی",
      daysAgo = 0,
      shelfLifeDays = 28,
      leafletConfirmed = false,
      nowMs = nowMs,
    )
    assertNull(unconfirmed)

    val invalidDays = MedicationUseAcademyCatalog.createOpenedBottleRecord(
      category = OpenedBottleCategory.EYE_DROPS,
      nameFa = "قطره چشمی",
      daysAgo = 0,
      shelfLifeDays = 0,
      leafletConfirmed = true,
      nowMs = nowMs,
    )
    assertNull(invalidDays)

    val active = MedicationUseAcademyCatalog.createOpenedBottleRecord(
      category = OpenedBottleCategory.EYE_DROPS,
      nameFa = "قطره چشمی استریل",
      daysAgo = 2,
      shelfLifeDays = 28,
      leafletConfirmed = true,
      nowMs = nowMs,
    )
    assertNotNull(active)
    val activeEval = MedicationUseAcademyCatalog.evaluateOpenedBottle(active!!, nowMs)
    assertEquals(OpenedBottleStatus.ACTIVE, activeEval.status)
    assertEquals(26, activeEval.remainingDays)

    val expiringSoon = MedicationUseAcademyCatalog.createOpenedBottleRecord(
      category = OpenedBottleCategory.NASAL_SPRAY,
      nameFa = "اسپری بینی",
      daysAgo = 12,
      shelfLifeDays = 14,
      leafletConfirmed = true,
      nowMs = nowMs,
    )
    assertNotNull(expiringSoon)
    val soonEval = MedicationUseAcademyCatalog.evaluateOpenedBottle(expiringSoon!!, nowMs)
    assertEquals(OpenedBottleStatus.EXPIRING_SOON, soonEval.status)
    assertEquals(2, soonEval.remainingDays)

    val expired = MedicationUseAcademyCatalog.createOpenedBottleRecord(
      category = OpenedBottleCategory.EAR_DROPS,
      nameFa = "قطره گوشی",
      daysAgo = 10,
      shelfLifeDays = 7,
      leafletConfirmed = true,
      nowMs = nowMs,
    )
    assertNotNull(expired)
    val expiredEval = MedicationUseAcademyCatalog.evaluateOpenedBottle(expired!!, nowMs)
    assertEquals(OpenedBottleStatus.EXPIRED, expiredEval.status)
    assertTrue(expiredEval.remainingDays < 0)
  }

  @Test
  fun checklistPersistenceCodecRoundTripsFiltersUnknownKeysAndClearsGuide() {
    val selected = setOf("eye_drops_0", "eye_drops_2", "inhaler_spacer_1", "unknown_guide_99")
    val encoded = MedicationUseAcademyCatalog.serializeCheckedKeys(selected)
    val decoded = MedicationUseAcademyCatalog.deserializeCheckedKeys(encoded)

    assertEquals(setOf("eye_drops_0", "eye_drops_2", "inhaler_spacer_1"), decoded)

    val legacy = MedicationUseAcademyCatalog.deserializeCheckedKeys("[\"inhaler_spacer_1\",\"eye_drops_0\"]")
    assertEquals(setOf("eye_drops_0"), legacy)

    val corrupted = MedicationUseAcademyCatalog.deserializeCheckedKeys("{\"not\":\"array\"}")
    assertEquals(emptySet<String>(), corrupted)

    val cleared = MedicationUseAcademyCatalog.clearGuideChecklistKeys(decoded, "eye_drops")
    assertEquals(setOf("inhaler_spacer_1"), cleared)
  }
}
