package com.example.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.Arrangement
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
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.example.domain.util.ChildSex
import com.example.domain.util.ClinicalNumberInput
import com.example.domain.util.GrowthMetric
import com.example.domain.util.WhoGrowthAssessment
import com.example.domain.util.WhoGrowthStandardsEngine
import java.util.Locale

/** Educational, session-only comparison. Never infer the child's sex, age or measurement. */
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

@Composable
internal fun NativeWhoGrowthChartCard(modifier: Modifier = Modifier) {
  var metric by remember { mutableStateOf(GrowthMetric.WEIGHT_FOR_AGE) }
  var sex by remember { mutableStateOf<ChildSex?>(null) }
  var ageText by remember { mutableStateOf("") }
  var measuredText by remember { mutableStateOf("") }
  var confirmed by remember(metric, sex, ageText, measuredText) { mutableStateOf(false) }
  val age = ClinicalNumberInput.decimal(ageText)
  val validAge = age != null && age in 0.0..60.0
  val assessment = remember(metric, sex, ageText, measuredText, confirmed) {
    assessExplicitGrowthMeasurement(metric, sex, ageText, measuredText, confirmed)
  }
  val method = when {
    metric == GrowthMetric.WEIGHT_FOR_AGE -> "وزن اندازه‌گیری‌شده با ترازوی مناسب"
    !validAge -> "ابتدا سن دقیق را وارد کنید"
    age!! < 24.0 -> "طول بدن خوابیده"
    else -> "قد ایستاده بدون کفش"
  }

  SectionCard(modifier = modifier.testTag("native_who_growth_card")) {
    Text("مقایسه آموزشی با مرجع رشد WHO", style = MaterialTheme.typography.titleMedium)
    Text("برای ۰ تا ۶۰ ماه؛ تقریب جداول ماهانه LMS، نه الگوریتم روزانه WHO Anthro یا تشخیص پزشکی. برای نوزاد نارس، تفسیر سن اصلاح‌شده با پزشک است.", style = MaterialTheme.typography.bodySmall)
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
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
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
      label = "سن هنگام اندازه‌گیری (ماه)",
      singleLine = true,
      forceLtrValue = true,
      keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
      testTag = "native_who_age",
    )
    ManoInput(
      value = measuredText,
      onValueChange = { measuredText = it },
      label = if (metric == GrowthMetric.WEIGHT_FOR_AGE) "وزن واقعی (kg)" else "طول یا قد واقعی (cm)",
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
      Text("برای نمایش صدک تخمینی، سن معتبر، جنس، مقدار واقعی و روش اندازه‌گیری را تأیید کنید.", modifier = Modifier.testTag("native_who_blocked"))
    } else {
      NativeReferencePlot(assessment)
      Text(
        "صدک تخمینی: ${String.format(Locale.US, "%.1f", assessment.percentile)} — Z: ${String.format(Locale.US, "%.2f", assessment.zScore)}",
        style = MaterialTheme.typography.titleSmall,
        modifier = Modifier.testTag("native_who_result"),
      )
      Text(assessment.guidanceFa, style = MaterialTheme.typography.bodySmall)
      Text("این مقایسه تأیید سلامت کودک نیست. تغییر روند رشد یا نگرانی خانواده باید با پزشک بررسی شود.", style = MaterialTheme.typography.bodySmall)
    }
    Text("منبع: WHO Child Growth Standards (2006)، جداول ماهانه وزن و طول/قد برای سن.", style = MaterialTheme.typography.labelSmall)
  }
}

@Composable
private fun NativeReferencePlot(assessment: WhoGrowthAssessment) {
  val metric = assessment.metric
  val sex = assessment.sex
  // Avoid connecting length to standing-height curves across the 24-month boundary.
  val start = if (metric == GrowthMetric.HEIGHT_FOR_AGE && assessment.ageMonths >= 24.0) 24.0 else 0.0
  val end = if (metric == GrowthMetric.HEIGHT_FOR_AGE && assessment.ageMonths < 24.0) 23.999999 else 60.0
  val curves = remember(metric, sex, start, end) {
    WhoGrowthStandardsEngine.buildCurves(metric, sex, start, end, 1.0)
  }
  val lower = minOf(curves.p3.minOrNull()!!, assessment.measuredValue)
  val upper = maxOf(curves.p97.maxOrNull()!!, assessment.measuredValue)
  val padding = ((upper - lower) * 0.08).coerceAtLeast(0.1)
  val low = lower - padding
  val high = upper + padding
  val primary = MaterialTheme.colorScheme.primary
  val secondary = MaterialTheme.colorScheme.onSurfaceVariant
  val grid = MaterialTheme.colorScheme.outlineVariant
  val marker = MaterialTheme.colorScheme.tertiary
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
    drawCircle(marker, 5.dp.toPx(), point(assessment.ageMonths, assessment.measuredValue))
  }
  Text("محور افقی: ${start.toInt()} تا ${if (end < 24.0) "کمتر از ۲۴" else "۶۰"} ماه — نقطه: اندازه‌گیری واردشده", style = MaterialTheme.typography.labelSmall)
}
