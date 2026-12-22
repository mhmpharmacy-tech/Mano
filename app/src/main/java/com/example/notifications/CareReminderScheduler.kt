package com.example.notifications

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.work.CoroutineWorker
import androidx.work.Data
import androidx.work.ExistingWorkPolicy
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import com.example.MainActivity
import com.example.domain.model.ScheduledCareReminder
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.concurrent.TimeUnit

private const val CHANNEL_CARE_FOLLOWUP = "mano_care_followup_reminders"
private const val KEY_TITLE_FA = "title_fa"
private const val KEY_BODY_FA = "body_fa"
private const val KEY_NOTIF_ID = "notif_id"

enum class CareReminderPreset(
  val kind: String,
  val delayHours: Long,
  val labelFa: String,
  val notificationTitleFa: String,
  val notificationBodyFa: String,
) {
  DOSE_6H(
    kind = "dose_6h",
    delayHours = 6L,
    labelFa = "یادآور نوبت دارو (۶ ساعت بعد)",
    notificationTitleFa = "یادآور نوبت کارت مراقبت مانو کید",
    notificationBodyFa = "زمان بررسی نوبت بعدی دارو مطابق کارت مراقبت رسیده است. دوز دقیق را با سرنگ مدرج و برچسب بطری تطبیق دهید.",
  ),
  DOSE_8H(
    kind = "dose_8h",
    delayHours = 8L,
    labelFa = "یادآور نوبت دارو (۸ ساعت بعد)",
    notificationTitleFa = "یادآور نوبت کارت مراقبت مانو کید",
    notificationBodyFa = "زمان بررسی نوبت بعدی دارو مطابق کارت مراقبت رسیده است. دوز دقیق را با سرنگ مدرج و برچسب بطری تطبیق دهید.",
  ),
  FOLLOWUP_24H(
    kind = "followup_24h",
    delayHours = 24L,
    labelFa = "پیگیری ۲۴ ساعت بعد از تحویل دارو",
    notificationTitleFa = "یادآور پیگیری ۲۴ ساعته مراقبت کودک",
    notificationBodyFa = "لطفاً روند علائم کودک و وضعیت مصرف دارو را در کارت مراقبت مانو کید ثبت کنید و در صورت نیاز به صف داروساز بفرستید.",
  ),
  FOLLOWUP_48H(
    kind = "followup_48h",
    delayHours = 48L,
    labelFa = "پیگیری ۴۸ ساعت بعد از تحویل دارو",
    notificationTitleFa = "یادآور پیگیری ۴۸ ساعته مراقبت کودک",
    notificationBodyFa = "اگر علائم کودک پس از ۴۸ ساعت بهتر نشده یا نشانه جدیدی بروز کرده، پیگیری را ثبت و با داروساز یا پزشک مشورت کنید.",
  ),
}

class CareReminderWorker(
  appContext: Context,
  params: WorkerParameters,
) : CoroutineWorker(appContext, params) {
  override suspend fun doWork(): Result {
    if (!HighFeverNotificationHelper.hasNotificationPermission(applicationContext)) {
      return Result.success()
    }
    ensureCareChannel(applicationContext)
    // Keep lock-screen notification text privacy-safe (no private child names or sensitive details).
    val title = inputData.getString(KEY_TITLE_FA) ?: "یادآور مراقبت مانو کید"
    val body =
      inputData.getString(KEY_BODY_FA)
        ?: "زمان ثبت پیگیری یا بررسی نوبت کارت مراقبت در اپلیکیشن مانو کید رسیده است."
    val notifId = inputData.getInt(KEY_NOTIF_ID, 4100)

    val launchIntent =
      Intent(applicationContext, MainActivity::class.java).apply {
        flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
      }
    val pi =
      PendingIntent.getActivity(
        applicationContext,
        notifId,
        launchIntent,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
      )

    val publicSummary =
      NotificationCompat.Builder(applicationContext, CHANNEL_CARE_FOLLOWUP)
        .setSmallIcon(android.R.drawable.ic_popup_reminder)
        .setContentTitle("یادآور مانو کید")
        .setContentText("یک یادآور مراقبت زمان‌بندی‌شده دارید.")
        .build()

    val builder =
      NotificationCompat.Builder(applicationContext, CHANNEL_CARE_FOLLOWUP)
        .setSmallIcon(android.R.drawable.ic_popup_reminder)
        .setContentTitle(title)
        .setContentText(body)
        .setStyle(NotificationCompat.BigTextStyle().bigText(body))
        .setPriority(NotificationCompat.PRIORITY_DEFAULT)
        .setVisibility(NotificationCompat.VISIBILITY_PRIVATE)
        .setPublicVersion(publicSummary)
        .setAutoCancel(true)
        .setContentIntent(pi)

    runCatching {
      NotificationManagerCompat.from(applicationContext).notify(notifId, builder.build())
    }
    return Result.success()
  }
}

private fun ensureCareChannel(context: Context) {
  if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
    val mgr = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager ?: return
    if (mgr.getNotificationChannel(CHANNEL_CARE_FOLLOWUP) == null) {
      mgr.createNotificationChannel(
        NotificationChannel(
          CHANNEL_CARE_FOLLOWUP,
          "یادآور کارت مراقبت و پیگیری ۲۴/۴۸ ساعته",
          NotificationManager.IMPORTANCE_DEFAULT,
        ),
      )
    }
  }
}

object CareReminderScheduler {
  fun buildReminderRecord(
    preset: CareReminderPreset,
    careCardTitleFa: String,
    nowMs: Long = System.currentTimeMillis(),
  ): ScheduledCareReminder {
    val triggerAtMs = nowMs + TimeUnit.HOURS.toMillis(preset.delayHours)
    val workName = "mano_care_reminder_${preset.kind}"
    val fmt = SimpleDateFormat("yyyy-MM-dd HH:mm", Locale.US)
    return ScheduledCareReminder(
      id = "${preset.kind}_$nowMs",
      workName = workName,
      kind = preset.kind,
      labelFa = preset.labelFa,
      careCardTitleFa = careCardTitleFa.ifBlank { "کارت مراقبت فعال" },
      scheduledAtMs = nowMs,
      triggerAtMs = triggerAtMs,
      triggerAtLabelFa = fmt.format(Date(triggerAtMs)),
    )
  }

  fun schedule(
    context: Context,
    preset: CareReminderPreset,
    careCardTitleFa: String,
    nowMs: Long = System.currentTimeMillis(),
  ): Result<ScheduledCareReminder> =
    runCatching {
      ensureCareChannel(context)
      val record = buildReminderRecord(preset, careCardTitleFa, nowMs)
      val data =
        Data.Builder()
          .putString(KEY_TITLE_FA, preset.notificationTitleFa)
          .putString(KEY_BODY_FA, preset.notificationBodyFa)
          .putInt(KEY_NOTIF_ID, 4100 + preset.ordinal)
          .build()
      val request =
        OneTimeWorkRequestBuilder<CareReminderWorker>()
          .setInitialDelay(preset.delayHours, TimeUnit.HOURS)
          .setInputData(data)
          .addTag("mano_care_reminder")
          .build()
      WorkManager.getInstance(context).enqueueUniqueWork(
        record.workName,
        ExistingWorkPolicy.REPLACE,
        request,
      )
      record
    }

  fun cancel(context: Context, workName: String): Result<Unit> =
    runCatching {
      WorkManager.getInstance(context).cancelUniqueWork(workName)
    }
}
