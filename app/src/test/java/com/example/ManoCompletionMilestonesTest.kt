package com.example

import com.example.domain.util.AssetProvenanceKind
import com.example.domain.util.CareFollowUp
import com.example.domain.util.CareFollowUpActionLevel
import com.example.domain.util.CareFollowUpInput
import com.example.domain.util.ContinueCareContext
import com.example.domain.util.DosageFormFilter
import com.example.domain.util.LabParameterEntryInput
import com.example.domain.util.LabRangeComparison
import com.example.domain.util.LabReviewUrgency
import com.example.domain.util.MedicationAdherence
import com.example.domain.util.PediatricLabBriefContext
import com.example.domain.util.PediatricLabPanelId
import com.example.domain.util.PediatricLabReview
import com.example.domain.util.ProductDisambiguation
import com.example.domain.util.SymptomTrend
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class ManoCompletionMilestonesTest {
  @Test
  fun pediatricLabReviewNeverAssumesNormalRangeWithoutPrintedLabBounds() {
    val result = PediatricLabReview.evaluate(
      panelId = PediatricLabPanelId.CBC,
      entries = listOf(
        LabParameterEntryInput(
          parameterId = "hb",
          measuredValueText = "۱۱٫۵",
          unitText = "g/dL",
          refMinText = "",
          refMaxText = "",
        ),
      ),
      checkedRedFlagIds = emptySet(),
    )
    assertEquals(LabReviewUrgency.NEEDS_REFERENCE_RANGE, result.urgency)
    val hb = result.evaluations.first { it.parameterId == "hb" }
    assertEquals(11.5, requireNotNull(hb.measuredValue), 0.001)
    assertEquals(LabRangeComparison.REQUIRES_LAB_RANGE, hb.comparison)
    assertEquals(PediatricLabReview.NON_DIAGNOSTIC_DISCLAIMER_FA, result.nonDiagnosticDisclaimerFa)
  }

  @Test
  fun pediatricLabReviewComparesPrintedBoundsAndPrioritizesRedFlags() {
    val outOfRange = PediatricLabReview.evaluate(
      panelId = PediatricLabPanelId.IRON_VITD,
      entries = listOf(
        LabParameterEntryInput("vit_d", "۱۸", "ng/mL", "۳۰", "۱۰۰"),
        LabParameterEntryInput("ferritin", "45", "ng/mL", "15", "80"),
      ),
      checkedRedFlagIds = emptySet(),
    )
    assertEquals(LabReviewUrgency.PHYSICIAN_REVIEW_RECOMMENDED, outOfRange.urgency)
    assertEquals(
      LabRangeComparison.BELOW_LAB_REF,
      outOfRange.evaluations.first { it.parameterId == "vit_d" }.comparison,
    )
    assertEquals(
      LabRangeComparison.WITHIN_LAB_REF,
      outOfRange.evaluations.first { it.parameterId == "ferritin" }.comparison,
    )

    val redFlagOverride = PediatricLabReview.evaluate(
      panelId = PediatricLabPanelId.NEONATAL_BILIRUBIN_TSH,
      entries = listOf(LabParameterEntryInput("total_bili", "8.2", "mg/dL", "0", "12")),
      checkedRedFlagIds = setOf("neonatal_jaundice_under_14d"),
    )
    assertEquals(LabReviewUrgency.URGENT_PHYSICIAN_OR_115, redFlagOverride.urgency)
    val brief = PediatricLabReview.buildBriefFa(
      redFlagOverride,
      PediatricLabBriefContext(childAliasFa = "آراد", childAgeLabelFa = "۶ روزه"),
    )
    assertTrue(brief.contains("آراد"))
    assertTrue(brief.contains("توضیح ایمنی"))
    assertTrue(brief.contains("نوزاد زیر ۱۴ روز"))
    assertNull(PediatricLabReview.parseLabDecimal("-5"))
  }

  @Test
  fun productDisambiguationSeparatesFormsVariantsAndAssetProvenance() {
    assertTrue(ProductDisambiguation.matchesDosageFormFilter("قطره استامینوفن ۱۰۰ میلی‌گرم", DosageFormFilter.DROPS))
    assertFalse(ProductDisambiguation.matchesDosageFormFilter("قطره استامینوفن ۱۰۰ میلی‌گرم", DosageFormFilter.SYRUP_SUSPENSION))
    assertTrue(ProductDisambiguation.matchesDosageFormFilter("شیرخشک ببلاک ۳ مرحله ۳", DosageFormFilter.FORMULA))

    val badges = ProductDisambiguation.extractVariantDifferentiators(
      "سوسپانسیون آگوستین Forte 250 mg/5 mL بدون قند",
    )
    assertTrue(badges.any { it.code == "forte" && it.caution })
    assertTrue(badges.any { it.code == "sugar_free" })
    assertTrue(badges.any { it.code == "form_suspension" })
    assertTrue(badges.any { it.code.startsWith("conc_") && it.labelFa.contains("250 mg/5 mL") })

    val formulaBadges = ProductDisambiguation.extractVariantDifferentiators("آپتامیل AR مرحله ۲")
    assertTrue(formulaBadges.any { it.code == "formula_ar" && it.caution })
    assertTrue(formulaBadges.any { it.code == "stage_2" && it.caution })

    val verified = ProductDisambiguation.resolveAssetProvenance("supp_iron_sideral")
    assertEquals(AssetProvenanceKind.VERIFIED_PACKAGING, verified.kind)
    assertEquals("asset-sideral-gocce-pack", verified.assetId)

    val lockedFormula = ProductDisambiguation.resolveAssetProvenance("formula_bebelac_3", hasEducationalDrawable = true)
    assertEquals(AssetProvenanceKind.PENDING_VERIFICATION, lockedFormula.kind)

    val educational = ProductDisambiguation.resolveAssetProvenance("unlisted_medicine_demo", hasEducationalDrawable = true)
    assertEquals(AssetProvenanceKind.EDUCATIONAL_ILLUSTRATION, educational.kind)
  }

  @Test
  fun careFollowUpDeterministicallyRoutesUrgentPharmacistAndHomeMonitoring() {
    val urgent = CareFollowUp.evaluate(
      CareFollowUpInput(
        symptomTrend = SymptomTrend.IMPROVING,
        adherence = MedicationAdherence.TAKEN_AS_DIRECTED,
        adverseFlagIds = setOf("rash_or_swelling"),
      ),
    )
    assertEquals(CareFollowUpActionLevel.URGENT_ESCALATION, urgent.actionLevel)
    assertTrue(urgent.guidanceFa.contains("نوبت بعدی دارو را تا ارزیابی پزشک ندهید"))

    val pharmacist = CareFollowUp.evaluate(
      CareFollowUpInput(
        symptomTrend = SymptomTrend.IMPROVING,
        adherence = MedicationAdherence.REFUSAL_OR_MISSED,
        adverseFlagIds = setOf("vomiting_or_stomach_upset"),
      ),
    )
    assertEquals(CareFollowUpActionLevel.PHARMACIST_REVIEW, pharmacist.actionLevel)
    assertTrue(pharmacist.guidanceFa.contains("هرگز دوز بعدی را دو برابر نکنید"))

    val homeOk = CareFollowUp.evaluate(
      CareFollowUpInput(
        symptomTrend = SymptomTrend.IMPROVING,
        adherence = MedicationAdherence.TAKEN_AS_DIRECTED,
        adverseFlagIds = emptySet(),
        parentNoteFa = "تب نسبت به دیشب پایین‌تر آمده است",
      ),
    )
    assertEquals(CareFollowUpActionLevel.CONTINUE_HOME_MONITORING, homeOk.actionLevel)

    val summary = CareFollowUp.buildContinueCareSummaryFa(
      input = CareFollowUpInput(
        symptomTrend = SymptomTrend.IMPROVING,
        adherence = MedicationAdherence.TAKEN_AS_DIRECTED,
        adverseFlagIds = emptySet(),
      ),
      evaluation = homeOk,
      context = ContinueCareContext(
        childAliasFa = "مهراد",
        activeCareCardTitleFa = "کارت تب و استامینوفن",
      ),
    )
    assertTrue(summary.contains("مهراد"))
    assertTrue(summary.contains("کارت تب و استامینوفن"))
    assertTrue(summary.contains("جایگزین معاینه بالینی نیست"))
  }
}
