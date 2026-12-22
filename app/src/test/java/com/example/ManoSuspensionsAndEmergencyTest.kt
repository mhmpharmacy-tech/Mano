package com.example

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.ui.Modifier
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performTextInput
import com.example.domain.model.AgeBand
import com.example.domain.model.ChildProfileDemo
import com.example.domain.util.FeverDoseTimelineEngine
import com.example.ui.components.OfflineEmergencyDialog
import com.example.ui.components.OfflineEmergencyGuideCatalog
import com.example.ui.components.PediatricSuspensionAndFormulaCatalog
import com.example.ui.components.PediatricSuspensionReferenceCard
import com.example.ui.components.VerifiedInfantFormulaGuideCard
import com.example.ui.theme.ManoKidsTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], qualifiers = "fa-rIR-w411dp-h915dp-xhdpi")
class ManoSuspensionsAndEmergencyTest {

  @get:Rule
  val composeTestRule = createComposeRule()

  @Test
  fun catalogDefinitions_coverSuspensionsFormulasAndEmergencyProtocols() {
    assertEquals(6, PediatricSuspensionAndFormulaCatalog.SUSPENSIONS.size)
    val coAmox =
      PediatricSuspensionAndFormulaCatalog.SUSPENSIONS.first { it.id == "susp_co_amoxiclav" }
    assertTrue(coAmox.concentrationsFa.size >= 4)
    assertTrue(coAmox.openedShelfLifeFa.contains("یخچال"))

    assertEquals(5, PediatricSuspensionAndFormulaCatalog.VERIFIED_FORMULA_GROUPS.size)
    assertEquals("stage_1_0_6m", PediatricSuspensionAndFormulaCatalog.recommendFormulaGroupId(3))
    assertEquals("stage_2_6_12m", PediatricSuspensionAndFormulaCatalog.recommendFormulaGroupId(9))
    assertEquals("stage_3_12m_plus", PediatricSuspensionAndFormulaCatalog.recommendFormulaGroupId(18))
    assertNull(PediatricSuspensionAndFormulaCatalog.recommendFormulaGroupId(null))

    assertEquals(4, OfflineEmergencyGuideCatalog.protocols.size)
    val summary =
      OfflineEmergencyGuideCatalog.buildEmergencySummaryTextFa(
        childProfile = ChildProfileDemo(aliasFa = "آراد", birthDateOrAgeFa = "۸ ماه", ageBand = AgeBand.INFANT_3_12M, weightKgText = "8.5", weightDateFa = "امروز", allergiesFa = "ندارد", currentMedsFa = "ندارد", consentGranted = true, ageMonthsExact = 8),
        childBirthDateEpochMs = null,
        timelineSnapshot = FeverDoseTimelineEngine.buildSnapshot(emptyList(), emptyList(), emptyList(), emptyList()),
      )
    assertTrue(!summary.contains("۱۱۵"))
    assertTrue(summary.contains("اورژانس"))
    assertTrue(summary.contains("آراد"))
  }

  @Test
  fun suspensionAndFormulaCards_renderAndFilterCorrectly() {
    composeTestRule.setContent {
      ManoKidsTheme {
        Column(modifier = Modifier.verticalScroll(rememberScrollState())) {
          PediatricSuspensionReferenceCard()
          VerifiedInfantFormulaGuideCard(childAgeMonths = 4, childAliasFa = "آراد")
        }
      }
    }

    composeTestRule.onNodeWithTag("pediatric_suspension_reference_card").assertIsDisplayed()
    composeTestRule.onNodeWithTag("suspension_guide_susp_co_amoxiclav").performScrollTo().assertIsDisplayed()
    composeTestRule.onNodeWithTag("suspension_shelf_life_susp_co_amoxiclav", useUnmergedTree = true).assertIsDisplayed()

    composeTestRule.onNodeWithTag("suspension_reference_search").performScrollTo().performTextInput("آزیترومایسین")
    composeTestRule.waitForIdle()
    composeTestRule.onNodeWithTag("suspension_guide_susp_azithromycin").performScrollTo().assertIsDisplayed()
    composeTestRule.onNodeWithTag("suspension_guide_susp_co_amoxiclav").assertDoesNotExist()

    composeTestRule.onNodeWithTag("verified_infant_formula_guide_card").performScrollTo().assertIsDisplayed()
    composeTestRule.onNodeWithTag("formula_child_stage_highlight").performScrollTo().assertIsDisplayed()
    composeTestRule.onNodeWithTag("formula_group_stage_1_0_6m").performScrollTo().assertIsDisplayed()
  }

  @Test
  fun offlineEmergencyDialog_displaysActionsAndAllFourProtocols() {
    val snapshot = FeverDoseTimelineEngine.buildSnapshot(emptyList(), emptyList(), emptyList(), emptyList())
    composeTestRule.setContent {
      ManoKidsTheme {
        OfflineEmergencyDialog(
          childProfile = ChildProfileDemo(aliasFa = "هلیا", birthDateOrAgeFa = "۱۸ ماه", ageBand = AgeBand.TODDLER_1_3Y, weightKgText = "11", weightDateFa = "امروز", allergiesFa = "پنی‌سیلین", currentMedsFa = "ندارد", consentGranted = true, ageMonthsExact = 18),
          childBirthDateEpochMs = null,
          timelineSnapshot = snapshot,
          onDismiss = {},
        )
      }
    }

    composeTestRule.onNodeWithTag("offline_emergency_dialog").assertIsDisplayed()
    composeTestRule.onNodeWithTag("emergency_er_referral_banner").assertIsDisplayed()
    composeTestRule.onNodeWithTag("emergency_copy_child_summary_btn").assertIsDisplayed()
    composeTestRule.onNodeWithTag("emergency_child_summary_box").assertIsDisplayed()
    composeTestRule.onNodeWithTag("emergency_protocol_emg_infant_fever_seizure").assertIsDisplayed()
  }
  @Test
  fun formulaPreparationUsesContextAndLabelNotUniversalScoopOrTemperature() {
    val guidance = PediatricSuspensionAndFormulaCatalog.UNIVERSAL_FORMULA_SAFETY_RULES_FA.joinToString(" ")
    assertTrue(guidance.contains("استریل نیست"))
    assertTrue(guidance.contains("۷۰ درجه"))
    assertTrue(guidance.contains("زیر ۲ ماه، نارس یا دارای ضعف ایمنی"))
    assertTrue(guidance.contains("۲ ساعت پس از تهیه و ۱ ساعت پس از شروع تغذیه"))
    assertTrue(guidance.contains("۲۴ ساعت"))
    assertTrue(guidance.contains("ابتدا حجم دقیق آب"))
    assertTrue(!guidance.contains("۴۰ درجه") && !guidance.contains("سرپُر"))
    PediatricSuspensionAndFormulaCatalog.VERIFIED_FORMULA_GROUPS.forEach { g ->
      assertTrue(!g.preparationRuleFa.contains("۴۰°C") && !g.preparationRuleFa.contains("هر ۳۰ mL"))
    }
  }
  @Test
  fun antibioticPreparationDependsOnActualProductLabel() {
    val catalog=PediatricSuspensionAndFormulaCatalog.SUSPENSIONS
    listOf("susp_amoxicillin","susp_co_amoxiclav","susp_azithromycin","susp_cefixime").forEach { id ->
      val g=catalog.first{it.id==id}
      assertTrue(g.reconstitutionFa.contains("حجم نهایی بطری برابر حجم آب افزودنی نیست"))
      assertTrue(g.openedShelfLifeFa.contains("برچسب"))
      assertTrue(!g.reconstitutionFa.contains("تا خط نشانه"))
      assertTrue(PediatricSuspensionAndFormulaCatalog.SUSPENSION_REFERENCE_LABELS[id].orEmpty().isNotEmpty())
    }
    val co=catalog.first{it.id=="susp_co_amoxiclav"}
    assertTrue(co.concentrationsFa.all{it.contains("+")})
    assertTrue(co.openedShelfLifeFa.contains("۷ روز") && co.openedShelfLifeFa.contains("۱۰ روز"))
  }
}
