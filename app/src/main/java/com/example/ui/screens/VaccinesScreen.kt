package com.example.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.NotificationsActive
import androidx.compose.material.icons.rounded.Schedule
import androidx.compose.material.icons.rounded.Vaccines
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.ui.components.manoSmoothEntrance
import com.example.domain.model.ChildProfileDemo
import com.example.domain.model.VaccineFilter
import com.example.domain.model.VaccineRecord
import com.example.domain.model.VaccineReminderSettings
import com.example.domain.model.VaccineScheduleSummary
import com.example.domain.model.VaccineStatus
import com.example.domain.util.PersianNormalizer
import com.example.domain.util.VaccinationScheduleEngine
import com.example.ui.components.ManoButton
import com.example.ui.components.ManoButtonVariant
import com.example.ui.components.ManoCarePageIntro
import com.example.ui.components.ManoComponentDefaults
import com.example.ui.components.ManoEmptyStateDomain
import com.example.ui.components.ManoIconButton
import com.example.ui.components.ManoInput
import com.example.ui.components.ManoSectionEmptyStateCard
import com.example.ui.components.SectionCard
import com.example.ui.theme.CautionAmber
import com.example.ui.theme.CoralCare
import com.example.ui.theme.DarkCoral
import com.example.ui.theme.DarkGold
import com.example.ui.theme.DarkPrimary
import com.example.ui.theme.DarkSage
import com.example.ui.theme.DeepTeal
import com.example.ui.theme.ManoTheme
import com.example.ui.theme.SageCare
import com.example.ui.theme.manoBorderColor
import com.example.ui.theme.manoCardSurface
import com.example.ui.theme.manoSemanticAccent

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun VaccinesScreen(
  summary: VaccineScheduleSummary,
  birthDateEpochMs: Long?,
  reminderSettings: VaccineReminderSettings,
  childProfile: ChildProfileDemo?,
  hasNotificationPermission: Boolean,
  isCloudSignedIn: Boolean,
  onSaveBirthDate: (Long?) -> Unit,
  onUpdateReminderSettings: (enabled: Boolean, leadDaysBefore: Int) -> Unit,
  onRequestNotificationPermission: () -> Unit,
  onSendPreviewReminder: () -> Unit,
  onSaveVaccineRecord: (VaccineRecord) -> Unit,
  onDeleteVaccineRecord: (String) -> Unit,
  onFeedback: (String) -> Unit,
) {
  var birthInput by rememberSaveable(birthDateEpochMs) {
    mutableStateOf(birthDateEpochMs?.let { VaccinationScheduleEngine.formatPersianDate(it) } ?: "")
  }
  var birthErrorFa by remember { mutableStateOf<String?>(null) }
  var selectedFilter by rememberSaveable { mutableStateOf(VaccineFilter.ALL) }

  val filteredItems =
    remember(summary.items, selectedFilter) {
      when (selectedFilter) {
        VaccineFilter.ALL -> summary.items
        VaccineFilter.DUE_AND_OVERDUE ->
          summary.items.filter { it.status == VaccineStatus.OVERDUE || it.status == VaccineStatus.DUE_SOON }
        VaccineFilter.UPCOMING -> summary.items.filter { it.status == VaccineStatus.UPCOMING }
        VaccineFilter.ADMINISTERED -> summary.items.filter { it.status == VaccineStatus.ADMINISTERED }
      }
    }

  val sageAccent = manoSemanticAccent(SageCare, DarkSage)
  val tealAccent = manoSemanticAccent(DeepTeal, DarkPrimary)

  Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.TopCenter) {
    LazyColumn(
      modifier = Modifier.fillMaxSize().widthIn(max = 840.dp).imePadding().testTag("vaccines_list"),
      contentPadding = PaddingValues(horizontal = ManoTheme.spacing.screenHorizontal, vertical = 10.dp),
      verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
      item {
        ManoCarePageIntro(
          titleFa = "تقویم واکسیناسیون کودک",
          descriptionFa =
            if (childProfile != null) "برنامه واکسن‌ها برای ${childProfile.aliasFa} • ${if (isCloudSignedIn) "همگام‌سازی ابری فعال" else "ذخیره محلی"}"
            else "محاسبه خودکار موعد واکسن‌ها بر اساس تاریخ تولد و ثبت سابقه تزریق",
          icon = Icons.Rounded.Vaccines,
          accent = sageAccent,
        )
      }

      if (birthDateEpochMs == null) {
        item {
          SectionCard(modifier = Modifier.testTag("vaccine_empty_birthdate_card")) {
            Text("تاریخ تولد کودک هنوز ثبت نشده است", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
            Text(
              text = "برای محاسبه دقیق موعد واکسن‌های کشوری، تاریخ تولد شمسی (مثل 1403/10/12) یا میلادی را وارد کنید.",
              style = MaterialTheme.typography.bodySmall,
              color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
          }
        }
      }

      item {
        SectionCard(modifier = Modifier.testTag("vaccine_birthdate_card")) {
          Text("ثبت یا ویرایش تاریخ تولد کودک", style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold)
          ManoInput(
            value = birthInput,
            onValueChange = {
              birthInput = it
              birthErrorFa = null
            },
            label = "تاریخ تولد (مثلاً 1403/10/12 یا 2025/01/01)",
            errorText = birthErrorFa,
            forceLtrValue = true,
            testTag = "vaccine_birthdate_input",
          )
          ManoButton(
            text = "ذخیره تاریخ تولد و محاسبه تقویم",
            onClick = {
              val parsed = VaccinationScheduleEngine.parseFlexibleDateToEpochMs(birthInput)
              if (parsed == null) {
                birthErrorFa = "فرمت تاریخ معتبر نیست؛ مثال: 1403/10/12"
              } else {
                onSaveBirthDate(parsed)
                onFeedback("تاریخ تولد ثبت شد و برنامه واکسن به‌روز شد.")
              }
            },
            variant = ManoButtonVariant.Primary,
            fullWidth = true,
            testTag = "vaccine_save_birthdate_btn",
          )
        }
      }

      item {
        SectionCard(modifier = Modifier.testTag("vaccine_reminders_card")) {
          Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
          ) {
            Column(modifier = Modifier.weight(1f)) {
              Text("یادآور پیش از موعد واکسن", style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold)
              Text(
                text = "اعلان ${PersianNormalizer.toPersianDigits(reminderSettings.leadDaysBefore.toString())} روز پیش از موعد",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
              )
            }
            Switch(
              checked = reminderSettings.enabled,
              onCheckedChange = { enabled -> onUpdateReminderSettings(enabled, reminderSettings.leadDaysBefore) },
            )
          }
          Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            if (!hasNotificationPermission) {
              ManoButton(
                text = "فعال‌سازی مجوز اعلان",
                onClick = onRequestNotificationPermission,
                variant = ManoButtonVariant.Secondary,
                fullWidth = true,
                contentPadding = PaddingValues(horizontal = 8.dp, vertical = 10.dp),
                modifier = Modifier.weight(1f),
              )
            }
            ManoButton(
              text = "ارسال نمونه یادآور واکسن",
              onClick = onSendPreviewReminder,
              variant = ManoButtonVariant.Secondary,
              leadingIcon = Icons.Rounded.NotificationsActive,
              fullWidth = true,
              contentPadding = PaddingValues(horizontal = 8.dp, vertical = 10.dp),
              modifier = Modifier.weight(1f),
              testTag = "vaccine_preview_reminder_btn",
            )
          }
        }
      }

      item {
        val filterHaptic = LocalHapticFeedback.current
        LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
          items(VaccineFilter.entries, key = { it.name }) { filter ->
            FilterChip(
              selected = selectedFilter == filter,
              onClick = {
                if (selectedFilter != filter) {
                  filterHaptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                  selectedFilter = filter
                }
              },
              label = { Text(filter.labelFa) },
              modifier = Modifier.minimumInteractiveComponentSize().testTag("vaccine_filter_${filter.name}"),
            )
          }
        }
      }

      if (filteredItems.isEmpty()) {
        item {
          ManoSectionEmptyStateCard(
            domain = ManoEmptyStateDomain.VACCINES,
            titleFa = "در این فیلتر واکسنی یافت نشد",
            subtitleFa = "می‌توانید فیلتر را به «همه نوبت‌ها» برگردانید یا تاریخچه تزریق‌ها را ثبت کنید.",
            nextStepsFa = listOf(
              "نمایش همه نوبت‌های تقویم کشوری را باز کنید.",
              "در صورت تزریق هر نوبت، دکمه «ثبت تزریق» را بزنید.",
            ),
            primaryActionLabelFa = "نمایش همه نوبت‌ها",
            onPrimaryAction = { selectedFilter = VaccineFilter.ALL },
            secondaryActionLabelFa = if (!hasNotificationPermission) "مجوز اعلان" else null,
            onSecondaryAction = if (!hasNotificationPermission) onRequestNotificationPermission else null,
          )
        }
      } else {
        itemsIndexed(filteredItems, key = { _, it -> it.definition.id }) { index, item ->
          val statusAccent =
            when (item.status) {
              VaccineStatus.OVERDUE -> manoSemanticAccent(CoralCare, DarkCoral)
              VaccineStatus.DUE_SOON -> manoSemanticAccent(CautionAmber, DarkGold)
              VaccineStatus.ADMINISTERED -> sageAccent
              else -> tealAccent
            }

          Surface(
            color = manoCardSurface(),
            shape = ManoComponentDefaults.CardShape,
            border = BorderStroke(1.dp, manoBorderColor()),
            modifier =
              Modifier
                .fillMaxWidth()
                .manoSmoothEntrance(
                  staggerIndex = index.coerceAtMost(6),
                  distanceDp = 14.dp,
                  entranceKey = selectedFilter,
                )
                .testTag("vaccine_item_${item.definition.id}"),
          ) {
            Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
              Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
              ) {
                Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                  Text(item.definition.titleFa, style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold)
                  Text(
                    text = VaccinationScheduleEngine.formatRelativeDueLabelFa(item),
                    style = MaterialTheme.typography.labelMedium,
                    color = statusAccent,
                  )
                  item.dueDateEpochMs?.let { due ->
                    Text(
                      text = "تاریخ موعد: ${VaccinationScheduleEngine.formatPersianDate(due)}",
                      style = MaterialTheme.typography.labelSmall,
                      color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                  }
                }
                if (item.record != null) {
                  ManoIconButton(
                    icon = Icons.Rounded.DeleteOutline,
                    contentDescription = "حذف سابقه واکسن",
                    onClick = { onDeleteVaccineRecord(item.definition.id) },
                    tint = MaterialTheme.colorScheme.error,
                    testTag = "vaccine_delete_${item.definition.id}",
                  )
                }
              }

              Text(
                text = "پیشگیری از: ${item.definition.preventsFa}\n${item.definition.careNotesFa}",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
              )

              FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                val isAdmin = item.status == VaccineStatus.ADMINISTERED
                ManoButton(
                  text = if (isAdmin) "ثبت‌شده" else "ثبت تزریق امروز",
                  onClick = {
                    val now = System.currentTimeMillis()
                    onSaveVaccineRecord(
                      VaccineRecord(
                        id = item.record?.id ?: item.definition.id,
                        vaccineId = item.definition.id,
                        administeredDateEpochMs = now,
                        isDeferred = false,
                        updatedAtMs = now,
                      ),
                    )
                  },
                  variant = ManoButtonVariant.Primary,
                  enabled = !isAdmin,
                  leadingIcon = Icons.Rounded.CheckCircle,
                  contentPadding = PaddingValues(horizontal = 12.dp, vertical = 10.dp),
                )
                if (!isAdmin) {
                  ManoButton(
                    text = if (item.record?.isDeferred == true) "رفع تعویق" else "معوق با نظر پزشک",
                    onClick = {
                      val now = System.currentTimeMillis()
                      onSaveVaccineRecord(
                        VaccineRecord(
                          id = item.record?.id ?: item.definition.id,
                          vaccineId = item.definition.id,
                          administeredDateEpochMs = null,
                          isDeferred = !(item.record?.isDeferred ?: false),
                          updatedAtMs = now,
                        ),
                      )
                    },
                    variant = ManoButtonVariant.Secondary,
                    leadingIcon = Icons.Rounded.Schedule,
                    contentPadding = PaddingValues(horizontal = 12.dp, vertical = 10.dp),
                  )
                }
              }
            }
          }
        }
      }
    }
  }
}
