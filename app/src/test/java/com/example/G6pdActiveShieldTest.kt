package com.example

import android.app.Application
import com.example.ui.components.CabinetIngredientGroup
import com.example.ui.components.ClinicVisitSheetExporter
import com.example.ui.components.G6pdActiveShieldEngine
import com.example.ui.components.G6pdShieldRiskTier
import com.example.ui.components.HomeMedicineCabinetEngine
import com.example.ui.components.PharmacyClinicSummaryData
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
class G6pdActiveShieldTest {

  @Test
  fun evaluateQuery_coversCpicHighTriggersCautionAndFailClosedUnknown() {
    assertEquals(G6pdShieldRiskTier.HIGH_AVOID, G6pdActiveShieldEngine.evaluateQuery("داپسون").tier)
    assertEquals(G6pdShieldRiskTier.HIGH_AVOID, G6pdActiveShieldEngine.evaluateQuery("Methylene Blue").tier)
    assertEquals(G6pdShieldRiskTier.HOUSEHOLD_TRIGGER_AVOID, G6pdActiveShieldEngine.evaluateQuery("باقلا").tier)
    assertEquals(G6pdShieldRiskTier.HOUSEHOLD_TRIGGER_AVOID, G6pdActiveShieldEngine.evaluateQuery("نفتالین").tier)
    assertEquals(G6pdShieldRiskTier.HOUSEHOLD_TRIGGER_AVOID, G6pdActiveShieldEngine.evaluateQuery("حنا").tier)
    assertEquals(G6pdShieldRiskTier.CAUTION_REGIMEN_DEPENDENT, G6pdActiveShieldEngine.evaluateQuery("نیتروفورانتوئین").tier)
    assertEquals(G6pdShieldRiskTier.CAUTION_REGIMEN_DEPENDENT, G6pdActiveShieldEngine.evaluateQuery("آسپرین").tier)
    assertEquals(G6pdShieldRiskTier.CPIC_LOW_TO_NO_REVIEW, G6pdActiveShieldEngine.evaluateQuery("کوتریموکسازول").tier)
    assertEquals(G6pdShieldRiskTier.STANDARD_ANTIPYRETIC_USUAL_DOSE, G6pdActiveShieldEngine.evaluateQuery("استامینوفن").tier)

    val unknown = G6pdActiveShieldEngine.evaluateQuery("داروی ناشناخته تستی")
    assertEquals(G6pdShieldRiskTier.UNKNOWN_REQUIRE_REVIEW, unknown.tier)
    assertTrue(unknown.guidanceFa.contains("به معنی بی‌خطر بودن"))
  }

  @Test
  fun evaluateQuery_rejectsUnreviewedFragmentsBrandsAndCombinations() {
    for (q in listOf("para", "ras", "Asacol", "sulfasalazine", "acetaminophen + unknown",
      "acetaminophen / ibuprofen", "dapsone + ibuprofen", "شربت کوتریموکسازول فارابی")) {
      val result = G6pdActiveShieldEngine.evaluateQuery(q)
      assertNull(result.matchedEntry)
      assertEquals(q, G6pdShieldRiskTier.UNKNOWN_REQUIRE_REVIEW, result.tier)
    }
    assertEquals(G6pdShieldRiskTier.HIGH_AVOID, G6pdActiveShieldEngine.evaluateQuery("قرص داپسون").tier)
    assertEquals(G6pdShieldRiskTier.CPIC_LOW_TO_NO_REVIEW, G6pdActiveShieldEngine.evaluateQuery("شربت کوتریموکسازول").tier)
  }

  @Test
  fun auditCabinetAndPreferences_flagUnsafeBottlesAndPersistShieldToggle() {
    val context = RuntimeEnvironment.getApplication()
    assertFalse(G6pdActiveShieldEngine.isEnabled(context))
    G6pdActiveShieldEngine.setEnabled(context, true)
    assertTrue(G6pdActiveShieldEngine.isEnabled(context))

    val items = listOf(
      requireNotNull(
        HomeMedicineCabinetEngine.createItem(
          id = "g1",
          productNameFa = "قرص داپسون",
          ingredientGroup = CabinetIngredientGroup.OTHER,
          expiryJalaliYear = 1407,
          expiryJalaliMonth = 6,
          isOpened = false,
          openedAtEpochMs = null,
          paoDaysAfterOpening = null,
          labelConfirmed = true,
        ),
      ),
      requireNotNull(
        HomeMedicineCabinetEngine.createItem(
          id = "g2",
          productNameFa = "شربت سرماخوردگی کودکان",
          ingredientGroup = CabinetIngredientGroup.COLD_COMBINATION,
          expiryJalaliYear = 1407,
          expiryJalaliMonth = 6,
          isOpened = false,
          openedAtEpochMs = null,
          paoDaysAfterOpening = null,
          labelConfirmed = true,
        ),
      ),
    )

    assertEquals(0, G6pdActiveShieldEngine.auditCabinet(items, g6pdEnabled = false).size)
    val flags = G6pdActiveShieldEngine.auditCabinet(items, g6pdEnabled = true)
    assertEquals(2, flags.size)
    assertTrue(flags.any { it.itemId == "g1" && it.isCritical })
    val unknown = items.first().copy(id = "unknown", productNameFa = "acetaminophen + unknown")
    val unknownFlag = G6pdActiveShieldEngine.auditCabinet(listOf(unknown), g6pdEnabled = true).single()
    assertFalse(unknownFlag.isCritical)
    assertTrue(unknownFlag.titleFa.contains("هنوز تطبیق نشده"))
    assertTrue(G6pdActiveShieldEngine.auditCabinet(listOf(unknown), g6pdEnabled = false).isEmpty())
  }

  @Test
  fun clinicVisitSheet_embedsG6pdAlertInTextAndHtmlWhenShieldActive() {
    val summary = PharmacyClinicSummaryData(
      childAliasFa = "آراد",
      ageLabelFa = "۳ سال",
      weightLabelFa = "۱۴ کیلوگرم",
      allergiesFa = "ندارد",
      currentMedsFa = "ثبت‌نشده",
      latestFeverLabelFa = "۳۸ درجه",
      peakFeverLabelFa = null,
      recentDosesSummaryFa = emptyList(),
      nextSafeDoseLinesFa = emptyList(),
      redFlagNoticeFa = null,
      plainTextFa = "خلاصه پایه",
    )

    val offSheet = ClinicVisitSheetExporter.build(
      summary = summary,
      suspensions = emptyList(),
      cabinetItems = emptyList(),
      latestOrs = null,
      g6pdShieldEnabled = false,
    )
    assertNull(offSheet.g6pdWarningFa)

    val onSheet = ClinicVisitSheetExporter.build(
      summary = summary,
      suspensions = emptyList(),
      cabinetItems = emptyList(),
      latestOrs = null,
      g6pdShieldEnabled = true,
    )
    assertNotNull(onSheet.g6pdWarningFa)
    assertTrue(onSheet.fullPlainTextFa.contains("G6PD"))
    assertTrue(onSheet.printableHtmlFa.contains("هشدار حیاتی فاویسم (G6PD)"))
  }
}
