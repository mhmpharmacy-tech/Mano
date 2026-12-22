package com.example.ui.components

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.Send
import androidx.compose.material.icons.rounded.BookmarkAdded
import androidx.compose.material.icons.rounded.ContentCopy
import androidx.compose.material.icons.rounded.FavoriteBorder
import androidx.compose.material.icons.rounded.LocalPharmacy
import androidx.compose.material.icons.rounded.PictureAsPdf
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material3.Checkbox
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.domain.model.SavedCareFollowUpRecord
import com.example.domain.util.CareFollowUp
import com.example.domain.util.CareFollowUpActionLevel
import com.example.domain.util.CareFollowUpInput
import com.example.domain.util.ContinueCareContext
import com.example.domain.util.MedicationAdherence
import com.example.domain.util.SymptomTrend
import com.example.ui.theme.CautionAmber
import com.example.ui.theme.CautionSurface
import com.example.ui.theme.DangerCrimson
import com.example.ui.theme.DangerSurface
import com.example.ui.theme.DarkCoral
import com.example.ui.theme.DarkGold
import com.example.ui.theme.ManoTheme
import com.example.ui.theme.manoBorderColor
import com.example.ui.theme.manoCardSurface
import com.example.ui.theme.manoSemanticAccent
import com.example.ui.theme.manoTintedSurface
import com.example.ui.util.ClinicalReportPdfHelper
import com.example.ui.util.ManoLinkShareHelper
import java.text.DateFormat
import java.util.Date
import java.util.Locale

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun CareFollowUpCard(
  careContext: ContinueCareContext,
  onAskPharmacist: () -> Unit,
  onShowFeedback: (String) -> Unit,
  onSaveFollowUp: ((SavedCareFollowUpRecord) -> Unit)? = null,
  onSendToPharmacistQueue: ((SavedCareFollowUpRecord) -> Unit)? = null,
  modifier: Modifier = Modifier,
) {
  val context = LocalContext.current
  val colors = ManoTheme.colors
  val borderColor = manoBorderColor()
  val cardSurface = manoCardSurface()
  val dangerAccent = manoSemanticAccent(DangerCrimson, DarkCoral)
  val cautionAccent = manoSemanticAccent(CautionAmber, DarkGold)

  var symptomTrend by remember { mutableStateOf<SymptomTrend?>(null) }
  var adherence by remember { mutableStateOf<MedicationAdherence?>(null) }
  val selectedFlags = remember { mutableStateMapOf<String, Boolean>() }
  var parentNoteFa by remember { mutableStateOf("") }
  var sentFingerprint by remember { mutableStateOf("") }

  val activeFlags = selectedFlags.filterValues { it }.keys.sorted()
  val trendAnswer = symptomTrend
  val adherenceAnswer = adherence
  val input = if (trendAnswer != null && adherenceAnswer != null)
    CareFollowUpInput(
      symptomTrend = trendAnswer,
      adherence = adherenceAnswer,
      adverseFlagIds = activeFlags.toSet(),
      parentNoteFa = parentNoteFa,
    ) else null
  val evaluation = input?.let { CareFollowUp.evaluate(it) }
  val urgentBeforeCompletion = evaluation == null && (trendAnswer == SymptomTrend.WORSENING || CareFollowUp.ADVERSE_FLAGS.any { it.isRedFlag && it.id in activeFlags })
  val handoffText = if (input != null && evaluation != null) CareFollowUp.buildContinueCareSummaryFa(input, evaluation, careContext) else ""
  val draftFingerprint = "${trendAnswer?.id}|${adherenceAnswer?.id}|${activeFlags.joinToString(",")}|${parentNoteFa.trim()}"
  val alreadySentToQueue = sentFingerprint == draftFingerprint

  fun buildRecord(sentToQueue: Boolean): SavedCareFollowUpRecord {
    val checkedInput = requireNotNull(input)
    val checkedEvaluation = requireNotNull(evaluation)
    val nowMs = System.currentTimeMillis()
    val timeLabel = DateFormat.getDateTimeInstance(DateFormat.SHORT, DateFormat.SHORT, Locale.forLanguageTag("fa-IR")).format(Date(nowMs))
    val flagLabels = CareFollowUp.ADVERSE_FLAGS.filter { it.id in activeFlags }.map { it.labelFa }
    return SavedCareFollowUpRecord(
      id = "followup_$nowMs",
      careCardTitleFa = careContext.activeCareCardTitleFa.ifBlank { careContext.childAliasFa.ifBlank { "کارت مراقبت کودک" } },
      symptomTrend = checkedInput.symptomTrend.id,
      adherence = checkedInput.adherence.id,
      actionLevel = checkedEvaluation.actionLevel.name,
      headlineFa = checkedEvaluation.headlineFa,
      adverseFlagsFa = flagLabels,
      parentNoteFa = parentNoteFa.trim(),
      handoffSummaryFa = handoffText,
      sentToPharmacistQueue = sentToQueue,
      createdAtMs = nowMs,
      createdAtLabelFa = timeLabel,
    )
  }

  val alertSeverity =
    when (evaluation?.actionLevel) {
      CareFollowUpActionLevel.URGENT_ESCALATION -> AlertSeverity.DANGER
      CareFollowUpActionLevel.PHARMACIST_REVIEW -> AlertSeverity.CAUTION
      CareFollowUpActionLevel.CONTINUE_HOME_MONITORING -> AlertSeverity.SUCCESS
      null -> AlertSeverity.CAUTION
    }

  SectionCard(modifier = modifier.testTag("care_followup_panel")) {
    Row(
      modifier = Modifier.fillMaxWidth(),
      horizontalArrangement = Arrangement.SpaceBetween,
      verticalAlignment = Alignment.CenterVertically,
    ) {
      Row(
        modifier = Modifier.weight(1f),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(8.dp),
      ) {
        Icon(Icons.Rounded.FavoriteBorder, contentDescription = null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(20.dp))
        Column {
          Text(
            text = "پیگیری در منزل و ادامه مراقبت قبلی",
            style = MaterialTheme.typography.titleSmall,
            fontWeight = FontWeight.Bold,
            color = colors.ink,
          )
          Text(
            text = "کارت مراقبت ← پیگیری خانواده ← بازبینی داروساز ← ادامه مراقبت",
            style = MaterialTheme.typography.labelSmall,
            color = colors.muted,
          )
        }
      }
      ManoButton(
        text = "بازنشانی",
        onClick = {
          symptomTrend = null
          adherence = null
          selectedFlags.clear()
          parentNoteFa = ""
          sentFingerprint = ""
        },
        variant = ManoButtonVariant.Outlined,
        leadingIcon = Icons.Rounded.Refresh,
        testTag = "care_followup_reset_btn",
      )
    }

    Text("۱. روند علائم کودک در منزل:", style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.Bold, color = colors.ink)
    FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
      SymptomTrend.entries.forEach { trend ->
        FilterChip(
          selected = symptomTrend == trend,
          onClick = { symptomTrend = trend },
          label = { Text(trend.labelFa, style = MaterialTheme.typography.labelMedium) },
          colors = FilterChipDefaults.filterChipColors(containerColor = cardSurface),
          modifier = Modifier.minimumInteractiveComponentSize().testTag("followup_trend_${trend.id}"),
        )
      }
    }

    Text("۲. وضعیت مصرف دارو مطابق کارت:", style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.Bold, color = colors.ink)
    FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
      MedicationAdherence.entries.forEach { option ->
        FilterChip(
          selected = adherence == option,
          onClick = { adherence = option },
          label = { Text(option.labelFa, style = MaterialTheme.typography.labelMedium) },
          colors = FilterChipDefaults.filterChipColors(containerColor = cardSurface),
          modifier = Modifier.minimumInteractiveComponentSize().testTag("followup_adherence_${option.id}"),
        )
      }
    }

    Text("۳. غربالگری عوارض یا نشانه‌های هشدار:", style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.Bold, color = colors.ink)
    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
      CareFollowUp.ADVERSE_FLAGS.forEach { flag ->
        val checked = selectedFlags[flag.id] == true
        val tint = if (flag.isRedFlag) dangerAccent else cautionAccent
        val bg =
          if (checked) {
            if (flag.isRedFlag) manoTintedSurface(DangerSurface, DarkCoral, lightAlpha = 0.9f, darkAlpha = 0.18f)
            else manoTintedSurface(CautionSurface, DarkGold, lightAlpha = 0.9f, darkAlpha = 0.18f)
          } else {
            colors.background
          }
        Surface(
          onClick = { selectedFlags[flag.id] = !checked },
          color = bg,
          shape = RoundedCornerShape(12.dp),
          border = BorderStroke(1.dp, if (checked) tint else borderColor),
          modifier = Modifier.fillMaxWidth().minimumInteractiveComponentSize().testTag("followup_flag_${flag.id}"),
        ) {
          Row(
            modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp),
          ) {
            Checkbox(checked = checked, onCheckedChange = { selectedFlags[flag.id] = it })
            Text(flag.labelFa, style = MaterialTheme.typography.bodySmall, color = colors.ink, modifier = Modifier.weight(1f))
          }
        }
      }
    }

    ManoInput(
      value = parentNoteFa,
      onValueChange = { parentNoteFa = it },
      label = "۴. یادداشت والد برای بازبینی داروساز (اختیاری)",
      singleLine = true,
      testTag = "care_followup_note_input",
    )

    if (urgentBeforeCompletion) {
      Text(
        text = "نشانه هشدار یا بدتر شدن علائم ثبت شده است. منتظر تکمیل فرم یا پاسخ آنلاین نمانید؛ فوراً برای ارزیابی پزشکی اقدام کنید. در وضعیت اورژانسی به نزدیک‌ترین مرکز اورژانس مراجعه کنید.",
        color = dangerAccent,
        fontWeight = FontWeight.Bold,
        modifier = Modifier.testTag("care_followup_early_urgent").semantics { liveRegion = LiveRegionMode.Assertive },
      )
    }
    if (evaluation == null) {
      Text("روند علائم و وضعیت مصرف دارو را مشخص کنید. در صورت وجود نشانه خطر، منتظر تکمیل فرم یا پاسخ داروساز نمانید و فوراً به پزشک یا اورژانس مراجعه کنید.", modifier = Modifier.testTag("care_followup_incomplete"))
    } else {
    SeverityAlert(
      severity = alertSeverity,
      title = evaluation.headlineFa,
      body = buildString {
        append(evaluation.guidanceFa)
        evaluation.nextStepsFa.forEach { step ->
          append("\n• ")
          append(step)
        }
      },
    )

    ExpectedRecoveryCard(contextHint = careContext.activeCareCardTitleFa)

    Surface(
      color = colors.background,
      shape = RoundedCornerShape(12.dp),
      border = BorderStroke(1.dp, borderColor),
      modifier = Modifier.fillMaxWidth().testTag("care_followup_handoff_preview"),
    ) {
      Text(
        text = handoffText,
        style = MaterialTheme.typography.bodySmall,
        color = colors.ink,
        modifier = Modifier.padding(12.dp),
      )
    }

    if (onSendToPharmacistQueue != null) {
      ManoButton(
        text = if (alreadySentToQueue) "در صف محلی ثبت شد ✓" else "ثبت در صف محلی (بدون ارسال آنلاین)",
        onClick = {
          if (!alreadySentToQueue) {
            onSendToPharmacistQueue(buildRecord(sentToQueue = true))
            sentFingerprint = draftFingerprint
          }
        },
        variant = ManoButtonVariant.Tonal,
        enabled = !alreadySentToQueue,
        fullWidth = true,
        leadingIcon = Icons.AutoMirrored.Rounded.Send,
        testTag = "care_followup_send_queue_btn",
      )
    }

    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
      if (onSaveFollowUp != null) {
        ManoButton(
          text = "ذخیره در پرونده",
          onClick = {
            onSaveFollowUp(buildRecord(sentToQueue = false))
            onShowFeedback("گزارش پیگیری در تاریخچه پرونده ذخیره شد.")
          },
          variant = ManoButtonVariant.Primary,
          leadingIcon = Icons.Rounded.BookmarkAdded,
          modifier = Modifier.weight(1f),
          testTag = "care_followup_save_btn",
        )
      }
      ManoButton(
        text = "خروجی PDF",
        onClick = {
          val res =
            ClinicalReportPdfHelper.generateAndSharePdf(
              context = context,
              filePrefix = "mano_followup",
              titleFa = "خلاصه پیگیری منزل و ادامه مراقبت",
              subtitleFa = "کودک: ${careContext.childAliasFa.ifBlank { "کودک من" }}",
              badgeFa = evaluation.headlineFa,
              bodyTextFa = handoffText,
            )
          if (res.isFailure) onShowFeedback("امکان ساخت یا اشتراک‌گذاری PDF فراهم نشد.")
        },
        variant = ManoButtonVariant.Outlined,
        leadingIcon = Icons.Rounded.PictureAsPdf,
        modifier = Modifier.weight(1f),
        testTag = "care_followup_pdf_btn",
      )
    }

    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
      ManoButton(
        text = "کپی خلاصه",
        onClick = {
          val copied = ManoLinkShareHelper.copyToClipboard(context, "MANO Care Follow-Up", handoffText, sensitive = true)
          onShowFeedback(if (copied) "خلاصه پیگیری و ادامه مراقبت کپی شد." else "امکان کپی خلاصه فراهم نشد.")
        },
        variant = ManoButtonVariant.Outlined,
        leadingIcon = Icons.Rounded.ContentCopy,
        modifier = Modifier.weight(1f),
        testTag = "care_followup_copy_btn",
      )
    }
    }
    ManoButton(
      text = "صفحه مشاوره داروساز",
      onClick = onAskPharmacist,
      variant = ManoButtonVariant.Outlined,
      leadingIcon = Icons.Rounded.LocalPharmacy,
      fullWidth = true,
      testTag = "care_followup_ask_pharmacist_btn",
    )
  }
}
