package com.example.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.Checkbox
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.example.domain.model.GrowthMeasurement
import com.example.domain.util.ChildSex
import com.example.domain.util.ClinicalNumberInput
import com.example.domain.util.GrowthMetric
import com.example.domain.util.WhoGrowthAssessment
import com.example.domain.util.WhoGrowthStandardsEngine
import java.util.Locale

private data class NativeGrowthTrendPoint(
  val metric: GrowthMetric,
  val sex: ChildSex,
  val ageMonths: Double,
  val measuredValue: Double,
)

/** Converts persisted GrowthMeasurement entries with explicit age and matching sex into plottable trend points. */
internal fun extractPlottableTrendPoints(
  history: List<GrowthMeasurement>,
  metric: GrowthMetric,
  sex: ChildSex?,
): List<Pair<Double, Double>> {
  if (sex == null) return emptyList()
  return history
    .asSequence()
    .filter { it.sexId == sex.id }
    .mapNotNull { entry ->
      val ageMonths = entry.ageMonthsAtMeasurement ?: return@mapNotNull null
      if (!ageMonths.isFinite() || ageMonths !in 0.0..metric.maxAgeMonths) return@mapNotNull null
      val value = when (metric) {
        GrowthMetric.WEIGHT_FOR_AGE -> entry.weightKg.takeIf { it > 0.0 }
        GrowthMetric.HEIGHT_FOR_AGE -> entry.heightCm?.takeIf { it > 0.0 }
        GrowthMetric.HEAD_CIRCUMFERENCE_FOR_AGE -> entry.headCircumferenceCm?.takeIf { it > 0.0 }
      } ?: return@mapNotNull null
      if (!value.isFinite() || value !in metric.minValid..metric.maxValid) return@mapNotNull null
      ageMonths to value
    }
    .sortedBy { it.first }
    .toList()
}

/** Educational comparison against WHO 2006 LMS tables. Never infer the child's sex, age or measurement. */
internal fun assessExplicitGrowthMeasurement(
  metric: GrowthMetric,
  sex: ChildSex?,
  ageText: String,
  measuredText: String,
  methodConfirmed: Boolean,
): WhoGrowthAssessment? {
  val age = ClinicalNumberInput.decimal(ageText) ?: return null
  val value = ClinicalNumberInput.decimal(measuredText) ?: return null
  if (sex == null || !methodConfirmed) return null
  return WhoGrowthStandardsEngine.evaluate(metric, sex, age, value)
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
internal fun NativeWhoGrowthChartCard(
  modifier: Modifier = Modifier,
  history: List<GrowthMeasurement> = emptyList(),
  onSaveTrendPoint: ((GrowthMetric, ChildSex, Double, Double) -> Unit)? = null,
) {
  var metric by remember { mutableStateOf(GrowthMetric.WEIGHT_FOR_AGE) }
  var sex by remember { mutableStateOf<ChildSex?>(null) }
  var ageText by remember { mutableStateOf("") }
  var measuredText by remember { mutableStateOf("") }
  var confirmed by remember(metric, sex, ageText, measuredText) { mutableStateOf(false) }
  var savedMessage by remember(metric, sex, ageText, measuredText) { mutableStateOf<String?>(null) }
  val sessionTrendPoints = remember { mutableStateListOf<NativeGrowthTrendPoint>() }
  val age = ClinicalNumberInput.decimal(ageText)
  val validAge = age != null && age in 0.0..metric.maxAgeMonths
  val assessment = remember(metric, sex, ageText, measuredText, confirmed) {
    assessExplicitGrowthMeasurement(metric, sex, ageText, measuredText, confirmed)
  }
  val persistedTrend = remember(history, metric, sex) {
    extractPlottableTrendPoints(history, metric, sex).map { (m, v) ->
      NativeGrowthTrendPoint(metric = metric, sex = sex!!, ageMonths = m, measuredValue = v)
    }
  }
  val matchingTrend = remember(persistedTrend, sessionTrendPoints.toList(), metric, sex) {
    val sessionForMetric = sessionTrendPoints.filter {
      it.metric == metric && it.sex == sex && it.ageMonths in 0.0..metric.maxAgeMonths
    }
    (persistedTrend + sessionForMetric)
      .distinctBy { "${String.format(Locale.US, "%.2f", it.ageMonths)}_${String.format(Locale.US, "%.2f", it.measuredValue)}" }
      .sortedBy { it.ageMonths }
  }

  val method = when {
    metric == GrowthMetric.WEIGHT_FOR_AGE -> "وزن اندازه‌گیری‌شده با ترازوی مناسب"
    metric == GrowthMetric.HEAD_CIRCUMFERENCE_FOR_AGE -> "دور سر با متر غیرکشسان (۰ تا ۲۴ ماه)"
    !validAge -> "ابتدا سن دقیق را وارد کنید"
    age!! < 24.0 -> "طول بدن خوابیده"
    else -> "قد ایستاده بدون کفش"
  }

  SectionCard(modifier = modifier.testTag("native_who_growth_card")) {
    Text("مقایسه آموزشی با مرجع رشد WHO", style = MaterialTheme.typography.titleMedium)
    Text(
      if (metric == GrowthMetric.HEAD_CIRCUMFERENCE_FOR_AGE) {
        "دور سر برای سن ویژه ۰ تا ۲۴ ماه؛ تقریب جداول ماهانه LMS، نه تشخیص پزشکی. فقط ثبت‌هایی که سن دقیق و جنسیت دارند روی خط روند رسم می‌شوند."
      } else {
        "برای ۰ تا ۶۰ ماه؛ تقریب جداول ماهانه LMS، نه الگوریتم روزانه WHO Anthro یا تشخیص پزشکی. فقط ثبت‌هایی که سن دقیق و جنسیت دارند روی خط روند رسم می‌شوند."
      },
      style = MaterialTheme.typography.bodySmall,
    )
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
      ChildSex.entries.forEach { option ->
        FilterChip(
          selected = sex == option,
          onClick = { sex = option },
          label = { Text(option.labelFa) },
          modifier = Modifier.testTag("native_who_sex_${option.id}"),
        )
      }
    }
    FlowRow(
      horizontalArrangement = Arrangement.spacedBy(8.dp),
      verticalArrangement = Arrangement.spacedBy(4.dp),
    ) {
      GrowthMetric.entries.forEach { option ->
        FilterChip(
          selected = metric == option,
          onClick = {
            if (metric != option) measuredText = ""
            metric = option
          },
          label = { Text(option.shortLabelFa) },
          modifier = Modifier.testTag("native_who_metric_${option.id}"),
        )
      }
    }
    ManoInput(
      value = ageText,
      onValueChange = { ageText = it },
      label = "سن هنگام اندازه‌گیری (۰ تا ${metric.maxAgeMonths.toInt()} ماه)",
      singleLine = true,
      forceLtrValue = true,
      keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
      testTag = "native_who_age",
    )
    ManoInput(
      value = measuredText,
      onValueChange = { measuredText = it },
      label = when (metric) {
        GrowthMetric.WEIGHT_FOR_AGE -> "وزن واقعی (kg)"
        GrowthMetric.HEAD_CIRCUMFERENCE_FOR_AGE -> "دور سر واقعی (cm)"
        GrowthMetric.HEIGHT_FOR_AGE -> "طول یا قد واقعی (cm)"
      },
      singleLine = true,
      forceLtrValue = true,
      keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
      testTag = "native_who_value",
    )
    Row(verticalAlignment = Alignment.CenterVertically) {
      Checkbox(
        checked = confirmed,
        onCheckedChange = { confirmed = it },
        enabled = sex != null && validAge && measuredText.isNotBlank(),
        modifier = Modifier.testTag("native_who_confirm"),
      )
      Text("سن، جنس و مقدار مربوط به همان کودک و همان نوبت است؛ روش: $method", style = MaterialTheme.typography.bodySmall)
    }
    if (assessment == null) {
      if (sex != null && persistedTrend.isNotEmpty()) {
        Text(
          "نقاط ذخیره‌شده قبلی روی دستگاه برای این شاخص: ${persistedTrend.size} مورد.",
          style = MaterialTheme.typography.labelSmall,
          color = MaterialTheme.colorScheme.primary,
          modifier = Modifier.testTag("native_who_saved_count"),
        )
      }
      Text("برای نمایش صدک تخمینی، سن معتبر، جنس، مقدار واقعی و روش اندازه‌گیری را تأیید کنید.", modifier = Modifier.testTag("native_who_blocked"))
    } else {
      NativeReferencePlot(assessment = assessment, trendPoints = matchingTrend)
      Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.spacedBy(8.dp),
      ) {
        ManoButton(
          text = if (onSaveTrendPoint != null) {
            "ذخیره دائمی و رسم روند (${matchingTrend.size})"
          } else {
            "افزودن به خط روند (${matchingTrend.size})"
          },
          onClick = {
            if (onSaveTrendPoint != null) {
              onSaveTrendPoint(assessment.metric, assessment.sex, assessment.ageMonths, assessment.measuredValue)
              savedMessage = "این اندازه در سابقه دستگاه ذخیره شد و پس از بسته شدن برنامه باقی می‌ماند."
            } else {
              sessionTrendPoints.add(
                NativeGrowthTrendPoint(
                  metric = assessment.metric,
                  sex = assessment.sex,
                  ageMonths = assessment.ageMonths,
                  measuredValue = assessment.measuredValue,
                ),
              )
            }
          },
          variant = ManoButtonVariant.Secondary,
          modifier = Modifier.weight(1f),
          testTag = "native_who_add_trend_point",
        )
        if (onSaveTrendPoint == null && sessionTrendPoints.any { it.metric == assessment.metric && it.sex == assessment.sex }) {
          ManoButton(
            text = "پاک کردن روند",
            onClick = {
              sessionTrendPoints.removeAll { it.metric == assessment.metric && it.sex == assessment.sex }
            },
            variant = ManoButtonVariant.Outlined,
            testTag = "native_who_clear_trend",
          )
        }
      }
      savedMessage?.let {
        Text(it, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.primary)
      }
      Text(
        "صدک تخمینی: ${String.format(Locale.US, "%.1f", assessment.percentile)} — Z: ${String.format(Locale.US, "%.2f", assessment.zScore)}",
        style = MaterialTheme.typography.titleSmall,
        modifier = Modifier.testTag("native_who_result"),
      )
      Text(assessment.guidanceFa, style = MaterialTheme.typography.bodySmall)
      Text("این مقایسه تأیید سلامت کودک نیست. تغییر روند رشد یا نگرانی خانواده باید با پزشک بررسی شود.", style = MaterialTheme.typography.bodySmall)
    }
    Text("منبع: WHO Child Growth Standards (2006)، جداول ماهانه وزن، طول/قد و دور سر (۰ تا ۲۴ ماه).", style = MaterialTheme.typography.labelSmall)
  }
}

@Composable
private fun NativeReferencePlot(
  assessment: WhoGrowthAssessment,
  trendPoints: List<NativeGrowthTrendPoint>,
) {
  val metric = assessment.metric
  val sex = assessment.sex
  // Avoid connecting length to standing-height curves across the 24-month boundary.
  val start = if (metric == GrowthMetric.HEIGHT_FOR_AGE && assessment.ageMonths >= 24.0) 24.0 else 0.0
  val end = when {
    metric == GrowthMetric.HEAD_CIRCUMFERENCE_FOR_AGE -> 24.0
    metric == GrowthMetric.HEIGHT_FOR_AGE && assessment.ageMonths < 24.0 -> 23.999999
    else -> 60.0
  }
  val curves = remember(metric, sex, start, end) {
    WhoGrowthStandardsEngine.buildCurves(metric, sex, start, end, 1.0)
  }
  val segmentTrend = remember(trendPoints, start, end) {
    trendPoints.filter { it.ageMonths in start..end }.sortedBy { it.ageMonths }
  }
  val lower = minOf(
    curves.p3.minOrNull()!!,
    assessment.measuredValue,
    segmentTrend.minOfOrNull { it.measuredValue } ?: assessment.measuredValue,
  )
  val upper = maxOf(
    curves.p97.maxOrNull()!!,
    assessment.measuredValue,
    segmentTrend.maxOfOrNull { it.measuredValue } ?: assessment.measuredValue,
  )
  val padding = ((upper - lower) * 0.08).coerceAtLeast(0.1)
  val low = lower - padding
  val high = upper + padding
  val primary = MaterialTheme.colorScheme.primary
  val secondary = MaterialTheme.colorScheme.onSurfaceVariant
  val grid = MaterialTheme.colorScheme.outlineVariant
  val marker = MaterialTheme.colorScheme.tertiary
  val trendColor = MaterialTheme.colorScheme.secondary
  Text("محور عمودی: ${metric.unitFa} — P3، P15، P50، P85، P97", style = MaterialTheme.typography.labelSmall)
  Canvas(Modifier.fillMaxWidth().height(190.dp).padding(8.dp).testTag("native_who_plot")) {
    fun point(month: Double, value: Double): Offset {
      val x = ((month - start) / (end - start)).coerceIn(0.0, 1.0).toFloat() * size.width
      val y = (1.0 - (value - low) / (high - low)).toFloat() * size.height
      return Offset(x, y)
    }
    for (i in 0..4) {
      val y = size.height * i / 4
      drawLine(grid, Offset(0f, y), Offset(size.width, y), 1.dp.toPx())
    }
    val lines = listOf(curves.p3, curves.p15, curves.p50, curves.p85, curves.p97)
    lines.forEachIndexed { index, values ->
      for (i in 1 until curves.agesMonths.size) {
        drawLine(
          color = if (index == 2) primary else secondary,
          start = point(curves.agesMonths[i - 1], values[i - 1]),
          end = point(curves.agesMonths[i], values[i]),
          strokeWidth = if (index == 2) 2.dp.toPx() else 1.dp.toPx(),
        )
      }
    }
    // Chronological trend polyline for saved points in this segment
    for (i in 1 until segmentTrend.size) {
      drawLine(
        color = trendColor,
        start = point(segmentTrend[i - 1].ageMonths, segmentTrend[i - 1].measuredValue),
        end = point(segmentTrend[i].ageMonths, segmentTrend[i].measuredValue),
        strokeWidth = 2.4.dp.toPx(),
        cap = StrokeCap.Round,
      )
    }
    segmentTrend.forEach { pt ->
      drawCircle(trendColor, 4.dp.toPx(), point(pt.ageMonths, pt.measuredValue))
    }
    drawCircle(marker, 5.dp.toPx(), point(assessment.ageMonths, assessment.measuredValue))
  }
  Text("محور افقی: ${start.toInt()} تا ${if (metric == GrowthMetric.HEAD_CIRCUMFERENCE_FOR_AGE) "۲۴" else if (end < 24.0) "کمتر از ۲۴" else "۶۰"} ماه — خط روند: نقاط ذخیره‌شده", style = MaterialTheme.typography.labelSmall)
}
