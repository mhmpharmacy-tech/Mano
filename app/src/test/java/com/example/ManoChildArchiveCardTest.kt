package com.example

import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.assertTextContains
import androidx.compose.ui.test.hasTestTag
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performScrollToNode
import androidx.compose.ui.test.performTextReplacement
import com.example.domain.model.AgeBand
import com.example.domain.model.ChildProfileDemo
import com.example.domain.model.SavedSyrupScan
import com.example.domain.util.TimelineDosePoint
import com.example.domain.util.TimelineTempPoint
import com.example.ui.screens.MyChildScreen
import com.example.ui.theme.ManoKidsTheme
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], qualifiers = "fa-rIR-w411dp-h915dp-xhdpi")
class ManoChildArchiveCardTest {

  @get:Rule
  val composeTestRule = createComposeRule()

  @Test
  fun childProfile_displaysArchiveSummaryCountersDrillDownAndTriggersOneTapNavigation() {
    var draftsOpened = 0
    var scannerOpened = 0
    var followUpOpened = 0
    var vaccinesOpened = 0
    var cardsOpened = 0
    var feverOpened = 0
    var growthOpened = 0

    composeTestRule.setContent {
      ManoKidsTheme {
        MyChildScreen(
          profile =
            ChildProfileDemo(
              aliasFa = "مهراد",
              birthDateOrAgeFa = "۱۸ ماهه",
              ageBand = AgeBand.TODDLER_1_3Y,
              weightKgText = "11.5",
              weightDateFa = "امروز",
              allergiesFa = "ندارد",
              currentMedsFa = "ویتامین D",
              consentGranted = true,
            ),
          exportedJson = null,
          onSaveProfile = { _, _, _, _, _, _, _, _, _ -> },
          onExportSummary = {},
          onDeleteProfile = {},
          onOpenVaccinesSchedule = { vaccinesOpened++ },
          savedVisitDraftsCount = 3,
          scansAndLogsCount = 4,
          followUpsCount = 2,
          activeRemindersCount = 5,
          onOpenVisitDrafts = { draftsOpened++ },
          onOpenSyrupScanner = { scannerOpened++ },
          onOpenAskPharmacistFollowUp = { followUpOpened++ },
          onOpenCareCards = { cardsOpened++ },
          recentFeverLogs =
            listOf(
              TimelineTempPoint(
                id = "tp1",
                tempCelsius = 38.5f,
                siteFa = "زیر بغل",
                timeLabelFa = "۱۱:۱۰",
                caregiverFa = "مادر",
              ),
            ),
          recentDoseLogs =
            listOf(
              TimelineDosePoint(
                id = "dl1",
                medicationSlug = "acetaminophen-pediatric",
                medicationNameFa = "قطره استامینوفن",
                dosageFormFa = "قطره",
                volumeMlText = "1.5 mL",
                givenAtLabelFa = "۱۱:۳۰",
              ),
            ),
          childHeightCmText = "82",
          recentSyrupScans =
            listOf(
              SavedSyrupScan(
                id = "sc1",
                drugNameFa = "شربت ایبوپروفن",
                activeIngredientKey = "IBUPROFEN",
                dosageForm = "SUSPENSION",
                mgAmount = 100.0,
                perMlAmount = 5.0,
                mgPerMl = 20.0,
                matchedFormulationId = "ibu_100",
                confidenceLevel = "HIGH",
                concentrationDisplayFa = "۱۰۰ mg / ۵ mL",
                safetyNoteFa = "با سرنگ",
              ),
            ),
          onOpenFeverCalculator = { feverOpened++ },
          onOpenGrowthTracker = { growthOpened++ },
        )
      }
    }

    composeTestRule.onNodeWithTag("child_archive_summary_card").performScrollTo().assertIsDisplayed()
    composeTestRule.onNodeWithTag("child_archive_count_drafts").performScrollTo().assertTextContains("۳")
    composeTestRule.onNodeWithTag("child_archive_count_scans").performScrollTo().assertTextContains("۴")
    composeTestRule.onNodeWithTag("child_archive_count_followups").performScrollTo().assertTextContains("۲")
    composeTestRule.onNodeWithTag("child_archive_count_reminders").performScrollTo().assertTextContains("۵")

    composeTestRule.onNodeWithTag("child_archive_toggle_details_btn").performScrollTo().performClick()
    composeTestRule.onNodeWithTag("child_archive_details_drawer").performScrollTo().assertIsDisplayed()
    composeTestRule.onNodeWithTag("child_archive_details_drawer").assertTextContains("قطره استامینوفن", substring = true)

    composeTestRule.onNodeWithTag("child_archive_open_drafts_btn").performScrollTo().performClick()
    composeTestRule.onNodeWithTag("child_archive_open_fever_btn").performScrollTo().performClick()
    composeTestRule.onNodeWithTag("child_archive_open_growth_btn").performScrollTo().performClick()
    composeTestRule.onNodeWithTag("child_archive_open_scanner_btn").performScrollTo().performClick()
    composeTestRule.onNodeWithTag("child_archive_open_followup_btn").performScrollTo().performClick()
    composeTestRule.onNodeWithTag("child_archive_open_reminders_btn").performScrollTo().performClick()
    composeTestRule.onNodeWithTag("child_archive_open_cards_btn").performScrollTo().performClick()

    assertEquals(1, draftsOpened)
    assertEquals(1, feverOpened)
    assertEquals(1, growthOpened)
    assertEquals(1, scannerOpened)
    assertEquals(1, followUpOpened)
    assertEquals(1, vaccinesOpened)
    assertEquals(1, cardsOpened)
  }

  @Test
  fun myChildScreen_completeProfileForm_capturesExactAgeWeightAllergiesAndPastMedicalHistory() {
    var savedAlias = ""
    var savedAge = ""
    var savedWeight = ""
    var savedAllergies = ""
    var savedMeds = ""
    var savedPastHistory = ""
    var savedConsent = false

    composeTestRule.setContent {
      ManoKidsTheme {
        MyChildScreen(
          profile = null,
          exportedJson = null,
          onSaveProfile = { alias, birthOrAge, _, weightKg, _, allergies, meds, consent, pastHistory ->
            savedAlias = alias
            savedAge = birthOrAge
            savedWeight = weightKg
            savedAllergies = allergies
            savedMeds = meds
            savedConsent = consent
            savedPastHistory = pastHistory
          },
          onExportSummary = {},
          onDeleteProfile = {},
        )
      }
    }

    composeTestRule.onNodeWithTag("my_child_list").performScrollToNode(hasTestTag("child_alias_input"))
    composeTestRule.onNodeWithTag("child_alias_input").performTextReplacement("آراد")

    composeTestRule.onNodeWithTag("my_child_list").performScrollToNode(hasTestTag("child_age_preset_18"))
    composeTestRule.onNodeWithTag("child_age_preset_18").performClick()

    composeTestRule.onNodeWithTag("my_child_list").performScrollToNode(hasTestTag("child_weight_input"))
    composeTestRule.onNodeWithTag("child_weight_input").performTextReplacement("11.5")

    composeTestRule.onNodeWithTag("my_child_list").performScrollToNode(hasTestTag("child_allergies_input"))
    composeTestRule.onNodeWithTag("child_allergies_input").performTextReplacement("پنی‌سیلین")

    composeTestRule.onNodeWithTag("my_child_list").performScrollToNode(hasTestTag("child_past_history_input"))
    composeTestRule.onNodeWithTag("child_past_history_input").performTextReplacement("تشنج تب‌دار قبلی")

    composeTestRule.onNodeWithTag("my_child_list").performScrollToNode(hasTestTag("child_meds_input"))
    composeTestRule.onNodeWithTag("child_meds_input").performTextReplacement("قطره آهن")

    composeTestRule.onNodeWithTag("my_child_list").performScrollToNode(hasTestTag("consent_checkbox_row"))
    composeTestRule.onNodeWithTag("consent_checkbox_row").performClick()

    composeTestRule.onNodeWithTag("my_child_list").performScrollToNode(hasTestTag("save_child_profile_btn"))
    composeTestRule.onNodeWithTag("save_child_profile_btn").performClick()

    assertEquals("آراد", savedAlias)
    assertEquals("۱۸ ماه", savedAge)
    assertEquals("11.5", savedWeight)
    assertEquals("پنی‌سیلین", savedAllergies)
    assertEquals("تشنج تب‌دار قبلی", savedPastHistory)
    assertEquals("قطره آهن", savedMeds)
    assertEquals(true, savedConsent)
  }
}
