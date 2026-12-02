package com.example.ui.components

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.CompareArrows
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.DeviceThermostat
import androidx.compose.material.icons.rounded.LocalHospital
import androidx.compose.material.icons.rounded.MonitorWeight
import androidx.compose.material.icons.rounded.Summarize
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
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.example.domain.model.AgeBand
import com.example.domain.model.ChildProfileDemo
import com.example.domain.model.SymptomFlow
import com.example.domain.util.ClinicalNumberInput
import com.example.domain.util.FeverDoseCalculatorEngine
import com.example.domain.util.FeverDoseTimelineEngine
import com.example.domain.util.formatRecordedMassFa
import com.example.domain.util.formatRecordedWeightMassFa
import com.example.domain.util.ClinicalRuleReview
import androidx.compose.ui.platform.LocalContext
import com.example.domain.util.FeverDoseTimelineSnapshot
import com.example.domain.util.LiquidDoseVisualizerEngine
import com.example.domain.util.PersianNormalizer
import com.example.ui.theme.CautionAmber
import com.example.ui.theme.CoralCare
import com.example.ui.theme.DarkCoral
import com.example.ui.theme.DarkGold
import com.example.ui.theme.DarkPrimary
import com.example.ui.theme.DarkSage
import com.example.ui.theme.DarkSky
import com.example.ui.theme.DeepTeal
import com.example.ui.theme.SkyCare
import com.example.ui.theme.SuccessEmerald
import com.example.ui.theme.manoBorderColor
import com.example.ui.theme.manoCardSurface
import com.example.ui.theme.manoChartGridColor
import com.example.ui.theme.manoSemanticAccent

@Composable
fun ManoHealthStatusRingCard(
  title: String,
  subtitle: String,
  progress: Float,
  valueText: String,
  subLabel: String,
  ringSize: ManoCircularProgressSize = ManoCircularProgressSize.LARGE,
  tone: ManoHealthRingTone = ManoHealthRingTone.TURQUOISE,
  modifier: Modifier = Modifier,
) {
  val accentColor =
    when (tone) {
      ManoHealthRingTone.TURQUOISE -> manoSemanticAccent(DeepTeal, DarkPrimary)
      ManoHealthRingTone.EMERALD -> manoSemanticAccent(SuccessEmerald, DarkSage)
      ManoHealthRingTone.ON_PRIMARY -> MaterialTheme.colorScheme.onPrimary
      ManoHealthRingTone.CORAL -> manoSemanticAccent(CoralCare, DarkCoral)
      ManoHealthRingTone.GOLD -> manoSemanticAccent(CautionAmber, DarkGold)
    }
  val boxSize = (ringSize.sizeDp + 24).dp

  SectionCard(modifier = modifier) {
    Row(
      modifier = Modifier.fillMaxWidth(),
      verticalAlignment = Alignment.CenterVertically,
      horizontalArrangement = Arrangement.spacedBy(14.dp),
    ) {
      Box(
        contentAlignment = Alignment.Center,
        modifier = Modifier.size(boxSize),
      ) {
        Canvas(modifier = Modifier.fillMaxSize()) {
          val strokePx = 7.dp.toPx()
          drawArc(
            color = accentColor.copy(alpha = 0.16f),
            startAngle = 0f,
            sweepAngle = 360f,
            useCenter = false,
            style = Stroke(width = strokePx, cap = StrokeCap.Round),
          )
          drawArc(
            color = accentColor,
            startAngle = -90f,
            sweepAngle = 360f * progress.coerceIn(0f, 1f),
            useCenter = false,
            style = Stroke(width = strokePx, cap = StrokeCap.Round),
          )
        }
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
          Text(
            text = PersianNormalizer.toPersianDigits(valueText),
            style = MaterialTheme.typography.labelLarge,
            fontWeight = FontWeight.Bold,
            color = accentColor,
          )
          Text(
            text = subLabel,
            style = MaterialTheme.typography.labelSmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
          )
        }
      }
      Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
        Text(text = title, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
        Text(text = subtitle, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
      }
    }
  }
}

@Composable
fun WhoGrowthChartCard(
  childProfile: ChildProfileDemo?,
  savedHeightCm: String,
  selectedAgeBand: AgeBand?,
  onOpen3DWeighingGuide: () -> Unit,
  modifier: Modifier = Modifier,
) {
  val skyAccent = manoSemanticAccent(SkyCare, DarkSky)
  val tealAccent = manoSemanticAccent(DeepTeal, DarkPrimary)
  val gridColor = manoChartGridColor()
  val ageMonths =
    remember(childProfile, selectedAgeBand) {
      LiquidDoseVisualizerEngine.initialAgeMonthsFromProfile(childProfile) ?: when (selectedAgeBand) {
        AgeBand.NEWBORN -> 1
        AgeBand.INFANT_3_12M -> 6
        AgeBand.TODDLER_1_3Y -> 24
        AgeBand.PRESCHOOL_3_6Y -> 48
        AgeBand.SCHOOL_6_PLUS -> 72
        null -> 12
      }
    }
  val childWeight = remember(childProfile) { LiquidDoseVisualizerEngine.initialWeightKgFromProfile(childProfile) }
  val heightVal = remember(savedHeightCm) { ClinicalNumberInput.decimal(savedHeightCm)?.toFloat() }
  val referenceWeightKg =
    remember(ageMonths) {
      when {
        ageMonths <= 1 -> 4.3f
        ageMonths <= 6 -> 7.6f
        ageMonths <= 12 -> 9.6f
        ageMonths <= 24 -> 12.2f
        ageMonths <= 36 -> 14.3f
        else -> 18.2f
      }
    }

  SectionCard(modifier = modifier.testTag("who_growth_chart_card")) {
    Row(
      verticalAlignment = Alignment.CenterVertically,
      horizontalArrangement = Arrangement.spacedBy(8.dp),
    ) {
      Icon(Icons.Rounded.MonitorWeight, contentDescription = null, tint = skyAccent)
      Column(modifier = Modifier.weight(1f)) {
        Text("نمای آموزشی شاخص‌های رشد WHO", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
        Text(
          text = "مرجع تقریبی برای سن ${PersianNormalizer.toPersianDigits(ageMonths.toString())} ماهگی؛ تفسیر منحنی رشد با پزشک کودک است.",
          style = MaterialTheme.typography.bodySmall,
          color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
      }
    }

    Canvas(
      modifier =
        Modifier
          .fillMaxWidth()
          .height(110.dp),
    ) {
      val padX = 16.dp.toPx()
      val padY = 14.dp.toPx()
      val w = size.width - padX * 2f
      val h = size.height - padY * 2f

      for (i in 0..3) {
        val y = padY + (h / 3f) * i
        drawLine(color = gridColor, start = Offset(padX, y), end = Offset(padX + w, y), strokeWidth = 1.dp.toPx())
      }

      // Draw gentle WHO percentile bands (P15, P50, P85) as illustrative guides
      val pts = 6
      fun drawBand(offsetFraction: Float, color: Color, stroke: Float) {
        var prev = Offset(padX, padY + h * (0.85f - offsetFraction))
        for (i in 1..pts) {
          val x = padX + w * (i.toFloat() / pts)
          val y = padY + h * (0.85f - offsetFraction - (i.toFloat() / pts) * 0.45f)
          val next = Offset(x, y.coerceIn(padY, padY + h))
          drawLine(color = color, start = prev, end = next, strokeWidth = stroke, cap = StrokeCap.Round)
          prev = next
        }
      }
      drawBand(0.05f, skyAccent.copy(alpha = 0.35f), 2.dp.toPx())
      drawBand(0.20f, tealAccent, 3.dp.toPx())
      drawBand(0.35f, skyAccent.copy(alpha = 0.35f), 2.dp.toPx())
    }

    Row(
      modifier = Modifier.fillMaxWidth(),
      horizontalArrangement = Arrangement.spacedBy(8.dp),
    ) {
      Surface(
        color = manoCardSurface(),
        shape = RoundedCornerShape(12.dp),
        border = BorderStroke(1.dp, manoBorderColor()),
        modifier = Modifier.weight(1f),
      ) {
        Column(modifier = Modifier.padding(10.dp)) {
          Text("وزن ثبت‌شده", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
          Text(
            text = childWeight?.let { "${FeverDoseCalculatorEngine.formatPersianDecimal(it)} کیلوگرم" } ?: "ثبت نشده",
            style = MaterialTheme.typography.titleSmall,
            fontWeight = FontWeight.Bold,
            color = tealAccent,
          )
          Text(
            text = "میانه مرجع: ${FeverDoseCalculatorEngine.formatPersianDecimal(referenceWeightKg)} کیلوگرم",
            style = MaterialTheme.typography.labelSmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
          )
        }
      }
      Surface(
        color = manoCardSurface(),
        shape = RoundedCornerShape(12.dp),
        border = BorderStroke(1.dp, manoBorderColor()),
        modifier = Modifier.weight(1f),
      ) {
        Column(modifier = Modifier.padding(10.dp)) {
          Text("قد فعلی", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
          Text(
            text = heightVal?.let { "${FeverDoseCalculatorEngine.formatPersianDecimal(it)} سانتی‌متر" } ?: "ثبت نشده",
            style = MaterialTheme.typography.titleSmall,
            fontWeight = FontWeight.Bold,
            color = skyAccent,
          )
          Text(
            text = "از دفتر رشد قابل ثبت است",
            style = MaterialTheme.typography.labelSmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
          )
        }
      }
    }

    TextButton(
      onClick = onOpen3DWeighingGuide,
      modifier = Modifier.minimumInteractiveComponentSize(),
    ) {
      Text("آموزش اصولی توزین، مکمل و مراقبت رشد")
    }
  }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun FeverDoseTimelineCard(
  focusTemperatureEntry: Boolean,
  onTemperatureEntryFocused: () -> Unit,
  snapshot: FeverDoseTimelineSnapshot,
  childProfile: ChildProfileDemo?,
  isCloudSynced: Boolean,
  onSaveTempLog: (tempCelsius: Float, siteFa: String, timeLabelFa: String, caregiverFa: String, noteFa: String, onDone: () -> Unit) -> Unit,
  onDeleteTempLog: (id: String, isCloud: Boolean) -> Unit,
  onDeleteDoseLog: (id: String, isCloud: Boolean) -> Unit,
  onOpenUrgentDoctorGuide: () -> Unit,
  selectedSymptomFlow: SymptomFlow?,
  savedVisitDraftsCount: Int,
  onOpenVisitDraftStudio: () -> Unit,
  modifier: Modifier = Modifier,
) {
  val context = LocalContext.current
  val clinicalReview = remember(context) { ClinicalRuleReview.inspect(runCatching { context.assets.open("fever-rule-review.json").bufferedReader().use { it.readText() } }.getOrNull()) }
  val tempFocusRequester = remember { FocusRequester() }
  var tempText by remember { mutableStateOf("") }
  var selectedSite by remember { mutableStateOf("زیربغلی") }
  var caregiverText by remember { mutableStateOf("مادر / پدر") }
  var noteText by remember { mutableStateOf("") }
  var errorFa by remember { mutableStateOf<String?>(null) }

  LaunchedEffect(focusTemperatureEntry) {
    if (focusTemperatureEntry) {
      runCatching { tempFocusRequester.requestFocus() }
      onTemperatureEntryFocused()
    }
  }

  val dangerAccent = manoSemanticAccent(CoralCare, DarkCoral)
  val tealAccent = manoSemanticAccent(DeepTeal, DarkPrimary)
  val skyAccent = manoSemanticAccent(SkyCare, DarkSky)
  val emeraldAccent = manoSemanticAccent(SuccessEmerald, DarkSage)
  val cooldownStatuses = remember(snapshot) { FeverDoseTimelineEngine.evaluateCooldownStatuses(snapshot) }
  val activeDuplicateWarnings = remember(cooldownStatuses) {
    cooldownStatuses.mapNotNull { it.duplicateCaregiverWarningFa }
  }

  SectionCard(modifier = modifier.testTag("fever_dose_timeline_card")) {
    Row(
      modifier = Modifier.fillMaxWidth(),
      verticalAlignment = Alignment.CenterVertically,
      horizontalArrangement = Arrangement.spacedBy(8.dp),
    ) {
      Icon(Icons.Rounded.DeviceThermostat, contentDescription = null, tint = dangerAccent)
      Column(modifier = Modifier.weight(1f)) {
        Text("دفترچه خط زمانی تب و دارو (۲۴ ساعت اخیر)", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
        Text(
          text =
            "نوبت‌های ۲۴س: ${PersianNormalizer.toPersianDigits(snapshot.doseCount24h.toString())} • " +
              (snapshot.peakTemp24h?.let { "بیشینه دما: ${FeverDoseTimelineEngine.formatTempC(it)}" } ?: "دمایی ثبت نشده"),
          style = MaterialTheme.typography.bodySmall,
          color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
      }
    }

    Column(
      modifier = Modifier.fillMaxWidth().testTag("fever_next_dose_cooldown_card"),
      verticalArrangement = Arrangement.spacedBy(8.dp),
    ) {
      cooldownStatuses.forEach { st ->
        val isCoolingDown = st.minutesRemaining > 0 || st.dosesLast24h >= st.maxDoses24h || st.duplicateCaregiverWarningFa != null
        val cardAccent = if (isCoolingDown) dangerAccent else if (st.medicationKey == "acetaminophen") tealAccent else skyAccent
        Surface(
          color = manoCardSurface(),
          shape = RoundedCornerShape(12.dp),
          border = BorderStroke(1.dp, if (isCoolingDown) dangerAccent.copy(alpha = 0.5f) else manoBorderColor()),
          modifier = Modifier.fillMaxWidth().testTag("next_safe_dose_${st.medicationKey}"),
        ) {
          Column(
            modifier = Modifier.padding(10.dp),
            verticalArrangement = Arrangement.spacedBy(4.dp),
          ) {
            Row(
              modifier = Modifier.fillMaxWidth(),
              horizontalArrangement = Arrangement.SpaceBetween,
              verticalAlignment = Alignment.CenterVertically,
            ) {
              Text(
                text = st.medFamilyLabelFa,
                style = MaterialTheme.typography.labelLarge,
                fontWeight = FontWeight.Bold,
                color = cardAccent,
              )
              Text(
                text = "${PersianNormalizer.toPersianDigits(st.dosesLast24h.toString())} از ${PersianNormalizer.toPersianDigits(st.maxDoses24h.toString())} نوبت (۲۴س)",
                style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
              )
            }
            Text(
              text = st.statusMessageFa,
              style = MaterialTheme.typography.bodySmall,
              color = if (isCoolingDown) dangerAccent else MaterialTheme.colorScheme.onSurfaceVariant,
            )
            if (st.dosesLast24h > 0) {
              Text(formatRecordedMassFa(st.recordedMass), style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
              Text(formatRecordedWeightMassFa(st.recordedWeightMass), style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
            if (st.nextSafeDoseTimeLabelFa != null) {
              Text(
                text = "پایان حداقل فاصله زمانی: ساعت ${st.nextSafeDoseTimeLabelFa}؛ مجوز مصرف نیست",
                style = MaterialTheme.typography.labelMedium,
                fontWeight = FontWeight.ExtraBold,
                color = dangerAccent,
              )
            } else if (st.dosesLast24h > 0 && st.dosesLast24h < st.maxDoses24h) {
              Text(
                text = if (isCoolingDown) "پیش از نوبت دیگر با پزشک یا داروساز هماهنگ کنید" else "فقط زمان بررسی شده؛ ایمنی دوز تأیید نشده",
                style = MaterialTheme.typography.labelSmall,
                fontWeight = FontWeight.Bold,
                color = if (isCoolingDown) dangerAccent else MaterialTheme.colorScheme.onSurfaceVariant,
              )
            }
          }
        }
      }
    }

    Text(
      text = "جدول فقط زمان و تعداد ثبت‌ها را بررسی می‌کند؛ مقدار کل، غلظت، وزن و تداخلات تأیید نشده‌اند.",
      style = MaterialTheme.typography.bodySmall,
      color = MaterialTheme.colorScheme.onSurfaceVariant,
    )

    Text(clinicalReview.noticeFa, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.testTag("clinical_rule_review_notice"))

    if (activeDuplicateWarnings.isNotEmpty()) {
      SeverityAlert(
        severity = AlertSeverity.DANGER,
        title = "محافظت دوز تکراری بین مراقبان",
        body = activeDuplicateWarnings.joinToString("\n"),
        showCautionMascot = false,
        modifier = Modifier.testTag("duplicate_caregiver_guard_banner"),
      )
    }

    if (snapshot.hasFeverAlert) {
      SeverityAlert(
        severity = AlertSeverity.DANGER,
        title = "ثبت تب بالا در ۲۴ ساعت اخیر",
        body = "در نوزاد زیر ۳ ماه یا تب بالای ۳۹ درجه یا وجود بی‌حالی، فوراً راهنمای مراجعه به پزشک را ببینید.",
        showCautionMascot = true,
      )
      OutlinedButton(
        onClick = onOpenUrgentDoctorGuide,
        modifier = Modifier.fillMaxWidth().minimumInteractiveComponentSize(),
      ) {
        Icon(Icons.Rounded.LocalHospital, contentDescription = null, modifier = Modifier.size(18.dp))
        Spacer(Modifier.width(6.dp))
        Text("خواندن علائم هشدار و زمان مراجعه به پزشک")
      }
    }

    OutlinedTextField(
      value = tempText,
      onValueChange = {
        tempText = it
        errorFa = null
      },
      label = { Text("دمای کودک به سانتی‌گراد (مثلاً 38.2)") },
      singleLine = true,
      keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
      modifier =
        Modifier
          .fillMaxWidth()
          .focusRequester(tempFocusRequester)
          .testTag("timeline_temp_input"),
    )

    FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
      listOf("زیربغلی", "پیشانی", "گوشی", "مقعدی").forEach { site ->
        FilterChip(
          selected = selectedSite == site,
          onClick = { selectedSite = site },
          label = { Text(site) },
        )
      }
    }

    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
      OutlinedTextField(
        value = caregiverText,
        onValueChange = { caregiverText = it },
        label = { Text("ثبت‌کننده") },
        singleLine = true,
        modifier = Modifier.weight(1f),
      )
      OutlinedTextField(
        value = noteText,
        onValueChange = { noteText = it },
        label = { Text("توضیح کوتاه") },
        singleLine = true,
        modifier = Modifier.weight(1f),
      )
    }

    if (errorFa != null) {
      Text(errorFa!!, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.error)
    }

    Button(
      onClick = {
        val parsed = ClinicalNumberInput.decimal(tempText)?.toFloat()
        if (parsed == null || parsed < 34.0f || parsed > 43.0f) {
          errorFa = "لطفاً دمای معتبر بین ۳۴ تا ۴۳ درجه وارد کنید."
        } else {
          val nowLabel = FeverDoseTimelineEngine.formatHourMinute(System.currentTimeMillis())
          onSaveTempLog(
            parsed,
            selectedSite,
            nowLabel,
            caregiverText.trim().ifBlank { "والد" },
            noteText.trim(),
          ) {
            tempText = ""
            noteText = ""
          }
        }
      },
      modifier = Modifier.fillMaxWidth().minimumInteractiveComponentSize().testTag("timeline_save_temp_btn"),
    ) {
      Icon(Icons.Rounded.Add, contentDescription = null, modifier = Modifier.size(18.dp))
      Spacer(Modifier.width(6.dp))
      Text(if (isCloudSynced) "ثبت دما و همگام‌سازی ابری" else "ثبت دمای جدید در خط زمانی")
    }

    if (snapshot.tempPoints.isNotEmpty()) {
      Text("اندازه‌های تب ثبت‌شده:", style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold)
      snapshot.tempPoints.reversed().take(4).forEach { point ->
        Row(
          modifier = Modifier.fillMaxWidth(),
          horizontalArrangement = Arrangement.SpaceBetween,
          verticalAlignment = Alignment.CenterVertically,
        ) {
          Text(
            text = "${FeverDoseTimelineEngine.formatTempC(point.tempCelsius)} (${point.siteFa}) • ساعت ${point.timeLabelFa}",
            style = MaterialTheme.typography.bodySmall,
            color = if (point.tempCelsius >= 38.5f) dangerAccent else tealAccent,
            modifier = Modifier.weight(1f),
          )
          IconButton(
            onClick = { onDeleteTempLog(point.id, point.isSyncedCloud) },
            modifier = Modifier.minimumInteractiveComponentSize(),
          ) {
            Icon(Icons.Rounded.DeleteOutline, contentDescription = "حذف دمای ثبت‌شده", tint = MaterialTheme.colorScheme.error)
          }
        }
      }
    }

    OutlinedButton(
      onClick = onOpenVisitDraftStudio,
      modifier = Modifier.fillMaxWidth().minimumInteractiveComponentSize().testTag("timeline_open_visit_draft_btn"),
    ) {
      Icon(Icons.Rounded.Summarize, contentDescription = null, modifier = Modifier.size(18.dp))
      Spacer(Modifier.width(6.dp))
      Text("آماده‌سازی خلاصه ویزیت پزشک (${PersianNormalizer.toPersianDigits(savedVisitDraftsCount.toString())} پیش‌نویس)")
    }
  }
}

@Composable
fun ScientificHealthProductComparisonSection(
  modifier: Modifier = Modifier,
) {
  val tealAccent = manoSemanticAccent(DeepTeal, DarkPrimary)
  val rows =
    remember {
      listOf(
        Triple("قطره استامینوفن ۱۰۰mg/1mL", "نوزاد و شیرخوار (فقط با دستور در زیر ۳ ماه)", "حجم کم و دقیق با سرنگ مدرج؛ هرگز با شربت جابه‌جا نشود."),
        Triple("شربت استامینوفن ۱۲۰mg/5mL", "کودکان بالای ۳ ماه", "غلظت استاندارد داروخانه‌ای؛ حتماً برچسب ۵mL کنترل شود."),
        Triple("سوسپانسیون ایبوپروفن ۱۰۰mg/5mL", "فقط ۶ ماه به بالا (با شیر یا غذا)", "در کم‌آبی، اسهال شدید یا آسم بدون نظر پزشک استفاده نشود."),
      )
    }

  SectionCard(modifier = modifier.testTag("product_comparison_section")) {
    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
      Icon(Icons.AutoMirrored.Rounded.CompareArrows, contentDescription = null, tint = tealAccent)
      Text("مقایسه علمی اشکال و غلظت‌های رایج داروهای تب‌بر", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
    }
    Text(
      text = "تفاوت اصلی میان قطره و شربت در غلظت ماده مؤثر است؛ همیشه میلی‌گرم بر میلی‌لیتر روی جعبه را مقایسه کنید.",
      style = MaterialTheme.typography.bodySmall,
      color = MaterialTheme.colorScheme.onSurfaceVariant,
    )
    rows.forEach { (title, ageRule, caution) ->
      Surface(
        color = manoCardSurface(),
        shape = RoundedCornerShape(14.dp),
        border = BorderStroke(1.dp, manoBorderColor()),
        modifier = Modifier.fillMaxWidth(),
      ) {
        Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
          Text(title, style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold, color = tealAccent)
          Text("رده مجاز آموزشی: $ageRule", style = MaterialTheme.typography.labelMedium)
          Text(caution, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
      }
    }
  }
}
