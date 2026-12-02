package com.example

import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithTag
import com.example.domain.model.AgeBand
import com.example.domain.model.ChildProfileDemo
import com.example.domain.util.FeverDoseTimelineEngine
import com.example.domain.util.recordedSingleIngredientMassMg
import com.example.domain.util.RecordedLiquidLabel
import com.example.domain.util.parseReportedLiquidLabel
import com.example.domain.util.parseActualDoseTimeMs
import com.example.domain.util.isRecordedDoseAmountValid
import com.example.domain.util.recordedLiquidLabelFromCloud
import com.example.domain.util.summarizeRecordedMass
import com.example.domain.util.summarizeRecordedWeightMass
import com.example.domain.util.ClinicalRuleReview
import com.example.domain.util.G6pdReview
import com.example.domain.util.CoughReview
import com.example.domain.util.NeonatalDropsReview
import com.example.domain.util.clinicalReviewWorksheet
import com.example.domain.util.buildClinicalReviewWorksheetText
import org.robolectric.RuntimeEnvironment
import com.example.domain.util.FeverDoseTimelineSnapshot
import com.example.domain.util.TimelineDosePoint
import com.example.domain.util.TimelineTempPoint
import com.example.ui.components.FeverDoseTimelineCard
import com.example.ui.components.PediatricSupplementCatalog
import com.example.ui.components.PharmacyClinicSummaryBuilder
import com.example.ui.components.PharmacyClinicSummaryCard
import com.example.ui.theme.ManoKidsTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], qualifiers = "fa-rIR-w411dp-h915dp-xhdpi")
class ManoCooldownAndSummaryTest {

  @get:Rule
  val composeTestRule = createComposeRule()

  @Test
  fun feverDoseTimelineEngine_computesNextSafeDoseAndDuplicateCaregiverWarning() {
    val now = 1_764_250_000_000L
    val snapshot =
      FeverDoseTimelineSnapshot(
        tempPoints = emptyList(),
        dosePoints =
          listOf(
            TimelineDosePoint(
              id = "a1",
              medicationSlug = "acetaminophen-pediatric",
              medicationNameFa = "استامینوفن کودکان",
              dosageFormFa = "شربت ۱۲۰mg/5mL",
              volumeMlText = "۵ mL",
              timestampMs = now - 60L * 60_000L,
              givenAtLabelFa = FeverDoseTimelineEngine.formatHourMinute(now - 60L * 60_000L),
              caregiverFa = "مادر",
            ),
            TimelineDosePoint(
              id = "i1",
              medicationSlug = "ibuprofen-pediatric",
              medicationNameFa = "ایبوپروفن کودکان",
              dosageFormFa = "سوسپانسیون ۱۰۰mg/5mL",
              volumeMlText = "۴ mL",
              timestampMs = now - 7L * 3_600_000L,
              givenAtLabelFa = FeverDoseTimelineEngine.formatHourMinute(now - 7L * 3_600_000L),
              caregiverFa = "مادر",
            ),
            TimelineDosePoint(
              id = "i2",
              medicationSlug = "ibuprofen-pediatric",
              medicationNameFa = "ایبوپروفن کودکان",
              dosageFormFa = "سوسپانسیون ۱۰۰mg/5mL",
              volumeMlText = "۴ mL",
              timestampMs = now - 3L * 3_600_000L,
              givenAtLabelFa = FeverDoseTimelineEngine.formatHourMinute(now - 3L * 3_600_000L),
              noteFa = "مراقب: پدر",
            ),
          ),
        peakTemp24h = null,
        latestTempCelsius = null,
        doseCount24h = 3,
        acetaminophenCount24h = 1,
        ibuprofenCount24h = 2,
        hasFeverAlert = false,
      )

    val statuses = FeverDoseTimelineEngine.evaluateCooldownStatuses(snapshot, now)
    val acet = statuses.first { it.medicationKey == "acetaminophen" }
    val ibu = statuses.first { it.medicationKey == "ibuprofen" }

    assertEquals(180, acet.minutesRemaining)
    assertNotNull(acet.nextSafeDoseTimeLabelFa)
    assertEquals("مادر", acet.lastCaregiverFa)
    assertTrue(acet.duplicateCaregiverWarningFa?.contains("مادر") == true)

    assertEquals(180, ibu.minutesRemaining)
    assertEquals("پدر", ibu.lastCaregiverFa)
    assertTrue(ibu.duplicateCaregiverWarningFa?.contains("کمتر از ۶ ساعت") == true)

    // After 5h with single acetaminophen dose, cooldown is cleared
    val laterSnapshot =
      snapshot.copy(
        dosePoints =
          listOf(
            TimelineDosePoint(
              id = "a_old",
              medicationSlug = "acetaminophen-pediatric",
              medicationNameFa = "استامینوفن کودکان",
              dosageFormFa = "شربت",
              volumeMlText = "۵ mL",
              timestampMs = now - 5L * 3_600_000L,
              givenAtLabelFa = "10:00",
            )
          ),
        doseCount24h = 1,
      )
    val laterAcet = FeverDoseTimelineEngine.evaluateCooldownStatuses(laterSnapshot, now).first { it.medicationKey == "acetaminophen" }
    assertEquals(0, laterAcet.minutesRemaining)
    assertNull(laterAcet.nextSafeDoseTimeLabelFa)
    assertNull(laterAcet.duplicateCaregiverWarningFa)
    assertTrue(laterAcet.statusMessageFa.contains("ایمنی دوز بررسی نشده"))
    assertNull(ibu.nextSafeDoseTimeLabelFa)
  }

  @Test
  fun pediatricSupplementCatalog_includesOpenedShelfLifeOnSensitiveVariants() {
    val sideral = PediatricSupplementCatalog.IRON_DROPS_AND_SYRUPS.variants.first { it.id == "var_iron_sideral" }
    val pedilact = PediatricSupplementCatalog.PROBIOTICS_DROPS_AND_SACHETS.variants.first { it.id == "var_prob_pedilact" }
    val omega3 = PediatricSupplementCatalog.OMEGA3_SYRUP.variants.first { it.id == "var_omega3_syrup" }
    assertTrue(sideral.openedShelfLifeFa?.contains("۳۰ روز") == true)
    assertTrue(pedilact.openedShelfLifeFa?.contains("۲ ماه") == true)
    assertTrue(omega3.openedShelfLifeFa?.contains("یخچال") == true)
  }

  @Test
  fun feverDoseTimelineCard_displaysNextSafeDoseAndDuplicateCaregiverGuard() {
    val now = System.currentTimeMillis()
    val snapshot =
      FeverDoseTimelineSnapshot(
        tempPoints = emptyList(),
        dosePoints =
          listOf(
            TimelineDosePoint(
              id = "d1",
              medicationSlug = "acetaminophen-pediatric",
              medicationNameFa = "استامینوفن کودکان",
              dosageFormFa = "شربت",
              volumeMlText = "۵ mL",
              timestampMs = now - 30L * 60_000L,
              givenAtLabelFa = FeverDoseTimelineEngine.formatHourMinute(now - 30L * 60_000L),
              caregiverFa = "مادر",
            )
          ),
        peakTemp24h = null,
        latestTempCelsius = null,
        doseCount24h = 1,
        acetaminophenCount24h = 1,
        ibuprofenCount24h = 0,
        hasFeverAlert = false,
      )

    composeTestRule.setContent {
      ManoKidsTheme {
        FeverDoseTimelineCard(
          focusTemperatureEntry = false,
          onTemperatureEntryFocused = {},
          snapshot = snapshot,
          childProfile = null,
          isCloudSynced = false,
          onSaveTempLog = { _, _, _, _, _, _ -> },
          onDeleteTempLog = { _, _ -> },
          onDeleteDoseLog = { _, _ -> },
          onOpenUrgentDoctorGuide = {},
          selectedSymptomFlow = null,
          savedVisitDraftsCount = 0,
          onOpenVisitDraftStudio = {},
        )
      }
    }

    composeTestRule.onNodeWithTag("fever_next_dose_cooldown_card").assertIsDisplayed()
    composeTestRule.onNodeWithTag("next_safe_dose_acetaminophen").assertIsDisplayed()
    composeTestRule.onNodeWithTag("duplicate_caregiver_guard_banner").assertIsDisplayed()
  }

  @Test
  fun pharmacyClinicSummaryCard_buildsDeterministicSummaryAndDisplaysCopyAction() {
    val now = System.currentTimeMillis()
    val emptySummary =
      PharmacyClinicSummaryBuilder.build(
        childProfile = null,
        timelineSnapshot = FeverDoseTimelineSnapshot(emptyList(), emptyList(), null, null, 0, 0, 0, false),
        nowMs = now,
      )
    assertEquals("ثبت‌نشده", emptySummary.childAliasFa)
    assertEquals("ثبت‌نشده", emptySummary.weightLabelFa)
    assertNull(emptySummary.redFlagNoticeFa)

    val newbornProfile =
      ChildProfileDemo(
        aliasFa = "آرتین",
        birthDateOrAgeFa = "۲ ماه",
        ageBand = AgeBand.NEWBORN,
        weightKgText = "4.8",
        weightDateFa = "امروز",
        allergiesFa = "حساسیت به پنی‌سیلین",
        currentMedsFa = "قطره A+D",
        consentGranted = true,
        ageMonthsExact = 2,
      )
    val snapshot =
      FeverDoseTimelineSnapshot(
        tempPoints =
          listOf(
            TimelineTempPoint(
              id = "t1",
              tempCelsius = 38.2f,
              siteFa = "زیربغلی",
              timeLabelFa = "۱۳:۴۰",
              caregiverFa = "مادر",
              timestampMs = now - 15L * 60_000L,
            )
          ),
        dosePoints =
          listOf(
            TimelineDosePoint(
              id = "d1",
              medicationSlug = "acetaminophen-pediatric",
              medicationNameFa = "قطره استامینوفن",
              dosageFormFa = "۱۰۰mg/mL",
              volumeMlText = "۰٫۵ mL",
              timestampMs = now - 30L * 60_000L,
              givenAtLabelFa = "۱۳:۲۵",
              caregiverFa = "مادر",
            )
          ),
        peakTemp24h = 38.2f,
        latestTempCelsius = 38.2f,
        doseCount24h = 1,
        acetaminophenCount24h = 1,
        ibuprofenCount24h = 0,
        hasFeverAlert = false,
      )

    val richSummary =
      PharmacyClinicSummaryBuilder.build(
        childProfile = newbornProfile,
        timelineSnapshot = snapshot,
        nowMs = now,
      )
    assertEquals("آرتین", richSummary.childAliasFa)
    assertTrue(richSummary.redFlagNoticeFa?.contains("زیر ۳ ماه") == true)
    assertTrue(richSummary.plainTextFa.contains("حساسیت به پنی‌سیلین"))
    assertTrue(richSummary.plainTextFa.contains("پایان حداقل فاصله زمانی"))
    assertTrue(richSummary.plainTextFa.contains("مجوز مصرف نیست"))

    composeTestRule.setContent {
      ManoKidsTheme {
        PharmacyClinicSummaryCard(
          childProfile = newbornProfile,
          timelineSnapshot = snapshot,
        )
      }
    }

    composeTestRule.onNodeWithTag("pharmacy_clinic_summary_card").assertIsDisplayed()
    composeTestRule.onNodeWithTag("pharmacy_clinic_redflag").assertIsDisplayed()
    composeTestRule.onNodeWithTag("pharmacy_clinic_copy_btn").assertIsDisplayed()
  }
  @Test
  fun recordedMassRequiresExplicitIdentityAndStrength() {
    val d = TimelineDosePoint(id = "d", medicationSlug = "acetaminophen", medicationNameFa = "استامینوفن کودکان", dosageFormFa = "شربت ۱۲۰mg/5mL", volumeMlText = "۲٫۵ mL")
    assertEquals(60.0, recordedSingleIngredientMassMg(d, "acetaminophen") ?: -1.0, 0.000001)
    assertNull(recordedSingleIngredientMassMg(d.copy(dosageFormFa = "شربت"), "acetaminophen"))
    assertNull(recordedSingleIngredientMassMg(d.copy(volumeMlText = "۱۰ قطره"), "acetaminophen"))
    assertNull(recordedSingleIngredientMassMg(d.copy(medicationSlug = "otc-cough-cold"), "acetaminophen"))
    val partial = summarizeRecordedMass(listOf(d, d.copy(id = "b", volumeMlText = "۱۰ قطره")), "acetaminophen")
    assertEquals(60.0, partial.knownMg ?: -1.0, 0.000001)
    assertEquals(1, partial.knownCount)
    assertEquals(1, partial.unknownCount)
    assertNull(summarizeRecordedMass(emptyList(), "acetaminophen").knownMg)
  }
  @Test
  fun nativeReportedLabelRequiresExplicitEvidenceAndActualTime() {
    val label = parseReportedLiquidLabel("acetaminophen", "۱۲۰", "۵", true)
    assertEquals("caregiver-reported", label.provenance)
    assertEquals(label, recordedLiquidLabelFromCloud(label.toCloudMap()))
    assertEquals("unknown", parseReportedLiquidLabel("acetaminophen", "120", "0", true).provenance)
    assertEquals("unknown", parseReportedLiquidLabel("acetaminophen", "120", "5", false).provenance)
    val d = TimelineDosePoint(id="reported", medicationSlug="acetaminophen", medicationNameFa="استامینوفن", dosageFormFa="شربت", volumeMlText="2.5 mL", reportedLiquidLabel=label)
    assertEquals(60.0, recordedSingleIngredientMassMg(d,"acetaminophen") ?: -1.0, 0.000001)
    assertNull(recordedSingleIngredientMassMg(d.copy(reportedLiquidLabel=RecordedLiquidLabel()),"acetaminophen"))
    assertNull(recordedSingleIngredientMassMg(d.copy(dosageFormFa="شربت 160mg/5mL"),"acetaminophen"))
    assertNull(parseActualDoseTimeMs("2026-02-30 08:30"))
    assertNull(parseActualDoseTimeMs("08:30"))
    assertNull(parseActualDoseTimeMs("2099-01-01 08:30"))
    assertTrue(isRecordedDoseAmountValid("۲٫۵ mL"))
    assertFalse(isRecordedDoseAmountValid("2.5 قطره"))
  }
  @Test
  fun weightedRecordedMassNeverUsesCurrentProfileOrMixesWeights() {
    val label = parseReportedLiquidLabel("acetaminophen", "120", "5", true, "10")
    assertEquals(label, recordedLiquidLabelFromCloud(label.toCloudMap()))
    val d = TimelineDosePoint(id="d", medicationSlug="acetaminophen", medicationNameFa="استامینوفن", dosageFormFa="شربت", volumeMlText="2.5 mL", reportedLiquidLabel=label)
    assertEquals(6.0, summarizeRecordedWeightMass(listOf(d),"acetaminophen").totalMgPerKg ?: -1.0, 0.000001)
    assertEquals(12.0, summarizeRecordedWeightMass(listOf(d,d.copy(id="e")),"acetaminophen").totalMgPerKg ?: -1.0, 0.000001)
    for (weight in listOf(null, 0.0, 2.9, 40.1, Double.NaN, Double.POSITIVE_INFINITY, 11.0)) {
      assertNull(summarizeRecordedWeightMass(listOf(d,d.copy(id="e",reportedLiquidLabel=label.copy(weightAtDoseKg=weight))),"acetaminophen").totalMgPerKg)
    }
    assertNull(summarizeRecordedWeightMass(listOf(d,d.copy(id="e",volumeMlText="10 قطره")),"acetaminophen").totalMgPerKg)
    assertNull(summarizeRecordedWeightMass(emptyList(),"acetaminophen").totalMgPerKg)
  }
  @Test
  fun clinicalRuleAssetIsReviewOnlyAndFailsClosed() {
    val raw = RuntimeEnvironment.getApplication().assets.open("fever-rule-review.json").bufferedReader().use { it.readText() }
    assertEquals(8, ClinicalRuleReview.inspect(raw).pendingCount)
    assertEquals(0, ClinicalRuleReview.inspect(raw).activeCount)
    assertNull(ClinicalRuleReview.inspect(raw.replace("REVIEW_ONLY","ACTIVE")).pendingCount)
    assertNull(ClinicalRuleReview.inspect(raw.replace("NEEDS_CLINICAL_REVIEW","APPROVED")).pendingCount)
    assertNull(ClinicalRuleReview.inspect(null).pendingCount)
  }
  @Test
  fun clinicalReviewWorksheetIsReadOnlyAndVersionBound() {
    val raw = RuntimeEnvironment.getApplication().assets.open("fever-rule-review.json").bufferedReader().use { it.readText() }
    val desk = clinicalReviewWorksheet(raw)
    assertEquals(8, desk?.rules?.size)
    desk?.rules?.forEach { rule ->
      assertTrue(rule.inputsFa.isNotEmpty())
      assertTrue(rule.sources.isNotEmpty())
      val draft = buildClinicalReviewWorksheetText(raw,rule.id).orEmpty()
      assertTrue(draft.contains("NEEDS_CLINICAL_REVIEW"))
      assertTrue(draft.contains("فعال‌سازی: ممنوع"))
      assertTrue(draft.contains("بازبین مستقل"))
    }
    assertNull(buildClinicalReviewWorksheetText(raw,"missing"))
    assertNull(clinicalReviewWorksheet(raw.replace("REVIEW_ONLY","ACTIVE")))
  }
  @Test
  fun g6pdReviewUsesExactIngredientsAndRemainsLocked() {
    val raw=RuntimeEnvironment.getApplication().assets.open("g6pd-review.json").bufferedReader().use{it.readText()}
    val d=G6pdReview.load(raw)
    assertEquals(12,d?.entries?.size)
    assertEquals("HIGH",G6pdReview.find(d,"dapsone")?.risk)
    assertEquals("MEDIUM",G6pdReview.find(d,"نیتروفورانتوئین")?.risk)
    assertEquals("LOW_TO_NO",G6pdReview.find(d,"sulfamethoxazole")?.risk)
    assertEquals("OPTIONAL",G6pdReview.find(d,"sulfamethoxazole")?.strength)
    listOf("","primaquine","aspirin","acetaminophen","co-trimoxazole","dapsone + other","داپ").forEach{assertNull(G6pdReview.find(d,it))}
    assertNull(G6pdReview.load(raw.replace("REVIEW_ONLY","ACTIVE")))
    assertNull(G6pdReview.load(raw.replace("NEEDS_CLINICAL_REVIEW","APPROVED")))
  }
  @Test
  fun coughReviewRemainsEvidenceLinkedAndLocked(){
    val raw=RuntimeEnvironment.getApplication().assets.open("cough-review.json").bufferedReader().use{it.readText()}
    val data=CoughReview.load(raw)
    assertEquals(11,data?.entries?.size)
    assertTrue(CoughReview.find(data,"codeine")?.ageEvidenceFa.orEmpty().contains("۱۸ سال"))
    assertTrue(CoughReview.find(data,"عصاره برگ عشقه")?.ageEvidenceFa.orEmpty().contains("زیر ۲ سال"))
    assertTrue(CoughReview.find(data,"honey")?.ageEvidenceFa.orEmpty().contains("زیر ۱۲ ماه"))
    listOf("","DM","codeine + other","ivy syrup","unknown").forEach{assertNull(CoughReview.find(data,it))}
    assertNull(CoughReview.load(raw.replace("REVIEW_ONLY","ACTIVE")))
    assertNull(CoughReview.load(raw.replace("NEEDS_CLINICAL_REVIEW","APPROVED")))
  }
  @Test
  fun neonatalDropsRequireDocumentedDeviceFactor(){
    val raw=RuntimeEnvironment.getApplication().assets.open("neonatal-drops-review.json").bufferedReader().use{it.readText()}
    assertEquals(5,NeonatalDropsReview.load(raw)?.entries?.size)
    assertNull(NeonatalDropsReview.load(raw.replace("REVIEW_ONLY","ACTIVE")))
    assertEquals(11.5,NeonatalDropsReview.theoreticalCount("demo","device","label",true,"۰٫۵","۲۳") ?: -1.0,0.000001)
    assertNull(NeonatalDropsReview.theoreticalCount("demo","device","label",false,"1","23"))
    assertNull(NeonatalDropsReview.theoreticalCount("demo","","label",true,"1","23"))
    assertNull(NeonatalDropsReview.theoreticalCount("demo","device","label",true,"1","0"))
  }

  @Test
  fun timelineSnapshotExcludesStaleAndFutureRecordsLikeWeb() {
    val now = 1_764_250_000_000L
    val day = 24L * 3600L * 1000L
    fun t(id: String, ms: Long, temp: Float) = TimelineTempPoint(id, temp, "زیر بغل", "12:00", "مادر", timestampMs = ms)
    fun d(id: String, ms: Long) = TimelineDosePoint(id=id, medicationSlug="acetaminophen", medicationNameFa="استامینوفن", dosageFormFa="شربت", volumeMlText="2 mL", timestampMs=ms)
    val old = t("old",now-day-1,40f)
    val future = t("future",now+60_001,41f)
    val empty = FeverDoseTimelineEngine.buildSnapshot(localFeverLogs=listOf(old,future),localDoseLogs=listOf(d("old",now-day-1),d("future",now+60_001)),nowMs=now)
    assertTrue(empty.tempPoints.isEmpty())
    assertTrue(empty.dosePoints.isEmpty())
    assertNull(empty.peakTemp24h)
    assertNull(empty.latestTempCelsius)
    assertFalse(empty.hasFeverAlert)
    assertEquals(0,empty.doseCount24h)
    val bounded = FeverDoseTimelineEngine.buildSnapshot(localFeverLogs=listOf(old,t("boundary",now-day,38f),t("recent",now,37f),future),localDoseLogs=listOf(d("old",now-day-1),d("boundary",now-day),d("recent",now),d("future",now+60_001)),nowMs=now)
    assertEquals(listOf("boundary","recent"),bounded.tempPoints.map{it.id})
    assertEquals(listOf("boundary","recent"),bounded.dosePoints.map{it.id})
    assertEquals(38f,bounded.peakTemp24h ?: -1f,0.001f)
    assertEquals(37f,bounded.latestTempCelsius ?: -1f,0.001f)
    assertEquals(2,bounded.acetaminophenCount24h)
  }
}
