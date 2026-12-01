package com.example

import android.app.Application
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.MedicalServices
import androidx.compose.material3.Text
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.test.assertHeightIsAtLeast
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.assertWidthIsAtLeast
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performTextInput
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.dp
import com.example.ui.components.AlertSeverity
import com.example.ui.components.ManoClinicalAlert
import com.example.ui.components.ManoDialog
import com.example.ui.components.ManoErrorState
import com.example.ui.components.ManoIconButton
import com.example.ui.components.ManoInput
import com.example.ui.components.ManoLoadingState
import com.example.ui.components.ManoOfflineState
import com.example.ui.components.ManoSelect
import com.example.ui.components.OrbitalMenuItem
import com.example.ui.components.PediatricIconKind
import com.example.ui.components.TopicAccentRole
import com.example.ui.screens.OrbitalMenu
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
class ManoFoundationControlsAndResponsiveTest {

  @get:Rule val composeTestRule = createComposeRule()

  @Test
  fun controlsSupportTouchTargetsLtrMetricInputsDropdownAndDialogCallbacks() {
    var iconTapped = 0
    var selectedBand by mutableStateOf<String?>(null)
    var typedDose by mutableStateOf("")
    var alertActionTapped = false
    var dialogConfirmed = false
    var dialogDismissed = false
    var offlineRetryTapped = false

    composeTestRule.setContent {
      ManoKidsTheme(darkTheme = false) {
        var showDialog by remember { mutableStateOf(true) }
        Column(modifier = Modifier.padding(16.dp)) {
          ManoIconButton(
            icon = Icons.Rounded.MedicalServices,
            contentDescription = "راهنمای دارو",
            onClick = { iconTapped++ },
            testTag = "test_icon_btn",
          )
          ManoInput(
            value = typedDose,
            onValueChange = { typedDose = it },
            label = "وزن کودک (kg)",
            forceLtrValue = true,
            isSuccess = typedDose.isNotBlank(),
            testTag = "test_weight_input",
          )
          ManoSelect(
            label = "رده سنی",
            options = listOf("نوزاد", "کودک ۱ تا ۵ سال"),
            selectedOption = selectedBand,
            onOptionSelected = { selectedBand = it },
            optionLabel = { it },
            testTag = "test_age_select",
          )
          ManoClinicalAlert(
            title = "هشدار بالینی",
            message = "تب نوزاد زیر ۳ ماه نیازمند ارزیابی فوری است.",
            severity = AlertSeverity.DANGER,
            actionLabel = "بررسی علائم",
            onAction = { alertActionTapped = true },
            testTag = "test_clinical_alert",
          )
          ManoLoadingState(message = "در حال دریافت پرونده", testTag = "test_loading")
          ManoErrorState(title = "خطا", message = "درخواست ناموفق بود", testTag = "test_error")
          ManoOfflineState(onRetry = { offlineRetryTapped = true }, testTag = "test_offline")

          if (showDialog) {
            ManoDialog(
              title = "تأیید ثبت",
              confirmLabel = "تأیید",
              dismissLabel = "انصراف",
              onConfirm = {
                dialogConfirmed = true
                showDialog = false
              },
              onDismissRequest = {
                dialogDismissed = true
                showDialog = false
              },
              testTag = "test_dialog",
            ) {
              Text("اطلاعات بررسی شد.")
            }
          }
        }
      }
    }

    composeTestRule.waitForIdle()
    composeTestRule.onNodeWithTag("test_dialog_confirm").performClick()
    composeTestRule.waitForIdle()
    assertTrue(dialogConfirmed)
    assertEquals(false, dialogDismissed)

    composeTestRule.onNodeWithTag("test_icon_btn")
      .assertWidthIsAtLeast(48.dp)
      .assertHeightIsAtLeast(48.dp)
      .performClick()
    assertEquals(1, iconTapped)

    composeTestRule.onNodeWithTag("test_weight_input").performTextInput("14.5")
    assertEquals("14.5", typedDose)

    composeTestRule.onNodeWithTag("test_age_select").performClick()
    composeTestRule.waitForIdle()
    composeTestRule.onNodeWithText("کودک ۱ تا ۵ سال").performClick()
    assertEquals("کودک ۱ تا ۵ سال", selectedBand)

    composeTestRule.onNodeWithTag("test_clinical_alert_action").performClick()
    assertTrue(alertActionTapped)

    composeTestRule.onNodeWithTag("test_loading").assertIsDisplayed()
    composeTestRule.onNodeWithTag("test_error").assertIsDisplayed()
    composeTestRule.onNodeWithTag("test_offline_retry").performClick()
    assertTrue(offlineRetryTapped)
  }

  private fun buildSampleOrbitalItems(): List<OrbitalMenuItem> = listOf(
    OrbitalMenuItem("dose", "orbital_dose", "محاسبه دوز", "محاسبه دوز تب", Icons.Rounded.MedicalServices, TopicAccentRole.TEAL, PediatricIconKind.MEDICINE, {}),
    OrbitalMenuItem("symptoms", "orbital_symptoms", "علائم", "بررسی علائم", Icons.Rounded.MedicalServices, TopicAccentRole.CORAL, PediatricIconKind.URGENT, {}),
    OrbitalMenuItem("meds", "orbital_meds", "داروها", "فهرست داروها", Icons.Rounded.MedicalServices, TopicAccentRole.SKY, PediatricIconKind.MEDICINE, {}),
    OrbitalMenuItem("vaccines", "orbital_vaccines", "واکسن", "برنامه واکسن", Icons.Rounded.MedicalServices, TopicAccentRole.SAGE, PediatricIconKind.MEDICINE, {}),
    OrbitalMenuItem("nutrition", "orbital_nutrition", "تغذیه", "تغذیه کودک", Icons.Rounded.MedicalServices, TopicAccentRole.MANGO, PediatricIconKind.MEDICINE, {}),
    OrbitalMenuItem("pharmacist", "orbital_pharmacist", "داروساز", "ارتباط با داروساز", Icons.Rounded.MedicalServices, TopicAccentRole.PLUM, PediatricIconKind.PHARMACY, {}),
  )

  @Test
  @Config(sdk = [34], qualifiers = "fa-rIR-w320dp-h640dp-mdpi", application = Application::class)
  fun orbitalMenu_rendersCleanlyOnNarrow320dpViewportWithLargeFontScale() {
    val sampleItems = buildSampleOrbitalItems()

    composeTestRule.setContent {
      val baseDensity = LocalDensity.current
      CompositionLocalProvider(LocalDensity provides Density(baseDensity.density, fontScale = 1.3f)) {
        ManoKidsTheme {
          OrbitalMenu(items = sampleItems)
        }
      }
    }

    composeTestRule.waitForIdle()
    composeTestRule.onNodeWithTag("orbital_menu_stage").assertIsDisplayed()
    composeTestRule.onNodeWithTag("mano_mascot_touch").assertIsDisplayed().assertHeightIsAtLeast(48.dp)
    composeTestRule.onNodeWithTag("orbital_dose").assertIsDisplayed()
    composeTestRule.onNodeWithTag("orbital_pharmacist").assertIsDisplayed()
  }

  @Test
  @Config(sdk = [34], qualifiers = "fa-rIR-w840dp-h1280dp-xhdpi", application = Application::class)
  fun orbitalMenu_rendersCleanlyOnExpandedTablet840dpViewport() {
    val sampleItems = buildSampleOrbitalItems()

    composeTestRule.setContent {
      ManoKidsTheme {
        OrbitalMenu(items = sampleItems)
      }
    }

    composeTestRule.waitForIdle()
    composeTestRule.onNodeWithTag("orbital_menu_stage").assertIsDisplayed()
    composeTestRule.onNodeWithTag("orbital_meds").assertIsDisplayed()
  }
}
