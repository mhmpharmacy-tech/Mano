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
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.Air
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.EventAvailable
import androidx.compose.material.icons.rounded.Hearing
import androidx.compose.material.icons.rounded.Medication
import androidx.compose.material.icons.rounded.Pause
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.RadioButtonUnchecked
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material.icons.rounded.Science
import androidx.compose.material.icons.rounded.Timer
import androidx.compose.material.icons.rounded.Visibility
import androidx.compose.material.icons.rounded.WarningAmber
import androidx.compose.material.icons.rounded.WaterDrop
import androidx.compose.material.icons.rounded.WbSunny
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.domain.util.AcademyTrackerMode
import com.example.domain.util.MedicationAcademyAccent
import com.example.domain.util.MedicationAcademyGroup
import com.example.domain.util.MedicationAcademyGuide
import com.example.domain.util.MedicationTimerPreset
import com.example.domain.util.MedicationUseAcademyCatalog
import com.example.domain.util.OpenedBottleCategory
import com.example.domain.util.OpenedBottleRecord
import com.example.domain.util.OpenedBottleStatus
import com.example.domain.util.PersianNormalizer
import com.example.ui.theme.ManoTheme
import com.example.ui.theme.manoBorderColor
import com.example.ui.theme.manoCardSurface
import android.Manifest
import android.os.Build
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import com.example.notifications.BottleDiscardReminderScheduler
import java.util.Calendar
import kotlinx.coroutines.delay
import org.json.JSONArray
import org.json.JSONObject

internal object AcademyPrefsStore {
  private const val PREFS_NAME = "mano_medication_academy_prefs"
  private const val KEY_OPENED = "opened_bottles_v1"
  private const val KEY_CHECKLIST = "academy_checklist_v1"

  fun loadChecklistKeys(context: Context): Set<String> {
    val raw = runCatching {
      context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE).getString(KEY_CHECKLIST, null)
    }.getOrNull()
    return MedicationUseAcademyCatalog.deserializeCheckedKeys(raw)
  }

  fun saveChecklistKeys(context: Context, keys: Set<String>) {
    val encoded = MedicationUseAcademyCatalog.serializeCheckedKeys(keys)
    context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
      .edit()
      .putString(KEY_CHECKLIST, encoded)
      .apply()
  }

  fun loadOpened(context: Context): List<OpenedBottleRecord> {
    return runCatching {
      val raw = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE).getString(KEY_OPENED, null)
        ?: return emptyList()
      val arr = JSONArray(raw)
      buildList {
        for (i in 0 until arr.length()) {
          val obj = arr.optJSONObject(i) ?: continue
          val cat = OpenedBottleCategory.entries.firstOrNull { it.wireValue == obj.optString("category") }
            ?: continue
          val confirmed = obj.optBoolean("leafletConfirmed", false)
          if (!confirmed) continue
          val name = obj.optString("nameFa").trim()
          val openedAt = obj.optLong("openedAtEpochMs", 0L)
          val days = obj.optInt("shelfLifeDays", 0)
          if (name.isEmpty() || openedAt <= 0L || days !in 1..90) continue
          add(
            OpenedBottleRecord(
              id = obj.optString("id").ifBlank { "open_$i" },
              category = cat,
              nameFa = name,
              openedAtEpochMs = openedAt,
              shelfLifeDays = days,
              leafletConfirmed = true,
            ),
          )
        }
      }
    }.getOrDefault(emptyList())
  }

  fun saveOpened(context: Context, list: List<OpenedBottleRecord>) {
    val arr = JSONArray()
    list.forEach { rec ->
      arr.put(
        JSONObject().apply {
          put("id", rec.id)
          put("category", rec.category.wireValue)
          put("nameFa", rec.nameFa)
          put("openedAtEpochMs", rec.openedAtEpochMs)
          put("shelfLifeDays", rec.shelfLifeDays)
          put("leafletConfirmed", rec.leafletConfirmed)
        },
      )
    }
    context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
      .edit()
      .putString(KEY_OPENED, arr.toString())
      .apply()
  }
}

private fun guideIcon(id: String): ImageVector = when (id) {
  "inhaler_spacer" -> Icons.Rounded.Air
  "nasal_spray" -> Icons.Rounded.WaterDrop
  "antibiotic_suspension" -> Icons.Rounded.Science
  "eye_drops" -> Icons.Rounded.Visibility
  "ear_drops" -> Icons.Rounded.Hearing
  "multivitamin_drops" -> Icons.Rounded.Medication
  "vitamin_ad_d3" -> Icons.Rounded.WbSunny
  else -> Icons.Rounded.WaterDrop
}

@Composable
private fun accentPair(accent: MedicationAcademyAccent) = when (accent) {
  MedicationAcademyAccent.INFO -> ManoTheme.colors.sky
  MedicationAcademyAccent.GOLD -> ManoTheme.colors.gold
  MedicationAcademyAccent.DANGER -> ManoTheme.colors.coral
  MedicationAcademyAccent.LAVENDER -> ManoTheme.colors.lavender
  MedicationAcademyAccent.TEAL -> ManoTheme.colors.sage
}

private fun formatEpochJalaliFa(epochMs: Long): String {
  val cal = Calendar.getInstance().apply { timeInMillis = epochMs }
  val j = SuspensionDiscardTrackerEngine.gregorianToJalali(
    cal.get(Calendar.YEAR),
    cal.get(Calendar.MONTH) + 1,
    cal.get(Calendar.DAY_OF_MONTH),
  )
  return SuspensionDiscardTrackerEngine.formatJalaliLongFa(j)
}

@Composable
private fun AcademyTimerCard(timer: MedicationTimerPreset) {
  val colors = ManoTheme.colors
  var remaining by rememberSaveable(timer.id) { mutableIntStateOf(timer.seconds) }
  var running by rememberSaveable(timer.id) { mutableStateOf(false) }

  LaunchedEffect(running, timer.id) {
    while (running && remaining > 0) {
      delay(1000L)
      remaining = (remaining - 1).coerceAtLeast(0)
      if (remaining == 0) running = false
    }
  }

  val done = remaining == 0
  val progress = ((timer.seconds - remaining).toFloat() / timer.seconds.coerceAtLeast(1)).coerceIn(0f, 1f)

  Surface(
    color = if (done) colors.olive.container.copy(alpha = 0.55f) else colors.packshotStage,
    shape = RoundedCornerShape(16.dp),
    border = BorderStroke(1.dp, if (done) colors.olive.border else manoBorderColor()),
    modifier = Modifier.fillMaxWidth().testTag("academy_timer_${timer.id}"),
  ) {
    Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
      Row(
        modifier = Modifier.fillMaxWidth(),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.SpaceBetween,
      ) {
        Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
          Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            Icon(Icons.Rounded.Timer, contentDescription = null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(16.dp))
            Text(timer.labelFa, style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold, color = colors.ink)
          }
          Text(timer.descriptionFa, style = MaterialTheme.typography.labelSmall, color = colors.muted)
        }
        Spacer(Modifier.width(8.dp))
        Surface(
          color = if (done) colors.olive.container else colors.sage.container,
          shape = RoundedCornerShape(12.dp),
          border = BorderStroke(1.dp, if (done) colors.olive.border else colors.sage.border),
        ) {
          Text(
            text = MedicationUseAcademyCatalog.formatCountdownMmSsFa(remaining),
            style = MaterialTheme.typography.titleMedium.copy(fontFeatureSettings = "tnum"),
            fontWeight = FontWeight.ExtraBold,
            color = if (done) colors.olive.accentInk else colors.sage.accentInk,
            modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp),
          )
        }
      }

      LinearProgressIndicator(
        progress = { progress },
        modifier = Modifier.fillMaxWidth().height(6.dp).clip(RoundedCornerShape(6.dp)),
        color = if (done) colors.olive.accent else MaterialTheme.colorScheme.primary,
        trackColor = manoBorderColor().copy(alpha = 0.5f),
      )

      Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        Button(
          onClick = {
            if (done) {
              remaining = timer.seconds
              running = true
            } else {
              running = !running
            }
          },
          shape = RoundedCornerShape(12.dp),
          modifier = Modifier.weight(1f).heightIn(min = 48.dp).testTag("academy_timer_toggle_${timer.id}"),
        ) {
          Icon(
            imageVector = if (running) Icons.Rounded.Pause else Icons.Rounded.PlayArrow,
            contentDescription = null,
            modifier = Modifier.size(18.dp),
          )
          Spacer(Modifier.width(6.dp))
          Text(
            text = when {
              running -> "توقف"
              done -> "شروع دوباره"
              else -> "شروع شمارش معکوس"
            },
            fontWeight = FontWeight.Bold,
          )
        }
        Surface(
          onClick = {
            running = false
            remaining = timer.seconds
          },
          color = manoCardSurface(),
          shape = RoundedCornerShape(12.dp),
          border = BorderStroke(1.dp, manoBorderColor()),
          modifier = Modifier.size(48.dp).minimumInteractiveComponentSize().testTag("academy_timer_reset_${timer.id}"),
        ) {
          Box(contentAlignment = Alignment.Center) {
            Icon(Icons.Rounded.Refresh, contentDescription = "بازنشانی زمان‌سنج ${timer.labelFa}", tint = colors.ink)
          }
        }
      }
      if (done) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
          Icon(Icons.Rounded.CheckCircle, contentDescription = null, tint = colors.olive.accent, modifier = Modifier.size(16.dp))
          Text("زمان پیشنهادی به پایان رسید.", style = MaterialTheme.typography.labelSmall, fontWeight = FontWeight.Bold, color = colors.olive.accentInk)
        }
      }
    }
  }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun OpenedBottleTrackerCard(category: OpenedBottleCategory) {
  val context = LocalContext.current
  val colors = ManoTheme.colors
  val records = remember(context) {
    mutableStateListOf<OpenedBottleRecord>().apply { addAll(AcademyPrefsStore.loadOpened(context)) }
  }
  var selectedPreset by remember(category) { mutableStateOf("") }
  var customName by remember(category) { mutableStateOf("") }
  var daysAgo by remember(category) { mutableIntStateOf(0) }
  var shelfDays by remember(category) { mutableIntStateOf(0) }
  var leafletConfirmed by remember(category) { mutableStateOf(false) }

  val presets = MedicationUseAcademyCatalog.OPENED_BOTTLE_PRESETS[category].orEmpty()
  val visible = records.filter { it.category == category }
    .map { MedicationUseAcademyCatalog.evaluateOpenedBottle(it) }
  val effectiveName = customName.trim().ifEmpty { selectedPreset }
  val canSave = effectiveName.isNotEmpty() && shelfDays > 0 && leafletConfirmed
  var hasNotifPermission by remember(context) {
    mutableStateOf(BottleDiscardReminderScheduler.hasNotificationPermission(context))
  }
  val notifPermissionLauncher =
    rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
      hasNotifPermission = granted
      BottleDiscardReminderScheduler.syncAcademyBottles(context, records.toList())
    }
  val activeReminderCount = remember(records.toList()) {
    BottleDiscardReminderScheduler.buildAcademyPlan(records.filter { it.category == category }).size
  }

  Surface(
    color = colors.sky.container.copy(alpha = 0.42f),
    shape = RoundedCornerShape(16.dp),
    border = BorderStroke(1.dp, colors.sky.border),
    modifier = Modifier.fillMaxWidth().testTag("opened_bottle_tracker_${category.wireValue}"),
  ) {
    Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
      Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        Icon(Icons.Rounded.EventAvailable, contentDescription = null, tint = colors.sky.accentInk)
        Column(modifier = Modifier.weight(1f)) {
          Text("ثبت تاریخ باز شدن درپوش و مهلت دورریزی", style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.ExtraBold, color = colors.ink)
          Text("تاریخ شمسی دورریزی فقط بر اساس عدد درج‌شده در بروشور همین بسته محاسبه می‌شود.", style = MaterialTheme.typography.labelSmall, color = colors.muted)
        }
      }

      if (visible.isNotEmpty()) {
        Surface(
          onClick = {
            if (!hasNotifPermission && Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
              notifPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
            }
          },
          color = if (hasNotifPermission) colors.olive.container.copy(alpha = 0.65f) else colors.gold.container,
          shape = RoundedCornerShape(12.dp),
          border = BorderStroke(1.dp, if (hasNotifPermission) colors.olive.border else colors.gold.border),
          modifier = Modifier.fillMaxWidth().minimumInteractiveComponentSize().testTag("opened_bottle_reminder_status_${category.wireValue}"),
        ) {
          Text(
            text = when {
              !hasNotifPermission -> "برای اعلان ۱ روز قبل و روز دورریزی، روی این پیام بزنید و مجوز اعلان را فعال کنید."
              activeReminderCount > 0 -> "اعلان یادآور دورریزی زمان‌بندی شد (${PersianNormalizer.toPersianDigits(activeReminderCount.toString())} نوبت: ۱ روز قبل و روز دورریزی)."
              else -> "بطری ثبت‌شده تاریخ دورریزی آینده برای اعلان ندارد."
            },
            style = MaterialTheme.typography.labelSmall,
            fontWeight = FontWeight.Bold,
            color = if (hasNotifPermission) colors.olive.accentInk else colors.gold.accentInk,
            modifier = Modifier.padding(horizontal = 10.dp, vertical = 8.dp),
          )
        }
      }

      visible.forEach { ev ->
        val expired = ev.status == OpenedBottleStatus.EXPIRED
        val soon = ev.status == OpenedBottleStatus.EXPIRING_SOON
        val discardMs = ev.record.openedAtEpochMs + ev.record.shelfLifeDays * 86_400_000L
        Surface(
          color = colors.packshotStage,
          shape = RoundedCornerShape(14.dp),
          border = BorderStroke(1.dp, when {
            expired -> colors.coral.border
            soon -> colors.gold.border
            else -> colors.olive.border
          }),
          modifier = Modifier.fillMaxWidth(),
        ) {
          Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
              Column(modifier = Modifier.weight(1f)) {
                Text(ev.record.nameFa, style = MaterialTheme.typography.bodyMedium, fontWeight = FontWeight.Bold, color = colors.ink)
                Text(
                  "باز شدن: ${formatEpochJalaliFa(ev.record.openedAtEpochMs)} · دورریزی: ${formatEpochJalaliFa(discardMs)}",
                  style = MaterialTheme.typography.labelSmall,
                  color = colors.muted,
                )
              }
              IconButton(
                onClick = {
                  records.removeAll { it.id == ev.record.id }
                  AcademyPrefsStore.saveOpened(context, records.toList())
                  BottleDiscardReminderScheduler.syncAcademyBottles(context, records.toList())
                },
                modifier = Modifier.minimumInteractiveComponentSize(),
              ) {
                Icon(Icons.Rounded.DeleteOutline, contentDescription = "حذف ${ev.record.nameFa}", tint = colors.muted)
              }
            }
            LinearProgressIndicator(
              progress = { ev.progressFraction.coerceAtLeast(0.06f) },
              modifier = Modifier.fillMaxWidth().height(6.dp).clip(RoundedCornerShape(6.dp)),
              color = when {
                expired -> colors.coral.accent
                soon -> colors.gold.accent
                else -> colors.olive.accent
              },
              trackColor = manoBorderColor().copy(alpha = 0.5f),
            )
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
              Icon(
                imageVector = if (expired) Icons.Rounded.WarningAmber else Icons.Rounded.EventAvailable,
                contentDescription = null,
                tint = when {
                  expired -> colors.coral.accentInk
                  soon -> colors.gold.accentInk
                  else -> colors.olive.accentInk
                },
                modifier = Modifier.size(16.dp),
              )
              Text(
                ev.statusLabelFa,
                style = MaterialTheme.typography.labelSmall,
                fontWeight = FontWeight.Bold,
                color = when {
                  expired -> colors.coral.accentInk
                  soon -> colors.gold.accentInk
                  else -> colors.olive.accentInk
                },
              )
            }
          }
        }
      }

      FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
        presets.forEach { preset ->
          FilterChip(
            selected = customName.isBlank() && selectedPreset == preset,
            onClick = {
              selectedPreset = preset
              customName = ""
              leafletConfirmed = false
            },
            label = { Text(preset, style = MaterialTheme.typography.labelSmall) },
            modifier = Modifier.minimumInteractiveComponentSize(),
          )
        }
      }

      OutlinedTextField(
        value = customName,
        onValueChange = {
          customName = it
          leafletConfirmed = false
        },
        label = { Text("نام دقیق دارو (اختیاری)") },
        singleLine = true,
        modifier = Modifier.fillMaxWidth(),
      )

      Text("چه زمانی درپوش باز شد؟", style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.Bold)
      FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
        MedicationUseAcademyCatalog.OPENED_BOTTLE_DAY_OFFSETS.forEach { (offset, label) ->
          FilterChip(
            selected = daysAgo == offset,
            onClick = {
              daysAgo = offset
              leafletConfirmed = false
            },
            label = { Text(label, style = MaterialTheme.typography.labelSmall) },
            modifier = Modifier.minimumInteractiveComponentSize(),
          )
        }
      }

      Text("مهلت پس از باز شدن (مطابق بروشور):", style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.Bold)
      FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
        MedicationUseAcademyCatalog.OPENED_BOTTLE_SHELF_LIFE_DAYS.forEach { days ->
          FilterChip(
            selected = shelfDays == days,
            onClick = {
              shelfDays = days
              leafletConfirmed = false
            },
            label = { Text("${PersianNormalizer.toPersianDigits(days.toString())} روز", style = MaterialTheme.typography.labelSmall) },
            modifier = Modifier.minimumInteractiveComponentSize(),
          )
        }
      }

      Surface(
        onClick = { leafletConfirmed = !leafletConfirmed },
        color = colors.gold.container,
        shape = RoundedCornerShape(12.dp),
        border = BorderStroke(1.dp, colors.gold.border),
        modifier = Modifier.fillMaxWidth().minimumInteractiveComponentSize().testTag("opened_bottle_confirm_${category.wireValue}"),
      ) {
        Row(
          modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp),
          verticalAlignment = Alignment.CenterVertically,
          horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
          Icon(
            imageVector = if (leafletConfirmed) Icons.Rounded.CheckCircle else Icons.Rounded.RadioButtonUnchecked,
            contentDescription = null,
            tint = if (leafletConfirmed) colors.olive.accent else colors.gold.accentInk,
          )
          Text(
            "تأیید می‌کنم مهلت پس از باز شدن را از بروشور یا برچسب همین بسته تطبیق داده‌ام.",
            style = MaterialTheme.typography.labelSmall,
            fontWeight = FontWeight.Bold,
            color = colors.gold.accentInk,
          )
        }
      }

      Button(
        onClick = {
          val created = MedicationUseAcademyCatalog.createOpenedBottleRecord(
            category = category,
            nameFa = effectiveName,
            daysAgo = daysAgo,
            shelfLifeDays = shelfDays,
            leafletConfirmed = leafletConfirmed,
          ) ?: return@Button
          records.add(0, created)
          AcademyPrefsStore.saveOpened(context, records.toList())
          BottleDiscardReminderScheduler.syncAcademyBottles(context, records.toList())
          if (!hasNotifPermission && Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            notifPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
          }
          customName = ""
          selectedPreset = ""
          daysAgo = 0
          shelfDays = 0
          leafletConfirmed = false
        },
        enabled = canSave,
        colors = ButtonDefaults.buttonColors(containerColor = colors.sky.accent),
        shape = RoundedCornerShape(14.dp),
        modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp).testTag("opened_bottle_save_${category.wireValue}"),
      ) {
        Icon(Icons.Rounded.Add, contentDescription = null)
        Spacer(Modifier.width(6.dp))
        Text("ثبت و محاسبه تاریخ دورریزی", fontWeight = FontWeight.Bold)
      }
    }
  }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun MedicationUseAcademySection(
  modifier: Modifier = Modifier,
  initialGuideId: String? = null,
) {
  val context = LocalContext.current
  val colors = ManoTheme.colors
  var selectedGroup by rememberSaveable { mutableStateOf(MedicationAcademyGroup.ALL.id) }
  var selectedGuideId by rememberSaveable {
    mutableStateOf(
      MedicationUseAcademyCatalog.GUIDES.firstOrNull { it.id == initialGuideId }?.id
        ?: MedicationUseAcademyCatalog.GUIDES.first().id,
    )
  }
  LaunchedEffect(initialGuideId) {
    if (!initialGuideId.isNullOrBlank()) {
      val match = MedicationUseAcademyCatalog.GUIDES.firstOrNull { it.id == initialGuideId }
      if (match != null) {
        selectedGroup = MedicationAcademyGroup.ALL.id
        selectedGuideId = match.id
      }
    }
  }
  val checkedMap = remember(context) {
    mutableStateMapOf<String, Boolean>().apply {
      AcademyPrefsStore.loadChecklistKeys(context).forEach { key -> put(key, true) }
    }
  }
  fun persistCheckedMap() {
    val activeKeys = checkedMap.entries.filter { it.value }.map { it.key }.toSet()
    AcademyPrefsStore.saveChecklistKeys(context, activeKeys)
  }

  val activeGroup = MedicationAcademyGroup.entries.firstOrNull { it.id == selectedGroup } ?: MedicationAcademyGroup.ALL
  val visibleGuides = remember(activeGroup) { MedicationUseAcademyCatalog.guidesForGroup(activeGroup) }
  val activeGuide: MedicationAcademyGuide = visibleGuides.firstOrNull { it.id == selectedGuideId }
    ?: visibleGuides.firstOrNull()
    ?: MedicationUseAcademyCatalog.GUIDES.first()

  val doneCount = activeGuide.checklistStepsFa.indices.count { checkedMap["${activeGuide.id}_$it"] == true }
  val totalCount = activeGuide.checklistStepsFa.size
  val progressPct = (doneCount.toFloat() / totalCount.coerceAtLeast(1)).coerceIn(0f, 1f)
  val family = accentPair(activeGuide.accent)

  SectionCard(modifier = modifier.testTag("medication_use_academy")) {
    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
      Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
        Text(
          "آکادمی تعاملی آموزش مصرف دارو",
          style = MaterialTheme.typography.titleMedium,
          fontWeight = FontWeight.ExtraBold,
          color = colors.ink,
        )
        Text(
          "اسپری تنفسی و بینی، سوسپانسیون، قطره چشمی و گوشی، مولتی‌ویتامین و سرنگ مدرج با چک‌لیست، زمان‌سنج و محاسبه تاریخ دورریزی. صرفاً آموزشی است و دوز دارو را تعیین نمی‌کند.",
          style = MaterialTheme.typography.bodySmall,
          color = colors.muted,
        )
      }

      FlowRow(
        horizontalArrangement = Arrangement.spacedBy(6.dp),
        verticalArrangement = Arrangement.spacedBy(4.dp),
        modifier = Modifier.fillMaxWidth().testTag("academy_group_filters"),
      ) {
        MedicationAcademyGroup.entries.forEach { group ->
          FilterChip(
            selected = activeGroup == group,
            onClick = { selectedGroup = group.id },
            label = { Text(group.labelFa, style = MaterialTheme.typography.labelSmall, fontWeight = FontWeight.Bold) },
            modifier = Modifier.minimumInteractiveComponentSize().testTag("academy_group_chip_${group.id}"),
          )
        }
      }

      visibleGuides.chunked(2).forEach { rowGuides ->
        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
          rowGuides.forEach { guide ->
            val isSelected = guide.id == activeGuide.id
            val gFamily = accentPair(guide.accent)
            Surface(
              onClick = { selectedGuideId = guide.id },
              color = if (isSelected) gFamily.container.copy(alpha = 0.65f) else colors.packshotStage,
              shape = RoundedCornerShape(14.dp),
              border = BorderStroke(if (isSelected) 1.5.dp else 1.dp, if (isSelected) gFamily.accent else manoBorderColor()),
              modifier = Modifier.weight(1f).heightIn(min = 64.dp).minimumInteractiveComponentSize().testTag("academy_guide_tab_${guide.id}"),
            ) {
              Row(
                modifier = Modifier.padding(10.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp),
              ) {
                Surface(
                  color = colors.packshotStage,
                  shape = RoundedCornerShape(10.dp),
                  border = BorderStroke(1.dp, gFamily.border),
                  modifier = Modifier.size(36.dp),
                ) {
                  Box(contentAlignment = Alignment.Center) {
                    Icon(guideIcon(guide.id), contentDescription = null, tint = gFamily.accentInk, modifier = Modifier.size(18.dp))
                  }
                }
                Column(modifier = Modifier.weight(1f)) {
                  Text(
                    guide.shortTitleFa,
                    style = MaterialTheme.typography.labelMedium,
                    fontWeight = FontWeight.Bold,
                    color = colors.ink,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                  )
                  Text(guide.badgeFa, style = MaterialTheme.typography.labelSmall, color = colors.muted, maxLines = 1)
                }
              }
            }
          }
          if (rowGuides.size == 1) Spacer(Modifier.weight(1f))
        }
      }

      // Active Guide Detail Surface
      Surface(
        color = manoCardSurface(),
        shape = RoundedCornerShape(18.dp),
        border = BorderStroke(1.dp, manoBorderColor()),
        modifier = Modifier.fillMaxWidth().testTag("academy_panel_${activeGuide.id}"),
      ) {
        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
          Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            Surface(
              color = colors.packshotStage,
              shape = RoundedCornerShape(12.dp),
              border = BorderStroke(1.dp, family.border),
              modifier = Modifier.size(44.dp),
            ) {
              Box(contentAlignment = Alignment.Center) {
                Icon(guideIcon(activeGuide.id), contentDescription = null, tint = family.accentInk)
              }
            }
            Column(modifier = Modifier.weight(1f)) {
              Text(activeGuide.titleFa, style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.ExtraBold, color = colors.ink)
              Text(activeGuide.routeHintFa, style = MaterialTheme.typography.labelSmall, color = family.accentInk)
            }
          }

          Surface(
            color = colors.gold.container,
            shape = RoundedCornerShape(12.dp),
            border = BorderStroke(1.dp, colors.gold.border),
            modifier = Modifier.fillMaxWidth(),
          ) {
            Text(
              "تطبیق با بروشور و داروساز: ${activeGuide.leafletNoteFa}",
              style = MaterialTheme.typography.labelSmall,
              color = colors.gold.accentInk,
              modifier = Modifier.padding(10.dp),
            )
          }

          // Interactive Checklist
          Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
              Text(
                "چک‌لیست تعاملی اجرا (${PersianNormalizer.toPersianDigits(doneCount.toString())} از ${PersianNormalizer.toPersianDigits(totalCount.toString())})",
                style = MaterialTheme.typography.labelLarge,
                fontWeight = FontWeight.ExtraBold,
                color = MaterialTheme.colorScheme.primary,
              )
              IconButton(
                onClick = {
                  activeGuide.checklistStepsFa.indices.forEach { checkedMap["${activeGuide.id}_$it"] = false }
                  persistCheckedMap()
                },
                modifier = Modifier.minimumInteractiveComponentSize().testTag("academy_checklist_reset_${activeGuide.id}"),
              ) {
                Icon(Icons.Rounded.Refresh, contentDescription = "بازنشانی چک‌لیست", tint = colors.muted)
              }
            }
            LinearProgressIndicator(
              progress = { progressPct },
              modifier = Modifier.fillMaxWidth().height(6.dp).clip(RoundedCornerShape(6.dp)),
              color = colors.olive.accent,
              trackColor = manoBorderColor().copy(alpha = 0.5f),
            )
            activeGuide.checklistStepsFa.forEachIndexed { idx, step ->
              val key = "${activeGuide.id}_$idx"
              val checked = checkedMap[key] == true
              Surface(
                onClick = {
                  checkedMap[key] = !checked
                  persistCheckedMap()
                },
                color = if (checked) colors.olive.container.copy(alpha = 0.55f) else colors.packshotStage,
                shape = RoundedCornerShape(12.dp),
                border = BorderStroke(1.dp, if (checked) colors.olive.border else manoBorderColor()),
                modifier = Modifier.fillMaxWidth().minimumInteractiveComponentSize().testTag("academy_step_${activeGuide.id}_$idx"),
              ) {
                Row(
                  modifier = Modifier.padding(horizontal = 10.dp, vertical = 10.dp),
                  verticalAlignment = Alignment.Top,
                  horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                  Icon(
                    imageVector = if (checked) Icons.Rounded.CheckCircle else Icons.Rounded.RadioButtonUnchecked,
                    contentDescription = null,
                    tint = if (checked) colors.olive.accent else colors.muted,
                    modifier = Modifier.size(20.dp),
                  )
                  Text(
                    "${PersianNormalizer.toPersianDigits((idx + 1).toString())}. $step",
                    style = MaterialTheme.typography.bodySmall,
                    color = if (checked) colors.olive.accentInk else colors.ink,
                    modifier = Modifier.weight(1f),
                  )
                }
              }
            }
          }

          // Timers
          if (activeGuide.timers.isNotEmpty()) {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
              Text("زمان‌سنج‌های کمکی اجرا", style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.ExtraBold, color = colors.ink)
              activeGuide.timers.forEach { timer -> AcademyTimerCard(timer) }
            }
          }

          // Trackers
          when (activeGuide.trackerMode) {
            AcademyTrackerMode.SUSPENSION -> SuspensionDiscardTrackerCard()
            AcademyTrackerMode.OPENED_BOTTLE -> activeGuide.openedBottleCategory?.let { OpenedBottleTrackerCard(it) }
            AcademyTrackerMode.NONE -> Unit
          }

          // Safety Cautions
          SeverityAlert(
            severity = AlertSeverity.CAUTION,
            title = "هشدارهای ایمنی و نگهداری",
            body = (activeGuide.cautionsFa + activeGuide.storageSummaryFa).joinToString("\n• ", prefix = "• "),
          )
        }
      }
    }
  }
}
