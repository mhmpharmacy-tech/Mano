package com.example

import com.example.domain.model.AgeBand
import com.example.domain.model.ChildProfileDemo
import com.example.domain.model.DoctorVisitDraft
import com.example.domain.model.PediatricTreatmentPlan
import com.example.domain.model.SavedLabReviewRecord
import com.example.domain.model.SavedSyrupScan
import com.example.domain.model.TreatmentDosageForm
import com.example.domain.model.TreatmentMedicationItem
import com.example.domain.util.AllergyWarningStatus
import com.example.domain.util.ChildG6pdStatus
import com.example.domain.util.ClinicalVisitSheetEngine
import com.example.domain.util.FeverDoseTimelineEngine
import com.example.domain.util.TimelineDosePoint
import com.example.domain.util.TimelineTempPoint
import com.example.domain.util.WarningBadgeTone
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Test

class ClinicalVisitSheetEngineTest {

  @Test
  fun missingProfileProducesUnknownCautionBadgesNeverInventedValues() {
    val emptySnapshot = FeverDoseTimelineEngine.buildSnapshot(nowMs = 1_750_000_000_000L)
    val sheet =
      ClinicalVisitSheetEngine.build(
        profile = null,
        g6pdStatus = ChildG6pdStatus.UNKNOWN,
        timelineSnapshot = emptySnapshot,
        nowMs = 1_750_000_000_000L,
      )

    assertEquals(ChildG6pdStatus.UNKNOWN, sheet.g6pdStatusEffective)
    assertEquals(WarningBadgeTone.CAUTION_VERIFY, sheet.g6pdBadge.tone)
    assertEquals("G6PD UNKNOWN", sheet.g6pdBadge.codeEn)

    assertEquals(AllergyWarningStatus.UNKNOWN_VERIFY, sheet.allergyStatus)
    assertEquals(WarningBadgeTone.CAUTION_VERIFY, sheet.allergyBadge.tone)
    assertEquals("ALLERGY UNKNOWN", sheet.allergyBadge.codeEn)
    assertTrue(sheet.weightDisplayFa.contains("نامشخص"))
    assertTrue(sheet.plainTextFa.contains("[G6PD UNKNOWN]"))
    assertTrue(sheet.plainTextFa.contains("[ALLERGY UNKNOWN]"))
  }

  @Test
  fun confirmedG6pdAndMultipleAllergiesEmitCriticalBadgesAndChips() {
    val now = 1_750_000_000_000L
    val profile =
      ChildProfileDemo(
        aliasFa = "آرش",
        birthDateOrAgeFa = "۱۸ ماه",
        ageBand = AgeBand.TODDLER_1_3Y,
        weightKgText = "11.5",
        weightDateFa = "۱۴۰۴/۰۸/۱۰",
        allergiesFa = "پنی‌سیلین، ایبوپروفن / بادام زمینی",
        currentMedsFa = "قطره ویتامین D3",
        consentGranted = true,
        ageMonthsExact = 18,
      )
    val snapshot =
      FeverDoseTimelineEngine.buildSnapshot(
        localFeverLogs = listOf(
          TimelineTempPoint(
            id = "t1",
            tempCelsius = 39.4f,
            siteFa = "زیربغل",
            timeLabelFa = "۱۴:۳۰",
            caregiverFa = "مادر",
            timestampMs = now - 30 * 60_000L,
          ),
        ),
        localDoseLogs = listOf(
          TimelineDosePoint(
            id = "d1",
            medicationSlug = "acetaminophen-pediatric",
            medicationNameFa = "استامینوفن ۱۲۰mg/5mL",
            dosageFormFa = "شربت",
            volumeMlText = "6 mL",
            timestampMs = now - 60 * 60_000L,
            givenAtLabelFa = "۱۴:۰۰",
          ),
        ),
        nowMs = now,
      )
    val plan =
      PediatricTreatmentPlan(
        medications = listOf(
          TreatmentMedicationItem(
            id = "m1",
            nameWithStrengthFa = "شربت استامینوفن ۱۲۰mg/5mL",
            form = TreatmentDosageForm.SYRUP_SUSPENSION,
            doseAmountFa = "۶ میلی‌لیتر",
            scheduleLabelFa = "هر ۶ ساعت در صورت تب",
          ),
        ),
      )

    val sheet =
      ClinicalVisitSheetEngine.build(
        profile = profile,
        g6pdStatus = ChildG6pdStatus.CONFIRMED_DEFICIENT,
        timelineSnapshot = snapshot,
        treatmentPlan = plan,
        heightCmText = "82",
        recentSyrupScans = listOf(
          SavedSyrupScan(
            id = "s1",
            drugNameFa = "استامینوفن کودکان",
            activeIngredientKey = "ACETAMINOPHEN",
            dosageForm = "syrup",
            mgAmount = 120.0,
            perMlAmount = 5.0,
            mgPerMl = 24.0,
            matchedFormulationId = "acetaminophen_syrup_120_5",
            confidenceLevel = "HIGH",
            concentrationDisplayFa = "۱۲۰mg/5mL",
            safetyNoteFa = "با سرنگ مدرج اندازه‌گیری شود",
            confirmedByParent = true,
          ),
        ),
        recentLabReviews = listOf(
          SavedLabReviewRecord(
            id = "l1",
            panelId = "cbc",
            panelTitleFa = "CBC",
            urgency = "physician_review",
            headlineFa = "نیازمند بررسی پزشک",
            summaryTextFa = "WBC بالا",
            createdAtMs = now,
            createdAtLabelFa = "امروز",
          ),
        ),
        recentVisitDrafts = listOf(
          DoctorVisitDraft(
            id = "v1",
            titleFa = "تب از دیشب",
            symptomContextFa = "تب بالا",
            timelineSummaryFa = "۱ نوبت تب ثبت‌شده",
            draftTextFa = "کودک از دیشب تب دارد و بی‌قرار است.",
            createdAtLabelFa = "امروز",
          ),
        ),
        nowMs = now,
      )

    assertEquals(ChildG6pdStatus.CONFIRMED_DEFICIENT, sheet.g6pdStatusEffective)
    assertFalse(sheet.g6pdAutoDetectedFromText)
    assertEquals(WarningBadgeTone.CRITICAL_DANGER, sheet.g6pdBadge.tone)
    assertEquals("G6PD ALERT", sheet.g6pdBadge.codeEn)

    assertEquals(AllergyWarningStatus.REPORTED, sheet.allergyStatus)
    assertEquals(WarningBadgeTone.CRITICAL_DANGER, sheet.allergyBadge.tone)
    assertEquals(listOf("پنی‌سیلین", "ایبوپروفن", "بادام زمینی"), sheet.allergyBadge.itemsFa)

    assertNotNull(sheet.activeRedFlagTitleFa)
    assertEquals(1, sheet.recentDoseLinesFa.size)
    assertEquals(1, sheet.treatmentPlanLinesFa.size)
    assertEquals(1, sheet.syrupScanLinesFa.size)
    assertEquals(1, sheet.labSummaryLinesFa.size)
    assertEquals(1, sheet.consultationNoteLinesFa.size)
    assertTrue(sheet.plainTextFa.contains("[G6PD ALERT]"))
    assertTrue(sheet.plainTextFa.contains("[ALLERGY ALERT]"))
    assertTrue(sheet.plainTextFa.contains("پنی‌سیلین"))
  }

  @Test
  fun g6pdKeywordInAllergyTextFailsSafeToCriticalDangerEvenIfToggleNoneReported() {
    val profile =
      ChildProfileDemo(
        aliasFa = "کیان",
        birthDateOrAgeFa = "۲ سال",
        ageBand = AgeBand.TODDLER_1_3Y,
        weightKgText = "13",
        weightDateFa = "",
        allergiesFa = "فاویسم و حساسیت به باقلا",
        currentMedsFa = "",
        consentGranted = true,
      )
    val sheet =
      ClinicalVisitSheetEngine.build(
        profile = profile,
        g6pdStatus = ChildG6pdStatus.NONE_REPORTED,
        timelineSnapshot = FeverDoseTimelineEngine.buildSnapshot(),
      )

    assertEquals(ChildG6pdStatus.CONFIRMED_DEFICIENT, sheet.g6pdStatusEffective)
    assertTrue(sheet.g6pdAutoDetectedFromText)
    assertEquals(WarningBadgeTone.CRITICAL_DANGER, sheet.g6pdBadge.tone)
  }

  @Test
  fun explicitNoneAllergyProducesNeutralSelfReportedNkdaBadge() {
    val profile =
      ChildProfileDemo(
        aliasFa = "سارا",
        birthDateOrAgeFa = "۳ سال",
        ageBand = AgeBand.PRESCHOOL_3_6Y,
        weightKgText = "14",
        weightDateFa = "",
        allergiesFa = "ندارد",
        currentMedsFa = "",
        consentGranted = true,
      )
    val sheet =
      ClinicalVisitSheetEngine.build(
        profile = profile,
        g6pdStatus = ChildG6pdStatus.NONE_REPORTED,
        timelineSnapshot = FeverDoseTimelineEngine.buildSnapshot(),
      )

    assertEquals(AllergyWarningStatus.NONE_REPORTED, sheet.allergyStatus)
    assertEquals(WarningBadgeTone.NEUTRAL_SELF_REPORTED, sheet.allergyBadge.tone)
    assertEquals("NKDA SELF-REPORT", sheet.allergyBadge.codeEn)
    assertEquals(WarningBadgeTone.NEUTRAL_SELF_REPORTED, sheet.g6pdBadge.tone)
  }
}
