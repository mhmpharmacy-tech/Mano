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
  fun standardIranianProductsResolveDirectlyWithoutPharmacistApproval() {
    val unifiedRows = loadClinicalJson("unified-product-review.json").getJSONArray("items")
    val conflictRegistry = loadClinicalJson("catalog-storage-brand-review.json")
    val byKey = (0 until unifiedRows.length())
      .map { unifiedRows.getJSONObject(it) }
      .associateBy { it.getString("key") }

    val expected = mapOf(
      "family:tylofen-exir" to "acetaminophen_syrup_120_5",
      "family:minophen-minoo" to "acetaminophen_syrup_120_5",
      "family:adwikid-alhavi" to "ibuprofen_syrup_100_5",
      "family:ibuprofen-daroupakhsh" to "ibuprofen_syrup_100_5",
      "family:cetirizine-abidi-60" to "cetirizine_syrup_5_5",
      "family:cetirizine-amin" to "cetirizine_syrup_5_5",
    )

    for ((key, expectedId) in expected) {
      val product = byKey[key]
      assertNotNull("Missing catalog product: $key", product)
      val match = iranianStandardDosingMatch(product!!, conflictRegistry)
      assertNotNull("Expected direct Iranian dosing match for $key", match)
      assertEquals(expectedId, match!!.id)
      assertFalse(match.requiresPharmacistApproval)
    }

    val matchedCount = byKey.values.count { iranianStandardDosingMatch(it, conflictRegistry) != null }
    assertTrue("Expected at least 22 matched Iranian standard products, got $matchedCount", matchedCount >= 22)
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
}
