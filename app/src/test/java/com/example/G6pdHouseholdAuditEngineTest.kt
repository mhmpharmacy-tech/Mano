package com.example

import com.example.domain.util.G6pdHouseholdAuditEngine
import com.example.domain.util.G6pdHouseholdCategory
import com.example.domain.util.G6pdHouseholdRiskLevel
import com.example.domain.util.HomeAuditItemState
import com.example.domain.util.HomeReadinessStatus
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class G6pdHouseholdAuditEngineTest {

  @Test
  fun allFourCategoriesHaveEntriesAndChecklistItems() {
    G6pdHouseholdCategory.entries.forEach { category ->
      val entries = G6pdHouseholdAuditEngine.entriesForCategory(category)
      assertTrue(
        "Category ${category.id} must have at least one household entry",
        entries.isNotEmpty(),
      )
    }
    assertEquals(8, G6pdHouseholdAuditEngine.CHECKLIST_ITEMS.size)
  }

  @Test
  fun scanQueryIdentifiesFoodAndLegumeRisksAndMyths() {
    val fava = G6pdHouseholdAuditEngine.scanQuery("باقلاپلو")
    assertEquals(G6pdHouseholdRiskLevel.STRICT_AVOID, fava.riskLevel)
    assertTrue(fava.matchedEntries.any { it.id == "fava_beans" })

    val falafel = G6pdHouseholdAuditEngine.scanQuery("فلافل")
    assertEquals(G6pdHouseholdRiskLevel.CAUTION_VERIFY, falafel.riskLevel)
    assertTrue(falafel.matchedEntries.any { it.id == "fava_flour_falafel" })

    val lentils = G6pdHouseholdAuditEngine.scanQuery("عدس")
    assertEquals(G6pdHouseholdRiskLevel.USUALLY_TOLERATED, lentils.riskLevel)
    assertTrue(lentils.matchedEntries.any { it.id == "other_legumes_lentils" })
  }

  @Test
  fun scanQueryIdentifiesHomeChemicalsCosmeticsAndHerbalTriggers() {
    val naphthalene = G6pdHouseholdAuditEngine.scanQuery("نفتالین")
    assertEquals(G6pdHouseholdRiskLevel.STRICT_AVOID, naphthalene.riskLevel)
    assertEquals(G6pdHouseholdCategory.HOUSEHOLD_CHEMICAL, naphthalene.matchedEntries.first().category)

    val deodorizer = G6pdHouseholdAuditEngine.scanQuery("بوگیر سرویس")
    assertEquals(G6pdHouseholdRiskLevel.STRICT_AVOID, deodorizer.riskLevel)

    val henna = G6pdHouseholdAuditEngine.scanQuery("حنا")
    assertEquals(G6pdHouseholdRiskLevel.STRICT_AVOID, henna.riskLevel)
    assertEquals(G6pdHouseholdCategory.COSMETIC_TOPICAL, henna.matchedEntries.first().category)

    val vicks = G6pdHouseholdAuditEngine.scanQuery("پماد ویکس")
    assertEquals(G6pdHouseholdRiskLevel.CAUTION_VERIFY, vicks.riskLevel)

    val mentholEn = G6pdHouseholdAuditEngine.scanQuery("menthol")
    assertEquals(G6pdHouseholdRiskLevel.CAUTION_VERIFY, mentholEn.riskLevel)

    val attari = G6pdHouseholdAuditEngine.scanQuery("دمنوش عطاری")
    assertEquals(G6pdHouseholdRiskLevel.STRICT_AVOID, attari.riskLevel)
    assertEquals(G6pdHouseholdCategory.HERBAL_TRADITIONAL, attari.matchedEntries.first().category)
  }

  @Test
  fun scanQueryFailsClosedForUnknownProducts() {
    val unknown = G6pdHouseholdAuditEngine.scanQuery("شربت خانگی ناشناخته")
    assertEquals(G6pdHouseholdRiskLevel.UNKNOWN_REQUIRE_REVIEW, unknown.riskLevel)
    assertTrue(unknown.matchedEntries.isEmpty())
    assertTrue(unknown.headlineFa.contains("نیازمند بررسی"))

    val blank = G6pdHouseholdAuditEngine.scanQuery("   ")
    assertEquals(G6pdHouseholdRiskLevel.UNKNOWN_REQUIRE_REVIEW, blank.riskLevel)
    assertTrue(blank.matchedEntries.isEmpty())
  }

  @Test
  fun evaluateReadinessTransitionsAcrossAllFourStatuses() {
    val unaudited = G6pdHouseholdAuditEngine.evaluateReadiness(emptyMap())
    assertEquals(HomeReadinessStatus.UNAUDITED, unaudited.status)
    assertEquals(0, unaudited.clearedCount)
    assertEquals(8, unaudited.unauditedCount)

    val inProgress = G6pdHouseholdAuditEngine.evaluateReadiness(
      mapOf(
        "kitchen_fava_free" to HomeAuditItemState.CLEARED,
        "closet_no_naphthalene" to HomeAuditItemState.CLEARED,
      ),
    )
    assertEquals(HomeReadinessStatus.IN_PROGRESS, inProgress.status)
    assertEquals(2, inProgress.clearedCount)
    assertEquals(6, inProgress.unauditedCount)
    assertEquals(0, inProgress.presentTriggerCount)

    val allClearedMap = G6pdHouseholdAuditEngine.CHECKLIST_ITEMS.associate {
      it.id to HomeAuditItemState.CLEARED
    }
    val ready = G6pdHouseholdAuditEngine.evaluateReadiness(allClearedMap)
    assertEquals(HomeReadinessStatus.READY, ready.status)
    assertEquals(8, ready.clearedCount)
    assertEquals(1f, ready.progressFraction, 0.001f)

    val actionRequired = G6pdHouseholdAuditEngine.evaluateReadiness(
      allClearedMap + ("skin_no_henna" to HomeAuditItemState.TRIGGER_PRESENT),
    )
    assertEquals(HomeReadinessStatus.ACTION_REQUIRED, actionRequired.status)
    assertEquals(1, actionRequired.presentTriggerCount)
    assertEquals(7, actionRequired.clearedCount)
    assertTrue(actionRequired.heroBadgeLabelFa.contains("نیازمند حذف"))
  }
}
