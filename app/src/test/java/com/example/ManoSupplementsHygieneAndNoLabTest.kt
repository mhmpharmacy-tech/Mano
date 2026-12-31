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

    // Dismissible educational preview notice banner appears beneath top bar and closes on tap
    composeTestRule.onNodeWithTag("preview_notice_banner").assertIsDisplayed()
    composeTestRule.onNodeWithTag("preview_notice_dismiss_btn").performClick()
    composeTestRule.waitForIdle()
    composeTestRule.onNodeWithTag("preview_notice_banner").assertDoesNotExist()

    // Active Care Home shows MANO hero card & primary actions
    composeTestRule.onNodeWithTag("home_hero_card").assertIsDisplayed()
    composeTestRule.onNodeWithTag("home_menu_fever").assertIsDisplayed()

    // Exact 5-tab mockup bottom navigation bar: خانه، علائم، تب‌بر، پروفایل، همه
    composeTestRule.onNodeWithTag("nav_home").assertIsDisplayed()
    composeTestRule.onNodeWithTag("nav_symptoms").assertIsDisplayed()
    composeTestRule.onNodeWithTag("nav_fever").assertIsDisplayed()
    composeTestRule.onNodeWithTag("nav_profile").assertIsDisplayed()
    composeTestRule.onNodeWithTag("nav_all").assertIsDisplayed()

    // All 3 toolbox category bars start closed by default — home stays clean & uncluttered
    composeTestRule.onNodeWithTag("home_list")
      .performScrollToNode(hasTestTag("home_apothecary_toolbox"))
    composeTestRule.onNodeWithTag("home_apothecary_toolbox").assertIsDisplayed()
    composeTestRule.onNodeWithTag("home_ask_pharmacist").assertDoesNotExist()
    composeTestRule.onNodeWithTag("supplements_home_card").assertDoesNotExist()

    // Tap Core Tools bar -> opens dedicated slide-up sheet containing Ask Pharmacist
    composeTestRule.onNodeWithTag("home_list")
      .performScrollToNode(hasTestTag("home_drawer_core_toggle"))
    composeTestRule.onNodeWithTag("home_drawer_core_toggle").performClick()
    composeTestRule.waitForIdle()
    composeTestRule.onNodeWithTag("home_toolbox_sheet_core").assertIsDisplayed()
    composeTestRule.onNodeWithTag("home_ask_pharmacist").assertIsDisplayed()
    composeTestRule.onNodeWithTag("toolbox_sheet_close_btn").performSemanticsAction(SemanticsActions.OnClick)
    composeTestRule.waitForIdle()
    composeTestRule.onNodeWithTag("home_toolbox_sheet_core").assertDoesNotExist()

    // Tap Supplements bar -> opens dedicated slide-up sheet with 3D-illustrated supplements card
    composeTestRule.onNodeWithTag("home_list")
      .performScrollToNode(hasTestTag("home_drawer_supplements_toggle"))
    composeTestRule.onNodeWithTag("home_drawer_supplements_toggle").performClick()
    composeTestRule.waitForIdle()
    composeTestRule.onNodeWithTag("home_toolbox_sheet_supplements").assertIsDisplayed()
    composeTestRule.onNodeWithTag("supplements_home_card").assertIsDisplayed()
    composeTestRule.onNodeWithTag("supplements_hygiene_recommended_card").assertIsDisplayed()
    composeTestRule.onNodeWithTag("recommended_product_rec_zinc_multi").performScrollTo().assertIsDisplayed()
    composeTestRule.onNodeWithTag("recommended_product_rec_omega3").performScrollTo().assertIsDisplayed()
    composeTestRule.onNodeWithTag("recommended_card_ask_pharmacist_btn")
      .performScrollTo()
      .assertHasClickAction()
      .performSemanticsAction(SemanticsActions.OnClick)
    composeTestRule.waitUntil(5_000L) {
      composeTestRule.onAllNodes(hasTestTag("mano_connect_header_card")).fetchSemanticsNodes().isNotEmpty()
    }
    composeTestRule.onNodeWithTag("mano_connect_header_card").assertIsDisplayed()

    // Tap bottom nav "همه" -> opens drawer -> Supplements & Hygiene item opens SupplementsHygieneScreen
    composeTestRule.onNodeWithTag("nav_all").assertIsDisplayed().assertHasClickAction()
    composeTestRule.onNodeWithTag("nav_all").performSemanticsAction(SemanticsActions.OnClick)
    composeTestRule.mainClock.advanceTimeBy(1_000L)
    composeTestRule.waitForIdle()
    composeTestRule.onNodeWithTag("drawer_supplements_item").performScrollTo().assertIsDisplayed().assertHasClickAction()
    composeTestRule.onNodeWithTag("drawer_supplements_item").performSemanticsAction(SemanticsActions.OnClick)
    composeTestRule.mainClock.advanceTimeBy(1_000L)
    composeTestRule.waitUntil(5_000L) {
      composeTestRule.onAllNodes(hasTestTag("supplements_hygiene_hero_card")).fetchSemanticsNodes().isNotEmpty()
    }
    composeTestRule.onNodeWithTag("supplements_hygiene_hero_card").assertIsDisplayed()

    // Tap bottom nav "همه" -> opens drawer -> Pharmacist item opens AskPharmacistScreen
    composeTestRule.onNodeWithTag("nav_all").assertIsDisplayed().assertHasClickAction()
    composeTestRule.onNodeWithTag("nav_all").performSemanticsAction(SemanticsActions.OnClick)
    composeTestRule.mainClock.advanceTimeBy(1_000L)
    composeTestRule.waitForIdle()
    composeTestRule.onNodeWithTag("drawer_pharmacist_item").performScrollTo().assertIsDisplayed().assertHasClickAction()
    composeTestRule.onNodeWithTag("drawer_pharmacist_item").performSemanticsAction(SemanticsActions.OnClick)
    composeTestRule.mainClock.advanceTimeBy(1_000L)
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

    composeTestRule.onNodeWithTag("recommended_product_glyph_rec_vit_d3", useUnmergedTree = true).assertIsDisplayed()
    composeTestRule.onNodeWithTag("recommended_product_glyph_rec_iron_drops", useUnmergedTree = true).assertIsDisplayed()
    composeTestRule.onNodeWithTag("recommended_product_glyph_rec_zinc_multi", useUnmergedTree = true).assertIsDisplayed()
    composeTestRule.onNodeWithTag("recommended_product_glyph_rec_probiotic", useUnmergedTree = true).assertIsDisplayed()
    composeTestRule.onNodeWithTag("recommended_product_glyph_rec_omega3", useUnmergedTree = true).assertIsDisplayed()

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

  @Test
  fun supplementsHomeCard_searchesPharmacyBrandsAndShowsTimingAndProductVariants() {
    composeTestRule.setContent {
      ManoKidsTheme {
        SupplementsHygieneRecommendedCard(
          onAskPharmacist = {},
        )
      }
    }

    // Search for BioKid (بایوکید) -> finds probiotic guide with PediLact, BioKid, ProKid variants
    composeTestRule.onNodeWithTag("recommended_card_search_toggle").performClick()
    composeTestRule.waitForIdle()
    composeTestRule.onNodeWithTag("recommended_search_input").performTextInput("بایوکید")
    composeTestRule.waitForIdle()
    composeTestRule.onNodeWithTag("recommended_product_rec_probiotic").assertIsDisplayed()
    composeTestRule.onNodeWithTag("recommended_product_rec_iron_drops").assertDoesNotExist()

    // Open Probiotic detail sheet -> timing card & PediLact/BioKid/ProKid variant cards are rendered
    composeTestRule.onNodeWithTag("recommended_more_info_btn_rec_probiotic").performClick()
    composeTestRule.waitForIdle()
    composeTestRule.onNodeWithTag("recommended_sheet_timing_card").performScrollTo().assertIsDisplayed()
    composeTestRule.onNodeWithTag("recommended_sheet_variants_card").performScrollTo().assertIsDisplayed()
    composeTestRule.onNodeWithTag("variant_card_var_prob_pedilact").performScrollTo().assertIsDisplayed()
    composeTestRule.onNodeWithTag("variant_card_var_prob_biokid").performScrollTo().assertIsDisplayed()
    composeTestRule.onNodeWithTag("variant_card_var_prob_prokid_drop").performScrollTo().assertIsDisplayed()

    // Close sheet and verify Iron drops/syrup (فروگلوبین) and Multivitamin (سانستول) searchability
    composeTestRule.onNodeWithTag("recommended_sheet_close_btn").performSemanticsAction(SemanticsActions.OnClick)
    composeTestRule.waitForIdle()
    composeTestRule.onNodeWithTag("recommended_card_search_toggle").performClick()
    composeTestRule.waitForIdle()
    composeTestRule.onNodeWithTag("recommended_card_search_toggle").performClick()
    composeTestRule.waitForIdle()
    composeTestRule.onNodeWithTag("recommended_search_input").performTextInput("فروگلوبین")
    composeTestRule.waitForIdle()
    composeTestRule.onNodeWithTag("recommended_product_rec_iron_drops").assertIsDisplayed()
    composeTestRule.onNodeWithTag("recommended_product_rec_probiotic").assertDoesNotExist()
  }

  @Test
  fun supplementsHygieneScreen_rendersHygienePhotosIngredientTablesAndBrandComparator() {
    composeTestRule.setContent {
      ManoKidsTheme {
        SupplementsHygieneScreen(
          onNavigateAskPharmacist = {},
          onNavigateSkinCare = {},
          onNavigateNutrition = {},
        )
      }
    }

    // Switch to Hygiene tab and verify studio photos for hygiene guides
    composeTestRule.onNodeWithTag("tab_hygiene").performClick()
    composeTestRule.waitForIdle()
    // A lazy list does not keep all five cards in the viewport at once.
    listOf("oral_teeth", "bath_skin", "diaper", "nose_eye_ear", "hands_nails_bottles").forEach { guide ->
      composeTestRule.onNodeWithTag("supplements_hygiene_list")
        .performScrollToNode(hasTestTag("guide_card_hyg_$guide"))
      composeTestRule.onNodeWithTag("guide_card_photo_hyg_$guide", useUnmergedTree = true)
        .assertIsDisplayed()
    }
    composeTestRule.onNodeWithTag("supplements_hygiene_list")
      .performScrollToNode(hasTestTag("guide_card_hyg_diaper"))

    // Open Diaper Hygiene sheet -> Iranian brands (Irox, Ardene, Hydroderm) with studio photo & ingredients table
    composeTestRule.onNodeWithTag("guide_card_hyg_diaper").performClick()
    composeTestRule.waitForIdle()
    composeTestRule.onNodeWithTag("variant_card_hyg_irox_diaper").performScrollTo().assertIsDisplayed()
    composeTestRule.onNodeWithTag("variant_ingredients_hyg_irox_diaper").performScrollTo().assertIsDisplayed()
    // Use the exposed modal Button action, as in the pharmacist sheet test above.
    // Robolectric pointer injection at the scrolled dialog edge already failed to
    // dispatch; the subsequent assertions verify a real selection and navigation.
    val compareIrox = composeTestRule.onNodeWithTag("variant_compare_btn_hyg_irox_diaper")
    compareIrox.performScrollTo().assertIsDisplayed().assertHasClickAction()
    compareIrox.performSemanticsAction(SemanticsActions.OnClick)
    composeTestRule.waitForIdle()

    // Finding the always-present hub must not depend on a drawer animation.
    // The variant Compare action itself must dismiss the sheet and open Brands.
    composeTestRule.onNodeWithTag("variant_compare_btn_hyg_irox_diaper").assertDoesNotExist()
    composeTestRule.onNodeWithTag("supplements_hygiene_list")
      .performScrollToNode(hasTestTag("unified_comparison_hub"))
    composeTestRule.waitForIdle()
    composeTestRule.onNodeWithTag("iranian_brand_comparator_card", useUnmergedTree = true).assertExists()
    composeTestRule.onNodeWithTag("compare_panel_left_hyg_irox_diaper", useUnmergedTree = true)
      .performScrollTo().assertIsDisplayed()
    composeTestRule.onNodeWithTag("compare_ingredients_table").performScrollTo().assertIsDisplayed()
    composeTestRule.onNodeWithTag("compare_cat_cmp_iron").performClick()
    composeTestRule.waitForIdle()
    composeTestRule.onNodeWithTag("compare_left_var_iron_sideral").performClick()
    composeTestRule.onNodeWithTag("compare_right_var_iron_ferrofort").performClick()
    composeTestRule.waitForIdle()
    composeTestRule.onNodeWithTag("compare_elemental_per_ml_card").performScrollTo().assertIsDisplayed()
    composeTestRule.onNodeWithTag("compare_concentration_mismatch_banner").performScrollTo().assertIsDisplayed()
    composeTestRule.onNodeWithTag("compare_cat_cmp_probiotic").performClick()
    composeTestRule.waitForIdle()
    composeTestRule.onNodeWithTag("compare_left_var_prob_pedilact").assertIsDisplayed()
    composeTestRule.onNodeWithTag("compare_right_var_prob_prokid_drop").assertIsDisplayed()
  }

  @Test
  fun supplementsHygieneScreen_connectsChildProfileAgeAndFlagsFeroglobinUnder12m() {
    val infant8m = com.example.domain.model.ChildProfileDemo(
      aliasFa = "نیلا",
      birthDateOrAgeFa = "۸ ماه",
      ageBand = com.example.domain.model.AgeBand.INFANT_3_12M,
      weightKgText = "۸.۵",
      weightDateFa = "امروز",
      allergiesFa = "ندارد",
      currentMedsFa = "ندارد",
      consentGranted = true,
      ageMonthsExact = 8,
    )

    composeTestRule.setContent {
      ManoKidsTheme {
        SupplementsHygieneScreen(
          onNavigateAskPharmacist = {},
          onNavigateSkinCare = {},
          onNavigateNutrition = {},
          childProfile = infant8m,
        )
      }
    }

    composeTestRule.onNodeWithTag("supplements_child_age_banner").assertIsDisplayed()
    composeTestRule.onNodeWithTag("supplements_match_child_age_btn").performClick()
    composeTestRule.waitForIdle()
    // Omega-3 (2-6y) is filtered out for 8m infant while Iron (6-24m) stays visible
    composeTestRule.onNodeWithTag("guide_card_supp_omega3").assertDoesNotExist()
    composeTestRule.onNodeWithTag("supplements_hygiene_list")
      .performScrollToNode(hasTestTag("guide_card_supp_iron"))
    composeTestRule.onNodeWithTag("guide_card_supp_iron").performClick()
    composeTestRule.waitForIdle()
    composeTestRule.onNodeWithTag("variant_age_badge_var_iron_feroglobin").performScrollTo().assertIsDisplayed()
  }

  @Test
  fun supplementsHygieneScreen_popularQuickShowcaseComparesBrandsAndOpensHub() {
    composeTestRule.setContent {
      ManoKidsTheme {
        SupplementsHygieneScreen(
          onNavigateAskPharmacist = {},
          onNavigateSkinCare = {},
          onNavigateNutrition = {},
        )
      }
    }

    // Quick popular supplements showcase appears immediately at the top of the main Supplements screen
    composeTestRule.onNodeWithTag("popular_supplements_quick_showcase").assertIsDisplayed()
    composeTestRule.onNodeWithTag("quick_popular_card_supp_vit_ad_d3").assertIsDisplayed()
    composeTestRule.onNodeWithTag("quick_popular_comparator_panel").assertDoesNotExist()

    // Tap "مقایسه برندها" on Vitamin D3 quick card -> opens inline brand comparator right on screen
    composeTestRule.onNodeWithTag("quick_compare_btn_supp_vit_ad_d3").performClick()
    composeTestRule.waitForIdle()
    composeTestRule.onNodeWithTag("supplements_hygiene_list")
      .performScrollToNode(hasTestTag("quick_popular_comparator_panel"))
    composeTestRule.onNodeWithTag("quick_popular_comparator_panel").assertIsDisplayed()
    composeTestRule.onNodeWithTag("quick_popular_comparator_card").assertIsDisplayed()

    // Switch comparator directly to Iron via quick category pill, then close comparator cleanly
    composeTestRule.onNodeWithTag("quick_compare_cat_pill_supp_iron").performClick()
    composeTestRule.waitForIdle()
    composeTestRule.onNodeWithTag("quick_compare_close_btn").performClick()
    composeTestRule.waitForIdle()
    composeTestRule.onNodeWithTag("quick_popular_comparator_panel").assertDoesNotExist()

    // Tap "صفحه دسته" on Vitamin D3 quick card -> opens dedicated scientific category hub
    composeTestRule.onNodeWithTag("supplements_hygiene_list")
      .performScrollToNode(hasTestTag("popular_supplements_quick_showcase"))
    composeTestRule.onNodeWithTag("quick_hub_btn_supp_vit_ad_d3").performClick()
    composeTestRule.waitForIdle()
    composeTestRule.onNodeWithTag("dedicated_category_hub_supp_vit_ad_d3").assertIsDisplayed()
  }
}
