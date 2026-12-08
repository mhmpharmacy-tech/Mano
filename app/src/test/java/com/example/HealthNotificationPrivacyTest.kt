package com.example

import android.app.Application
import android.app.Notification
import androidx.core.app.NotificationCompat
import com.example.notifications.withPrivateHealthContent
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], application = Application::class)
class HealthNotificationPrivacyTest {
  @Test fun publicNotificationNeverIncludesPrivateChildOrMedicationDetails() {
    val context = RuntimeEnvironment.getApplication()
    for (channel in listOf("mano_high_fever_alerts", "mano_vaccine_reminders", "mano_treatment_reminders")) {
      val urgent = channel == "mano_high_fever_alerts"
      val title = "SYNTHETIC_CHILD"
      val body = "SYNTHETIC_MEDICATION 2.5 mL"
      val notification = NotificationCompat.Builder(context, channel)
        .withPrivateHealthContent(context, channel, urgent)
        .setSmallIcon(android.R.drawable.ic_popup_reminder)
        .setContentTitle(title)
        .setContentText(body)
        .build()
      assertEquals(Notification.VISIBILITY_PRIVATE, notification.visibility)
      assertEquals(title, notification.extras.getCharSequence(Notification.EXTRA_TITLE).toString())
      assertEquals(body, notification.extras.getCharSequence(Notification.EXTRA_TEXT).toString())
      val publicVersion = notification.publicVersion
      assertNotNull(publicVersion)
      val visibleText = publicVersion.extras.getCharSequence(Notification.EXTRA_TITLE).toString() +
        publicVersion.extras.getCharSequence(Notification.EXTRA_TEXT).toString()
      assertFalse(visibleText.contains("SYNTHETIC_CHILD"))
      assertFalse(visibleText.contains("SYNTHETIC_MEDICATION"))
      assertFalse(visibleText.contains("2.5 mL"))
      if (urgent) assertTrue(visibleText.contains("فوری"))
    }
  }
}
