package com.example

import com.example.ui.components.IntakeFormulaSubFilter
import com.example.ui.components.classifyIntakeFormula
import com.example.ui.components.filterIntakeProducts
import com.example.ui.components.parseIntakeCatalog
import java.io.File
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34])
class CatalogIntakeReviewClassifierTest {

  private fun loadCatalogJson(): String {
    val candidates = listOf(
      File("src/data/catalog-review/pediatric-products.json"),
      File("../src/data/catalog-review/pediatric-products.json"),
      File("app/src/internalReview/assets/pediatric-products.json"),
    )
    val file = candidates.firstOrNull { it.exists() }
      ?: error("Could not locate pediatric-products.json for review classifier test")
    return file.readText(Charsets.UTF_8)
  }

  @Test
  fun intakeCatalogSchemaLocksAndClassifiesAll22Formulas() {
    val categories = parseIntakeCatalog(loadCatalogJson())
    assertEquals(10, categories.size)
    assertEquals(97, categories.sumOf { it.products.size })

    val formulaCategory = categories.first { it.id == "infant_formula" }
    assertEquals(22, formulaCategory.products.size)

    formulaCategory.products.forEach { product ->
      val classification = classifyIntakeFormula(product)
      assertTrue(
        "Formula ${product.id} must have at least one clinical or age tag",
        classification.tags.isNotEmpty(),
      )
      assertFalse(classification.badgeFa.isBlank())
    }

    assertEquals(8, filterIntakeProducts(formulaCategory.products, "", IntakeFormulaSubFilter.STAGE_1_0_6M).size)
    assertEquals(6, filterIntakeProducts(formulaCategory.products, "", IntakeFormulaSubFilter.STAGE_2_6_12M).size)
    assertEquals(3, filterIntakeProducts(formulaCategory.products, "", IntakeFormulaSubFilter.STAGE_3_12M_PLUS).size)
    assertEquals(2, filterIntakeProducts(formulaCategory.products, "", IntakeFormulaSubFilter.SPECIALTY_REFLUX_COMFORT).size)
    assertEquals(6, filterIntakeProducts(formulaCategory.products, "", IntakeFormulaSubFilter.SPECIALTY_ALLERGY_LF_SOY).size)

    val lactosFreeSearch = filterIntakeProducts(
      formulaCategory.products,
      "نان",
      IntakeFormulaSubFilter.SPECIALTY_ALLERGY_LF_SOY,
    )
    assertEquals(listOf("nan-ha-1", "nan-al110"), lactosFreeSearch.map { it.id })
  }
}
