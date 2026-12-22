package com.example

import android.app.Application
import com.example.ui.components.CabinetIngredientGroup
import com.example.ui.components.ClinicVisitSheetExporter
import com.example.ui.components.DehydrationSeverityTier
import com.example.ui.components.HomeMedicineCabinetEngine
import com.example.ui.components.PediatricOrsEngine
import com.example.ui.components.PediatricOrsInput
import com.example.ui.components.PharmacyClinicSummaryData
import com.example.ui.components.SuspensionDiscardTrackerEngine
import com.example.ui.components.SuspensionStorageMode
import java.util.Calendar
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], application = Application::class)
class PediatricOrsAndCabinetTest {

  private fun localNoonMs(year: Int, month1Based: Int, day: Int): Long {
    return Calendar.getInstance().apply {
      clear()
      set(year, month1Based - 1, day, 12, 0, 0)
    }.timeInMillis
  }

  @Test
  fun orsEngine_evaluatesPlanAPlanBAndUrgentRedFlagAndPersists() {
    val nowMs = localNoonMs(2026, 12, 4)

    val planA = PediatricOrsEngine.evaluate(
      PediatricOrsInput(
        weightKg = 12.0,
        ageUnder2Years = true,
        wetDiapersLast8Hours = 2,
        vomitingEpisodes24h = 0,
        diarrheaEpisodes24h = 2,
        selectedSignIds = emptySet(),
      ),
      nowMs,
    )
    assertEquals(DehydrationSeverityTier.NO_DEHYDRATION, planA.tier)
    assertEquals("WHO_PLAN_A", planA.planCode)

    val planB = PediatricOrsEngine.evaluate(
      PediatricOrsInput(
        weightKg = 12.0,
        ageUnder2Years = false,
        wetDiapersLast8Hours = 1,
        vomitingEpisodes24h = 3,
        diarrheaEpisodes24h = 4,
        selectedSignIds = setOf("no_tears_dry_mouth"),
      ),
      nowMs,
    )
    assertEquals(DehydrationSeverityTier.MILD_MODERATE, planB.tier)
    assertEquals(600, planB.fourHourMinMl)
    assertEquals(900, planB.fourHourMaxMl)

    val urgent = PediatricOrsEngine.evaluate(
      PediatricOrsInput(
        weightKg = 8.0,
        ageUnder2Years = true,
        wetDiapersLast8Hours = 0,
        vomitingEpisodes24h = 4,
        diarrheaEpisodes24h = 5,
        selectedSignIds = setOf("sunken_eyes_or_fontanelle"),
      ),
      nowMs,
    )
    assertEquals(DehydrationSeverityTier.SEVERE_RED_FLAG, urgent.tier)
    assertTrue(urgent.redFlagReasonsFa.isNotEmpty())

    val context = RuntimeEnvironment.getApplication()
    PediatricOrsEngine.saveToPreferences(context, planB)
    val loaded = PediatricOrsEngine.loadLatestFromPreferences(context, nowMs + 1000L)
    assertNotNull(loaded)
    assertEquals(DehydrationSeverityTier.MILD_MODERATE, loaded?.tier)
  }

  @Test
  fun homeCabinet_auditsExpiryPaoAndOverlapsAndPersists() {
    val nowMs = localNoonMs(2026, 12, 4) // 1405/09/13
    val dayMs = 86_400_000L

    assertNull(
      HomeMedicineCabinetEngine.createItem(
        productNameFa = "استامینوفن",
        ingredientGroup = CabinetIngredientGroup.ACETAMINOPHEN,
        expiryJalaliYear = 1406,
        expiryJalaliMonth = 6,
        isOpened = false,
        openedAtEpochMs = null,
        paoDaysAfterOpening = null,
        labelConfirmed = false,
      ),
    )

    val acet = requireNotNull(
      HomeMedicineCabinetEngine.createItem(
        id = "a1",
        productNameFa = "شربت استامینوفن ۱۲۰/۵",
        ingredientGroup = CabinetIngredientGroup.ACETAMINOPHEN,
        expiryJalaliYear = 1407,
        expiryJalaliMonth = 6,
        isOpened = true,
        openedAtEpochMs = nowMs - 10 * dayMs,
        paoDaysAfterOpening = 90,
        labelConfirmed = true,
      ),
    )
    val cold = requireNotNull(
      HomeMedicineCabinetEngine.createItem(
        id = "c1",
        productNameFa = "شربت سرماخوردگی ترکیبی",
        ingredientGroup = CabinetIngredientGroup.COLD_COMBINATION,
        expiryJalaliYear = 1407,
        expiryJalaliMonth = 6,
        isOpened = false,
        openedAtEpochMs = null,
        paoDaysAfterOpening = null,
        labelConfirmed = true,
      ),
    )
    val expired = requireNotNull(
      HomeMedicineCabinetEngine.createItem(
        id = "e1",
        productNameFa = "شربت منقضی قدیمی",
        ingredientGroup = CabinetIngredientGroup.IBUPROFEN,
        expiryJalaliYear = 1405,
        expiryJalaliMonth = 6,
        isOpened = false,
        openedAtEpochMs = null,
        paoDaysAfterOpening = null,
        labelConfirmed = true,
      ),
    )

    val audit = HomeMedicineCabinetEngine.audit(listOf(acet, cold, expired), nowMs)
    assertEquals(1, audit.expiredCount)
    assertEquals(1, audit.criticalOverlapCount)
    assertTrue(audit.overlaps.any { it.id == "overlap_acetaminophen" })

    val context = RuntimeEnvironment.getApplication()
    HomeMedicineCabinetEngine.saveToPreferences(context, listOf(acet, cold))
    val restored = HomeMedicineCabinetEngine.loadFromPreferences(context)
    assertEquals(2, restored.size)
  }

  @Test
  fun clinicVisitSheet_aggregatesAllSourcesAndEscapesHtmlSafely() {
    val nowMs = localNoonMs(2026, 12, 4)
    val summary = PharmacyClinicSummaryData(
      childAliasFa = "علی <script>alert(1)</script>",
      ageLabelFa = "۲ سال",
      weightLabelFa = "۱۲ کیلوگرم",
      allergiesFa = "ندارد",
      currentMedsFa = "ثبت‌نشده",
      latestFeverLabelFa = "۳۸.۵ درجه",
      peakFeverLabelFa = "۳۸.۸ درجه",
      recentDosesSummaryFa = listOf("استامینوفن (۵ سی‌سی)"),
      nextSafeDoseLinesFa = emptyList(),
      redFlagNoticeFa = null,
      plainTextFa = "خلاصه پایه",
    )
    val susp = requireNotNull(
      SuspensionDiscardTrackerEngine.createBottle(
        id = "s1",
        drugNameFa = "کوآموکسی‌کلاو ۳۱۲",
        mixedAtEpochMs = nowMs - 2L * 86_400_000L,
        shelfLifeDays = 7,
        storageMode = SuspensionStorageMode.FRIDGE,
        leafletConfirmed = true,
        checklistCompleted = true,
      ),
    )

    val sheet = ClinicVisitSheetExporter.build(
      summary = summary,
      suspensions = listOf(susp),
      cabinetItems = emptyList(),
      latestOrs = null,
      nowMs = nowMs,
    )

    assertEquals("۱۳ آذر ۱۴۰۵", sheet.generatedJalaliFa)
    assertEquals(1, sheet.suspensionLinesFa.size)
    assertTrue(sheet.fullPlainTextFa.contains("کوآموکسی‌کلاو ۳۱۲"))
    assertFalse(sheet.printableHtmlFa.contains("<script>alert(1)</script>"))
    assertTrue(sheet.printableHtmlFa.contains("&lt;script&gt;alert(1)&lt;/script&gt;"))
  }
}
