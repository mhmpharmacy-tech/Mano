package com.example.ui.components

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.spring
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.DarkMode
import androidx.compose.material.icons.rounded.LightMode
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.example.ui.theme.LocalManoDarkTheme
import com.example.ui.theme.ManoTheme

/**
 * Calibrated Optical Icon Scale shared across all MANO Kid Android screens.
 * Enforces an optical ~50% fill ratio inside circular/squircle medallions so icons
 * never appear cramped, oversized, or inconsistent between bars and lists.
 */
object ManoIconScale {
  val Xs: Dp = 16.dp          // Chevrons, micro status badges
  val Sm: Dp = 18.dp          // Top-bar Sun/Moon capsule & header utility actions
  val Md: Dp = 20.dp          // Primary CTAs & editorial row medallions
  val Lg: Dp = 22.dp          // 5-action quick strip & mobile bottom navigation tabs
  val Xl: Dp = 24.dp          // NavigationRail & section-header medallions
  val BrandHeader: Dp = 36.dp // Balanced header mascot beside wordmark

  val MedallionSm: Dp = 36.dp // Pairs with Sm (18.dp -> 50%)
  val MedallionMd: Dp = 40.dp // Pairs with Md (20.dp -> 50%)
  val MedallionLg: Dp = 44.dp // Pairs with Lg (22.dp -> 50%)
  val MedallionXl: Dp = 48.dp // Pairs with Xl (24.dp -> 50%)
}

/**
 * Editorial Organic surface tones replacing repetitive bordered white boxes.
 */
enum class ManoEditorialBandTone {
  /** Transparent open canvas directly on the atmospheric page backdrop. */
  Open,
  /** Full-width soft eucalyptus/sage organic wash. */
  SageWash,
  /** Full-width warm ivory/sand organic wash. */
  WarmSandWash,
  /** Full-width calm coral safety wash for urgent guidance. */
  CoralWash,
}

/**
 * Persistent Top-Bar Sun/Moon Segmented Capsule.
 * Always visible in TopAppBar across phones, foldables, and tablets on every screen.
 * Preserves `topbar_theme_toggle` testTag and >=48dp interactive touch target.
 */
@Composable
fun ManoDayNightCapsule(
  isDark: Boolean,
  onToggle: () -> Unit,
  showLabels: Boolean,
  modifier: Modifier = Modifier,
  testTag: String = "topbar_theme_toggle",
) {
  val colors = ManoTheme.colors
  val capsuleBg = if (isDark) colors.elevated else colors.elevated
  val dayPillBg by animateColorAsState(
    targetValue = if (!isDark) colors.card else Color.Transparent,
    animationSpec = spring(stiffness = Spring.StiffnessMediumLow),
    label = "dayPillBg",
  )
  val nightPillBg by animateColorAsState(
    targetValue = if (isDark) colors.sage.container else Color.Transparent,
    animationSpec = spring(stiffness = Spring.StiffnessMediumLow),
    label = "nightPillBg",
  )
  val sunTint by animateColorAsState(
    targetValue = if (!isDark) colors.gold.accent else colors.muted,
    animationSpec = spring(stiffness = Spring.StiffnessMediumLow),
    label = "sunTint",
  )
  val moonTint by animateColorAsState(
    targetValue = if (isDark) colors.gold.accent else colors.muted,
    animationSpec = spring(stiffness = Spring.StiffnessMediumLow),
    label = "moonTint",
  )

  Surface(
    onClick = onToggle,
    shape = CircleShape,
    color = capsuleBg,
    border = BorderStroke(1.dp, if (isDark) colors.sage.border else colors.border),
    modifier =
      modifier
        .heightIn(min = 40.dp)
        .minimumInteractiveComponentSize()
        .semantics {
          role = Role.Switch
          contentDescription = if (isDark) "تغییر به حالت روز" else "تغییر به حالت شب"
          stateDescription = if (isDark) "حالت شب فعال" else "حالت روز فعال"
        }
        .testTag(testTag),
  ) {
    Row(
      modifier = Modifier.padding(3.dp),
      verticalAlignment = Alignment.CenterVertically,
      horizontalArrangement = Arrangement.spacedBy(2.dp),
    ) {
      // Day segment
      Row(
        modifier =
          Modifier
            .clip(CircleShape)
            .background(dayPillBg)
            .padding(horizontal = if (showLabels) 10.dp else 7.dp, vertical = 6.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(4.dp),
      ) {
        Icon(
          imageVector = Icons.Rounded.LightMode,
          contentDescription = null,
          tint = sunTint,
          modifier = Modifier.size(ManoIconScale.Sm),
        )
        if (showLabels) {
          Text(
            text = "روز",
            style = MaterialTheme.typography.labelMedium,
            fontWeight = if (!isDark) FontWeight.Bold else FontWeight.Medium,
            color = if (!isDark) colors.ink else colors.muted,
            maxLines = 1,
          )
        }
      }

      // Night segment
      Row(
        modifier =
          Modifier
            .clip(CircleShape)
            .background(nightPillBg)
            .padding(horizontal = if (showLabels) 10.dp else 7.dp, vertical = 6.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(4.dp),
      ) {
        Icon(
          imageVector = Icons.Rounded.DarkMode,
          contentDescription = null,
          tint = moonTint,
          modifier = Modifier.size(ManoIconScale.Sm),
        )
        if (showLabels) {
          Text(
            text = "شب",
            style = MaterialTheme.typography.labelMedium,
            fontWeight = if (isDark) FontWeight.Bold else FontWeight.Medium,
            color = if (isDark) colors.gold.accent else colors.muted,
            maxLines = 1,
          )
        }
      }
    }
  }
}

/**
 * Full-width edge-to-edge editorial organic band with centered max-width content.
 * Eliminates repetitive boxed cards by alternating open canvas and gentle tonal washes.
 */
@Composable
fun ManoEditorialBand(
  tone: ManoEditorialBandTone,
  isExpanded: Boolean,
  contentMaxWidth: Dp,
  modifier: Modifier = Modifier,
  showTopHairline: Boolean = false,
  showBottomHairline: Boolean = false,
  verticalPadding: Dp = 18.dp,
  content: @Composable ColumnScope.() -> Unit,
) {
  val colors = ManoTheme.colors
  val isDark = LocalManoDarkTheme.current
  val bandColor = when (tone) {
    ManoEditorialBandTone.Open -> Color.Transparent
    ManoEditorialBandTone.SageWash ->
      colors.sage.container.copy(alpha = if (isDark) 0.42f else 0.52f)
    ManoEditorialBandTone.WarmSandWash ->
      colors.gold.container.copy(alpha = if (isDark) 0.30f else 0.42f)
    ManoEditorialBandTone.CoralWash ->
      colors.coral.container.copy(alpha = if (isDark) 0.34f else 0.44f)
  }
  val hairlineColor = colors.border.copy(alpha = if (isDark) 0.55f else 0.72f)

  Column(
    modifier = modifier.fillMaxWidth().background(bandColor),
    horizontalAlignment = Alignment.CenterHorizontally,
  ) {
    if (showTopHairline) {
      HorizontalDivider(thickness = 0.75.dp, color = hairlineColor)
    }
    Column(
      modifier =
        Modifier
          .fillMaxWidth()
          .widthIn(max = contentMaxWidth)
          .padding(
            horizontal = if (isExpanded) 24.dp else 16.dp,
            vertical = verticalPadding,
          ),
      verticalArrangement = Arrangement.spacedBy(12.dp),
      content = content,
    )
    if (showBottomHairline) {
      HorizontalDivider(thickness = 0.75.dp, color = hairlineColor)
    }
  }
}
