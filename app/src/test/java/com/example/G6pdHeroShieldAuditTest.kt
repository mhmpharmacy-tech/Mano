package com.example

import com.example.ui.components.CabinetIngredientGroup
import com.example.ui.components.G6pdActiveShieldEngine
import com.example.ui.components.G6pdAuditSeverity
import com.example.ui.components.G6pdShieldRiskTier
import com.example.ui.components.HomeCabinetItem
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class G6pdHeroShieldAuditTest {

  @Test
  fun detectProfileG6pdHint_detectsPersianAndEnglishKeywords() {
    assertTrue(G6pdActiveShieldEngine.detectProfileG6pdHint("حساسیت به باقلا و فاویسم", ""))
    assertTrue(G6pdActiveShieldEngine.detectProfileG6pdHint("", "سابقه G6PD confirmed"))
    assertTrue(G6pdActiveShieldEngine.detectProfileG6pdHint("Favism", null))
    assertFalse(G6pdActiveShieldEngine.detectProfileG6pdHint("پنی‌سیلین", "استامینوفن"))
    assertFalse(G6pdActiveShieldEngine.detectProfileG6pdHint("", "ندارد"))
  }

  @Test
  fun auditSavedMedications_auditsAllThreeSourcesWithPrioritySortingAndDeduplication() {
    val cabinet = listOf(
      HomeCabinetItem(
        id = "c1",
        productNameFa = "استامینوفن کودکان",
        ingredientGroup = CabinetIngredientGroup.ACETAMINOPHEN,
        expiryJalaliYear = 1406,
        expiryJalaliMonth = 6,
        isOpened = false,
        openedAtEpochMs = null,
        paoDaysAfterOpening = null,
        labelConfirmed = true,
      ),
      HomeCabinetItem(
        id = "c2",
        productNameFa = "شربت سرماخوردگی اطفال کلداکس",
        ingredientGroup = CabinetIngredientGroup.COLD_COMBINATION,
        expiryJalaliYear = 1406,
        expiryJalaliMonth = 6,
        isOpened = false,
        openedAtEpochMs = null,
        paoDaysAfterOpening = null,
        labelConfirmed = true,
      ),
      HomeCabinetItem(
        id = "c3",
        productNameFa = "داپسون",
        ingredientGroup = CabinetIngredientGroup.OTHER,
        expiryJalaliYear = 1406,
        expiryJalaliMonth = 6,
        isOpened = false,
        openedAtEpochMs = null,
        paoDaysAfterOpening = null,
        labelConfirmed = true,
      ),
    )

    val audited = G6pdActiveShieldEngine.auditSavedMedications(
      cabinetItems = cabinet,
      treatmentPlanMedNamesFa = listOf("کوتریموکسازول", "داپسون", "شربت ناشناخته تستی"),
      currentMedsFa = "ندارد، ثبت نشده، نیتروفورانتوئین",
    )

    // Deduplicated داپسون, ignored ندارد & ثبت نشده -> 6 unique items
    assertEquals(6, audited.size)

    // Sorted by severity: CRITICAL -> CAUTION -> UNKNOWN -> INFO -> STANDARD
    assertEquals(G6pdAuditSeverity.CRITICAL, audited[0].severity)
    assertEquals("داپسون", audited[0].medicationLabelFa)

    val cautionItems = audited.filter { it.severity == G6pdAuditSeverity.CAUTION }
    assertEquals(2, cautionItems.size)
    assertTrue(cautionItems.any { it.medicationLabelFa.contains("کلداکس") })
    assertTrue(cautionItems.any { it.medicationLabelFa == "نیتروفورانتوئین" })

    val unknownItem = audited.first { it.severity == G6pdAuditSeverity.UNKNOWN }
    assertEquals("شربت ناشناخته تستی", unknownItem.medicationLabelFa)
    assertEquals(G6pdShieldRiskTier.UNKNOWN_REQUIRE_REVIEW, unknownItem.tier)

    val infoItem = audited.first { it.severity == G6pdAuditSeverity.INFO }
    assertEquals("کوتریموکسازول", infoItem.medicationLabelFa)

    assertEquals(G6pdAuditSeverity.STANDARD, audited.last().severity)
  }

  @Test
  fun evaluateQuery_isFailClosedForUnknownMedicationsAndFlagsHouseholdTriggers() {
    assertEquals(G6pdShieldRiskTier.HOUSEHOLD_TRIGGER_AVOID, G6pdActiveShieldEngine.evaluateQuery("باقلا").tier)
    assertEquals(G6pdShieldRiskTier.HOUSEHOLD_TRIGGER_AVOID, G6pdActiveShieldEngine.evaluateQuery("نفتالین").tier)
    assertEquals(G6pdShieldRiskTier.HOUSEHOLD_TRIGGER_AVOID, G6pdActiveShieldEngine.evaluateQuery("حنا").tier)
    assertEquals(G6pdShieldRiskTier.HIGH_AVOID, G6pdActiveShieldEngine.evaluateQuery("Methylene Blue").tier)

    val unknown = G6pdActiveShieldEngine.evaluateQuery("شربت گیاهی ناشناخته")
    assertEquals(G6pdShieldRiskTier.UNKNOWN_REQUIRE_REVIEW, unknown.tier)
    assertTrue(unknown.guidanceFa.contains("به معنی بی‌خطر بودن"))
  }
}
