package com.example.ui.components

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.spring
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.composed
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.example.ui.theme.LocalManoDarkTheme
import com.example.ui.theme.ManoIdentityPalette
import com.example.ui.theme.ManoMotion
import com.example.ui.theme.ManoTheme
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

enum class ManoButtonVariant {
  Primary,
  Secondary,
  Outlined,
  Tonal,
  Destructive,
}

enum class ManoCardTone {
  Surface,
  Background,
  Sage,
  Lavender,
  IntelligentCyan,
  Caution,
  Danger,
  Info,
}

object ManoComponentDefaults {
  val ButtonShape: RoundedCornerShape = RoundedCornerShape(16.dp)
  val CardShape = com.example.ui.theme.ManoShapes.medium // Shared 18dp card token; matches Web 18px.
  val BadgeShape: RoundedCornerShape = RoundedCornerShape(12.dp)
  val SubtleBorderWidth: Dp = 1.dp
  val ButtonMinHeight: Dp = 48.dp
  val ButtonContentPadding: PaddingValues = PaddingValues(horizontal = 18.dp, vertical = 12.dp)
  val CardContentPadding: PaddingValues = PaddingValues(16.dp)
}

/**
 * Fluid GPU-composited dual-channel entrance for soft-glass cards and page sections.
 * Pairs M3 Emphasized Decelerate alpha reveal with a critically-damped vertical float
 * and gentle scale settle so cards feel airy and modern without harsh popping.
 */
fun Modifier.manoSmoothEntrance(
  staggerIndex: Int = 0,
  distanceDp: Dp = 16.dp,
  entranceKey: Any = Unit,
): Modifier = composed {
  val alphaAnim = remember(entranceKey) { Animatable(0f) }
  val motionAnim = remember(entranceKey) { Animatable(0f) }
  val distancePx = with(LocalDensity.current) { distanceDp.toPx() }
  LaunchedEffect(entranceKey) {
    val staggerDelayMs = ManoMotion.staggerDelayMs(staggerIndex)
    if (staggerDelayMs > 0L) delay(staggerDelayMs)
    coroutineScope {
      launch {
        alphaAnim.animateTo(
          targetValue = 1f,
          animationSpec = ManoMotion.CardFadeSpec,
        )
      }
      launch {
        motionAnim.animateTo(
          targetValue = 1f,
          animationSpec = ManoMotion.CardEntranceSpring,
        )
      }
    }
  }
  graphicsLayer {
    val a = alphaAnim.value.coerceIn(0f, 1f)
    val m = motionAnim.value
    alpha = a
    translationY = (1f - m) * distancePx
    val s = 0.976f + (0.024f * m)
    scaleX = s
    scaleY = s
  }
}

private data class ManoButtonVisualTokens(
  val containerColor: Color,
  val contentColor: Color,
  val borderColor: Color,
)

private data class ManoCardVisualTokens(
  val containerColor: Color,
  val contentColor: Color,
  val borderColor: Color,
  val accentColor: Color,
)

@Composable
private fun resolveButtonTokens(variant: ManoButtonVariant): ManoButtonVisualTokens {
  val isDark = LocalManoDarkTheme.current
  val colors = ManoTheme.colors
  return when (variant) {
    ManoButtonVariant.Primary -> ManoButtonVisualTokens(
      containerColor = MaterialTheme.colorScheme.primary,
      contentColor = MaterialTheme.colorScheme.onPrimary,
      borderColor = MaterialTheme.colorScheme.primary,
    )
    ManoButtonVariant.Secondary -> ManoButtonVisualTokens(
      containerColor = colors.sage.container,
      contentColor = colors.sage.accentInk,
      borderColor = colors.sage.border,
    )
    ManoButtonVariant.Outlined -> ManoButtonVisualTokens(
      containerColor = colors.card,
      contentColor = MaterialTheme.colorScheme.primary,
      borderColor = if (isDark) colors.border else MaterialTheme.colorScheme.primary.copy(alpha = 0.30f),
    )
    ManoButtonVariant.Tonal -> ManoButtonVisualTokens(
      containerColor = colors.lavender.container,
      contentColor = colors.lavender.accentInk,
      borderColor = colors.lavender.border,
    )
    ManoButtonVariant.Destructive -> ManoButtonVisualTokens(
      containerColor = colors.coral.container,
      contentColor = colors.coral.accentInk,
      borderColor = colors.coral.border,
    )
  }
}

@Composable
private fun resolveCardTokens(tone: ManoCardTone): ManoCardVisualTokens {
  val isDark = LocalManoDarkTheme.current
  val colors = ManoTheme.colors
  return when (tone) {
    ManoCardTone.Surface -> ManoCardVisualTokens(
      containerColor = colors.card,
      contentColor = colors.ink,
      borderColor = colors.border,
      accentColor = MaterialTheme.colorScheme.primary,
    )
    ManoCardTone.Background -> ManoCardVisualTokens(
      containerColor = colors.background,
      contentColor = colors.ink,
      borderColor = colors.border,
      accentColor = MaterialTheme.colorScheme.primary,
    )
    ManoCardTone.Sage -> ManoCardVisualTokens(
      containerColor = colors.sage.container,
      contentColor = colors.ink,
      borderColor = colors.sage.border,
      accentColor = colors.sage.accent,
    )
    ManoCardTone.Lavender -> ManoCardVisualTokens(
      containerColor = colors.lavender.container,
      contentColor = colors.ink,
      borderColor = colors.lavender.border,
      accentColor = colors.lavender.accentInk,
    )
    ManoCardTone.IntelligentCyan -> ManoCardVisualTokens(
      containerColor = colors.cyan.container,
      contentColor = colors.ink,
      borderColor = colors.cyan.border,
      accentColor = colors.cyan.accentInk,
    )
    ManoCardTone.Caution -> ManoCardVisualTokens(
      containerColor = colors.gold.container,
      contentColor = colors.ink,
      borderColor = if (isDark) colors.gold.border else ManoIdentityPalette.Caution.copy(alpha = 0.34f),
      accentColor = colors.gold.accentInk,
    )
    ManoCardTone.Danger -> ManoCardVisualTokens(
      containerColor = colors.coral.container,
      contentColor = colors.ink,
      borderColor = colors.coral.border,
      accentColor = colors.coral.accentInk,
    )
    ManoCardTone.Info -> ManoCardVisualTokens(
      containerColor = colors.sky.container,
      contentColor = colors.ink,
      borderColor = colors.sky.border,
      accentColor = colors.sky.accentInk,
    )
  }
}

/**
 * Foundational MANO Kid action button.
 *
 * Uses restrained 14.dp corner radius, subtle 1.dp border, minimum 48.dp touch target,
 * Vazirmatn typography, and RTL-aware start/end icon ordering.
 */
@Composable
fun ManoButton(
  text: String,
  onClick: () -> Unit,
  modifier: Modifier = Modifier,
  variant: ManoButtonVariant = ManoButtonVariant.Primary,
  enabled: Boolean = true,
  loading: Boolean = false,
  fullWidth: Boolean = false,
  leadingIcon: ImageVector? = null,
  trailingIcon: ImageVector? = null,
  shape: Shape = ManoComponentDefaults.ButtonShape,
  contentPadding: PaddingValues = ManoComponentDefaults.ButtonContentPadding,
  testTag: String = "mano_button",
) {
  val tokens = resolveButtonTokens(variant)
  val haptic = LocalHapticFeedback.current
  val interactionSource = remember { MutableInteractionSource() }
  val isPressed by interactionSource.collectIsPressedAsState()
  val pressScale by animateFloatAsState(
    targetValue = if (isPressed && enabled && !loading) 0.97f else 1f,
    animationSpec = ManoMotion.TactilePressSpring,
    label = "manoButtonPressScale",
  )
  val isInteractive = enabled && !loading
  val disabledContainer = tokens.containerColor.copy(alpha = 0.45f)
  val disabledContent = tokens.contentColor.copy(alpha = 0.48f)
  val borderStroke = BorderStroke(
    width = ManoComponentDefaults.SubtleBorderWidth,
    color = if (isInteractive) tokens.borderColor else tokens.borderColor.copy(alpha = 0.38f),
  )

  Button(
    onClick = {
      haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
      onClick()
    },
    enabled = isInteractive,
    interactionSource = interactionSource,
    shape = shape,
    border = borderStroke,
    elevation = ButtonDefaults.buttonElevation(
      defaultElevation = 0.dp,
      pressedElevation = 0.dp,
      disabledElevation = 0.dp,
    ),
    colors = ButtonDefaults.buttonColors(
      containerColor = tokens.containerColor,
      contentColor = tokens.contentColor,
      disabledContainerColor = disabledContainer,
      disabledContentColor = disabledContent,
    ),
    contentPadding = contentPadding,
    modifier = modifier
      .then(if (fullWidth) Modifier.fillMaxWidth() else Modifier)
      .heightIn(min = ManoComponentDefaults.ButtonMinHeight)
      .minimumInteractiveComponentSize()
      .graphicsLayer {
        scaleX = pressScale
        scaleY = pressScale
      }
      .semantics {
        if (loading) {
          stateDescription = "Loading"
        }
      }
      .testTag(testTag),
  ) {
    Row(
      verticalAlignment = Alignment.CenterVertically,
      horizontalArrangement = Arrangement.spacedBy(ManoTheme.spacing.sm, Alignment.CenterHorizontally),
    ) {
      if (loading) {
        CircularProgressIndicator(
          modifier = Modifier.size(18.dp),
          strokeWidth = 2.dp,
          color = LocalContentColor.current,
        )
      } else if (leadingIcon != null) {
        Icon(
          imageVector = leadingIcon,
          contentDescription = null,
          modifier = Modifier.size(18.dp),
        )
      }

      Text(
        text = text,
        style = MaterialTheme.typography.labelLarge,
        maxLines = 1,
        overflow = TextOverflow.Ellipsis,
      )

      if (!loading && trailingIcon != null) {
        Icon(
          imageVector = trailingIcon,
          contentDescription = null,
          modifier = Modifier.size(18.dp),
        )
      }
    }
  }
}

/**
 * Foundational MANO Kid surface card.
 *
 * Uses restrained 18.dp corner radius, subtle 1.dp hairline border, flat tonal contrast
 * (0.dp shadow elevation), generous padding, Vazirmatn typography, and RTL-aligned header.
 */
@Composable
fun ManoCard(
  modifier: Modifier = Modifier,
  tone: ManoCardTone = ManoCardTone.Surface,
  title: String? = null,
  subtitle: String? = null,
  badgeText: String? = null,
  headerIcon: ImageVector? = null,
  onClick: (() -> Unit)? = null,
  shape: Shape = ManoComponentDefaults.CardShape,
  borderWidth: Dp = ManoComponentDefaults.SubtleBorderWidth,
  contentPadding: PaddingValues = ManoComponentDefaults.CardContentPadding,
  testTag: String = "mano_card",
  content: @Composable ColumnScope.() -> Unit = {},
) {
  val isDark = LocalManoDarkTheme.current
  val colors = ManoTheme.colors
  val tokens = resolveCardTokens(tone)
  val frostedContainer =
    when (tone) {
      ManoCardTone.Surface -> colors.glassSurface
      ManoCardTone.Background -> tokens.containerColor.copy(alpha = if (isDark) 0.86f else 0.84f)
      else -> tokens.containerColor.copy(alpha = if (isDark) 0.90f else 0.88f)
    }
  val borderStroke =
    if (tone == ManoCardTone.Surface) {
      BorderStroke(
        width = borderWidth,
        brush = Brush.verticalGradient(
          colors = listOf(colors.glassRim, tokens.borderColor.copy(alpha = if (isDark) 0.72f else 0.76f)),
        ),
      )
    } else {
      BorderStroke(
        width = borderWidth,
        color = tokens.borderColor.copy(alpha = if (isDark) 0.76f else 0.78f),
      )
    }
  val cardColors = CardDefaults.cardColors(
    containerColor = frostedContainer,
    contentColor = tokens.contentColor,
  )
  val cardElevation = CardDefaults.cardElevation(
    defaultElevation = if (isDark) 3.dp else 4.dp,
    pressedElevation = 1.dp,
  )

  val innerContent: @Composable ColumnScope.() -> Unit = {
    CompositionLocalProvider(LocalContentColor provides tokens.contentColor) {
      Column(
        modifier = Modifier
          .fillMaxWidth()
          .padding(contentPadding),
        verticalArrangement = Arrangement.spacedBy(ManoTheme.spacing.cardItemGap),
      ) {
        if (title != null || subtitle != null || badgeText != null || headerIcon != null) {
          ManoCardHeader(
            title = title,
            subtitle = subtitle,
            badgeText = badgeText,
            headerIcon = headerIcon,
            accentColor = tokens.accentColor,
          )
        }
        content()
      }
    }
  }

  if (onClick != null) {
    Card(
      onClick = onClick,
      shape = shape,
      colors = cardColors,
      border = borderStroke,
      elevation = cardElevation,
      modifier = modifier
        .fillMaxWidth()
        .manoSmoothEntrance(staggerIndex = 0, distanceDp = 10.dp)
        .minimumInteractiveComponentSize()
        .testTag(testTag),
      content = innerContent,
    )
  } else {
    Card(
      shape = shape,
      colors = cardColors,
      border = borderStroke,
      elevation = cardElevation,
      modifier = modifier
        .fillMaxWidth()
        .manoSmoothEntrance(staggerIndex = 0, distanceDp = 10.dp)
        .testTag(testTag),
      content = innerContent,
    )
  }
}

@Composable
private fun ManoCardHeader(
  title: String?,
  subtitle: String?,
  badgeText: String?,
  headerIcon: ImageVector?,
  accentColor: Color,
) {
  val colors = ManoTheme.colors
  Row(
    modifier = Modifier.fillMaxWidth(),
    verticalAlignment = Alignment.Top,
    horizontalArrangement = Arrangement.spacedBy(ManoTheme.spacing.md),
  ) {
    if (headerIcon != null) {
      Surface(
        color = accentColor.copy(alpha = 0.12f),
        shape = ManoComponentDefaults.BadgeShape,
        border = BorderStroke(0.75.dp, accentColor.copy(alpha = 0.22f)),
        modifier = Modifier.size(40.dp),
      ) {
        Box(contentAlignment = Alignment.Center) {
          Icon(
            imageVector = headerIcon,
            contentDescription = null,
            tint = accentColor,
            modifier = Modifier.size(20.dp),
          )
        }
      }
    }

    Column(
      modifier = Modifier.weight(1f),
      verticalArrangement = Arrangement.spacedBy(ManoTheme.spacing.xxs),
    ) {
      if (title != null) {
        Text(
          text = title,
          style = MaterialTheme.typography.titleMedium,
          color = colors.ink,
          maxLines = 2,
          overflow = TextOverflow.Ellipsis,
        )
      }
      if (subtitle != null) {
        Text(
          text = subtitle,
          style = MaterialTheme.typography.bodySmall,
          color = colors.muted,
          maxLines = 3,
          overflow = TextOverflow.Ellipsis,
        )
      }
    }

    if (badgeText != null) {
      Spacer(modifier = Modifier.width(ManoTheme.spacing.xxs))
      Surface(
        color = accentColor.copy(alpha = 0.10f),
        shape = ManoComponentDefaults.BadgeShape,
        border = BorderStroke(0.75.dp, accentColor.copy(alpha = 0.24f)),
      ) {
        Text(
          text = badgeText,
          style = MaterialTheme.typography.labelSmall,
          color = accentColor,
          maxLines = 1,
          overflow = TextOverflow.Ellipsis,
          modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp),
        )
      }
    }
  }
}
