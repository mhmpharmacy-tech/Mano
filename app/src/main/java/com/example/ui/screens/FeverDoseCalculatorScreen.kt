package com.example.ui.screens

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.rounded.LocalPharmacy
import androidx.compose.material.icons.rounded.Medication
import androidx.compose.material.icons.rounded.NotificationsActive
import androidx.compose.material.icons.rounded.QrCodeScanner
import androidx.compose.material3.Button
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.example.domain.model.ChildProfileDemo
import com.example.domain.util.ClinicalNumberInput
import com.example.domain.util.FeverDoseTimelineEngine
import com.example.domain.util.parseActualDoseTimeMs
import com.example.domain.util.isRecordedDoseAmountValid
import com.example.domain.util.FeverDoseTimelineSnapshot
import com.example.domain.util.LiquidDoseVisualizerEngine
import com.example.domain.util.LiquidFormulationId
import com.example.domain.util.PersianNormalizer
import com.example.ui.components.AlertSeverity
import com.example.ui.components.ManoCarePageIntro
import com.example.ui.components.SectionCard
import com.example.ui.components.SeverityAlert
import com.example.ui.components.VisualSyringeCanvas
import com.example.ui.theme.DarkPrimary
import com.example.ui.theme.DeepTeal
import com.example.ui.theme.ManoTheme
import com.example.ui.theme.manoBorderColor
import com.example.ui.theme.manoCardSurface
import com.example.ui.theme.manoSemanticAccent

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun FeverDoseCalculatorScreen(
  childProfile: ChildProfileDemo?,
  childBirthDateEpochMs: Long?,
  timelineSnapshot: FeverDoseTimelineSnapshot,
  prefillFormulationId: String? = null,
  prefillScannedDrugFa: String? = null,
  onLogDose: (slug: String, nameFa: String, formFa: String, volumeMl: String, timeLabel: String, noteFa: String, onDone: () -> Unit) -> Unit,
  onOpenSyrupScanner: () -> Unit,
  onTalkToPharmacist: () -> Unit,
  onRequestNotificationPermission: () -> Unit,
  onFeedback: (String) -> Unit,
  onBack: () -> Unit,
) {
  BackHandler { onBack() }

  val initialFormulation =
    remember(prefillFormulationId) {
      LiquidFormulationId.entries.firstOrNull { it.id == prefillFormulationId }
        ?: LiquidFormulationId.ACETAMINOPHEN_SYRUP_120_5
    }
  var selectedFormulation by remember(initialFormulation) { mutableStateOf(initialFormulation) }
  var ageMonthsText by remember(childProfile, childBirthDateEpochMs) {
    mutableStateOf(
      LiquidDoseVisualizerEngine.initialAgeMonthsFromProfile(childProfile, childBirthDateEpochMs)?.toString() ?: "",
    )
  }
  var weightKgText by remember(childProfile) {
    mutableStateOf(childProfile?.weightKgText ?: "")
  }
  var doseNoteText by remember { mutableStateOf("") }
  var actualDoseAmount by remember(selectedFormulation) { mutableStateOf("") }
  var actualDoseTime by remember(selectedFormulation) { mutableStateOf("") }

  LaunchedEffect(prefillFormulationId) {
    val found = LiquidFormulationId.entries.firstOrNull { it.id == prefillFormulationId }
    if (found != null) selectedFormulation = found
  }

  val ageMonths = remember(ageMonthsText) { LiquidDoseVisualizerEngine.parseAgeMonthsFromText(ageMonthsText) }
  val weightKg = remember(weightKgText) { ClinicalNumberInput.decimal(weightKgText)?.toFloat() }
  val evaluation =
    remember(selectedFormulation, ageMonths, weightKg) {
      LiquidDoseVisualizerEngine.evaluate(
        formulation = selectedFormulation,
        ageMonths = ageMonths,
        weightKg = weightKg,
      )
    }

  val tealAccent = manoSemanticAccent(DeepTeal, DarkPrimary)

  Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.TopCenter) {
    LazyColumn(
      modifier = Modifier.fillMaxSize().widthIn(max = 840.dp).imePadding().testTag("fever_dose_calculator_list"),
      contentPadding = PaddingValues(horizontal = ManoTheme.spacing.screenHorizontal, vertical = 10.dp),
      verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
      item {
        Row(
          modifier = Modifier.fillMaxWidth(),
          verticalAlignment = Alignment.CenterVertically,
          horizontalArrangement = Arrangement.SpaceBetween,
        ) {
          TextButton(onClick = onBack, modifier = Modifier.minimumInteractiveComponentSize()) {
            Icon(Icons.AutoMirrored.Rounded.ArrowBack, contentDescription = "بازگشت", modifier = Modifier.size(18.dp))
            Spacer(Modifier.width(4.dp))
            Text("بازگشت")
          }
          Text(
            text = "محاسبه‌گر آموزشی دوز تب‌بر",
            style = MaterialTheme.typography.titleMedium,
            fontWeight = FontWeight.Bold,
          )
          Spacer(Modifier.width(48.dp))
        }
      }

      item {
        ManoCarePageIntro(
          titleFa = "اندازه‌گیری دقیق با سرنگ مدرج",
          descriptionFa = "محاسبه کاملاً قطعی بر اساس سن، وزن و غلظت بطری؛ جایگزین دستور پزشک نیست.",
          icon = Icons.Rounded.Medication,
          accent = tealAccent,
        )
      }

      if (!prefillScannedDrugFa.isNullOrBlank()) {
        item {
          SeverityAlert(
            severity = AlertSeverity.INFO,
            title = "پیش‌پرشدن از اسکنر شربت",
            body = "فرآورده بررسی‌شده: $prefillScannedDrugFa • حتماً غلظت واقعی روی بطری را دوباره کنترل کنید.",
          )
        }
      }

      item {
        SectionCard(modifier = Modifier.testTag("dose_calc_form_card")) {
          Text("۱. انتخاب غلظت دقیق دارو:", style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold)
          LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            items(LiquidFormulationId.entries, key = { it.id }) { form ->
              FilterChip(
                selected = selectedFormulation == form,
                onClick = { selectedFormulation = form },
                label = { Text(form.shortTagFa) },
                modifier = Modifier.minimumInteractiveComponentSize().testTag("dose_form_${form.id}"),
              )
            }
          }
          Text(
            text = "${selectedFormulation.titleFa}\n${selectedFormulation.intervalFa}",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
          )

          Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
            OutlinedTextField(
              value = ageMonthsText,
              onValueChange = { ageMonthsText = it },
              label = { Text("سن کودک (ماه)") },
              singleLine = true,
              keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
              modifier = Modifier.weight(1f).testTag("dose_calc_age_input"),
            )
            OutlinedTextField(
              value = weightKgText,
              onValueChange = { weightKgText = it },
              label = { Text("وزن (کیلوگرم)") },
              singleLine = true,
              keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
              modifier = Modifier.weight(1f).testTag("dose_calc_weight_input"),
            )
          }

          Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            OutlinedButton(
              onClick = onOpenSyrupScanner,
              modifier = Modifier.weight(1f).minimumInteractiveComponentSize().testTag("dose_calc_open_scanner_btn"),
            ) {
              Icon(Icons.Rounded.QrCodeScanner, contentDescription = null, modifier = Modifier.size(16.dp))
              Spacer(Modifier.width(4.dp))
              Text("اسکن برچسب بطری", maxLines = 1)
            }
            OutlinedButton(
              onClick = onTalkToPharmacist,
              modifier = Modifier.weight(1f).minimumInteractiveComponentSize().testTag("dose_calc_ask_pharmacist_btn"),
            ) {
              Icon(Icons.Rounded.LocalPharmacy, contentDescription = null, modifier = Modifier.size(16.dp))
              Spacer(Modifier.width(4.dp))
              Text("سوال از داروساز", maxLines = 1)
            }
          }
        }
      }

      item {
        SeverityAlert(
          severity = evaluation.alertSeverity,
          title = evaluation.alertTitleFa,
          body = evaluation.alertBodyFa,
          showCautionMascot = evaluation.alertSeverity == AlertSeverity.DANGER,
          modifier = Modifier.testTag("dose_calc_result_alert"),
        )
      }

      if (!evaluation.isBlocked) {
        item {
          SectionCard(modifier = Modifier.testTag("dose_calc_syringe_preview_card")) {
            Text(
              text = "حجم آموزشی سرنگ: ${LiquidDoseVisualizerEngine.formatMl(evaluation.recommendedMl)}",
              style = MaterialTheme.typography.titleMedium,
              fontWeight = FontWeight.Bold,
              color = tealAccent,
            )
            Text(
              text =
                "بازه مرجع: ${LiquidDoseVisualizerEngine.formatMl(evaluation.minSafeMl)} تا ${LiquidDoseVisualizerEngine.formatMl(evaluation.maxSafeMl)} • معادل حدود ${PersianNormalizer.toPersianDigits(evaluation.recommendedMg.toString())} میلی‌گرم",
              style = MaterialTheme.typography.bodySmall,
              color = MaterialTheme.colorScheme.onSurfaceVariant,
            )

            VisualSyringeCanvas(
              targetMl = evaluation.recommendedMl,
              isDrops = selectedFormulation == LiquidFormulationId.ACETAMINOPHEN_DROPS_100,
              modifier = Modifier.testTag("dose_calc_syringe_canvas"),
            )

            OutlinedTextField(
              value = doseNoteText,
              onValueChange = { doseNoteText = it },
              label = { Text("توضیح نوبت (اختیاری)") },
              singleLine = true,
              modifier = Modifier.fillMaxWidth(),
            )

            Text("حجم آموزشی به معنی مصرف انجام‌شده نیست. فقط مقدار واقعاً داده‌شده و زمان واقعی را ثبت کنید؛ غلظت این مسیر تأیید نشده است.", style = MaterialTheme.typography.bodySmall)
            OutlinedTextField(value = actualDoseAmount, onValueChange = { actualDoseAmount = it }, label = { Text("مقدار واقعی با واحد") }, singleLine = true, modifier = Modifier.fillMaxWidth().testTag("dose_calc_actual_amount"))
            OutlinedTextField(value = actualDoseTime, onValueChange = { actualDoseTime = it }, label = { Text("تاریخ و ساعت واقعی") }, placeholder = { Text("2026-12-02 08:30") }, singleLine = true, modifier = Modifier.fillMaxWidth().testTag("dose_calc_actual_time"))
            Button(
              enabled = isRecordedDoseAmountValid(actualDoseAmount) && parseActualDoseTimeMs(actualDoseTime) != null,
              onClick = {
                val volText = actualDoseAmount.trim()
                val nowFa = actualDoseTime.trim()
                onLogDose(
                  selectedFormulation.id,
                  selectedFormulation.titleFa,
                  if (selectedFormulation == LiquidFormulationId.ACETAMINOPHEN_DROPS_100) "قطره خوراکی" else "شربت خوراکی",
                  volText,
                  nowFa,
                  doseNoteText.trim().ifBlank { "ثبت از ابزار سرنگ آموزشی" },
                ) {
                  doseNoteText = ""
                  actualDoseAmount = ""
                  actualDoseTime = ""
                  onFeedback("مقدار گزارش‌شده در خط زمانی ثبت شد؛ غلظت تأیید نشده است.")
                }
              },
              modifier = Modifier.fillMaxWidth().minimumInteractiveComponentSize().testTag("dose_calc_log_dose_btn"),
            ) {
              Text("ثبت این نوبت در خط زمانی ۲۴ ساعته")
            }
          }
        }
      }

      item {
        Surface(
          color = manoCardSurface(),
          shape = RoundedCornerShape(16.dp),
          border = BorderStroke(1.dp, manoBorderColor()),
          modifier = Modifier.fillMaxWidth(),
        ) {
          Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Text(
              text =
                "خلاصه ۲۴ ساعت اخیر: ${PersianNormalizer.toPersianDigits(timelineSnapshot.doseCount24h.toString())} نوبت دارو" +
                  " (استامینوفن: ${PersianNormalizer.toPersianDigits(timelineSnapshot.acetaminophenCount24h.toString())} • ایبوپروفن: ${PersianNormalizer.toPersianDigits(timelineSnapshot.ibuprofenCount24h.toString())})",
              style = MaterialTheme.typography.bodySmall,
            )
            TextButton(
              onClick = onRequestNotificationPermission,
              modifier = Modifier.minimumInteractiveComponentSize(),
            ) {
              Icon(Icons.Rounded.NotificationsActive, contentDescription = null, modifier = Modifier.size(16.dp))
              Spacer(Modifier.width(4.dp))
              Text("فعال‌سازی اعلان‌های ایمنی تب و دارو")
            }
          }
        }
      }
    }
  }
}
