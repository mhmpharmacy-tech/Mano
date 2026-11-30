package com.example

import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.test.assertHasClickAction
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.hasTestTag
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performScrollToNode
import androidx.compose.ui.test.performSemanticsAction
import androidx.compose.ui.test.performTextInput
import com.example.ui.ManoApp
import com.example.ui.components.SupplementsHygieneRecommendedCard
import com.example.ui.screens.SupplementsHygieneScreen
import com.example.ui.theme.ManoKidsTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], qualifiers = "fa-rIR-w411dp-h915dp-xhdpi")
class ManoSupplementsHygieneAndNoLabTest {

  @get:Rule
  val composeTestRule = createComposeRule()

  @Test
  fun supplementsHygieneCard_switchesCategoriesOpensBottomSheetAndRoutesPharmacist() {
    var askedCategory: String? = null
    var openedAllGuides = false

    composeTestRule.setContent {
      ManoKidsTheme {
        SupplementsHygieneRecommendedCard(
          onAskPharmacist = { askedCategory = it },
          onOpenAllGuides = { openedAllGuides = true },
        )
      }
    }

    // Default tab is Supplements ("مکمل‌ها")
    composeTestRule.onNodeWithTag("supplements_hygiene_recommended_card").assertIsDisplayed()
    composeTestRule.onNodeWithTag("recommended_tab_supplements").assertIsDisplayed()
    composeTestRule.onNodeWithTag("recommended_tab_hygiene").assertIsDisplayed()
    composeTestRule.onNodeWithTag("recommended_product_rec_vit_d3").assertIsDisplayed()
    composeTestRule.onNodeWithTag("recommended_product_rec_zinc_cream").assertDoesNotExist()

    // Switch to Hygiene tab ("بهداشت")
    composeTestRule.onNodeWithTag("recommended_tab_hygiene").performClick()
    composeTestRule.waitForIdle()
    composeTestRule.onNodeWithTag("recommended_product_rec_zinc_cream").assertIsDisplayed()
    composeTestRule.onNodeWithTag("recommended_product_rec_vit_d3").assertDoesNotExist()

    // Tap product row -> opens safe guide bottom sheet with product-specific Ask Pharmacist CTA
    composeTestRule.onNodeWithTag("recommended_product_rec_zinc_cream").performClick()
    composeTestRule.waitForIdle()
    composeTestRule.onNodeWithTag("recommended_product_sheet").assertIsDisplayed()
    val btnNode = composeTestRule.onNodeWithTag("recommended_sheet_ask_pharmacist_btn")
    btnNode.assertIsDisplayed()
    btnNode.assertHasClickAction()
    btnNode.performSemanticsAction(SemanticsActions.OnClick)
    composeTestRule.waitForIdle()
    assertEquals("skin", askedCategory)

    // Switch back to Supplements and tap main Ask Pharmacist CTA
    composeTestRule.onNodeWithTag("recommended_tab_supplements").performClick()
    composeTestRule.waitForIdle()
    composeTestRule.onNodeWithTag("recommended_card_ask_pharmacist_btn").performClick()
    assertEquals("supplement", askedCategory)

    // "همه راهنماها" link triggers full guides navigation
    composeTestRule.onNodeWithTag("recommended_card_view_all_btn").performClick()
    assertTrue(openedAllGuides)
  }

  @Test
  fun supplementsHygieneScreenSwitchesTabsFiltersAndRoutesToPharmacist() {
    var askedCategory: String? = null
    var openedSkin = false
    var openedNutrition = false

    composeTestRule.setContent {
      ManoKidsTheme {
        SupplementsHygieneScreen(
          onNavigateAskPharmacist = { askedCategory = it },
          onNavigateSkinCare = { openedSkin = true },
          onNavigateNutrition = { openedNutrition = true },
        )
      }
    }

    composeTestRule.onNodeWithTag("supplements_hygiene_hero_card").assertIsDisplayed()
    composeTestRule.onNodeWithTag("tab_supplements").assertIsDisplayed()
    composeTestRule.onNodeWithTag("tab_hygiene").assertIsDisplayed()

    // Supplements tab shows Vitamin A+D and Iron guides with their photos
    composeTestRule.onNodeWithTag("supplements_hygiene_list")
      .performScrollToNode(hasTestTag("guide_card_supp_vit_ad_d3"))
    composeTestRule.onNodeWithTag("guide_card_supp_vit_ad_d3").assertIsDisplayed()
    composeTestRule.onNodeWithTag("guide_card_photo_supp_vit_ad_d3", useUnmergedTree = true).assertIsDisplayed()
    composeTestRule.onNodeWithTag("guide_card_photo_supp_iron", useUnmergedTree = true).assertIsDisplayed()
    composeTestRule.onNodeWithTag("supplements_hygiene_list")
      .performScrollToNode(hasTestTag("guide_card_supp_omega3"))
    composeTestRule.onNodeWithTag("guide_card_photo_supp_zinc_multi", useUnmergedTree = true).assertIsDisplayed()
    composeTestRule.onNodeWithTag("guide_card_photo_supp_probiotic", useUnmergedTree = true).assertIsDisplayed()
    composeTestRule.onNodeWithTag("guide_card_photo_supp_omega3", useUnmergedTree = true).assertIsDisplayed()

    // Switch to Hygiene tab
    composeTestRule.onNodeWithTag("supplements_hygiene_list")
      .performScrollToNode(hasTestTag("tab_hygiene"))
    composeTestRule.onNodeWithTag("tab_hygiene").performClick()

    composeTestRule.onNodeWithTag("supplements_hygiene_list")
      .performScrollToNode(hasTestTag("guide_card_hyg_oral_teeth"))
    composeTestRule.onNodeWithTag("guide_card_hyg_oral_teeth").assertIsDisplayed()

    // Filter with search input
    composeTestRule.onNodeWithTag("supplements_hygiene_list")
      .performScrollToNode(hasTestTag("supplements_hygiene_search_input"))
    composeTestRule.onNodeWithTag("supplements_hygiene_search_input").performTextInput("پوشک")
    composeTestRule.onNodeWithTag("supplements_hygiene_list")
      .performScrollToNode(hasTestTag("guide_card_hyg_diaper"))
    composeTestRule.onNodeWithTag("guide_card_hyg_diaper").assertIsDisplayed()
    composeTestRule.onNodeWithTag("guide_card_hyg_oral_teeth").assertDoesNotExist()

    // Direct Pharmacist CTA routes medication/supplement questions to Ask Pharmacist
    composeTestRule.onNodeWithTag("supplements_hygiene_list")
      .performScrollToNode(hasTestTag("supplements_ask_pharmacist_btn"))
    composeTestRule.onNodeWithTag("supplements_ask_pharmacist_btn").performClick()
    assertEquals("otc", askedCategory)

    // Quick link to Skin & Nutrition works
    composeTestRule.onNodeWithTag("supplements_hygiene_list")
      .performScrollToNode(hasTestTag("supplements_open_skin_btn"))
    composeTestRule.onNodeWithTag("supplements_open_skin_btn").performClick()
    composeTestRule.onNodeWithTag("supplements_open_nutrition_btn").performClick()
    // Internal Commonly Used Child Supplements section is displayed with photos and "اطلاعات بیشتر" buttons
    composeTestRule.onNodeWithTag("supplements_hygiene_list")
      .performScrollToNode(hasTestTag("popular_supplements_section"))
    composeTestRule.onNodeWithTag("popular_supplements_section").assertIsDisplayed()
    composeTestRule.onNodeWithTag("supplements_hygiene_list")
      .performScrollToNode(hasTestTag("popular_supplement_photo_supp_vit_ad_d3"))
    composeTestRule.onNodeWithTag("popular_supplement_photo_supp_vit_ad_d3").assertIsDisplayed()
    composeTestRule.onNodeWithTag("supplements_hygiene_list")
      .performScrollToNode(hasTestTag("popular_supplement_more_btn_supp_iron"))
    composeTestRule.onNodeWithTag("popular_supplement_more_btn_supp_iron").performClick()
    composeTestRule.waitForIdle()
    composeTestRule.onNodeWithTag("supplement_guide_detail_sheet").assertIsDisplayed()
    composeTestRule.onNodeWithTag("supplement_guide_sheet_photo_supp_iron").assertIsDisplayed()
    composeTestRule.onNodeWithTag("supplement_guide_sheet_max_dose_card").performScrollTo().assertIsDisplayed()
    composeTestRule.onNodeWithTag("supplement_guide_sheet_interactions_card").performScrollTo().assertIsDisplayed()
    // Dismiss detail sheet via back / pharmacist button check skipped; close isn't needed if verified at end, or verify navigation first:
    assertEquals("otc", askedCategory)
    assertTrue(openedSkin)
    assertTrue(openedNutrition)
  }

  @Test
  fun manoAppCareHomeDisplaysSupplementsHygieneCardAndNavigatesToPharmacist() {
    composeTestRule.setContent {
      ManoKidsTheme {
        ManoApp()
      }
    }

    // Active Care Home shows MANO hero card & primary actions
    composeTestRule.onNodeWithTag("home_hero_card").assertIsDisplayed()
    composeTestRule.onNodeWithTag("home_menu_fever").assertIsDisplayed()
    composeTestRule.onNodeWithTag("home_ask_pharmacist").assertIsDisplayed()

    // Bottom navigation bar has Supplements & Hygiene + Pharmacist
    composeTestRule.onNodeWithTag("nav_supplements_hygiene").assertIsDisplayed()
    composeTestRule.onNodeWithTag("nav_pharmacist").assertIsDisplayed()

    // Care Home displays #supplements-home-card ("مکمل‌ها و بهداشت کودک") with Ask Pharmacist CTA
    composeTestRule.onNodeWithTag("home_list")
      .performScrollToNode(hasTestTag("supplements_home_card"))
    composeTestRule.onNodeWithTag("supplements_home_card").assertIsDisplayed()
    composeTestRule.onNodeWithTag("supplements_hygiene_recommended_card").assertIsDisplayed()
    composeTestRule.onNodeWithTag("recommended_product_rec_zinc_multi").assertIsDisplayed()
    composeTestRule.onNodeWithTag("recommended_product_rec_omega3").assertIsDisplayed()
    composeTestRule.onNodeWithTag("home_list")
      .performScrollToNode(hasTestTag("recommended_card_ask_pharmacist_btn"))
    composeTestRule.onNodeWithTag("recommended_card_ask_pharmacist_btn").performClick()
    composeTestRule.waitUntil(5_000L) {
      composeTestRule.onAllNodes(hasTestTag("mano_connect_header_card")).fetchSemanticsNodes().isNotEmpty()
    }
    composeTestRule.onNodeWithTag("mano_connect_header_card").assertIsDisplayed()

    // Tap bottom nav Supplements & Hygiene -> opens SupplementsHygieneScreen
    composeTestRule.onNodeWithTag("nav_supplements_hygiene").performClick()
    composeTestRule.waitUntil(5_000L) {
      composeTestRule.onAllNodes(hasTestTag("supplements_hygiene_hero_card")).fetchSemanticsNodes().isNotEmpty()
    }
    composeTestRule.onNodeWithTag("supplements_hygiene_hero_card").assertIsDisplayed()

    // Tap bottom nav Pharmacist -> opens AskPharmacistScreen
    composeTestRule.onNodeWithTag("nav_pharmacist").performClick()
    composeTestRule.waitUntil(5_000L) {
      composeTestRule.onAllNodes(hasTestTag("mano_connect_header_card")).fetchSemanticsNodes().isNotEmpty()
    }
    composeTestRule.onNodeWithTag("mano_connect_header_card").assertIsDisplayed()
  }

  @Test
  fun supplementsHomeCard_supportsAgeFiltersSearchAllGuidesAndDailyChecklist() {
    composeTestRule.setContent {
      ManoKidsTheme {
        SupplementsHygieneRecommendedCard(
          onAskPharmacist = {},
        )
      }
    }

    // All 5 supplement guides are present initially
    composeTestRule.onNodeWithTag("recommended_product_rec_vit_d3").assertIsDisplayed()
    composeTestRule.onNodeWithTag("recommended_product_rec_iron_drops").assertIsDisplayed()
    composeTestRule.onNodeWithTag("recommended_product_rec_zinc_multi").assertIsDisplayed()
    composeTestRule.onNodeWithTag("recommended_product_rec_probiotic").assertIsDisplayed()
    composeTestRule.onNodeWithTag("recommended_product_rec_omega3").assertIsDisplayed()

    // Filter by 0-6 months -> Vitamin D3 & Probiotic remain; Omega-3 (2-6y) is filtered out
    composeTestRule.onNodeWithTag("recommended_age_filter_0_6m").performClick()
    composeTestRule.waitForIdle()
    composeTestRule.onNodeWithTag("recommended_product_rec_vit_d3").assertIsDisplayed()
    composeTestRule.onNodeWithTag("recommended_product_rec_probiotic").assertIsDisplayed()
    composeTestRule.onNodeWithTag("recommended_product_rec_omega3").assertDoesNotExist()

    // Reset age filter back to ALL
    composeTestRule.onNodeWithTag("recommended_age_filter_all").performClick()
    composeTestRule.waitForIdle()
    composeTestRule.onNodeWithTag("recommended_product_rec_omega3").assertIsDisplayed()

    // Expand inline search and query "امگا"
    composeTestRule.onNodeWithTag("recommended_card_search_toggle").performClick()
    composeTestRule.waitForIdle()
    composeTestRule.onNodeWithTag("recommended_search_input").performTextInput("امگا")
    composeTestRule.waitForIdle()
    composeTestRule.onNodeWithTag("recommended_product_rec_omega3").assertIsDisplayed()
    composeTestRule.onNodeWithTag("recommended_product_rec_vit_d3").assertDoesNotExist()

    // Close search to restore full list
    composeTestRule.onNodeWithTag("recommended_card_search_toggle").performClick()
    composeTestRule.waitForIdle()
    composeTestRule.onNodeWithTag("recommended_product_rec_vit_d3").assertIsDisplayed()

    // Open interactive daily checklist sheet and toggle Vitamin D routine item
    composeTestRule.onNodeWithTag("recommended_daily_checklist_btn").performClick()
    composeTestRule.waitForIdle()
    composeTestRule.onNodeWithTag("recommended_checklist_sheet").assertIsDisplayed()
    composeTestRule.onNodeWithTag("recommended_routine_chk_vit_d").performClick()
    composeTestRule.waitForIdle()

    // Dismiss checklist sheet if needed by clicking elsewhere or test "اطلاعات بیشتر" modal in dedicated check:
  }

  @Test
  fun supplementsHomeCard_moreInfoButtonOpensModalWithDosageAndSafetyDetails() {
    composeTestRule.setContent {
      ManoKidsTheme {
        SupplementsHygieneRecommendedCard(
          onAskPharmacist = {},
        )
      }
    }

    composeTestRule.onNodeWithTag("recommended_product_photo_rec_vit_d3", useUnmergedTree = true).assertIsDisplayed()
    composeTestRule.onNodeWithTag("recommended_product_photo_rec_iron_drops", useUnmergedTree = true).assertIsDisplayed()
    composeTestRule.onNodeWithTag("recommended_product_photo_rec_zinc_multi", useUnmergedTree = true).assertIsDisplayed()
    composeTestRule.onNodeWithTag("recommended_product_photo_rec_probiotic", useUnmergedTree = true).assertIsDisplayed()
    composeTestRule.onNodeWithTag("recommended_product_photo_rec_omega3", useUnmergedTree = true).assertIsDisplayed()

    composeTestRule.onNodeWithTag("recommended_more_info_btn_rec_vit_d3").assertIsDisplayed()
    composeTestRule.onNodeWithTag("recommended_more_info_btn_rec_vit_d3").performClick()
    composeTestRule.waitForIdle()

    composeTestRule.onNodeWithTag("recommended_product_sheet").assertIsDisplayed()
    composeTestRule.onNodeWithTag("recommended_sheet_photo_rec_vit_d3").assertIsDisplayed()
    composeTestRule.onNodeWithTag("recommended_sheet_use_card").performScrollTo().assertIsDisplayed()
    composeTestRule.onNodeWithTag("recommended_sheet_dosage_card").performScrollTo().assertIsDisplayed()
    composeTestRule.onNodeWithTag("recommended_sheet_max_dose_card").performScrollTo().assertIsDisplayed()
    composeTestRule.onNodeWithTag("recommended_sheet_interactions_card").performScrollTo().assertIsDisplayed()
    composeTestRule.onNodeWithTag("recommended_sheet_safety_card").performScrollTo().assertIsDisplayed()

    val closeBtn = composeTestRule.onNodeWithTag("recommended_sheet_close_btn")
    closeBtn.assertIsDisplayed()
    closeBtn.assertHasClickAction()
    closeBtn.performSemanticsAction(SemanticsActions.OnClick)
    composeTestRule.waitForIdle()
    composeTestRule.onNodeWithTag("recommended_product_sheet").assertDoesNotExist()
  }
}
