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
import com.example.domain.util.OpenedBottleRecord
import com.example.ui.components.TrackedSuspensionBottle
import java.util.Calendar
import java.util.concurrent.TimeUnit
import kotlin.math.abs

private const val CHANNEL_BOTTLE_DISCARD = "mano_bottle_discard_reminders"
private const val PREFS_BOTTLE_SCHEDULER = "mano_bottle_discard_scheduler_cache"
private const val KEY_SCHEDULED_ACADEMY_WORK = "scheduled_academy_work_names"
private const val KEY_SCHEDULED_SUSPENSION_WORK = "scheduled_suspension_work_names"
private const val KEY_TITLE_FA = "title_fa"
private const val KEY_BODY_FA = "body_fa"
private const val KEY_NOTIF_ID = "notif_id"
private const val KEY_SOURCE_TAG = "source_tag"
private const val TAG_BOTTLE_DISCARD = "mano_bottle_discard_reminder"
private const val REMINDER_HOUR_LOCAL = 9

enum class BottleDiscardReminderStage(val wireKey: String) {
  EXPIRING_SOON("day_before"),
  EXPIRING_TODAY("discard_day"),
}

data class BottleDiscardReminderPlanItem(
  val workName: String,
  val sourceTag: String,
  val itemId: String,
  val stage: BottleDiscardReminderStage,
  val triggerAtEpochMs: Long,
  val delayMs: Long,
  val notificationId: Int,
  val titleFa: String,
  val bodyFa: String,
)

class BottleDiscardReminderWorker(
  appContext: Context,
  params: WorkerParameters,
) : CoroutineWorker(appContext, params) {
  override suspend fun doWork(): Result {
    if (!HighFeverNotificationHelper.hasNotificationPermission(applicationContext)) {
      return Result.success()
    }
    ensureBottleDiscardChannel(applicationContext)
    val title = inputData.getString(KEY_TITLE_FA) ?: "یادآور مهلت مصرف بطری بازشده"
    val body =
      inputData.getString(KEY_BODY_FA)
        ?: "زمان بررسی تاریخ دورریزی بطری بازشده مطابق بروشور بسته رسیده است. در صورت پایان مهلت مصرف، دارو را دور بریزید."
    val notifId = inputData.getInt(KEY_NOTIF_ID, 5200)

    val launchIntent =
      Intent(applicationContext, MainActivity::class.java).apply {
        flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
        putExtra(MainActivity.EXTRA_MANO_LAUNCH_TARGET, MainActivity.LAUNCH_TARGET_MEDICATION_ACADEMY)
      }
    val pi =
      PendingIntent.getActivity(
        applicationContext,
        notifId,
        launchIntent,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
      )

    val builder =
      NotificationCompat.Builder(applicationContext, CHANNEL_BOTTLE_DISCARD)
        .setSmallIcon(android.R.drawable.ic_popup_reminder)
        .withPrivateHealthContent(applicationContext, CHANNEL_BOTTLE_DISCARD, android.R.drawable.ic_popup_reminder)
        .setContentTitle(title)
        .setContentText(body)
        .setStyle(NotificationCompat.BigTextStyle().bigText(body))
        .setPriority(NotificationCompat.PRIORITY_DEFAULT)
        .setAutoCancel(true)
        .setContentIntent(pi)

    runCatching {
      NotificationManagerCompat.from(applicationContext).notify(notifId, builder.build())
    }
    return Result.success()
  }
}

private fun ensureBottleDiscardChannel(context: Context) {
  if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
    val mgr = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager ?: return
    if (mgr.getNotificationChannel(CHANNEL_BOTTLE_DISCARD) == null) {
      mgr.createNotificationChannel(
        NotificationChannel(
          CHANNEL_BOTTLE_DISCARD,
          "یادآور تاریخ دورریزی بطری‌های بازشده و سوسپانسیون",
          NotificationManager.IMPORTANCE_DEFAULT,
        ),
      )
    }
  }
}

object BottleDiscardReminderScheduler {
  private fun localMorningAtOffsetDays(baseEpochMs: Long, addDays: Int): Long {
    return Calendar.getInstance().apply {
      timeInMillis = baseEpochMs
      add(Calendar.DAY_OF_MONTH, addDays)
      set(Calendar.HOUR_OF_DAY, REMINDER_HOUR_LOCAL)
      set(Calendar.MINUTE, 0)
      set(Calendar.SECOND, 0)
      set(Calendar.MILLISECOND, 0)
    }.timeInMillis
  }

  private fun stableNotificationId(workName: String): Int =
    5200 + (abs(workName.hashCode()) % 40_000)

  fun buildPlanForBottle(
    itemId: String,
    nameFa: String,
    openedAtEpochMs: Long,
    shelfLifeDays: Int,
    sourceTag: String,
    nowMs: Long = System.currentTimeMillis(),
  ): List<BottleDiscardReminderPlanItem> {
    if (itemId.isBlank() || openedAtEpochMs <= 0L || shelfLifeDays !in 1..90) return emptyList()
    val safeName = nameFa.trim().ifBlank { "داروی بازشده" }.take(60)
    val result = mutableListOf<BottleDiscardReminderPlanItem>()

    val dayBeforeTrigger = localMorningAtOffsetDays(openedAtEpochMs, shelfLifeDays - 1)
    if (dayBeforeTrigger > nowMs) {
      val workName = "mano_bottle_${sourceTag}_${itemId}_${BottleDiscardReminderStage.EXPIRING_SOON.wireKey}"
      result += BottleDiscardReminderPlanItem(
        workName = workName,
        sourceTag = sourceTag,
        itemId = itemId,
        stage = BottleDiscardReminderStage.EXPIRING_SOON,
        triggerAtEpochMs = dayBeforeTrigger,
        delayMs = dayBeforeTrigger - nowMs,
        notificationId = stableNotificationId(workName),
        titleFa = "فردا تاریخ دورریزی: $safeName",
        bodyFa = "فردا مهلت ثبت‌شده پس از باز شدن «$safeName» مطابق بروشور به پایان می‌رسد. پیش از مصرف بعدی، تاریخ دقیق بسته را بررسی کنید.",
      )
    }

    val discardDayTrigger = localMorningAtOffsetDays(openedAtEpochMs, shelfLifeDays)
    if (discardDayTrigger > nowMs) {
      val workName = "mano_bottle_${sourceTag}_${itemId}_${BottleDiscardReminderStage.EXPIRING_TODAY.wireKey}"
      result += BottleDiscardReminderPlanItem(
        workName = workName,
        sourceTag = sourceTag,
        itemId = itemId,
        stage = BottleDiscardReminderStage.EXPIRING_TODAY,
        triggerAtEpochMs = discardDayTrigger,
        delayMs = discardDayTrigger - nowMs,
        notificationId = stableNotificationId(workName),
        titleFa = "امروز تاریخ دورریزی: $safeName",
        bodyFa = "امروز تاریخ محاسبه‌شده دورریزی «$safeName» است. پس از پایان مهلت بروشور دارو را استفاده نکنید و در صورت ناتمام بودن دوره با داروساز یا پزشک مشورت کنید.",
      )
    }

    return result
  }

  fun buildAcademyPlan(
    records: List<OpenedBottleRecord>,
    nowMs: Long = System.currentTimeMillis(),
  ): List<BottleDiscardReminderPlanItem> =
    records.flatMap { rec ->
      if (!rec.leafletConfirmed) emptyList()
      else buildPlanForBottle(
        itemId = rec.id,
        nameFa = rec.nameFa,
        openedAtEpochMs = rec.openedAtEpochMs,
        shelfLifeDays = rec.shelfLifeDays,
        sourceTag = "academy",
        nowMs = nowMs,
      )
    }

  fun buildSuspensionPlan(
    bottles: List<TrackedSuspensionBottle>,
    nowMs: Long = System.currentTimeMillis(),
  ): List<BottleDiscardReminderPlanItem> =
    bottles.flatMap { bottle ->
      if (!bottle.leafletConfirmed) emptyList()
      else buildPlanForBottle(
        itemId = bottle.id,
        nameFa = bottle.drugNameFa,
        openedAtEpochMs = bottle.mixedAtEpochMs,
        shelfLifeDays = bottle.shelfLifeDays,
        sourceTag = "suspension",
        nowMs = nowMs,
      )
    }

  fun syncAcademyBottles(
    context: Context,
    records: List<OpenedBottleRecord>,
    nowMs: Long = System.currentTimeMillis(),
  ): Int = syncPlan(
    context = context,
    prefsKey = KEY_SCHEDULED_ACADEMY_WORK,
    items = buildAcademyPlan(records, nowMs),
  )

  fun syncSuspensions(
    context: Context,
    bottles: List<TrackedSuspensionBottle>,
    nowMs: Long = System.currentTimeMillis(),
  ): Int = syncPlan(
    context = context,
    prefsKey = KEY_SCHEDULED_SUSPENSION_WORK,
    items = buildSuspensionPlan(bottles, nowMs),
  )

  private fun syncPlan(
    context: Context,
    prefsKey: String,
    items: List<BottleDiscardReminderPlanItem>,
  ): Int {
    return runCatching {
      ensureBottleDiscardChannel(context)
      val prefs = context.getSharedPreferences(PREFS_BOTTLE_SCHEDULER, Context.MODE_PRIVATE)
      val previousNames = prefs.getStringSet(prefsKey, emptySet()).orEmpty()
      val newNames = items.map { it.workName }.toSet()
      val workManager = WorkManager.getInstance(context)

      (previousNames - newNames).forEach { obsolete ->
        workManager.cancelUniqueWork(obsolete)
      }

      items.forEach { item ->
        val data =
          Data.Builder()
            .putString(KEY_TITLE_FA, item.titleFa)
            .putString(KEY_BODY_FA, item.bodyFa)
            .putInt(KEY_NOTIF_ID, item.notificationId)
            .putString(KEY_SOURCE_TAG, item.sourceTag)
            .build()
        val request =
          OneTimeWorkRequestBuilder<BottleDiscardReminderWorker>()
            .setInitialDelay(item.delayMs.coerceAtLeast(1_000L), TimeUnit.MILLISECONDS)
            .setInputData(data)
            .addTag(TAG_BOTTLE_DISCARD)
            .build()
        workManager.enqueueUniqueWork(
          item.workName,
          ExistingWorkPolicy.REPLACE,
          request,
        )
      }

      prefs.edit().putStringSet(prefsKey, newNames).apply()
      items.size
    }.getOrDefault(0)
  }

  fun hasNotificationPermission(context: Context): Boolean =
    HighFeverNotificationHelper.hasNotificationPermission(context)
}
