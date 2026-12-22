package com.example.ui.components

import android.content.Context
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.EventAvailable
import androidx.compose.material.icons.rounded.ExpandLess
import androidx.compose.material.icons.rounded.ExpandMore
import androidx.compose.material.icons.rounded.RadioButtonUnchecked
import androidx.compose.material.icons.rounded.Schedule
import androidx.compose.material.icons.rounded.WarningAmber
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import android.Manifest
import android.os.Build
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.material3.minimumInteractiveComponentSize
import com.example.notifications.BottleDiscardReminderScheduler
import com.example.ui.theme.ManoTheme
import com.example.ui.theme.manoBorderColor
import com.example.ui.theme.manoCardSurface
import java.util.Calendar
import java.util.TimeZone
import kotlin.math.abs
import kotlin.math.max
import kotlinx.coroutines.delay
import org.json.JSONArray
import org.json.JSONObject

enum class SuspensionStorageMode(val wireValue: String) {
  FRIDGE("fridge"),
  ROOM("room"),
}

enum class SuspensionBottleStatus {
  ACTIVE,
  EXPIRING_SOON,
  EXPIRING_TODAY,
  EXPIRED,
}

data class JalaliDate(
  val year: Int,
  val month: Int,
  val day: Int,
)

data class TrackedSuspensionBottle(
  val id: String,
  val drugNameFa: String,
  val mixedAtEpochMs: Long,
  val shelfLifeDays: Int,
  val storageMode: SuspensionStorageMode,
  val leafletConfirmed: Boolean,
  val checklistCompleted: Boolean,
)

data class SuspensionBottleEvaluation(
  val bottle: TrackedSuspensionBottle,
  val mixedJalali: JalaliDate,
  val discardJalali: JalaliDate,
  val mixedJalaliFa: String,
  val discardJalaliFa: String,
  val elapsedDays: Int,
  val remainingDays: Int,
  val progressFraction: Float,
  val status: SuspensionBottleStatus,
  val statusBadgeFa: String,
  val countdownLabelFa: String,
  val guidanceFa: String,
  val storageBadgeFa: String,
)

object SuspensionDiscardTrackerEngine {
  private const val PREFS_NAME = "mano_suspension_tracker_prefs"
  private const val PREFS_KEY = "mano_tracked_suspensions_v1"
  private const val DAY_MS = 86_400_000L

  val ALLOWED_SHELF_LIFE_DAYS = listOf(5, 7, 10, 14)

  val COMMON_PRESETS_FA = listOf(
    "آموکسی‌سیلین (سوسپانسیون)",
    "کوآموکسی‌کلاو (سوسپانسیون)",
    "آزیترومایسین (سوسپانسیون)",
    "سفیکسیم (سوسپانسیون)",
    "سفالکسین (سوسپانسیون)",
  )

  val MIXED_DAY_OFFSETS = listOf(
    0 to "امروز",
    1 to "دیروز",
    2 to "۲ روز پیش",
    3 to "۳ روز پیش",
  )

  val RECONSTITUTION_CHECKLIST_FA = listOf(
    "نوع و مقدار مایع لازم از دستور همان بسته با داروساز تطبیق داده شده است.",
    "روش آماده‌سازی همان فرآورده بررسی شده است؛ به سوسپانسیون آماده دوباره آب اضافه نشده است.",
    "روش تکان دادن در صورت نیاز و وسیله اندازه‌گیری مطابق دستور همان فرآورده بررسی شده است.",
  )

  private val PERSIAN_DIGITS = charArrayOf('۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹')

  private val JALALI_MONTHS_FA = listOf(
    "فروردین",
    "اردیبهشت",
    "خرداد",
    "تیر",
    "مرداد",
    "شهریور",
    "مهر",
    "آبان",
    "آذر",
    "دی",
    "بهمن",
    "اسفند",
  )

  fun toPersianDigits(input: String): String {
    val sb = StringBuilder(input.length)
    for (ch in input) {
      if (ch in '0'..'9') {
        sb.append(PERSIAN_DIGITS[ch - '0'])
      } else {
        sb.append(ch)
      }
    }
    return sb.toString()
  }

  fun gregorianToJalali(gyInput: Int, gm: Int, gd: Int): JalaliDate {
    val gdm = intArrayOf(0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334)
    var gy = gyInput
    var jy: Int
    if (gy > 1600) {
      jy = 979
      gy -= 1600
    } else {
      jy = 0
      gy -= 621
    }
    val gy2 = if (gm > 2) gy + 1 else gy
    var days =
      365 * gy +
        (gy2 + 3) / 4 -
        (gy2 + 99) / 100 +
        (gy2 + 399) / 400 -
        80 +
        gd +
        gdm[gm - 1]
    jy += 33 * (days / 12053)
    days %= 12053
    jy += 4 * (days / 1461)
    days %= 1461
    if (days > 365) {
      jy += (days - 1) / 365
      days = (days - 1) % 365
    }
    val jm = if (days < 186) 1 + days / 31 else 7 + (days - 186) / 30
    val jd = 1 + if (days < 186) days % 31 else (days - 186) % 30
    return JalaliDate(year = jy, month = jm, day = jd)
  }

  fun formatJalaliLongFa(date: JalaliDate): String {
    val monthName = JALALI_MONTHS_FA.getOrElse(date.month - 1) { date.month.toString() }
    return "${toPersianDigits(date.day.toString())} $monthName ${toPersianDigits(date.year.toString())}"
  }

  fun formatJalaliNumericFa(date: JalaliDate): String {
    val mm = date.month.toString().padStart(2, '0')
    val dd = date.day.toString().padStart(2, '0')
    return toPersianDigits("${date.year}/$mm/$dd")
  }

  private fun localCalendarDayNumber(epochMs: Long): Long {
    val local = Calendar.getInstance().apply { timeInMillis = epochMs }
    val utc = Calendar.getInstance(TimeZone.getTimeZone("UTC")).apply {
      clear()
      set(local.get(Calendar.YEAR), local.get(Calendar.MONTH), local.get(Calendar.DAY_OF_MONTH), 0, 0, 0)
    }
    return utc.timeInMillis / DAY_MS
  }

  private fun addLocalCalendarDays(epochMs: Long, deltaDays: Int): Calendar {
    return Calendar.getInstance().apply {
      timeInMillis = epochMs
      set(Calendar.HOUR_OF_DAY, 12)
      set(Calendar.MINUTE, 0)
      set(Calendar.SECOND, 0)
      set(Calendar.MILLISECOND, 0)
      add(Calendar.DAY_OF_MONTH, deltaDays)
    }
  }

  fun epochFromDaysAgo(daysAgo: Int, nowMs: Long = System.currentTimeMillis()): Long {
    val safeOffset = daysAgo.coerceIn(0, 30)
    return addLocalCalendarDays(nowMs, -safeOffset).timeInMillis
  }

  fun createBottle(
    drugNameFa: String,
    mixedAtEpochMs: Long,
    shelfLifeDays: Int,
    storageMode: SuspensionStorageMode,
    leafletConfirmed: Boolean,
    checklistCompleted: Boolean,
    id: String? = null,
  ): TrackedSuspensionBottle? {
    val trimmedName = drugNameFa.trim().take(80)
    if (trimmedName.isEmpty() || !leafletConfirmed) return null
    if (shelfLifeDays !in 1..30) return null
    if (mixedAtEpochMs <= 0L) return null
    val resolvedId = id?.trim().takeUnless { it.isNullOrEmpty() }
      ?: "susp_${System.currentTimeMillis()}_${(1000..9999).random()}"
    return TrackedSuspensionBottle(
      id = resolvedId,
      drugNameFa = trimmedName,
      mixedAtEpochMs = mixedAtEpochMs,
      shelfLifeDays = shelfLifeDays,
      storageMode = storageMode,
      leafletConfirmed = true,
      checklistCompleted = checklistCompleted,
    )
  }

  fun evaluate(
    bottle: TrackedSuspensionBottle,
    nowMs: Long = System.currentTimeMillis(),
  ): SuspensionBottleEvaluation {
    val mixedCal = Calendar.getInstance().apply { timeInMillis = bottle.mixedAtEpochMs }
    val discardCal = addLocalCalendarDays(bottle.mixedAtEpochMs, bottle.shelfLifeDays)

    val mixedJalali = gregorianToJalali(
      mixedCal.get(Calendar.YEAR),
      mixedCal.get(Calendar.MONTH) + 1,
      mixedCal.get(Calendar.DAY_OF_MONTH),
    )
    val discardJalali = gregorianToJalali(
      discardCal.get(Calendar.YEAR),
      discardCal.get(Calendar.MONTH) + 1,
      discardCal.get(Calendar.DAY_OF_MONTH),
    )

    val elapsedDays = max(0, (localCalendarDayNumber(nowMs) - localCalendarDayNumber(bottle.mixedAtEpochMs)).toInt())
    val remainingDays = bottle.shelfLifeDays - elapsedDays
    val progressFraction = (elapsedDays.toFloat() / max(1, bottle.shelfLifeDays).toFloat()).coerceIn(0f, 1f)

    val status: SuspensionBottleStatus
    val statusBadgeFa: String
    val countdownLabelFa: String
    val guidanceFa: String

    when {
      remainingDays < 0 -> {
        status = SuspensionBottleStatus.EXPIRED
        statusBadgeFa = "منقضی شده — دور بریزید"
        countdownLabelFa = "${toPersianDigits(abs(remainingDays).toString())} روز از مهلت دورریزی گذشته است"
        guidanceFa =
          "مهلت مصرف این سوسپانسیون طبق بروشور به پایان رسیده است. نوبت جدید ندهید، باقیمانده شیشه را دور بریزید و در صورت ناتمام بودن دوره با پزشک یا داروساز مشورت کنید."
      }
      remainingDays == 0 -> {
        status = SuspensionBottleStatus.EXPIRING_TODAY
        statusBadgeFa = "تاریخ ثبت‌شده دورریزی"
        countdownLabelFa = "امروز تاریخ محاسبه‌شده دورریزی است"
        guidanceFa =
          "مهلت دقیق ممکن است پیش از پایان امروز تمام شود؛ پیش از مصرف بعدی با داروساز تطبیق دهید. ظاهر و بو اعتبار دارو را ثابت نمی‌کند."
      }
      remainingDays == 1 -> {
        status = SuspensionBottleStatus.EXPIRING_SOON
        statusBadgeFa = "۱ روز باقی‌مانده"
        countdownLabelFa = "فردا تاریخ دورریزی است (۱ روز باقی‌مانده)"
        guidanceFa =
          "مهلت دقیق و روش مصرف را طبق دستور همان فرآورده بررسی کنید؛ تا پایان فردا اعتبار دارو تضمین نمی‌شود."
      }
      else -> {
        status = SuspensionBottleStatus.ACTIVE
        statusBadgeFa = "پیش از تاریخ ثبت‌شده"
        countdownLabelFa = "${toPersianDigits(remainingDays.toString())} روز تا تاریخ دورریزی باقی است"
        guidanceFa =
          "مطابق شرایط نگهداری بروشور بسته ایرانی نگهداری شود و دوز فقط با سرنگ دهانی میلی‌لیتری داده شود."
      }
    }

    val storageBadgeFa = if (bottle.storageMode == SuspensionStorageMode.FRIDGE) {
      "یخچال (مطابق دمای درج‌شده روی همان بسته)"
    } else {
      "نگهداری در دمای اتاق (مطابق بروشور بسته ایرانی)"
    }

    return SuspensionBottleEvaluation(
      bottle = bottle,
      mixedJalali = mixedJalali,
      discardJalali = discardJalali,
      mixedJalaliFa = formatJalaliLongFa(mixedJalali),
      discardJalaliFa = formatJalaliLongFa(discardJalali),
      elapsedDays = elapsedDays,
      remainingDays = remainingDays,
      progressFraction = progressFraction,
      status = status,
      statusBadgeFa = statusBadgeFa,
      countdownLabelFa = countdownLabelFa,
      guidanceFa = guidanceFa,
      storageBadgeFa = storageBadgeFa,
    )
  }

  fun serializeBottles(bottles: List<TrackedSuspensionBottle>): String {
    val array = JSONArray()
    bottles.forEach { bottle ->
      array.put(
        JSONObject().apply {
          put("id", bottle.id)
          put("drugNameFa", bottle.drugNameFa)
          put("mixedAtEpochMs", bottle.mixedAtEpochMs)
          put("shelfLifeDays", bottle.shelfLifeDays)
          put("storageMode", bottle.storageMode.wireValue)
          put("leafletConfirmed", bottle.leafletConfirmed)
          put("checklistCompleted", bottle.checklistCompleted)
        },
      )
    }
    return array.toString()
  }

  fun deserializeBottles(rawJson: String?): List<TrackedSuspensionBottle> {
    if (rawJson.isNullOrBlank()) return emptyList()
    return runCatching {
      val array = JSONArray(rawJson)
      buildList {
        for (idx in 0 until array.length()) {
          val obj = array.optJSONObject(idx) ?: continue
          val mode = when (obj.opt("storageMode")) {
            SuspensionStorageMode.ROOM.wireValue -> SuspensionStorageMode.ROOM
            SuspensionStorageMode.FRIDGE.wireValue -> SuspensionStorageMode.FRIDGE
            else -> continue
          }
          val shelfDays = obj.opt("shelfLifeDays") as? Number ?: continue
          val mixedAt = obj.opt("mixedAtEpochMs") as? Number ?: continue
          if (!shelfDays.toDouble().isFinite() || shelfDays.toDouble() != shelfDays.toInt().toDouble()) continue
          if (!mixedAt.toDouble().isFinite() || mixedAt.toDouble() != mixedAt.toLong().toDouble()) continue
          val bottle = createBottle(
            id = obj.opt("id") as? String,
            drugNameFa = obj.opt("drugNameFa") as? String ?: continue,
            mixedAtEpochMs = mixedAt.toLong(),
            shelfLifeDays = shelfDays.toInt(),
            storageMode = mode,
            leafletConfirmed = obj.opt("leafletConfirmed") == true,
            checklistCompleted = obj.opt("checklistCompleted") == true,
          )
          if (bottle != null) add(bottle)
        }
      }
    }.getOrDefault(emptyList())
  }

  fun loadFromPreferences(context: Context): List<TrackedSuspensionBottle> {
    val raw = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE).getString(PREFS_KEY, null)
    return deserializeBottles(raw)
  }

  fun saveToPreferences(context: Context, bottles: List<TrackedSuspensionBottle>) {
    context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
      .edit()
      .putString(PREFS_KEY, serializeBottles(bottles))
      .apply()
  }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun SuspensionDiscardTrackerCard(modifier: Modifier = Modifier) {
  val colors = ManoTheme.colors
  val context = LocalContext.current
  val bottles = remember {
    mutableStateListOf<TrackedSuspensionBottle>().apply {
      addAll(SuspensionDiscardTrackerEngine.loadFromPreferences(context))
    }
  }
  var showForm by rememberSaveable { mutableStateOf(bottles.isEmpty()) }
  var selectedDrug by rememberSaveable { mutableStateOf("") }
  var customDrugName by rememberSaveable { mutableStateOf("") }
  var daysAgo by rememberSaveable { mutableIntStateOf(-1) }
  var shelfLifeDays by rememberSaveable { mutableIntStateOf(0) }
  var storageIsFridge by rememberSaveable { mutableStateOf<Boolean?>(null) }
  var leafletConfirmed by rememberSaveable { mutableStateOf(false) }
  var check1 by rememberSaveable { mutableStateOf(false) }
  var check2 by rememberSaveable { mutableStateOf(false) }
  var check3 by rememberSaveable { mutableStateOf(false) }

  val effectiveDrugName = customDrugName.trim().ifEmpty { selectedDrug }
  val checklistAllDone = check1 && check2 && check3
  val canSave = effectiveDrugName.isNotEmpty() && daysAgo >= 0 && shelfLifeDays > 0 && storageIsFridge != null && leafletConfirmed

  var nowMs by remember { mutableStateOf(System.currentTimeMillis()) }
  LaunchedEffect(Unit) {
    while (true) {
      nowMs = System.currentTimeMillis()
      delay(30_000L)
    }
  }
  val evaluations = remember(bottles.toList(), nowMs) {
    bottles.map { SuspensionDiscardTrackerEngine.evaluate(it, nowMs) }
  }
  var hasNotifPermission by remember(context) {
    mutableStateOf(BottleDiscardReminderScheduler.hasNotificationPermission(context))
  }
  val notifPermissionLauncher =
    rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
      hasNotifPermission = granted
      BottleDiscardReminderScheduler.syncSuspensions(context, bottles.toList())
    }
  val activeReminderCount = remember(bottles.toList(), nowMs) {
    BottleDiscardReminderScheduler.buildSuspensionPlan(bottles.toList(), nowMs).size
  }

  Surface(
    color = colors.background,
    shape = RoundedCornerShape(18.dp),
    border = BorderStroke(1.dp, colors.cyan.border),
    modifier = modifier.fillMaxWidth().testTag("suspension_discard_tracker_card"),
  ) {
    Column(
      modifier = Modifier.padding(14.dp),
      verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
      Row(
        modifier = Modifier
          .fillMaxWidth()
          .heightIn(min = 48.dp)
          .clip(RoundedCornerShape(12.dp))
          .clickable { showForm = !showForm }
          .testTag("suspension_tracker_toggle"),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically,
      ) {
        Row(
          modifier = Modifier.weight(1f),
          verticalAlignment = Alignment.CenterVertically,
          horizontalArrangement = Arrangement.spacedBy(10.dp),
        ) {
          Surface(
            color = colors.cyan.container,
            shape = RoundedCornerShape(10.dp),
            modifier = Modifier.size(36.dp),
          ) {
            Icon(
              imageVector = Icons.Rounded.EventAvailable,
              contentDescription = null,
              tint = colors.cyan.accent,
              modifier = Modifier.padding(7.dp),
            )
          }
          Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
            Text(
              text = "ثبت تاریخ آماده‌سازی و مهلت دورریزی سوسپانسیون",
              style = MaterialTheme.typography.titleSmall,
              fontWeight = FontWeight.ExtraBold,
              color = colors.ink,
            )
            Text(
              text = "محاسبه تاریخ شمسی دورریزی فقط بر اساس عدد درج‌شده روی بروشور بسته ایرانی شما",
              style = MaterialTheme.typography.labelSmall,
              color = colors.muted,
            )
          }
        }
        Icon(
          imageVector = if (showForm) Icons.Rounded.ExpandLess else Icons.Rounded.ExpandMore,
          contentDescription = if (showForm) "بستن فرم ثبت سوسپانسیون" else "باز کردن فرم ثبت سوسپانسیون",
          tint = colors.cyan.accentInk,
        )
      }

      if (evaluations.isNotEmpty()) {
        Surface(
          onClick = {
            if (!hasNotifPermission && Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
              notifPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
            }
          },
          color = if (hasNotifPermission) colors.olive.container.copy(alpha = 0.65f) else colors.gold.container,
          shape = RoundedCornerShape(12.dp),
          border = BorderStroke(1.dp, if (hasNotifPermission) colors.olive.border else colors.gold.border),
          modifier = Modifier.fillMaxWidth().minimumInteractiveComponentSize().testTag("suspension_reminder_status"),
        ) {
          Text(
            text = when {
              !hasNotifPermission -> "برای دریافت اعلان ۱ روز قبل و روز دورریزی سوسپانسیون، مجوز اعلان را فعال کنید."
              activeReminderCount > 0 -> "اعلان یادآور دورریزی فعال است (${SuspensionDiscardTrackerEngine.toPersianDigits(activeReminderCount.toString())} نوبت زمان‌بندی‌شده)."
              else -> "سوسپانسیون ثبت‌شده تاریخ آینده‌ای برای ارسال اعلان ندارد."
            },
            style = MaterialTheme.typography.labelSmall,
            fontWeight = FontWeight.Bold,
            color = if (hasNotifPermission) colors.olive.accentInk else colors.gold.accentInk,
            modifier = Modifier.padding(horizontal = 10.dp, vertical = 8.dp),
          )
        }
        Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
          evaluations.forEach { eval ->
            val accentColor = when (eval.status) {
              SuspensionBottleStatus.EXPIRED -> colors.coral.accent
              SuspensionBottleStatus.EXPIRING_TODAY, SuspensionBottleStatus.EXPIRING_SOON -> colors.gold.accent
              SuspensionBottleStatus.ACTIVE -> colors.sage.accent
            }
            val containerColor = when (eval.status) {
              SuspensionBottleStatus.EXPIRED -> colors.coral.container
              SuspensionBottleStatus.EXPIRING_TODAY, SuspensionBottleStatus.EXPIRING_SOON -> colors.gold.container
              SuspensionBottleStatus.ACTIVE -> colors.sage.container
            }
            val inkColor = when (eval.status) {
              SuspensionBottleStatus.EXPIRED -> colors.coral.accentInk
              SuspensionBottleStatus.EXPIRING_TODAY, SuspensionBottleStatus.EXPIRING_SOON -> colors.gold.accentInk
              SuspensionBottleStatus.ACTIVE -> colors.sage.accentInk
            }
            val borderColor = when (eval.status) {
              SuspensionBottleStatus.EXPIRED -> colors.coral.border
              SuspensionBottleStatus.EXPIRING_TODAY, SuspensionBottleStatus.EXPIRING_SOON -> colors.gold.border
              SuspensionBottleStatus.ACTIVE -> colors.sage.border
            }

            Surface(
              color = manoCardSurface(),
              shape = RoundedCornerShape(14.dp),
              border = BorderStroke(1.dp, borderColor),
              modifier = Modifier.fillMaxWidth().testTag("tracked_suspension_item_${eval.bottle.id}"),
            ) {
              Column(
                modifier = Modifier.padding(12.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
              ) {
                Row(
                  modifier = Modifier.fillMaxWidth(),
                  horizontalArrangement = Arrangement.SpaceBetween,
                  verticalAlignment = Alignment.CenterVertically,
                ) {
                  Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                    Text(
                      text = eval.bottle.drugNameFa,
                      style = MaterialTheme.typography.titleSmall,
                      fontWeight = FontWeight.ExtraBold,
                      color = colors.ink,
                    )
                    Text(
                      text = eval.storageBadgeFa,
                      style = MaterialTheme.typography.labelSmall,
                      color = colors.muted,
                    )
                  }
                  Surface(color = containerColor, shape = RoundedCornerShape(8.dp)) {
                    Text(
                      text = eval.statusBadgeFa,
                      style = MaterialTheme.typography.labelSmall,
                      fontWeight = FontWeight.ExtraBold,
                      color = inkColor,
                      modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp),
                    )
                  }
                }

                FlowRow(
                  horizontalArrangement = Arrangement.spacedBy(8.dp),
                  verticalArrangement = Arrangement.spacedBy(6.dp),
                ) {
                  Surface(color = colors.background, shape = RoundedCornerShape(8.dp)) {
                    Text(
                      text = "آماده‌سازی: ${eval.mixedJalaliFa}",
                      style = MaterialTheme.typography.labelSmall,
                      color = colors.ink,
                      modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp),
                    )
                  }
                  Surface(color = containerColor, shape = RoundedCornerShape(8.dp)) {
                    Text(
                      text = "دورریزی: ${eval.discardJalaliFa}",
                      style = MaterialTheme.typography.labelSmall,
                      fontWeight = FontWeight.ExtraBold,
                      color = inkColor,
                      modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp),
                    )
                  }
                }

                // Visual progress bar of elapsed shelf-life
                Box(
                  modifier = Modifier
                    .fillMaxWidth()
                    .height(8.dp)
                    .clip(RoundedCornerShape(999.dp))
                    .background(manoBorderColor()),
                ) {
                  Box(
                    modifier = Modifier
                      .fillMaxWidth(eval.progressFraction.coerceAtLeast(0.06f))
                      .height(8.dp)
                      .clip(RoundedCornerShape(999.dp))
                      .background(accentColor),
                  )
                }

                Row(
                  modifier = Modifier.fillMaxWidth(),
                  horizontalArrangement = Arrangement.SpaceBetween,
                  verticalAlignment = Alignment.CenterVertically,
                ) {
                  Row(
                    modifier = Modifier.weight(1f),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                  ) {
                    Icon(
                      imageVector = if (eval.status == SuspensionBottleStatus.EXPIRED) {
                        Icons.Rounded.WarningAmber
                      } else {
                        Icons.Rounded.Schedule
                      },
                      contentDescription = null,
                      tint = accentColor,
                      modifier = Modifier.size(16.dp),
                    )
                    Text(
                      text = eval.countdownLabelFa,
                      style = MaterialTheme.typography.labelMedium,
                      fontWeight = FontWeight.Bold,
                      color = inkColor,
                    )
                  }
                  ManoIconButton(
                    icon = Icons.Rounded.DeleteOutline,
                    contentDescription = "حذف یا ثبت دورریزی شیشه",
                    onClick = {
                      bottles.removeAll { it.id == eval.bottle.id }
                      SuspensionDiscardTrackerEngine.saveToPreferences(context, bottles.toList())
                      BottleDiscardReminderScheduler.syncSuspensions(context, bottles.toList())
                    },
                    testTag = "delete_tracked_suspension_${eval.bottle.id}",
                  )
                }

                Text(
                  text = eval.guidanceFa,
                  style = MaterialTheme.typography.bodySmall,
                  color = if (eval.status == SuspensionBottleStatus.EXPIRED) colors.coral.accentInk else colors.muted,
                )
              }
            }
          }
        }
      }

      if (showForm) {
        Surface(
          color = manoCardSurface(),
          shape = RoundedCornerShape(14.dp),
          border = BorderStroke(1.dp, manoBorderColor()),
          modifier = Modifier.fillMaxWidth(),
        ) {
          Column(
            modifier = Modifier.padding(12.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
          ) {
            Text(
              text = "۱) انتخاب یا نوشتن نام سوسپانسیون",
              style = MaterialTheme.typography.labelMedium,
              fontWeight = FontWeight.Bold,
              color = colors.ink,
            )
            FlowRow(
              horizontalArrangement = Arrangement.spacedBy(6.dp),
              verticalArrangement = Arrangement.spacedBy(6.dp),
            ) {
              SuspensionDiscardTrackerEngine.COMMON_PRESETS_FA.forEach { preset ->
                val active = customDrugName.isBlank() && selectedDrug == preset
                TrackerSelectChip(
                  label = preset,
                  selected = active,
                  onClick = {
                    selectedDrug = preset
                    customDrugName = ""
                    leafletConfirmed = false
                  },
                  testTag = "suspension_preset_${preset.hashCode()}",
                )
              }
            }
            ManoInput(
              value = customDrugName,
              onValueChange = { customDrugName = it; leafletConfirmed = false },
              label = "نام دلخواه دارو (اختیاری)",
              placeholder = "مثلاً: کوآموکسی‌کلاو ۳۱۲ فارابی",
              testTag = "suspension_custom_name_input",
            )

            Text(
              text = "۲) چه روزی آب به پودر اضافه شد؟",
              style = MaterialTheme.typography.labelMedium,
              fontWeight = FontWeight.Bold,
              color = colors.ink,
            )
            FlowRow(
              horizontalArrangement = Arrangement.spacedBy(6.dp),
              verticalArrangement = Arrangement.spacedBy(6.dp),
            ) {
              SuspensionDiscardTrackerEngine.MIXED_DAY_OFFSETS.forEach { (offset, label) ->
                TrackerSelectChip(
                  label = label,
                  selected = daysAgo == offset,
                  onClick = { daysAgo = offset; leafletConfirmed = false },
                  testTag = "suspension_days_ago_$offset",
                )
              }
            }

            Text(
              text = "۳) مهلت مصرف درج‌شده روی بروشور بسته ایرانی شما چند روز است؟",
              style = MaterialTheme.typography.labelMedium,
              fontWeight = FontWeight.Bold,
              color = colors.ink,
            )
            FlowRow(
              horizontalArrangement = Arrangement.spacedBy(6.dp),
              verticalArrangement = Arrangement.spacedBy(6.dp),
            ) {
              SuspensionDiscardTrackerEngine.ALLOWED_SHELF_LIFE_DAYS.forEach { days ->
                TrackerSelectChip(
                  label = "${SuspensionDiscardTrackerEngine.toPersianDigits(days.toString())} روز",
                  selected = shelfLifeDays == days,
                  onClick = { shelfLifeDays = days; leafletConfirmed = false },
                  testTag = "suspension_shelf_days_$days",
                )
              }
            }

            Text(
              text = "۴) شرایط نگهداری درج‌شده روی جعبه",
              style = MaterialTheme.typography.labelMedium,
              fontWeight = FontWeight.Bold,
              color = colors.ink,
            )
            FlowRow(
              horizontalArrangement = Arrangement.spacedBy(6.dp),
              verticalArrangement = Arrangement.spacedBy(6.dp),
            ) {
              TrackerSelectChip(
                label = "یخچال (طبق بروشور)",
                selected = storageIsFridge == true,
                onClick = { storageIsFridge = true; leafletConfirmed = false },
                testTag = "suspension_storage_fridge",
              )
              TrackerSelectChip(
                label = "دمای اتاق (طبق بروشور)",
                selected = storageIsFridge == false,
                onClick = { storageIsFridge = false; leafletConfirmed = false },
                testTag = "suspension_storage_room",
              )
            }

            Text(
              text = "۵) چک‌لیست ایمن آماده‌سازی (پیشنهادی)",
              style = MaterialTheme.typography.labelMedium,
              fontWeight = FontWeight.Bold,
              color = colors.ink,
            )
            val checks = listOf(
              Triple(check1, { check1 = !check1 }, SuspensionDiscardTrackerEngine.RECONSTITUTION_CHECKLIST_FA[0]),
              Triple(check2, { check2 = !check2 }, SuspensionDiscardTrackerEngine.RECONSTITUTION_CHECKLIST_FA[1]),
              Triple(check3, { check3 = !check3 }, SuspensionDiscardTrackerEngine.RECONSTITUTION_CHECKLIST_FA[2]),
            )
            checks.forEachIndexed { idx, (checked, toggle, label) ->
              TrackerCheckRow(
                label = label,
                checked = checked,
                onToggle = toggle,
                testTag = "suspension_checklist_step_$idx",
              )
            }

            Surface(
              color = colors.gold.container,
              shape = RoundedCornerShape(12.dp),
              border = BorderStroke(1.dp, colors.gold.border),
              modifier = Modifier.fillMaxWidth(),
            ) {
              TrackerCheckRow(
                label = "تأیید می‌کنم نام دقیق، تاریخ آماده‌سازی، مدت و شرایط نگهداری را برای همین بسته با دستور داروساز یا بروشور تطبیق داده‌ام.",
                checked = leafletConfirmed,
                onToggle = { leafletConfirmed = !leafletConfirmed },
                testTag = "suspension_leaflet_confirm_checkbox",
                modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp),
              )
            }

            Button(
              onClick = {
                if (!canSave) return@Button
                val created = SuspensionDiscardTrackerEngine.createBottle(
                  drugNameFa = effectiveDrugName,
                  mixedAtEpochMs = SuspensionDiscardTrackerEngine.epochFromDaysAgo(daysAgo),
                  shelfLifeDays = shelfLifeDays,
                  storageMode = if (storageIsFridge == true) SuspensionStorageMode.FRIDGE else SuspensionStorageMode.ROOM,
                  leafletConfirmed = leafletConfirmed,
                  checklistCompleted = checklistAllDone,
                )
                if (created != null) {
                  bottles.add(0, created)
                  SuspensionDiscardTrackerEngine.saveToPreferences(context, bottles.toList())
                  BottleDiscardReminderScheduler.syncSuspensions(context, bottles.toList())
                  if (!hasNotifPermission && Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                    notifPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
                  }
                  customDrugName = ""
                  selectedDrug = ""
                  daysAgo = -1
                  shelfLifeDays = 0
                  storageIsFridge = null
                  leafletConfirmed = false
                  check1 = false
                  check2 = false
                  check3 = false
                  showForm = false
                }
              },
              enabled = canSave,
              shape = RoundedCornerShape(14.dp),
              colors = ButtonDefaults.buttonColors(
                containerColor = colors.cyan.accent,
                contentColor = MaterialTheme.colorScheme.onPrimary,
              ),
              modifier = Modifier
                .fillMaxWidth()
                .heightIn(min = 48.dp)
                .testTag("save_tracked_suspension_button"),
            ) {
              Icon(
                imageVector = Icons.Rounded.Add,
                contentDescription = null,
                modifier = Modifier.size(18.dp),
              )
              Text(
                text = "ثبت شیشه و محاسبه تاریخ دورریزی",
                style = MaterialTheme.typography.labelLarge,
                fontWeight = FontWeight.ExtraBold,
                modifier = Modifier.padding(start = 6.dp),
              )
            }
          }
        }
      }
    }
  }
}

@Composable
private fun TrackerSelectChip(
  label: String,
  selected: Boolean,
  onClick: () -> Unit,
  testTag: String,
) {
  val colors = ManoTheme.colors
  Surface(
    color = if (selected) colors.cyan.container else colors.background,
    shape = RoundedCornerShape(10.dp),
    border = BorderStroke(1.dp, if (selected) colors.cyan.accent else manoBorderColor()),
    modifier = Modifier
      .heightIn(min = 48.dp)
      .clip(RoundedCornerShape(10.dp))
      .clickable(onClick = onClick)
      .testTag(testTag),
  ) {
    Box(
      contentAlignment = Alignment.Center,
      modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp),
    ) {
      Text(
        text = label,
        style = MaterialTheme.typography.labelMedium,
        fontWeight = if (selected) FontWeight.ExtraBold else FontWeight.Medium,
        color = if (selected) colors.cyan.accentInk else colors.ink,
      )
    }
  }
}

@Composable
private fun TrackerCheckRow(
  label: String,
  checked: Boolean,
  onToggle: () -> Unit,
  testTag: String,
  modifier: Modifier = Modifier,
) {
  val colors = ManoTheme.colors
  Row(
    modifier = modifier
      .fillMaxWidth()
      .heightIn(min = 48.dp)
      .clip(RoundedCornerShape(10.dp))
      .clickable(onClick = onToggle)
      .padding(vertical = 6.dp, horizontal = 4.dp)
      .testTag(testTag),
    horizontalArrangement = Arrangement.spacedBy(8.dp),
    verticalAlignment = Alignment.CenterVertically,
  ) {
    Icon(
      imageVector = if (checked) Icons.Rounded.CheckCircle else Icons.Rounded.RadioButtonUnchecked,
      contentDescription = if (checked) "انتخاب‌شده" else "انتخاب‌نشده",
      tint = if (checked) colors.sage.accent else colors.muted,
      modifier = Modifier.size(20.dp),
    )
    Text(
      text = label,
      style = MaterialTheme.typography.bodySmall,
      color = colors.ink,
      modifier = Modifier.weight(1f),
    )
  }
}
