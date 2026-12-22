package com.example.ui.components

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.domain.util.FeverDoseCalculatorEngine
import com.example.domain.util.FeverDoseTimelineEngine
import com.example.domain.util.PersianNormalizer
import com.example.ui.theme.CautionAmber
import com.example.ui.theme.CoralCare
import com.example.ui.theme.DarkCoral
import com.example.ui.theme.DarkGold
import com.example.ui.theme.DarkPrimary
import com.example.ui.theme.DarkSage
import com.example.ui.theme.DarkSky
import com.example.ui.theme.DeepTeal
import com.example.ui.theme.ManoMotion
import com.example.ui.theme.ManoTheme
import com.example.ui.theme.SageCare
import com.example.ui.theme.SkyCare
import com.example.ui.theme.manoBorderColor
import com.example.ui.theme.manoCardSurface
import com.example.ui.theme.manoSemanticAccent

@Immutable
data class OrbitalMetrics(
  val stageWidthDp: Float,
  val stageHeightDp: Float,
  val orbitRadiusDp: Float,
  val radialClearanceToOrbitDp: Float,
  val mascotRadiusDp: Float,
  val mascotDiameterDp: Float,
  val goldenInnerRingRadiusDp: Float,
  val outerHaloRingRadiusDp: Float,
  val nodeWidthDp: Float,
  val nodeHeightDp: Float,
  val medallionDiameterDp: Float,
)

object GoldenOrbitalGeometry {
  const val GOLDEN_RATIO = 1.6180339f

  fun calculate(
    availableWidthDp: Float,
    maxNodeFloatDp: Float = 2.2f,
    maxMascotFloatDp: Float = 5.0f,
  ): OrbitalMetrics {
    val stageWidth = availableWidthDp.coerceIn(320f, 520f)
    val nodeWidth = (stageWidth * 0.20f).coerceIn(72f, 92f)
    val nodeHeight = (nodeWidth * 0.92f).coerceIn(66f, 84f)
    val medallionDiameter = (nodeWidth * 0.62f).coerceIn(44f, 56f)

    // Keep orbit large enough to prevent node-node or node-mascot overlap at any drag angle on 360dp phones
    // while keeping node bounds cleanly inside the stage horizontally.
    val maxOrbitForStage = stageWidth / 2f - nodeWidth / 2f - 6f
    val minOrbitForClearance = (nodeWidth * 1.82f + maxNodeFloatDp + maxMascotFloatDp).coerceAtMost(maxOrbitForStage)
    val orbitRadius = (stageWidth * 0.372f).coerceIn(minOrbitForClearance, maxOrbitForStage)

    // Exact golden-ratio nesting:
    // orbitRadius / radialClearanceToOrbit == phi
    // radialClearanceToOrbit / mascotRadius == phi
    // orbitRadius / goldenInnerRingRadius == phi
    val radialClearance = orbitRadius / GOLDEN_RATIO
    val mascotRadius = radialClearance / GOLDEN_RATIO
    val mascotDiameter = mascotRadius * 2f
    val goldenInnerRing = orbitRadius / GOLDEN_RATIO
    val outerHaloRing = orbitRadius * 1.09f
    val stageHeight = orbitRadius * 2f + nodeHeight + maxNodeFloatDp * 2f + 14f

    return OrbitalMetrics(
      stageWidthDp = stageWidth,
      stageHeightDp = stageHeight,
      orbitRadiusDp = orbitRadius,
      radialClearanceToOrbitDp = radialClearance,
      mascotRadiusDp = mascotRadius,
      mascotDiameterDp = mascotDiameter,
      goldenInnerRingRadiusDp = goldenInnerRing,
      outerHaloRingRadiusDp = outerHaloRing,
      nodeWidthDp = nodeWidth,
      nodeHeightDp = nodeHeight,
      medallionDiameterDp = medallionDiameter,
    )
  }
}

@Immutable
data class DashboardHealthSummaryState(
  val vaccineAdministeredCount: Int,
  val vaccineTotalCoreCount: Int,
  val vaccineCaptionFa: String,
  val milestonesCheckedCount: Int,
  val milestonesTotalCount: Int,
  val ageBandLabelFa: String,
  val medSafetyCheckedCount: Int,
  val medSafetyTotalCount: Int,
  val medSafetyAllCriticalReady: Boolean,
  val latestTempCelsius: Float?,
)

@Composable
fun ManoDashboardHealthSummaryCard(
  state: DashboardHealthSummaryState,
  onOpenVaccines: () -> Unit,
  onOpenGrowth: () -> Unit,
  onOpenMedicationSafety: () -> Unit,
  onOpenFeverTimeline: () -> Unit,
  modifier: Modifier = Modifier,
) {
  val spacing = ManoTheme.spacing
  val tealAccent = manoSemanticAccent(DeepTeal, DarkPrimary)
  val sageAccent = manoSemanticAccent(SageCare, DarkSage)
  val skyAccent = manoSemanticAccent(SkyCare, DarkSky)
  val tempAccent =
    if ((state.latestTempCelsius ?: 0f) >= 38.0f) manoSemanticAccent(CoralCare, DarkCoral)
    else manoSemanticAccent(CautionAmber, DarkGold)

  val vaccineRatio =
    if (state.vaccineTotalCoreCount > 0) (state.vaccineAdministeredCount.toFloat() / state.vaccineTotalCoreCount).coerceIn(0f, 1f)
    else 0f
  val milestoneRatio =
    if (state.milestonesTotalCount > 0) (state.milestonesCheckedCount.toFloat() / state.milestonesTotalCount).coerceIn(0f, 1f)
    else 0f
  val safetyRatio =
    if (state.medSafetyTotalCount > 0) (state.medSafetyCheckedCount.toFloat() / state.medSafetyTotalCount).coerceIn(0f, 1f)
    else 0f

  SectionCard(
    modifier = modifier.padding(horizontal = spacing.screenHorizontal).testTag("home_health_summary_card"),
  ) {
    Text(
      text = "نمای سریع وضعیت سلامت کودک",
      style = MaterialTheme.typography.titleMedium,
      fontWeight = FontWeight.Bold,
    )
    Row(
      modifier = Modifier.fillMaxWidth(),
      horizontalArrangement = Arrangement.spacedBy(8.dp),
    ) {
      SummaryMetricTile(
        titleFa = "واکسن‌ها",
        valueFa =
          "${PersianNormalizer.toPersianDigits(state.vaccineAdministeredCount.toString())} از ${PersianNormalizer.toPersianDigits(state.vaccineTotalCoreCount.toString())}",
        captionFa = state.vaccineCaptionFa.ifBlank { "تقویم کشوری" },
        progress = vaccineRatio,
        accentColor = sageAccent,
        onClick = onOpenVaccines,
        testTag = "summary_tile_vaccines",
        staggerIndex = 0,
        modifier = Modifier.weight(1f),
      )
      SummaryMetricTile(
        titleFa = "تکامل (${state.ageBandLabelFa})",
        valueFa =
          "${PersianNormalizer.toPersianDigits(state.milestonesCheckedCount.toString())} از ${PersianNormalizer.toPersianDigits(state.milestonesTotalCount.toString())}",
        captionFa = "مهارت‌های رشد",
        progress = milestoneRatio,
        accentColor = skyAccent,
        onClick = onOpenGrowth,
        testTag = "summary_tile_growth",
        staggerIndex = 1,
        modifier = Modifier.weight(1f),
      )
    }
    Row(
      modifier = Modifier.fillMaxWidth(),
      horizontalArrangement = Arrangement.spacedBy(8.dp),
    ) {
      SummaryMetricTile(
        titleFa = "ایمنی دارو",
        valueFa =
          "${PersianNormalizer.toPersianDigits(state.medSafetyCheckedCount.toString())} از ${PersianNormalizer.toPersianDigits(state.medSafetyTotalCount.toString())}",
        captionFa = if (state.medSafetyAllCriticalReady) "موارد حیاتی تایید شده" else "مرور چک‌لیست ایمنی",
        progress = safetyRatio,
        accentColor = tealAccent,
        onClick = onOpenMedicationSafety,
        testTag = "summary_tile_med_safety",
        staggerIndex = 2,
        modifier = Modifier.weight(1f),
      )
      SummaryMetricTile(
        titleFa = "آخرین دمای ثبت‌شده",
        valueFa =
          state.latestTempCelsius?.let { FeverDoseTimelineEngine.formatTempC(it) } ?: "ثبت نشده",
        captionFa = "دفترچه خط زمانی تب",
        progress = state.latestTempCelsius?.let { ((it - 35f) / 6f).coerceIn(0f, 1f) } ?: 0f,
        accentColor = tempAccent,
        onClick = onOpenFeverTimeline,
        testTag = "summary_tile_fever",
        staggerIndex = 3,
        modifier = Modifier.weight(1f),
      )
    }
  }
}

@Composable
private fun SummaryMetricTile(
  titleFa: String,
  valueFa: String,
  captionFa: String,
  progress: Float,
  accentColor: androidx.compose.ui.graphics.Color,
  onClick: () -> Unit,
  testTag: String,
  staggerIndex: Int = 0,
  modifier: Modifier = Modifier,
) {
  val isDark = ManoTheme.colors.isDark
  val haptic = LocalHapticFeedback.current
  val interactionSource = remember { MutableInteractionSource() }
  val pressed by interactionSource.collectIsPressedAsState()
  val pressScale by
    animateFloatAsState(
      targetValue = if (pressed) 0.964f else 1f,
      animationSpec = ManoMotion.TactilePressSpring,
      label = "summaryTileScale_$testTag",
    )
  val animatedProgress by
    animateFloatAsState(
      targetValue = progress.coerceIn(0f, 1f),
      animationSpec = tween(durationMillis = 680, easing = ManoMotion.EmphasizedDecelerate),
      label = "summaryTileProgress_$testTag",
    )
  val shape = RoundedCornerShape(18.dp)
  Surface(
    color = manoCardSurface().copy(alpha = if (isDark) 0.86f else 0.88f),
    shape = shape,
    border = BorderStroke(1.dp, accentColor.copy(alpha = if (isDark) 0.28f else 0.18f)),
    shadowElevation = if (isDark) 1.dp else 2.dp,
    modifier =
      modifier
        .manoSmoothEntrance(staggerIndex = staggerIndex)
        .graphicsLayer {
          scaleX = pressScale
          scaleY = pressScale
        }
        .clip(shape)
        .clickable(
          interactionSource = interactionSource,
          indication = null,
          onClick = {
            haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
            onClick()
          },
        )
        .minimumInteractiveComponentSize()
        .testTag(testTag),
  ) {
    Column(
      modifier = Modifier.padding(10.dp),
      verticalArrangement = Arrangement.spacedBy(4.dp),
    ) {
      Text(
        text = titleFa,
        style = MaterialTheme.typography.labelMedium,
        color = MaterialTheme.colorScheme.onSurfaceVariant,
        maxLines = 1,
        overflow = TextOverflow.Ellipsis,
      )
      Text(
        text = valueFa,
        style = MaterialTheme.typography.titleSmall,
        fontWeight = FontWeight.Bold,
        color = accentColor,
        maxLines = 1,
        overflow = TextOverflow.Ellipsis,
      )
      LinearProgressIndicator(
        progress = { animatedProgress },
        color = accentColor,
        trackColor = accentColor.copy(alpha = 0.16f),
        modifier = Modifier.fillMaxWidth().clip(RoundedCornerShape(50)),
      )
      Text(
        text = captionFa,
        style = MaterialTheme.typography.labelSmall,
        color = MaterialTheme.colorScheme.onSurfaceVariant,
        maxLines = 1,
        overflow = TextOverflow.Ellipsis,
      )
    }
  }
}
