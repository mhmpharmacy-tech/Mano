package com.example

import android.app.Application
import android.app.Notification
import androidx.core.app.NotificationCompat
import com.example.notifications.withPrivateHealthContent
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], application = Application::class)
class NotificationPrivacyTest {
  @Test fun publicVersionsNeverExposeClinicalDetails() {
    val context = RuntimeEnvironment.getApplication()
    for ((channel, urgent) in listOf(
      "mano_high_fever_alerts" to true,
      "mano_vaccine_reminders" to false,
      "mano_treatment_reminders" to false,
    )) {
      val notice = NotificationCompat.Builder(context, channel)
        .setSmallIcon(android.R.drawable.ic_dialog_alert)
        .setContentTitle("Synthetic child alias")
        .setContentText("Synthetic medicine 125 mg and clinical findings")
        .withPrivateHealthContent(context, channel, android.R.drawable.ic_dialog_alert, urgent)
        .build()
      assertEquals(Notification.VISIBILITY_PRIVATE, notice.visibility)
      assertEquals("Synthetic child alias", notice.extras.getCharSequence(Notification.EXTRA_TITLE).toString())
      val public = notice.publicVersion
      assertNotNull(public)
      assertEquals(if (urgent) "هشدار فوری مانو" else "یادآور مانو", public.extras.getCharSequence(Notification.EXTRA_TITLE).toString())
      if (urgent) org.junit.Assert.assertTrue(public.extras.getCharSequence(Notification.EXTRA_TEXT).toString().contains("منتظر برنامه نمانید"))
      val redacted = public.extras.toString()
      assertFalse(redacted.contains("Synthetic"))
      assertFalse(redacted.contains("125 mg"))
    }
  }
}
