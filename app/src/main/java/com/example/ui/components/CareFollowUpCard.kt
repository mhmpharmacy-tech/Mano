package com.example.ui.components

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.ContentCopy
import androidx.compose.material.icons.rounded.FavoriteBorder
import androidx.compose.material.icons.rounded.LocalPharmacy
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Checkbox
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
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
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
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
import com.example.ui.theme.DeepForest
import com.example.ui.theme.ManoTheme
import com.example.ui.theme.PureWhite
import com.example.ui.theme.manoBorderColor
import com.example.ui.theme.manoCardSurface
import com.example.ui.theme.manoSemanticAccent
import com.example.ui.theme.manoTintedSurface
import com.example.ui.util.ManoLinkShareHelper

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun CareFollowUpCard(
  careContext: ContinueCareContext,
  onAskPharmacist: () -> Unit,
  onShowFeedback: (String) -> Unit,
  modifier: Modifier = Modifier,
) {
  val context = LocalContext.current
  val colors = ManoTheme.colors
  val borderColor = manoBorderColor()
  val cardSurface = manoCardSurface()
  val dangerAccent = manoSemanticAccent(DangerCrimson, DarkCoral)
  val cautionAccent = manoSemanticAccent(CautionAmber, DarkGold)

  var symptomTrend by remember { mutableStateOf(SymptomTrend.IMPROVING) }
  var adherence by remember { mutableStateOf(MedicationAdherence.TAKEN_AS_DIRECTED) }
  val selectedFlags = remember { mutableStateMapOf<String, Boolean>() }
  var parentNoteFa by remember { mutableStateOf("") }

  val input =
    CareFollowUpInput(
      symptomTrend = symptomTrend,
      adherence = adherence,
      adverseFlagIds = selectedFlags.filterValues { it }.keys,
      parentNoteFa = parentNoteFa,
    )
  val evaluation = CareFollowUp.evaluate(input)
  val handoffText = CareFollowUp.buildContinueCareSummaryFa(input, evaluation, careContext)

  val alertSeverity =
    when (evaluation.actionLevel) {
      CareFollowUpActionLevel.URGENT_ESCALATION -> AlertSeverity.DANGER
      CareFollowUpActionLevel.PHARMACIST_REVIEW -> AlertSeverity.CAUTION
      CareFollowUpActionLevel.CONTINUE_HOME_MONITORING -> AlertSeverity.SUCCESS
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
      OutlinedButton(
        onClick = {
          symptomTrend = SymptomTrend.IMPROVING
          adherence = MedicationAdherence.TAKEN_AS_DIRECTED
          selectedFlags.clear()
          parentNoteFa = ""
        },
        modifier = Modifier.minimumInteractiveComponentSize().testTag("care_followup_reset_btn"),
      ) {
        Icon(Icons.Rounded.Refresh, contentDescription = null, modifier = Modifier.size(16.dp))
        Spacer(Modifier.width(4.dp))
        Text("بازنشانی")
      }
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

    OutlinedTextField(
      value = parentNoteFa,
      onValueChange = { parentNoteFa = it },
      label = { Text("۴. یادداشت والد برای بازبینی داروساز (اختیاری)") },
      singleLine = true,
      modifier = Modifier.fillMaxWidth().testTag("care_followup_note_input"),
    )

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

    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
      Button(
        onClick = {
          val copied = ManoLinkShareHelper.copyToClipboard(context, "MANO Care Follow-Up", handoffText, sensitive = true)
          onShowFeedback(if (copied) "خلاصه پیگیری و ادامه مراقبت کپی شد." else "امکان کپی خلاصه فراهم نشد.")
        },
        colors = ButtonDefaults.buttonColors(containerColor = DeepForest, contentColor = PureWhite),
        modifier = Modifier.weight(1f).minimumInteractiveComponentSize().testTag("care_followup_copy_btn"),
      ) {
        Icon(Icons.Rounded.ContentCopy, contentDescription = null, modifier = Modifier.size(16.dp))
        Spacer(Modifier.width(6.dp))
        Text("کپی خلاصه")
      }
      OutlinedButton(
        onClick = onAskPharmacist,
        modifier = Modifier.weight(1f).minimumInteractiveComponentSize().testTag("care_followup_ask_pharmacist_btn"),
      ) {
        Icon(Icons.Rounded.LocalPharmacy, contentDescription = null, modifier = Modifier.size(16.dp))
        Spacer(Modifier.width(6.dp))
        Text("بازبینی داروساز")
      }
    }
  }
}
