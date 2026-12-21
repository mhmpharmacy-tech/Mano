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
import androidx.compose.material.icons.rounded.Schedule
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Checkbox
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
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
import androidx.compose.material3.Icon
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.ui.draw.clip
import com.example.domain.util.DoseCountdownFamily
import com.example.domain.util.DoseCountdownState
import com.example.domain.util.FeverDoseCountdownEngine
import com.example.domain.util.LiquidDoseVisualizerEngine
import com.example.domain.util.LiquidFormulationId
import com.example.domain.util.PersianNormalizer
import kotlinx.coroutines.delay
import com.example.ui.components.AlertSeverity
import com.example.ui.components.ManoButton
import com.example.ui.components.ManoButtonVariant
import com.example.ui.components.ManoCarePageIntro
import com.example.ui.components.ManoComponentDefaults
import com.example.ui.components.ManoInput
import com.example.ui.components.SectionCard
import com.example.ui.components.SeverityAlert
import com.example.ui.components.VisualSyringeCanvas
import com.example.ui.components.manoSmoothEntrance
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
  var actualDoseAmount by remember(childProfile, childBirthDateEpochMs, selectedFormulation, ageMonthsText, weightKgText) { mutableStateOf("") }
  var actualDoseTime by remember(childProfile, childBirthDateEpochMs, selectedFormulation, ageMonthsText, weightKgText) { mutableStateOf("") }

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

  var labelConfirmed by remember(childProfile, childBirthDateEpochMs, selectedFormulation, ageMonthsText, weightKgText) { mutableStateOf(false) }
  var nowMs by remember { mutableLongStateOf(System.currentTimeMillis()) }
  LaunchedEffect(Unit) {
    while (true) {
      delay(1_000L)
      nowMs = System.currentTimeMillis()
    }
  }
  val countdown = remember(selectedFormulation, timelineSnapshot, nowMs) {
    FeverDoseCountdownEngine.evaluate(selectedFormulation, timelineSnapshot, nowMs)
  }
  val tealAccent = manoSemanticAccent(DeepTeal, DarkPrimary)
  val haptic = LocalHapticFeedback.current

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
          ManoButton(
            text = "بازگشت",
            onClick = onBack,
            variant = ManoButtonVariant.Outlined,
            leadingIcon = Icons.AutoMirrored.Rounded.ArrowBack,
            contentPadding = PaddingValues(horizontal = 10.dp, vertical = 8.dp),
          )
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
          descriptionFa = "نمایش آموزشی بر اساس سن، وزن و غلظت تأییدشده بطری؛ جایگزین دستور پزشک نیست.",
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
                onClick = {
                  haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                  selectedFormulation = form
                },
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
            ManoInput(
              value = ageMonthsText,
              onValueChange = { ageMonthsText = it },
              label = "سن کودک (ماه)",
              singleLine = true,
              forceLtrValue = true,
              keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
              modifier = Modifier.weight(1f),
              testTag = "dose_calc_age_input",
            )
            ManoInput(
              value = weightKgText,
              onValueChange = { weightKgText = it },
              label = "وزن (کیلوگرم)",
              singleLine = true,
              forceLtrValue = true,
              keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
              modifier = Modifier.weight(1f),
              testTag = "dose_calc_weight_input",
            )
          }

          Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            ManoButton(
              text = "اسکن برچسب بطری",
              onClick = onOpenSyrupScanner,
              variant = ManoButtonVariant.Secondary,
              leadingIcon = Icons.Rounded.QrCodeScanner,
              contentPadding = PaddingValues(horizontal = 10.dp, vertical = 10.dp),
              modifier = Modifier.weight(1f),
              testTag = "dose_calc_open_scanner_btn",
            )
            ManoButton(
              text = "سوال از داروساز",
              onClick = onTalkToPharmacist,
              variant = ManoButtonVariant.Secondary,
              leadingIcon = Icons.Rounded.LocalPharmacy,
              contentPadding = PaddingValues(horizontal = 10.dp, vertical = 10.dp),
              modifier = Modifier.weight(1f),
              testTag = "dose_calc_ask_pharmacist_btn",
            )
          }
        }
      }

      item {
        val colors = ManoTheme.colors
        val isUrgentCountdown =
          countdown.state == DoseCountdownState.WAITING ||
            countdown.state == DoseCountdownState.CAP_REACHED ||
            countdown.state == DoseCountdownState.OVERLAP_REVIEW
        val containerColor = when {
          isUrgentCountdown -> colors.coral.container.copy(alpha = if (colors.isDark) 0.45f else 0.7f)
          countdown.state == DoseCountdownState.ELAPSED -> colors.olive.container.copy(alpha = if (colors.isDark) 0.42f else 0.65f)
          else -> colors.sage.container.copy(alpha = if (colors.isDark) 0.3f else 0.45f)
        }
        val borderColor = when {
          isUrgentCountdown -> colors.coral.border
          countdown.state == DoseCountdownState.ELAPSED -> colors.olive.border
          else -> colors.sage.border
        }
        val accentInk = when {
          isUrgentCountdown -> colors.coral.accentInk
          countdown.state == DoseCountdownState.ELAPSED -> colors.olive.accentInk
          else -> colors.sage.accentInk
        }

        Surface(
          color = containerColor,
          shape = ManoComponentDefaults.CardShape,
          border = BorderStroke(1.dp, borderColor),
          modifier = Modifier.fillMaxWidth().testTag("dose_countdown_card"),
        ) {
          Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Row(
              modifier = Modifier.fillMaxWidth(),
              horizontalArrangement = Arrangement.SpaceBetween,
              verticalAlignment = Alignment.CenterVertically,
            ) {
              Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(3.dp)) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                  Icon(Icons.Rounded.Schedule, contentDescription = null, tint = accentInk, modifier = Modifier.size(16.dp))
                  Text(
                    text = "شمارشگر زنده فاصله دوز (${countdown.familyLabelFa})",
                    style = MaterialTheme.typography.labelMedium,
                    fontWeight = FontWeight.ExtraBold,
                    color = accentInk,
                  )
                }
                Text(
                  text = countdown.headlineFa,
                  style = MaterialTheme.typography.titleSmall,
                  fontWeight = FontWeight.ExtraBold,
                  color = colors.ink,
                )
                Text(
                  text = countdown.sublineFa,
                  style = MaterialTheme.typography.bodySmall,
                  color = colors.muted,
                )
                countdown.lastDoseLabelFa?.let { label ->
                  Text(
                    text = "آخرین نوبت ثبت‌شده: $label · ${PersianNormalizer.toPersianDigits(countdown.dosesLast24h.toString())} از ${PersianNormalizer.toPersianDigits(countdown.maxDoses24h.toString())} نوبت",
                    style = MaterialTheme.typography.labelSmall,
                    fontWeight = FontWeight.SemiBold,
                    color = colors.ink,
                  )
                }
              }
              if (countdown.family != DoseCountdownFamily.OTHER) {
                Spacer(Modifier.width(8.dp))
                Surface(
                  color = manoCardSurface(),
                  shape = RoundedCornerShape(14.dp),
                  border = BorderStroke(1.dp, borderColor),
                  modifier = Modifier.testTag("dose_countdown_timer"),
                ) {
                  Column(
                    modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                  ) {
                    Text(
                      text = if (countdown.remainingMs > 0L) countdown.countdownHhMmSsFa else countdown.countdownHhMmFa,
                      style = MaterialTheme.typography.titleMedium.copy(fontFeatureSettings = "tnum"),
                      fontWeight = FontWeight.ExtraBold,
                      color = accentInk,
                    )
                    Text(
                      text = if (countdown.state == DoseCountdownState.WAITING) "تا پایان فاصله"
                      else "فاصله ${PersianNormalizer.toPersianDigits(countdown.minIntervalHours.toString())} ساعته",
                      style = MaterialTheme.typography.labelSmall,
                      color = colors.muted,
                    )
                  }
                }
              }
            }

            if (countdown.family != DoseCountdownFamily.OTHER && countdown.dosesLast24h > 0) {
              LinearProgressIndicator(
                progress = { countdown.elapsedFraction.coerceIn(0f, 1f) },
                modifier = Modifier.fillMaxWidth().height(6.dp).clip(RoundedCornerShape(6.dp)),
                color = if (isUrgentCountdown) colors.coral.accent else colors.olive.accent,
                trackColor = manoBorderColor().copy(alpha = 0.5f),
              )
            }

            countdown.crossFormulationWarningFa?.let { warning ->
              SeverityAlert(
                severity = AlertSeverity.DANGER,
                title = "هشدار تداخل فرم یا غلظت دارو",
                body = warning,
                modifier = Modifier.testTag("dose_cross_formulation_warning"),
              )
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
          SectionCard {
            Row(verticalAlignment = Alignment.CenterVertically) {
              Checkbox(
                checked = labelConfirmed,
                onCheckedChange = {
                  haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                  labelConfirmed = it
                },
                modifier = Modifier.testTag("dose_calc_confirm_label"),
              )
              Text("سن، وزن اندازه‌گیری‌شده و غلظت واقعی روی بطری را تطبیق داده‌ام.", style = MaterialTheme.typography.bodySmall)
            }
          }
        }
      }

      if (!evaluation.isBlocked && labelConfirmed) {
        item {
          val colors = ManoTheme.colors
          Surface(
            color = colors.glassStrong,
            shape = ManoComponentDefaults.CardShape,
            border = BorderStroke(
              1.dp,
              Brush.verticalGradient(listOf(colors.glassRim, colors.sage.border)),
            ),
            shadowElevation = if (colors.isDark) 4.dp else 6.dp,
            modifier = Modifier.fillMaxWidth().manoSmoothEntrance(staggerIndex = 0, distanceDp = 12.dp).testTag("dose_calc_syringe_preview_card"),
          ) {
            Column(
              modifier = Modifier.fillMaxWidth().padding(16.dp),
              verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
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

              ManoInput(
                value = doseNoteText,
                onValueChange = { doseNoteText = it },
                label = "توضیح نوبت (اختیاری)",
                singleLine = true,
              )

              Text("حجم آموزشی به معنی مصرف انجام‌شده نیست. فقط مقدار واقعاً داده‌شده و زمان واقعی را ثبت کنید؛ غلظت این مسیر تأیید نشده است.", style = MaterialTheme.typography.bodySmall)
              ManoInput(
                value = actualDoseAmount,
                onValueChange = { actualDoseAmount = it },
                label = "مقدار واقعی با واحد",
                singleLine = true,
                forceLtrValue = true,
                testTag = "dose_calc_actual_amount",
              )
              ManoInput(
                value = actualDoseTime,
                onValueChange = { actualDoseTime = it },
                label = "تاریخ و ساعت واقعی",
                placeholder = "2026-12-02 08:30",
                singleLine = true,
                forceLtrValue = true,
                testTag = "dose_calc_actual_time",
              )
              ManoButton(
                text = "ثبت این نوبت در خط زمانی ۲۴ ساعته",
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
                fullWidth = true,
                testTag = "dose_calc_log_dose_btn",
              )
            }
          }
        }
      }

      item {
        Surface(
          color = ManoTheme.colors.sage.container.copy(alpha = if (ManoTheme.colors.isDark) 0.35f else 0.52f),
          shape = ManoComponentDefaults.CardShape,
          modifier = Modifier.fillMaxWidth(),
        ) {
          Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Text(
              text =
                "خلاصه ۲۴ ساعت اخیر: ${PersianNormalizer.toPersianDigits(timelineSnapshot.doseCount24h.toString())} نوبت دارو" +
                  " (استامینوفن: ${PersianNormalizer.toPersianDigits(timelineSnapshot.acetaminophenCount24h.toString())} • ایبوپروفن: ${PersianNormalizer.toPersianDigits(timelineSnapshot.ibuprofenCount24h.toString())})",
              style = MaterialTheme.typography.bodySmall,
            )
            ManoButton(
              text = "فعال‌سازی اعلان‌های ایمنی تب و دارو",
              onClick = onRequestNotificationPermission,
              variant = ManoButtonVariant.Outlined,
              leadingIcon = Icons.Rounded.NotificationsActive,
              contentPadding = PaddingValues(horizontal = 10.dp, vertical = 8.dp),
            )
          }
        }
      }
    }
  }
}
