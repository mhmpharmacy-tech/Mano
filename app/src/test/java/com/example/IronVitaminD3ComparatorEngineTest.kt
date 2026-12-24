package com.example

import android.app.Application
import com.example.domain.util.DropAgeBand
import com.example.domain.util.DropAlertSeverity
import com.example.domain.util.DropCatalogKind
import com.example.domain.util.DropCoFactor
import com.example.domain.util.IronVitaminD3ComparatorEngine
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import java.io.File

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], application = Application::class)
class IronVitaminD3ComparatorEngineTest {

    private fun loadUnified(): JSONObject =
        JSONObject(
            listOf(
                File("../src/data/clinical-rules/unified-product-review.json"),
                File("src/data/clinical-rules/unified-product-review.json"),
            ).first { it.isFile }.readText()
        )

    @Test
    fun loadsAllCuratedIronAndD3DropsWithoutApprovingOrInventingStrengths() {
        val items = IronVitaminD3ComparatorEngine.loadCatalogFromUnifiedJson(loadUnified())
        val iron = items.filter { it.kind == DropCatalogKind.IRON }
        val d3 = items.filter { it.kind == DropCatalogKind.VITAMIN_D3 }

        assertEquals(IronVitaminD3ComparatorEngine.CURATED_IRON_KEYS.size, iron.size)
        assertEquals(IronVitaminD3ComparatorEngine.CURATED_VITAMIN_D3_KEYS.size, d3.size)
        assertTrue(items.all { !it.clinicalApproved && !it.labelVerified })

        // Verify updated manufacturer/holder metadata flows into comparator
        val zadiron = items.single { it.key == "family:zadiron-30" }
        assertEquals("هگمتان داروی غرب", zadiron.manufacturer)
        assertEquals("حکیمان طب کار", zadiron.authorizationHolder)
        assertTrue(zadiron.containsVitaminD3 && zadiron.containsVitaminA && zadiron.containsZinc)

        // Conflict items stay flagged and never expose invented numeric strengths
        val pediabestIron = items.single { it.key == "family:pediabest-iron" }
        assertTrue(pediabestIron.isConflict)
        assertNull(pediabestIron.numericIronMgPerMl)

        val ferrokids = items.single { it.key == "base:eurhovital-ferrokids" }
        assertTrue(ferrokids.isConflict)
        assertNull(ferrokids.numericIronMgPerMl)

        // Per-drop unit trap flag
        val kid3Fort = items.single { it.key == "family:bsk-kid3-fort-15" }
        assertTrue(kid3Fort.isPerDropUnit)
        assertNull(kid3Fort.numericD3IuPerMl)
    }

    @Test
    fun detectsConcentrationMismatchesAndUnitTrapsWhenComparingBrands() {
        val byKey = IronVitaminD3ComparatorEngine.loadCatalogFromUnifiedJson(loadUnified()).associateBy { it.key }

        val ironCompare = IronVitaminD3ComparatorEngine.comparePair(
            byKey.getValue("family:hihealth-felip-30"),
            byKey.getValue("family:hihealth-felip-fort-30"),
        )
        assertTrue(ironCompare.mismatchAlerts.any { it.id == "iron_strength_mismatch" })

        val d3UnitTrap = IronVitaminD3ComparatorEngine.comparePair(
            byKey.getValue("family:bsk-kid3-15"),
            byKey.getValue("family:bsk-kid3-fort-15"),
        )
        assertTrue(d3UnitTrap.mismatchAlerts.any { it.id == "d3_unit_trap" && it.severity == DropAlertSeverity.CRITICAL_DUPLICATE })

        val d3StrengthDiff = IronVitaminD3ComparatorEngine.comparePair(
            byKey.getValue("family:bsk-kid3-15"),
            byKey.getValue("family:pediabest-d3-30"),
        )
        assertTrue(d3StrengthDiff.mismatchAlerts.any { it.id == "d3_strength_mismatch" })

        val adVsD3 = IronVitaminD3ComparatorEngine.comparePair(
            byKey.getValue("family:pediabest-d3-30"),
            byKey.getValue("base:pediabest-ad-drops"),
        )
        assertTrue(adVsD3.mismatchAlerts.any { it.id == "ad_vs_d3_difference" })
    }

    @Test
    fun preventsDuplicateVitaminsAgeHazardsAndDrugFoodInteractions() {
        val byKey = IronVitaminD3ComparatorEngine.loadCatalogFromUnifiedJson(loadUnified()).associateBy { it.key }

        // Combined Iron+A+D+Zinc paired with standalone D3 must raise CRITICAL_DUPLICATE
        val dupEval = IronVitaminD3ComparatorEngine.evaluateRegimen(
            ageBand = DropAgeBand.MONTHS_6_12,
            selectedIron = byKey.getValue("family:bsk-adzofer-30"),
            selectedD3 = byKey.getValue("family:pediabest-d3-30"),
            coFactors = setOf(DropCoFactor.ZINC, DropCoFactor.LEVOTHYROXINE, DropCoFactor.CALCIUM_DAIRY),
        )
        assertTrue(dupEval.alerts.any { it.id == "dup_iron_d3_combo" && it.severity == DropAlertSeverity.CRITICAL_DUPLICATE })
        assertTrue(dupEval.alerts.any { it.id == "cofactor_zinc_iron" && it.severity == DropAlertSeverity.CRITICAL_DUPLICATE })
        assertTrue(dupEval.alerts.any { it.id == "cofactor_levothyroxine_iron" && it.severity == DropAlertSeverity.CRITICAL_DUPLICATE })
        assertTrue(dupEval.alerts.any { it.id == "cofactor_calcium_iron" && it.severity == DropAlertSeverity.SPACING_REQUIRED })
        assertTrue(dupEval.spacingTimeline.size >= 3)

        // Under 6 months iron caution
        val infantEval = IronVitaminD3ComparatorEngine.evaluateRegimen(
            ageBand = DropAgeBand.fromMonths(3),
            selectedIron = byKey.getValue("family:hihealth-felip-30"),
            selectedD3 = byKey.getValue("family:vitane-d-trol-30"),
            coFactors = setOf(DropCoFactor.FORMULA_FORTIFIED),
        )
        assertEquals(DropAgeBand.UNDER_6M, infantEval.ageBand)
        assertTrue(infantEval.alerts.any { it.id == "age_under_6m_iron" })
        assertTrue(infantEval.alerts.any { it.id == "cofactor_formula_ad" })

        // Probiotic + D3 drop with hot liquid and antibiotic
        val probEval = IronVitaminD3ComparatorEngine.evaluateRegimen(
            ageBand = DropAgeBand.MONTHS_12_24,
            selectedIron = null,
            selectedD3 = byKey.getValue("family:zist-wellgut-d3-15"),
            coFactors = setOf(DropCoFactor.PROBIOTIC_HEAT, DropCoFactor.ANTIBIOTIC),
        )
        assertTrue(probEval.alerts.any { it.id == "cofactor_probiotic_heat" && it.severity == DropAlertSeverity.CRITICAL_DUPLICATE })
        assertTrue(probEval.alerts.any { it.id == "cofactor_antibiotic_spacing" })

        // Missing/null JSON fails closed with empty list
        assertTrue(IronVitaminD3ComparatorEngine.loadCatalogFromUnifiedJson(null).isEmpty())
    }
}
