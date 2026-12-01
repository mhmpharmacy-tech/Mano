package com.example

import android.app.Application
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowForward
import androidx.compose.material.icons.rounded.MedicalServices
import androidx.compose.material3.Text
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.test.assertHeightIsAtLeast
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.assertIsEnabled
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.getUnclippedBoundsInRoot
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.example.ui.components.CatalogCategoryIcon
import com.example.ui.components.rememberManoFeatureGlyphs
import com.example.ui.components.ManoButton
import com.example.ui.components.ManoButtonVariant
import com.example.ui.components.ManoCard
import com.example.ui.components.ManoCardTone
import com.example.ui.components.ManoComponentDefaults
import com.example.ui.theme.ManoKidsTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], qualifiers = "fa-rIR-w411dp-h915dp-xhdpi", application = Application::class)
class ManoFoundationComponentsTest {

  @get:Rule val composeTestRule = createComposeRule()

  @Test
  fun sharedFeatureGlyphAssetsLoadAndRenderForAndroidNavigation() {
    var loadedKeys = emptySet<String>()
    composeTestRule.setContent {
      ManoKidsTheme {
        val glyphs = rememberManoFeatureGlyphs()
        loadedKeys = glyphs.keys
        Column {
          listOf("Home", "GridView", "Stethoscope", "Calculator", "Scale").forEach { key ->
            glyphs[key]?.let { CatalogCategoryIcon(it, Modifier.size(24.dp)) }
          }
        }
      }
    }
    composeTestRule.waitForIdle()
    assertEquals(18, loadedKeys.size)
    assertTrue(loadedKeys.containsAll(listOf("Home", "GridView", "Stethoscope", "Calculator", "Scale")))
  }

  @Test
  fun manoButton_supportsVariantsMinTouchTargetRtlAndLoadingStates() {
    var primaryClicks = 0
    var secondaryClicks = 0
    var blockedClicks = 0
    var detectedDirection: LayoutDirection? = null

    composeTestRule.setContent {
      ManoKidsTheme {
        detectedDirection = LocalLayoutDirection.current
        Column(modifier = Modifier.padding(16.dp)) {
          ManoButton(
            text = "مشاوره با داروساز",
            onClick = { primaryClicks++ },
            variant = ManoButtonVariant.Primary,
            leadingIcon = Icons.Rounded.MedicalServices,
            trailingIcon = Icons.AutoMirrored.Rounded.ArrowForward,
            fullWidth = true,
            testTag = "primary_mano_btn",
          )
          ManoButton(
            text = "بازگشت",
            onClick = { secondaryClicks++ },
            variant = ManoButtonVariant.Secondary,
            testTag = "secondary_mano_btn",
          )
          ManoButton(
            text = "در حال ارسال",
            onClick = { blockedClicks++ },
            variant = ManoButtonVariant.Tonal,
            loading = true,
            testTag = "loading_mano_btn",
          )
          ManoButton(
            text = "غیرفعال",
            onClick = { blockedClicks++ },
            variant = ManoButtonVariant.Destructive,
            enabled = false,
            testTag = "disabled_mano_btn",
          )
        }
      }
    }

    assertEquals(LayoutDirection.Rtl, detectedDirection)
    composeTestRule.onNodeWithTag("primary_mano_btn")
      .assertIsDisplayed()
      .assertIsEnabled()
      .assertHeightIsAtLeast(ManoComponentDefaults.ButtonMinHeight)
      .performClick()
    composeTestRule.onNodeWithTag("secondary_mano_btn")
      .assertIsDisplayed()
      .assertHeightIsAtLeast(48.dp)
      .performClick()
    composeTestRule.onNodeWithTag("loading_mano_btn").assertIsNotEnabled()
    composeTestRule.onNodeWithTag("disabled_mano_btn").assertIsNotEnabled()

    assertEquals(1, primaryClicks)
    assertEquals(1, secondaryClicks)
    assertEquals(0, blockedClicks)
  }

  @Test
  fun manoCard_rendersStructuredRtlHeaderTonesAndClickableState() {
    var cardClicked = false

    composeTestRule.setContent {
      ManoKidsTheme(darkTheme = false) {
        Column(modifier = Modifier.padding(16.dp)) {
          ManoCard(
            tone = ManoCardTone.IntelligentCyan,
            title = "پرونده مراقبت کودک",
            subtitle = "خلاصه آماده برای بررسی داروساز",
            badgeText = "نیازمند بررسی",
            headerIcon = Icons.Rounded.MedicalServices,
            onClick = { cardClicked = true },
            testTag = "interactive_mano_card",
          ) {
            Text("محتوای کارت ایمن")
          }
          ManoCard(
            tone = ManoCardTone.Lavender,
            title = "کمک هوشمند مانو",
            testTag = "static_lavender_card",
          )
        }
      }
    }

    composeTestRule.onNodeWithTag("interactive_mano_card").assertIsDisplayed().performClick()
    assertTrue(cardClicked)
    composeTestRule.onNodeWithTag("static_lavender_card").assertIsDisplayed()
    composeTestRule.onNodeWithText("محتوای کارت ایمن").assertIsDisplayed()

    // In RTL, the title starts toward the right and badge sits toward the left
    val titleBounds = composeTestRule.onNodeWithText("پرونده مراقبت کودک", useUnmergedTree = true).getUnclippedBoundsInRoot()
    val badgeBounds = composeTestRule.onNodeWithText("نیازمند بررسی", useUnmergedTree = true).getUnclippedBoundsInRoot()
    assertTrue("Expected RTL title right edge (${titleBounds.right}) > badge right edge (${badgeBounds.right})", titleBounds.right > badgeBounds.right)
  }
}
