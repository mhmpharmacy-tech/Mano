package com.example

import android.app.Application
import com.example.ui.components.DosageFormKind
import com.example.ui.components.resolveDosageFormKind
import com.example.ui.screens.ingredientReviewFor
import com.example.ui.screens.internationalDossierFor
import com.example.ui.screens.nativeCatalogIdentityConflict
import com.example.ui.screens.validateInternationalDossierRegistry
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import java.io.File

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], application = Application::class)
class InternationalClinicalDossierTest {
  private fun loadClinicalJson(name: String): JSONObject =
    JSONObject(
      listOf(File("../src/data/clinical-rules/$name"), File("src/data/clinical-rules/$name"))
        .first { it.isFile }
        .readText(),
    )

  private fun loadReviewJson(name: String): JSONObject =
    JSONObject(
      listOf(File("../docs/review/$name"), File("docs/review/$name"))
        .first { it.isFile }
        .readText(),
    )

  @Test
  fun all74PendingEligibleProductsHaveFailClosedInternationalClinicalDossiers() {
    val dossierRegistry = loadClinicalJson("international-clinical-dossiers.json")
    val legacyRegistry = loadClinicalJson("ingredient-clinical-review.json")
    val unifiedRows = loadClinicalJson("unified-product-review.json").getJSONArray("items")
    val reconciliation = loadReviewJson("clinical-coverage-reconciliation-20261203.json")

    assertTrue("International dossier registry must validate cleanly", validateInternationalDossierRegistry(dossierRegistry))

    val byKey = (0 until unifiedRows.length())
      .map { unifiedRows.getJSONObject(it) }
      .associateBy { it.getString("key") }

    val queueItems = reconciliation.getJSONArray("items")
    val pendingKeys = (0 until queueItems.length())
      .map { queueItems.getJSONObject(it).getString("productKey") }

    assertEquals(reconciliation.getJSONObject("counts").getInt("pending"), pendingKeys.size)
    assertEquals(75, pendingKeys.size)
    assertEquals(542, byKey.size)
    val dossiers = dossierRegistry.getJSONArray("dossiers")
    assertEquals(30, dossiers.length())
    val dossierKeys = (0 until dossiers.length()).flatMap { i ->
      val keys = dossiers.getJSONObject(i).getJSONArray("productKeys")
      (0 until keys.length()).map { keys.getString(it) }
    }
    assertEquals(75, dossierKeys.size)
    assertEquals(75, dossierKeys.toSet().size)
    assertEquals(pendingKeys.toSet(), dossierKeys.toSet())
    assertEquals(327, byKey.values.count { ingredientReviewFor(legacyRegistry, it) != null })
    assertEquals(75, byKey.values.count { internationalDossierFor(dossierRegistry, it) != null })

    for (key in pendingKeys) {
      val product = byKey[key]
      assertNotNull("Product missing from unified catalog: $key", product)
      assertNull("Legacy profile map must stay unchanged for $key", ingredientReviewFor(legacyRegistry, product!!))

      val dossier = internationalDossierFor(dossierRegistry, product)
      assertNotNull("International clinical dossier missing for $key", dossier)
      assertEquals(false, dossier!!.getBoolean("iranLabelVerified"))
      assertEquals(false, dossier.getBoolean("clinicalApproved"))
      assertEquals(false, dossier.getBoolean("doseCalculationEligible"))
      assertTrue(dossier.getJSONArray("warningsFa").length() >= 2)
      assertTrue(dossier.getJSONArray("sources").length() >= 2)
    }
  }

  @Test
  fun tamperedDossierRegistryFailsClosed() {
    val original = loadClinicalJson("international-clinical-dossiers.json")
    val sampleProduct = loadClinicalJson("unified-product-review.json").getJSONArray("items").let { rows ->
      (0 until rows.length()).map { rows.getJSONObject(it) }.first { it.getString("key") == "base:eurhovital-ferrokids" }
    }

    assertNotNull(internationalDossierFor(original, sampleProduct))

    val tamperedLabel = JSONObject(original.toString())
    tamperedLabel.getJSONArray("dossiers").getJSONObject(0).put("iranLabelVerified", true)
    assertFalse(validateInternationalDossierRegistry(tamperedLabel))
    assertNull(internationalDossierFor(tamperedLabel, sampleProduct))

    val tamperedDose = JSONObject(original.toString())
    tamperedDose.getJSONArray("dossiers").getJSONObject(0).put("doseCalculationEligible", true)
    assertFalse(validateInternationalDossierRegistry(tamperedDose))
  }

  @Test
  fun fefolAsmavitAndAl110ConflictsAreExplicitAndUnresolved() {
    val registry = loadClinicalJson("catalog-storage-brand-review.json")
    val keys = listOf(
      "base:intrapharm-fefol-kids",
      "family:asmavit-vitabiotics",
      "base:nan-al110",
      "family:arta-baby-synbiotic-30",
    )
    for (key in keys) {
      val conflict = nativeCatalogIdentityConflict(key, registry)
      assertNotNull("Conflict missing for $key", conflict)
      assertEquals("unresolved", conflict!!.getString("status"))
      assertEquals(false, conflict.getBoolean("clinicalApproved"))
      assertTrue(conflict.getJSONArray("sources").length() >= 2)
    }
  }

  @Test
  fun insecureSourceAndDuplicateKeysFailClosed() {
    val original = loadClinicalJson("international-clinical-dossiers.json")
    val badUrl = JSONObject(original.toString())
    badUrl.getJSONArray("dossiers").getJSONObject(0).getJSONArray("sources").getJSONObject(0).put("url", "https://user:pass@example.com/ref")
    assertFalse(validateInternationalDossierRegistry(badUrl))
    val duplicate = JSONObject(original.toString())
    val rows = duplicate.getJSONArray("dossiers")
    rows.getJSONObject(1).getJSONArray("productKeys").put(rows.getJSONObject(0).getJSONArray("productKeys").getString(0))
    assertFalse(validateInternationalDossierRegistry(duplicate))
  }
  @Test
  fun dosageFormResolverMapsAllCatalogFormsToCleanStudioArtwork() {
    assertEquals(DosageFormKind.FORMULA_TIN, resolveDosageFormKind("infant_formula", "شیر خشک نان AL 110"))
    assertEquals(DosageFormKind.SKIN_TUBE, resolveDosageFormKind("skin_care", "پماد سوختگی پای کودک"))
    assertEquals(DosageFormKind.SACHET_POWDER, resolveDosageFormKind("probiotics", "ساشه کیدی‌لاکت"))
    assertEquals(DosageFormKind.ORAL_DROPS, resolveDosageFormKind("iron", "قطره آهن ففول کیدز"))
    assertEquals(DosageFormKind.SYRUP_BOTTLE, resolveDosageFormKind("cough", "شربت گیاهی سرفه کودک"))
    assertEquals("تصویرسازی شکل دارویی · عکس واقعی بسته نیست", DosageFormKind.SYRUP_BOTTLE.captionFa)
  }
}
