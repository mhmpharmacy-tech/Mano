package com.example

import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.performClick
import com.example.data.ManoSourcesAndClinicalSeed
import com.example.domain.model.AgeBand
import com.example.domain.model.StaffAccessStatus
import com.example.domain.model.TriageOutcome
import com.example.domain.util.TriageEngine
import com.example.ui.screens.PharmacistPortalScreen
import com.example.ui.screens.SkinScreen
import com.example.ui.theme.ManoKidsTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], qualifiers = "fa-rIR-w411dp-h915dp-xhdpi")
class ManoAbdominalSkinAndPortalTest {

  @get:Rule
  val composeTestRule = createComposeRule()

  @Test
  fun clinicalSeed_hasAllTenIranianMedicationsWithStudioPhotosAndAbdominalSkinFlows() {
    assertEquals(10, ManoSourcesAndClinicalSeed.medications.size)
    ManoSourcesAndClinicalSeed.medications.forEach { med ->
      assertNotNull("Medication ${med.slug} must have an offline studio photoResId", med.photoResId)
    }

    val abdFlow = ManoSourcesAndClinicalSeed.symptomFlows.firstOrNull { it.id == "abdominal_pain" }
    val skinFlow = ManoSourcesAndClinicalSeed.symptomFlows.firstOrNull { it.id == "skin_rash" }
    assertNotNull(abdFlow)
    assertNotNull(skinFlow)
    assertNotNull(abdFlow!!.guideImageResId)
    assertNotNull(skinFlow!!.guideImageResId)
  }

  @Test
  fun triageEngine_deterministicallyEscalatesAbdominalAndSkinRedFlagsWithoutAi() {
    val abdFlow = ManoSourcesAndClinicalSeed.symptomFlows.first { it.id == "abdominal_pain" }
    val skinFlow = ManoSourcesAndClinicalSeed.symptomFlows.first { it.id == "skin_rash" }

    val abdUrgent = TriageEngine.evaluate(
      flow = abdFlow,
      ageBand = AgeBand.PRESCHOOL_3_6Y,
      selectedRedFlagIds = setOf("abd_rlq_severe"),
      temperatureCelsius = 37.6f,
      durationHours = 5,
    )
    assertEquals(TriageOutcome.URGENT_EMERGENCY, abdUrgent.outcome)
    assertFalse(abdUrgent.canShowSelfCare)
    assertFalse(abdUrgent.showPharmacistOption)

    val abd24h = TriageEngine.evaluate(
      flow = abdFlow,
      ageBand = AgeBand.SCHOOL_6_PLUS,
      selectedRedFlagIds = emptySet(),
      temperatureCelsius = 37.0f,
      durationHours = 26,
    )
    assertEquals(TriageOutcome.NEEDS_TIMELY_REVIEW, abd24h.outcome)

    val skinGlassUrgent = TriageEngine.evaluate(
      flow = skinFlow,
      ageBand = AgeBand.TODDLER_1_3Y,
      selectedRedFlagIds = setOf("rash_glass_nonblanch"),
      temperatureCelsius = 38.8f,
      durationHours = 3,
    )
    assertEquals(TriageOutcome.URGENT_EMERGENCY, skinGlassUrgent.outcome)
    assertFalse(skinGlassUrgent.canShowSelfCare)
  }

  @Test
  fun pharmacistPortalScreen_isSeparatedFromFamilyAndInvokesBackCallback() {
    var returnedToFamily = false

    composeTestRule.setContent {
      ManoKidsTheme {
        PharmacistPortalScreen(
          currentUser = null,
          acceptingPharmacies = emptyList(),
          staffAccess = StaffAccessStatus(isVerifiedPharmacist = false),
          staffInboxCases = emptyList(),
          isLoadingStaffInbox = false,
          staffActionInFlightCaseId = null,
          staffErrorFa = null,
          onBackToFamily = { returnedToFamily = true },
          onCloudAuthSuccess = {},
          onCloudAuthError = {},
          onSignedOut = {},
          onRefreshStaffInbox = { _, _ -> },
          onAcknowledgeStaffCaseReceived = { _, _, _ -> },
          onSubmitStaffCaseReview = { _, _, _, _, _ -> },
        )
      }
    }

    composeTestRule.onNodeWithTag("pharmacist_portal_screen").assertIsDisplayed()
    composeTestRule.onNodeWithTag("pharmacist_portal_intro").assertIsDisplayed()
    composeTestRule.onNodeWithTag("pharmacist_portal_boundary_alert").assertIsDisplayed()
    composeTestRule.onNodeWithTag("pharmacist_portal_back_family_btn").performClick()
    assertTrue(returnedToFamily)
  }

  @Test
  fun skinScreen_rendersVisualGuideTriageButtons() {
    var openedSkinRashFlow = false

    composeTestRule.setContent {
      ManoKidsTheme {
        SkinScreen(
          onNavigateSymptomDiaper = {},
          onNavigateSymptomSkinRash = { openedSkinRashFlow = true },
          onOpenDiaperArticle = {},
          onNavigateAskPharmacist = {},
        )
      }
    }

    composeTestRule.onNodeWithTag("skin_screen_list").assertIsDisplayed()
    composeTestRule.onNodeWithTag("skin_triage_rash_btn").assertIsDisplayed()
    composeTestRule.onNodeWithTag("skin_triage_rash_btn").performClick()
    assertTrue(openedSkinRashFlow)
  }
}
