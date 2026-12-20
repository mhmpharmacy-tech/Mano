package com.example

import android.app.Application
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.ui.Modifier
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import com.example.domain.util.ContinueCareContext
import com.example.ui.components.CareFollowUpCard
import com.example.ui.theme.ManoKidsTheme
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], qualifiers = "fa-rIR-w411dp-h915dp-xhdpi", application = Application::class)
class CareFollowUpEarlyWarningTest {
  @get:Rule val compose = createComposeRule()

  @Test fun incompleteDangerAndConsultationDoNotCreateReport() {
    var consulted = 0
    var saved = 0
    var queued = 0
    compose.setContent {
      ManoKidsTheme {
        Column(Modifier.verticalScroll(rememberScrollState())) {
          CareFollowUpCard(
            careContext = ContinueCareContext(),
            onAskPharmacist = { consulted++ },
            onShowFeedback = {},
            onSaveFollowUp = { saved++ },
            onSendToPharmacistQueue = { queued++ },
          )
        }
      }
    }
    fun click(tag: String) { compose.onNodeWithTag(tag).performScrollTo().performClick() }
    fun assertIncomplete() {
      listOf("care_followup_handoff_preview", "care_followup_save_btn", "care_followup_pdf_btn",
        "care_followup_copy_btn", "care_followup_send_queue_btn").forEach {
        compose.onNodeWithTag(it).assertDoesNotExist()
      }
    }
    assertIncomplete()
    compose.onNodeWithTag("care_followup_early_urgent").assertDoesNotExist()
    click("care_followup_ask_pharmacist_btn")
    compose.runOnIdle { assertEquals(1, consulted) }
    click("followup_trend_WORSENING")
    compose.onNodeWithTag("care_followup_early_urgent").assertExists()
    assertIncomplete()
    click("care_followup_reset_btn")
    compose.onNodeWithTag("care_followup_early_urgent").assertDoesNotExist()
    click("followup_flag_breathing_trouble")
    compose.onNodeWithTag("care_followup_early_urgent").assertExists()
    assertIncomplete()
    click("care_followup_ask_pharmacist_btn")
    compose.runOnIdle {
      assertEquals(2, consulted)
      assertEquals(0, saved)
      assertEquals(0, queued)
    }
    click("followup_trend_IMPROVING")
    click("followup_adherence_TAKEN_AS_DIRECTED")
    compose.onNodeWithTag("care_followup_handoff_preview").assertExists()
    compose.onNodeWithTag("care_followup_early_urgent").assertDoesNotExist()
    click("care_followup_reset_btn")
    assertIncomplete()
    compose.onNodeWithTag("care_followup_early_urgent").assertDoesNotExist()
  }
}
