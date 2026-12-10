package com.example

import android.app.Application
import com.example.ui.screens.iranianStandardDosingMatch
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import java.io.File

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], application = Application::class)
class IranianStandardDosingMatchTest {
  private fun loadClinicalJson(name: String): JSONObject =
    JSONObject(
      listOf(File("../src/data/clinical-rules/$name"), File("src/data/clinical-rules/$name"))
        .first { it.isFile }
        .readText(),
    )

  @Test
  fun reportedIranianFormulationsCannotAuthorizeProductSpecificDosing() {
    val array=loadClinicalJson("unified-product-review.json").getJSONArray("items")
    val registry=loadClinicalJson("catalog-storage-brand-review.json")
    val rows=(0 until array.length()).map(array::getJSONObject)
    assertEquals(550,rows.size)
    for(p in rows)assertNull(p.getString("key"),iranianStandardDosingMatch(p,registry,rows))
    val original=rows.single{it.getString("key")=="family:tylofen-exir"}
    val forged=JSONObject(original.toString()).put("clinicalApproved",true).put("labelVerified",true)
    assertNull(iranianStandardDosingMatch(forged,registry,rows))
    assertNull(iranianStandardDosingMatch(forged,null,rows))
    assertNull(iranianStandardDosingMatch(forged,registry))
  }

  @Test
  fun conflictingProductsAndCombosRemainStrictlyLocked() {
    val unifiedRows = loadClinicalJson("unified-product-review.json").getJSONArray("items")
    val conflictRegistry = loadClinicalJson("catalog-storage-brand-review.json")
    val byKey = (0 until unifiedRows.length())
      .map { unifiedRows.getJSONObject(it) }
      .associateBy { it.getString("key") }

    val mustStayBlocked = listOf(
      "family:stadin-g-raha-200",
      "family:stadin-dc-raha-200",
      "family:stadin-d-raha-200",
      "base:intrapharm-fefol-kids",
      "family:asmavit-vitabiotics",
      "base:nan-al110",
      "family:arta-baby-synbiotic-30",
      "base:eurhovital-ferrokids",
      "base:pediabest-sleep",
    )

    for (key in mustStayBlocked) {
      val product = byKey[key]
      assertNotNull("Missing product: $key", product)
      assertNull(
        "Product $key must remain locked",
        iranianStandardDosingMatch(product!!, conflictRegistry),
      )
    }
  }

  @Test
  fun heuristicOverlapRequiresDistinctProductsAndNeverInfersConfirmedIngredients(){
    val a=JSONObject().put("key","synthetic:a").put("name","آهن و کلسیم")
    val b=JSONObject().put("key","synthetic:b").put("name","نمونه")
    assertTrue(com.example.ui.screens.evaluateNativeCatalogHiddenOverlap(listOf(a,a)).isEmpty())
    assertTrue(com.example.ui.screens.evaluateNativeCatalogHiddenOverlap(listOf(a,b)).none{it.id=="iron_calcium_absorption"})
    val c=JSONObject().put("key","synthetic:c").put("name","ایبوپروفن")
    val d=JSONObject().put("key","synthetic:d").put("name","ایبوپروفن")
    val finding=com.example.ui.screens.evaluateNativeCatalogHiddenOverlap(listOf(c,d)).single{it.id=="duplicate_ibuprofen"}
    assertTrue(finding.detailFa.contains("احتمال"));assertTrue(finding.actionFa.contains("تعیین فاصله یا دوز نیست"))
  }

  @Test
  fun hiddenOverlapAuditorDetectsIranianHouseholdRisksAndSyringeFormulationLinksCleanly() {
    val unifiedRows = loadClinicalJson("unified-product-review.json").getJSONArray("items")
    val conflictRegistry = loadClinicalJson("catalog-storage-brand-review.json")
    val byKey = (0 until unifiedRows.length())
      .map { unifiedRows.getJSONObject(it) }
      .associateBy { it.getString("key") }

    // The standalone reference engine is tested independently of product approval.
    val dose12kg = com.example.domain.util.LiquidDoseVisualizerEngine.evaluate(
      com.example.domain.util.LiquidFormulationId.ACETAMINOPHEN_SYRUP_120_5,
      ageMonths = 24,
      weightKg = 12f,
    )
    assertFalse(dose12kg.isBlocked)
    assertTrue(dose12kg.recommendedMl in 5.0f..7.5f)

    val acetOverlap = com.example.ui.screens.evaluateNativeCatalogHiddenOverlap(
      listOf(byKey["family:tylofen-exir"]!!, byKey["family:stadin-dc-raha-200"]!!),
    )
    assertTrue(acetOverlap.any { it.id == "hidden_acetaminophen_duplication" && it.isDanger })

    val antiOverlap = com.example.ui.screens.evaluateNativeCatalogHiddenOverlap(
      listOf(byKey["family:cetirizine-abidi-60"]!!, byKey["family:stadin-dc-raha-200"]!!),
    )
    assertTrue(antiOverlap.any { it.id == "duplicate_antihistamine" && it.isDanger })

    val vitDOverlap = com.example.ui.screens.evaluateNativeCatalogHiddenOverlap(
      listOf(byKey["base:eurhovital-kinder-multivitamin"]!!, byKey["family:pediabest-d3-30"]!!),
    )
    assertTrue(vitDOverlap.any { it.id == "cumulative_vitamin_d" })

    val ironCalc = com.example.ui.screens.evaluateNativeCatalogHiddenOverlap(
      listOf(byKey["base:pharmanutra-sideral-gocce"]!!, byKey["family:eurhovital-calcikid-200"]!!),
    )
    assertTrue(ironCalc.any { it.id == "iron_calcium_absorption" })
  }
}
