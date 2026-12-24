package com.example.ui.components

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import com.example.ui.theme.ManoMotion
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.annotation.DrawableRes
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowForward
import androidx.compose.material.icons.rounded.Bookmark
import androidx.compose.material.icons.rounded.BookmarkBorder
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.ErrorOutline
import androidx.compose.material.icons.rounded.Info
import androidx.compose.material.icons.rounded.LocalPharmacy
import androidx.compose.material.icons.rounded.MedicalServices
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material.icons.rounded.Schedule
import androidx.compose.material.icons.rounded.VerifiedUser
import androidx.compose.material.icons.rounded.WarningAmber
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Checkbox
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.draw.drawWithCache
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.lerp
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.example.R
import com.example.domain.model.AgeBand
import com.example.domain.model.Article
import com.example.domain.model.MascotPose
import com.example.domain.model.MedicationMonograph
import com.example.domain.model.MedicationSafetyCategory
import com.example.domain.model.ReviewStatus
import com.example.domain.model.SourceReference
import com.example.ui.theme.AquaCare
import com.example.ui.theme.AquaSurface
import com.example.ui.theme.CautionAmber
import com.example.ui.theme.CautionSurface
import com.example.ui.theme.CoralCare
import com.example.ui.theme.CoralCareInk
import com.example.ui.theme.DangerCrimson
import com.example.ui.theme.DangerSurface
import com.example.ui.theme.DarkBackground
import com.example.ui.theme.DarkCoral
import com.example.ui.theme.DarkGold
import com.example.ui.theme.DarkPlum
import com.example.ui.theme.DarkSage
import com.example.ui.theme.DarkSky
import com.example.ui.theme.DarkSurface
import com.example.ui.theme.DarkSurfaceHigh
import com.example.ui.theme.HairlineBorder
import com.example.ui.theme.InfoBlue
import com.example.ui.theme.InfoSurface
import com.example.ui.theme.JadeCareInk
import com.example.ui.theme.LightMint
import com.example.ui.theme.LocalManoDarkTheme
import com.example.ui.theme.MangoCare
import com.example.ui.theme.PaleWarmSand
import com.example.ui.theme.PlumCare
import com.example.ui.theme.PlumCareInk
import com.example.ui.theme.PureWhite
import com.example.ui.theme.SageCare
import com.example.ui.theme.ShadowSlate
import com.example.ui.theme.SkyCare
import com.example.ui.theme.SkyCareInk
import com.example.ui.theme.SoftMintCard
import com.example.ui.theme.SoftMintHalo
import com.example.ui.theme.SoftSkyHalo
import com.example.ui.theme.StrawberryCare
import com.example.ui.theme.SuccessEmerald
import com.example.ui.theme.SuccessSurface
import com.example.ui.theme.MinimalApricot
import com.example.ui.theme.MinimalApricotDark
import com.example.ui.theme.MinimalAqua
import com.example.ui.theme.MinimalAquaDark
import com.example.ui.theme.MinimalBerry
import com.example.ui.theme.MinimalBerryDark
import com.example.ui.theme.MinimalGold
import com.example.ui.theme.MinimalGoldDark
import com.example.ui.theme.MinimalLavender
import com.example.ui.theme.MinimalLavenderDark
import com.example.ui.theme.MinimalMint
import com.example.ui.theme.MinimalMintDark
import com.example.ui.theme.MinimalRose
import com.example.ui.theme.MinimalRoseDark
import com.example.ui.theme.MinimalSky
import com.example.ui.theme.MinimalSkyDark
import com.example.ui.theme.ManoTheme
import com.example.ui.theme.MinimalTeal
import com.example.ui.theme.MinimalTealDark
import com.example.ui.theme.TealGlow
import com.example.ui.theme.manoBorderColor
import com.example.ui.theme.manoCardSurface
import com.example.ui.theme.manoSemanticAccent
import com.example.ui.theme.manoTintedSurface

enum class AlertSeverity {
  DANGER,
  CAUTION,
  INFO,
  SUCCESS,
}

enum class TopicAccentRole {
  TEAL,
  CORAL,
  SKY,
  SAGE,
  PLUM,
  GOLD,
  MANGO,
  AQUA,
  STRAWBERRY,
  DANGER,
}

@Composable
fun TopicAccentRole.resolveAccentColor(): Color {
  val isDark = LocalManoDarkTheme.current
  return when (this) {
    TopicAccentRole.TEAL -> if (isDark) MinimalTealDark else MinimalTeal
    TopicAccentRole.CORAL -> if (isDark) MinimalRoseDark else MinimalRose
    TopicAccentRole.SKY -> if (isDark) MinimalSkyDark else MinimalSky
    TopicAccentRole.SAGE -> if (isDark) MinimalMintDark else MinimalMint
    TopicAccentRole.PLUM -> if (isDark) MinimalLavenderDark else MinimalLavender
    TopicAccentRole.GOLD -> if (isDark) MinimalGoldDark else MinimalGold
    TopicAccentRole.MANGO -> if (isDark) MinimalApricotDark else MinimalApricot
    TopicAccentRole.AQUA -> if (isDark) MinimalAquaDark else MinimalAqua
    TopicAccentRole.STRAWBERRY -> if (isDark) MinimalBerryDark else MinimalBerry
    TopicAccentRole.DANGER -> MaterialTheme.colorScheme.error
  }
}

@Composable
fun ManoAtmosphericBackdrop(
  modifier: Modifier = Modifier,
  content: @Composable BoxScope.() -> Unit,
) {
  val isDark = LocalManoDarkTheme.current
  val semanticColors = ManoTheme.colors
  Box(
    modifier =
      modifier
        .fillMaxSize()
        .drawWithCache {
          val baseColor = semanticColors.background
          val topSkyHalo =
            if (isDark) semanticColors.nightNavyHalo else semanticColors.elevated.copy(alpha = 0.85f)
          val topMintHalo =
            if (isDark) semanticColors.nightTealHalo else SoftMintHalo.copy(alpha = 0.35f)
          val midSkyAccentHalo =
            if (isDark) semanticColors.nightIndigoHalo else SoftSkyHalo.copy(alpha = 0.36f)

          val w = size.width.coerceAtLeast(1f)
          val h = size.height.coerceAtLeast(1f)
          val topSkyCenter = Offset(w * 0.52f, h * 0.04f)
          val topSkyRadius = (w * 1.05f).coerceAtLeast(1f)
          val topSkyBrush =
            Brush.radialGradient(
              colors = listOf(topSkyHalo, Color.Transparent),
              center = topSkyCenter,
              radius = topSkyRadius,
            )

          val topMintCenter = Offset(w * 0.14f, h * 0.12f)
          val topMintRadius = (w * 0.72f).coerceAtLeast(1f)
          val topMintBrush =
            Brush.radialGradient(
              colors = listOf(topMintHalo, Color.Transparent),
              center = topMintCenter,
              radius = topMintRadius,
            )

          val midSkyCenter = Offset(w * 0.86f, h * 0.52f)
          val midSkyRadius = (w * 0.78f).coerceAtLeast(1f)
          val midSkyBrush =
            Brush.radialGradient(
              colors = listOf(midSkyAccentHalo, Color.Transparent),
              center = midSkyCenter,
              radius = midSkyRadius,
            )

          onDrawBehind {
            drawRect(color = baseColor)
            drawCircle(brush = topSkyBrush, center = topSkyCenter, radius = topSkyRadius)
            drawCircle(brush = topMintBrush, center = topMintCenter, radius = topMintRadius)
            drawCircle(brush = midSkyBrush, center = midSkyCenter, radius = midSkyRadius)
          }
        },
    content = content,
  )
}

@Composable
fun ManoIconMedallion(
  icon: ImageVector,
  accentColor: Color,
  modifier: Modifier = Modifier,
  iconKind: PediatricIconKind? = null,
  containerSize: Dp = 48.dp,
  iconSize: Dp = 24.dp,
  cornerRadius: Dp = 15.dp,
) {
  val isDark = LocalManoDarkTheme.current
  val shape = RoundedCornerShape(cornerRadius)
  val containerTint =
    lerp(
      start = if (isDark) DarkSurfaceHigh else PureWhite,
      stop = accentColor,
      fraction = if (isDark) 0.16f else 0.10f,
    )
  val hairlineBorder = accentColor.copy(alpha = if (isDark) 0.34f else 0.22f)

  Box(
    contentAlignment = Alignment.Center,
    modifier =
      modifier
        .size(containerSize)
        .clip(shape)
        .background(containerTint)
        .border(0.9.dp, hairlineBorder, shape),
  ) {
    if (iconKind != null) {
      Mano3DIconArtwork(
        kind = iconKind,
        size = (containerSize * 0.86f).coerceAtLeast(iconSize),
      )
    } else {
      Icon(
        imageVector = icon,
        contentDescription = null,
        tint = accentColor,
        modifier = Modifier.size(iconSize),
      )
    }
  }
}

@Composable
fun LtrText(
  text: String,
  modifier: Modifier = Modifier,
  color: Color = MaterialTheme.colorScheme.onSurface,
) {
  CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Ltr) {
    Text(
      text = text,
      modifier = modifier,
      style = ManoTheme.typeScale.latinTechnical,
      color = color,
    )
  }
}

@Composable
fun ManoPoseAvatar(
  pose: MascotPose,
  size: Dp = 64.dp,
  modifier: Modifier = Modifier,
) {
  val isDark = LocalManoDarkTheme.current
  val shape = RoundedCornerShape(18.dp)
  val accentTint =
    when (pose) {
      MascotPose.CAUTION -> manoSemanticAccent(CautionAmber, DarkGold)
      MascotPose.SAVED -> manoSemanticAccent(SuccessEmerald, DarkSage)
      else -> manoSemanticAccent(MinimalTeal, TealGlow)
    }
  val poseRes = pose.drawableRes

  Surface(
    color = if (isDark) DarkSurfaceHigh else LightMint,
    shape = shape,
    border = BorderStroke(1.2.dp, accentTint.copy(alpha = if (isDark) 0.52f else 0.38f)),
    shadowElevation = 0.dp,
    modifier =
      modifier
        .size(size)
        .semantics { contentDescription = "شخصیت مانو در حالت ${pose.labelFa}" },
  ) {
    Box(
      contentAlignment = Alignment.Center,
      modifier =
        Modifier
          .fillMaxSize()
          .background(
            Brush.radialGradient(
              colors =
                listOf(
                  if (isDark) DarkSurface else PureWhite,
                  accentTint.copy(alpha = if (isDark) 0.18f else 0.10f),
                )
            )
          )
          .padding(2.dp),
    ) {
      Image(
        painter = painterResource(id = poseRes),
        contentDescription = "شخصیت مانو کید در حالت ${pose.labelFa}",
        contentScale = ContentScale.Crop,
        alignment = Alignment.Center,
        modifier = Modifier.fillMaxSize().clip(RoundedCornerShape(14.dp)),
      )
    }
  }
}

/**
 * Framed showcase for wide illustrations/photos (16:9, 3:2, 4:3) matching the
 * image's natural aspect ratio so characters and labels stay cleanly inside bounds.
 */
@Composable
fun ManoBannerFrame(
  @DrawableRes resId: Int,
  contentDescription: String,
  aspectRatio: Float = 16f / 9f,
  modifier: Modifier = Modifier,
  cornerRadius: Dp = 18.dp,
  contentScale: ContentScale = ContentScale.Crop,
  floatingEnabled: Boolean = true,
) {
  val isDark = LocalManoDarkTheme.current
  val shape = RoundedCornerShape(cornerRadius)
  val borderColor = manoBorderColor()

  Surface(
    color = MaterialTheme.colorScheme.surfaceVariant,
    shape = shape,
    border = BorderStroke(1.dp, if (isDark) borderColor else borderColor.copy(alpha = 0.85f)),
    shadowElevation = 0.dp,
    modifier = modifier.fillMaxWidth().aspectRatio(aspectRatio),
  ) {
    Box(modifier = Modifier.fillMaxSize().clip(shape)) {
      Image(
        painter = painterResource(id = resId),
        contentDescription = contentDescription,
        contentScale = contentScale,
        alignment = Alignment.Center,
        modifier = Modifier.fillMaxSize(),
      )
      // Gentle pastel frosted-glass top mist veil for calm low-contrast depth
      Box(
        modifier =
          Modifier
            .fillMaxWidth()
            .height(26.dp)
            .align(Alignment.TopCenter)
            .background(
              Brush.verticalGradient(
                colors =
                  listOf(
                    PureWhite.copy(alpha = if (isDark) 0.12f else 0.22f),
                    Color.Transparent,
                  )
              )
            ),
      )
    }
  }
}

/**
 * Framed showcase for vertical or square studio MANO illustrations (`mascot_growth`,
 * `mascot_medicine`, `mascot_skin`) using ContentScale.Fit inside an aspect-matched porcelain frame.
 */
@Composable
fun ManoFramedIllustration(
  @DrawableRes resId: Int,
  contentDescription: String,
  width: Dp = 100.dp,
  aspectRatio: Float = 0.90f,
  accentColor: Color = MaterialTheme.colorScheme.primary,
  modifier: Modifier = Modifier,
) {
  val shape = RoundedCornerShape(18.dp)
  Surface(
    color = PureWhite,
    shape = shape,
    border = BorderStroke(1.3.dp, accentColor.copy(alpha = 0.28f)),
    shadowElevation = 0.dp,
    modifier =
      modifier
        .width(width)
        .aspectRatio(aspectRatio)
        .manoFloatingGlass(intensity = 0.68f, enableSheen = true),
  ) {
    Box(
      contentAlignment = Alignment.Center,
      modifier =
        Modifier
          .fillMaxSize()
          .background(
            Brush.radialGradient(
              colors = listOf(PureWhite, accentColor.copy(alpha = 0.08f))
            )
          )
          .padding(5.dp),
    ) {
      Image(
        painter = painterResource(id = resId),
        contentDescription = contentDescription,
        contentScale = ContentScale.Fit,
        modifier = Modifier.fillMaxSize().clip(RoundedCornerShape(14.dp)),
      )
    }
  }
}

@Composable
fun SourceBadge(
  reviewStatus: ReviewStatus,
  isDemo: Boolean = false,
  modifier: Modifier = Modifier,
) {
  val colors = ManoTheme.colors
  val bg =
    when {
      isDemo -> colors.gold.container
      reviewStatus == ReviewStatus.APPROVED -> colors.sage.container
      else -> colors.gold.container
    }
  val fg =
    when {
      isDemo -> colors.gold.accent
      reviewStatus == ReviewStatus.APPROVED -> colors.sage.accent
      else -> colors.gold.accent
    }
  val label = if (isDemo) "نیازمند بررسی" else reviewStatus.labelFa

  val spacing = ManoTheme.spacing
  Surface(
    color = bg,
    shape = RoundedCornerShape(50),
    border = BorderStroke(1.dp, fg.copy(alpha = 0.35f)),
    modifier = modifier,
  ) {
    Row(
      verticalAlignment = Alignment.CenterVertically,
      modifier = Modifier.padding(horizontal = spacing.sm, vertical = spacing.xxs),
    ) {
      Icon(
        imageVector = if (reviewStatus == ReviewStatus.APPROVED && !isDemo) Icons.Rounded.VerifiedUser else Icons.Rounded.Schedule,
        contentDescription = null,
        tint = fg,
        modifier = Modifier.size(14.dp),
      )
      Spacer(Modifier.width(spacing.xxs))
      Text(
        text = label,
        style = MaterialTheme.typography.labelSmall,
        fontWeight = FontWeight.SemiBold,
        color = fg,
        maxLines = 2,
      )
    }
  }
}

@Composable
fun SeverityAlert(
  severity: AlertSeverity,
  title: String,
  body: String,
  modifier: Modifier = Modifier,
  showCautionMascot: Boolean = false,
  actionLabel: String? = null,
  onAction: (() -> Unit)? = null,
) {
  val isDark = LocalManoDarkTheme.current
  val (bg, fg, icon) =
    when (severity) {
      AlertSeverity.DANGER ->
        Triple(
          manoTintedSurface(DangerSurface, DarkCoral),
          manoSemanticAccent(DangerCrimson, DarkCoral),
          Icons.Rounded.ErrorOutline,
        )
      AlertSeverity.CAUTION ->
        Triple(
          manoTintedSurface(CautionSurface, DarkGold),
          manoSemanticAccent(CautionAmber, DarkGold),
          Icons.Rounded.WarningAmber,
        )
      AlertSeverity.INFO ->
        Triple(
          manoTintedSurface(InfoSurface, DarkSky),
          manoSemanticAccent(InfoBlue, DarkSky),
          Icons.Rounded.Info,
        )
      AlertSeverity.SUCCESS ->
        Triple(
          manoTintedSurface(SuccessSurface, DarkSage),
          manoSemanticAccent(SuccessEmerald, DarkSage),
          Icons.Rounded.CheckCircle,
        )
    }
  val spacing = ManoTheme.spacing
  Surface(
    color = bg,
    shape = RoundedCornerShape(18.dp),
    border = BorderStroke(1.5.dp, fg.copy(alpha = 0.45f)),
    modifier = modifier.fillMaxWidth().manoSmoothEntrance(staggerIndex = 0, distanceDp = 10.dp),
  ) {
    Column(modifier = Modifier.padding(spacing.cardPadding), verticalArrangement = Arrangement.spacedBy(spacing.cardItemGap)) {
      Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(spacing.inlineGap),
      ) {
        if (showCautionMascot && severity == AlertSeverity.DANGER) {
          // Strict clinical rule: never use cheerful celebratory pose on emergency warnings
          ManoPoseAvatar(pose = MascotPose.CAUTION, size = 54.dp)
        } else {
          Surface(
            color = fg.copy(alpha = 0.14f),
            shape = CircleShape,
            modifier = Modifier.size(40.dp),
          ) {
            Box(contentAlignment = Alignment.Center) {
              Icon(imageVector = icon, contentDescription = null, tint = fg, modifier = Modifier.size(22.dp))
            }
          }
        }
        Text(
          text = title,
          style = ManoTheme.typeScale.clinicalAlertTitle,
          color = fg,
          modifier = Modifier.weight(1f),
        )
      }
      Text(
        text = body,
        style = ManoTheme.typeScale.clinicalBodyCompact,
        color = MaterialTheme.colorScheme.onSurface,
      )
      if (actionLabel != null && onAction != null) {
        ManoButton(
          text = actionLabel,
          onClick = onAction,
          variant = if (severity == AlertSeverity.DANGER) ManoButtonVariant.Destructive else ManoButtonVariant.Secondary,
          testTag = "severity_alert_action",
        )
      }
    }
  }
}

@Composable
fun AgeSelectorRow(
  selectedAgeBand: AgeBand?,
  onSelect: (AgeBand?) -> Unit,
  includeAllOption: Boolean = true,
  modifier: Modifier = Modifier,
) {
  val spacing = ManoTheme.spacing
  LazyRow(
    modifier = modifier.fillMaxWidth(),
    contentPadding = PaddingValues(horizontal = spacing.xxs),
    horizontalArrangement = Arrangement.spacedBy(spacing.chipGap),
  ) {
    if (includeAllOption) {
      item {
        val selected = selectedAgeBand == null
        FilterChip(
          selected = selected,
          onClick = { onSelect(null) },
          label = { Text("همه سنین") },
          colors =
            FilterChipDefaults.filterChipColors(
              selectedContainerColor = MaterialTheme.colorScheme.primary,
              selectedLabelColor = MaterialTheme.colorScheme.onPrimary,
            ),
          modifier = Modifier.minimumInteractiveComponentSize().testTag("age_chip_all"),
        )
      }
    }
    items(AgeBand.entries) { band ->
      val selected = selectedAgeBand == band
      FilterChip(
        selected = selected,
        onClick = { onSelect(band) },
        label = { Text(band.labelFa) },
        colors =
          FilterChipDefaults.filterChipColors(
            selectedContainerColor = MaterialTheme.colorScheme.primary,
            selectedLabelColor = MaterialTheme.colorScheme.onPrimary,
          ),
        modifier = Modifier.minimumInteractiveComponentSize().testTag("age_chip_${band.id}"),
      )
    }
  }
}

@Composable
fun TopicCard(
  title: String,
  subtitle: String,
  icon: ImageVector,
  accentColor: Color = MaterialTheme.colorScheme.primary,
  iconKind: PediatricIconKind? = null,
  onClick: () -> Unit,
  modifier: Modifier = Modifier,
  testTag: String = "topic_card",
) {
  val isDark = LocalManoDarkTheme.current
  val shape = ManoTheme.shapes.card
  val borderColor = if (isDark) accentColor.copy(alpha = 0.28f) else manoBorderColor()
  val cardBg = manoCardSurface()
  Card(
    onClick = onClick,
    shape = shape,
    colors = CardDefaults.cardColors(containerColor = cardBg),
    border = BorderStroke(1.dp, borderColor),
    elevation = CardDefaults.cardElevation(defaultElevation = 0.dp),
    modifier =
      modifier
        .manoSmoothEntrance(staggerIndex = 0, distanceDp = 12.dp)
        .minimumInteractiveComponentSize()
        .testTag(testTag),
  ) {
    val spacing = ManoTheme.spacing
    Column(
      modifier = Modifier.fillMaxWidth().padding(spacing.cardPaddingCompact),
      verticalArrangement = Arrangement.spacedBy(spacing.xs),
    ) {
      Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(spacing.xs),
      ) {
        Box(
          modifier =
            Modifier
              .width(3.5.dp)
              .height(34.dp)
              .clip(RoundedCornerShape(50))
              .background(accentColor)
        )
        ManoIconMedallion(
          icon = icon,
          accentColor = accentColor,
          iconKind = iconKind,
          containerSize = 50.dp,
          iconSize = 28.dp,
          cornerRadius = 16.dp,
        )
      }
      Text(
        text = title,
        style = MaterialTheme.typography.titleSmall,
        fontWeight = FontWeight.Bold,
        color = MaterialTheme.colorScheme.onSurface,
        maxLines = 2,
        overflow = TextOverflow.Ellipsis,
      )
      Text(
        text = subtitle,
        style = MaterialTheme.typography.bodySmall,
        color = MaterialTheme.colorScheme.onSurfaceVariant,
        maxLines = 2,
        overflow = TextOverflow.Ellipsis,
      )
    }
  }
}

@Composable
fun SymptomChip(
  label: String,
  selected: Boolean,
  onClick: () -> Unit,
  modifier: Modifier = Modifier,
) {
  val haptic = LocalHapticFeedback.current
  val selectedBg = manoTintedSurface(ManoTheme.colors.elevated, MaterialTheme.colorScheme.primary, lightAlpha = 1f, darkAlpha = 0.20f)
  val bg by animateColorAsState(
    targetValue = if (selected) selectedBg else manoCardSurface(),
    animationSpec = tween(240, easing = ManoMotion.FluidTab),
    label = "chipBg",
  )
  val border by animateColorAsState(
    targetValue = if (selected) MaterialTheme.colorScheme.primary else manoBorderColor(),
    animationSpec = tween(240, easing = ManoMotion.FluidTab),
    label = "chipBorder",
  )
  val labelColor by animateColorAsState(
    targetValue = if (selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurface,
    animationSpec = tween(220, easing = ManoMotion.FluidTab),
    label = "chipLabel",
  )
  val chipScale by animateFloatAsState(
    targetValue = if (selected) 1.02f else 1f,
    animationSpec = ManoMotion.TabIconSpring,
    label = "chipScale",
  )
  Surface(
    color = bg,
    shape = ManoTheme.shapes.chip,
    border = BorderStroke(if (selected) 1.5.dp else 1.dp, border),
    modifier =
      modifier
        .graphicsLayer {
          scaleX = chipScale
          scaleY = chipScale
        }
        .clip(ManoTheme.shapes.chip)
        .clickable {
          haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
          onClick()
        }
        .minimumInteractiveComponentSize(),
  ) {
    val spacing = ManoTheme.spacing
    Text(
      text = label,
      style = MaterialTheme.typography.labelLarge,
      fontWeight = if (selected) FontWeight.Bold else FontWeight.Medium,
      color = labelColor,
      modifier = Modifier.padding(horizontal = spacing.md, vertical = spacing.sm),
    )
  }
}

@Composable
fun ArticleCard(
  article: Article,
  isBookmarked: Boolean,
  onToggleBookmark: () -> Unit,
  onOpen: () -> Unit,
  modifier: Modifier = Modifier,
) {
  val shape = ManoTheme.shapes.card
  val isDark = LocalManoDarkTheme.current
  val glowTint = MaterialTheme.colorScheme.primary
  val cardBg = manoCardSurface()
  Card(
    onClick = onOpen,
    shape = shape,
    colors = CardDefaults.cardColors(containerColor = cardBg),
    border = BorderStroke(1.dp, if (isDark) glowTint.copy(alpha = 0.24f) else manoBorderColor()),
    elevation = CardDefaults.cardElevation(defaultElevation = 0.dp),
    modifier =
      modifier
        .fillMaxWidth()
        .manoSmoothEntrance(staggerIndex = 0, distanceDp = 12.dp)
        .testTag("article_card_${article.slug}"),
  ) {
    val spacing = ManoTheme.spacing
    Column(modifier = Modifier.padding(spacing.cardPadding), verticalArrangement = Arrangement.spacedBy(spacing.cardItemGap)) {
      Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.SpaceBetween,
        modifier = Modifier.fillMaxWidth(),
      ) {
        Row(horizontalArrangement = Arrangement.spacedBy(spacing.xs), verticalAlignment = Alignment.CenterVertically) {
          Surface(
            color = ManoTheme.colors.sage.container,
            shape = RoundedCornerShape(8.dp),
          ) {
            Text(
              text = article.category.labelFa,
              style = MaterialTheme.typography.labelSmall,
              color = ManoTheme.colors.sage.accent,
              modifier = Modifier.padding(horizontal = spacing.xs, vertical = spacing.xxs),
            )
          }
          SourceBadge(reviewStatus = article.review.status)
        }
        ManoIconButton(
          icon = if (isBookmarked) Icons.Rounded.Bookmark else Icons.Rounded.BookmarkBorder,
          contentDescription = if (isBookmarked) "حذف نشان مقاله" else "نشان‌گذاری مقاله",
          onClick = onToggleBookmark,
          selected = isBookmarked,
          testTag = "bookmark_${article.slug}",
        )
      }

      Text(
        text = article.titleFa,
        style = ManoTheme.typeScale.cardTitle.copy(fontWeight = FontWeight.Bold),
        color = MaterialTheme.colorScheme.onSurface,
      )
      Text(
        text = article.shortAnswerFa,
        style = ManoTheme.typeScale.clinicalBodyCompact,
        color = MaterialTheme.colorScheme.onSurfaceVariant,
        maxLines = 3,
        overflow = TextOverflow.Ellipsis,
      )
      Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.SpaceBetween,
        modifier = Modifier.fillMaxWidth(),
      ) {
        Text(
          text = article.sources.firstOrNull()?.publisher ?: "منبع مرجع",
          style = MaterialTheme.typography.labelSmall,
          color = MaterialTheme.colorScheme.secondary,
        )
        Row(verticalAlignment = Alignment.CenterVertically) {
          Text("مطالعه کامل", style = MaterialTheme.typography.labelLarge, color = MaterialTheme.colorScheme.primary)
          Spacer(Modifier.width(4.dp))
          Icon(Icons.AutoMirrored.Rounded.ArrowForward, contentDescription = null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(16.dp))
        }
      }
    }
  }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun MedicineCard(
  medication: MedicationMonograph,
  onOpen: () -> Unit,
  modifier: Modifier = Modifier,
) {
  val shape = ManoTheme.shapes.card
  val isDark = LocalManoDarkTheme.current
  val colors = ManoTheme.colors
  val haptic = LocalHapticFeedback.current
  val categoryColor =
    when (medication.category) {
      MedicationSafetyCategory.FEVER_PAIN -> MaterialTheme.colorScheme.primary
      MedicationSafetyCategory.HYDRATION_GI -> manoSemanticAccent(AquaCare, DarkSky)
      MedicationSafetyCategory.RESPIRATORY_ALLERGY -> manoSemanticAccent(SkyCare, DarkSky)
      MedicationSafetyCategory.ANTIBIOTICS -> manoSemanticAccent(PlumCare, DarkPlum)
      MedicationSafetyCategory.VITAMINS_SUPPLEMENTS -> manoSemanticAccent(MangoCare, DarkGold)
      MedicationSafetyCategory.TOPICAL_SKIN -> manoSemanticAccent(SageCare, DarkSage)
    }
  val accentTint = if (medication.isHighRiskWarning) manoSemanticAccent(DangerCrimson, DarkCoral) else categoryColor
  val cardBg = colors.glassSurface
  val warningBg =
    if (medication.isHighRiskWarning) manoTintedSurface(DangerSurface, DarkCoral)
    else manoTintedSurface(CautionSurface, DarkGold)
  val warningColor =
    if (medication.isHighRiskWarning) manoSemanticAccent(DangerCrimson, DarkCoral)
    else manoSemanticAccent(CautionAmber, DarkGold)
  val safetyPreview = medication.keySafetySummaryFa.ifBlank { medication.dosageFormAlertFa }
  val cardRimBrush =
    Brush.verticalGradient(
      colors = listOf(
        if (medication.isHighRiskWarning) accentTint.copy(alpha = 0.45f) else colors.glassRim,
        if (medication.isHighRiskWarning) accentTint.copy(alpha = 0.28f) else colors.border.copy(alpha = if (isDark) 0.68f else 0.70f),
      ),
    )

  Card(
    onClick = {
      haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
      onOpen()
    },
    shape = shape,
    colors = CardDefaults.cardColors(containerColor = cardBg),
    border = BorderStroke(width = 1.dp, brush = cardRimBrush),
    elevation = CardDefaults.cardElevation(defaultElevation = if (isDark) 3.dp else 4.dp, pressedElevation = 1.dp),
    modifier =
      modifier
        .fillMaxWidth()
        .manoSmoothEntrance(staggerIndex = 0, distanceDp = 10.dp)
        .testTag("medicine_card_${medication.slug}"),
  ) {
    val spacing = ManoTheme.spacing
    Column(modifier = Modifier.padding(spacing.cardPadding), verticalArrangement = Arrangement.spacedBy(spacing.cardItemGap)) {
      Row(
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.Top,
        modifier = Modifier.fillMaxWidth(),
      ) {
        Row(
          verticalAlignment = Alignment.CenterVertically,
          horizontalArrangement = Arrangement.spacedBy(spacing.inlineGap),
          modifier = Modifier.weight(1f),
        ) {
          Box(
            modifier =
              Modifier
                .width(3.5.dp)
                .height(34.dp)
                .clip(RoundedCornerShape(50))
                .background(accentTint)
          )
          if (medication.photoResId != null) {
            Surface(
              color = colors.packshotStage,
              shape = RoundedCornerShape(16.dp),
              border = BorderStroke(0.9.dp, colors.border.copy(alpha = if (isDark) 0.55f else 0.72f)),
              shadowElevation = if (isDark) 2.dp else 1.dp,
              modifier = Modifier.size(76.dp),
            ) {
              Image(
                painter = painterResource(id = medication.photoResId),
                contentDescription = "تصویر آموزشی راهنمای ${medication.nameFa}",
                contentScale = ContentScale.Fit,
                modifier =
                  Modifier
                    .fillMaxSize()
                    .padding(4.dp)
                    .clip(RoundedCornerShape(12.dp))
                    .testTag("medicine_card_photo_${medication.slug}"),
              )
            }
          } else {
            ManoIconMedallion(
              icon = Icons.Rounded.MedicalServices,
              accentColor = accentTint,
              iconKind =
                if (medication.isHighRiskWarning) PediatricIconKind.URGENT
                else PediatricIconKind.MEDICINE,
              containerSize = ManoIconScale.MedallionLg,
              iconSize = ManoIconScale.Lg,
              cornerRadius = 22.dp,
            )
          }
          Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(spacing.textPairGap)) {
            Text(
              text = medication.nameFa,
              style = ManoTheme.typeScale.cardTitle.copy(fontWeight = FontWeight.Bold),
              color = MaterialTheme.colorScheme.onSurface,
            )
            LtrText(text = medication.genericNameEn, color = MaterialTheme.colorScheme.onSurfaceVariant)
          }
        }
        Spacer(Modifier.width(spacing.xs))
        Surface(
          color = accentTint.copy(alpha = 0.10f),
          shape = RoundedCornerShape(50),
          border = BorderStroke(0.8.dp, accentTint.copy(alpha = 0.28f)),
        ) {
          Text(
            text = medication.category.labelFa,
            style = MaterialTheme.typography.labelSmall,
            color = accentTint,
            modifier = Modifier.padding(horizontal = spacing.sm, vertical = spacing.xxs),
          )
        }
      }

      Text(text = medication.treatsFa, style = MaterialTheme.typography.bodyMedium)

      val provenance =
        com.example.domain.util.ProductDisambiguation.resolveAssetProvenance(
          productIdOrSlug = medication.slug,
          hasEducationalDrawable = medication.photoResId != null,
        )
      val differentiators =
        com.example.domain.util.ProductDisambiguation.extractVariantDifferentiators(
          "${medication.nameFa} ${medication.dosageFormAlertFa} ${medication.treatsFa}",
        ).take(3)
      FlowRow(
        horizontalArrangement = Arrangement.spacedBy(6.dp),
        verticalArrangement = Arrangement.spacedBy(4.dp),
      ) {
        val provBg =
          when (provenance.kind) {
            com.example.domain.util.AssetProvenanceKind.VERIFIED_PACKAGING -> ManoTheme.colors.sage.container
            com.example.domain.util.AssetProvenanceKind.EDUCATIONAL_ILLUSTRATION -> ManoTheme.colors.cyan.container
            com.example.domain.util.AssetProvenanceKind.PENDING_VERIFICATION -> ManoTheme.colors.gold.container
          }
        val provInk =
          when (provenance.kind) {
            com.example.domain.util.AssetProvenanceKind.VERIFIED_PACKAGING -> ManoTheme.colors.sage.accentInk
            com.example.domain.util.AssetProvenanceKind.EDUCATIONAL_ILLUSTRATION -> ManoTheme.colors.cyan.accentInk
            com.example.domain.util.AssetProvenanceKind.PENDING_VERIFICATION -> ManoTheme.colors.gold.accentInk
          }
        Surface(
          color =
            if (medication.isPrescriptionOnly) ManoTheme.colors.coral.container
            else ManoTheme.colors.sage.container,
          shape = RoundedCornerShape(8.dp),
          modifier = Modifier.testTag("medicine_rx_badge_${medication.slug}"),
        ) {
          Text(
            text =
              if (medication.isPrescriptionOnly) "نیازمند نسخه پزشک"
              else "حمایتی / مشورت با داروساز",
            style = MaterialTheme.typography.labelSmall,
            fontWeight = FontWeight.Bold,
            color =
              if (medication.isPrescriptionOnly) ManoTheme.colors.coral.accentInk
              else ManoTheme.colors.sage.accentInk,
            modifier = Modifier.padding(horizontal = 7.dp, vertical = 2.dp),
          )
        }
        Surface(
          color = provBg,
          shape = RoundedCornerShape(8.dp),
          modifier = Modifier.testTag("medicine_provenance_${medication.slug}"),
        ) {
          Text(
            text = provenance.labelFa,
            style = MaterialTheme.typography.labelSmall,
            fontWeight = FontWeight.Bold,
            color = provInk,
            modifier = Modifier.padding(horizontal = 7.dp, vertical = 2.dp),
          )
        }
        differentiators.forEach { diff ->
          Surface(
            color = if (diff.caution) ManoTheme.colors.gold.container else MaterialTheme.colorScheme.surfaceContainerLow,
            shape = RoundedCornerShape(8.dp),
          ) {
            Text(
              text = diff.labelFa,
              style = MaterialTheme.typography.labelSmall,
              fontWeight = FontWeight.SemiBold,
              color = if (diff.caution) ManoTheme.colors.gold.accentInk else MaterialTheme.colorScheme.onSurfaceVariant,
              modifier = Modifier.padding(horizontal = 7.dp, vertical = 2.dp),
            )
          }
        }
      }

      Surface(
        color = warningBg,
        shape = RoundedCornerShape(14.dp),
        border = BorderStroke(0.8.dp, warningColor.copy(alpha = 0.22f)),
        modifier = Modifier.fillMaxWidth(),
      ) {
        Row(
          verticalAlignment = Alignment.Top,
          horizontalArrangement = Arrangement.spacedBy(spacing.xs),
          modifier = Modifier.padding(horizontal = spacing.sm, vertical = spacing.sm),
        ) {
          Icon(
            imageVector = Icons.Rounded.WarningAmber,
            contentDescription = null,
            tint = warningColor,
            modifier = Modifier.size(18.dp).padding(top = 1.dp),
          )
          Text(
            text = medication.parentPracticalTipFa.ifBlank { safetyPreview },
            style = MaterialTheme.typography.bodySmall,
            color = warningColor,
            maxLines = 3,
            overflow = TextOverflow.Ellipsis,
          )
        }
      }

      Row(
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically,
        modifier = Modifier.fillMaxWidth(),
      ) {
        SourceBadge(reviewStatus = medication.review.status)
        Row(verticalAlignment = Alignment.CenterVertically) {
          Text(
            text = "نکات و هشدارها",
            style = MaterialTheme.typography.labelLarge,
            color = accentTint,
          )
          Spacer(Modifier.width(4.dp))
          Icon(
            imageVector = Icons.AutoMirrored.Rounded.ArrowForward,
            contentDescription = null,
            tint = accentTint,
            modifier = Modifier.size(16.dp),
          )
        }
      }
    }
  }
}

@Composable
fun ClinicalBulletList(
  items: List<String>,
  bulletColor: Color = MaterialTheme.colorScheme.primary,
  modifier: Modifier = Modifier,
  textStyle: androidx.compose.ui.text.TextStyle = MaterialTheme.typography.bodyMedium,
) {
  val spacing = ManoTheme.spacing
  Column(modifier = modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(spacing.xs)) {
    items.forEach { point ->
      Row(
        modifier = Modifier.fillMaxWidth(),
        verticalAlignment = Alignment.Top,
        horizontalArrangement = Arrangement.spacedBy(spacing.xs),
      ) {
        Box(
          modifier =
            Modifier
              .padding(top = 10.dp)
              .size(6.dp)
              .clip(CircleShape)
              .background(bulletColor)
        )
        Text(
          text = point,
          style = textStyle,
          color = MaterialTheme.colorScheme.onSurface,
          modifier = Modifier.weight(1f),
        )
      }
    }
  }
}

@Composable
fun ClinicalNote(
  title: String,
  items: List<String>,
  sources: List<SourceReference> = emptyList(),
  reviewStatus: ReviewStatus = ReviewStatus.APPROVED,
  modifier: Modifier = Modifier,
) {
  val spacing = ManoTheme.spacing
  Card(
    shape = ManoTheme.shapes.compactCard,
    colors = CardDefaults.cardColors(containerColor = manoTintedSurface(ManoTheme.colors.elevated, MaterialTheme.colorScheme.primary, lightAlpha = 0.72f, darkAlpha = 0.14f)),
    border = BorderStroke(1.dp, manoBorderColor()),
    modifier = modifier.fillMaxWidth(),
  ) {
    Column(modifier = Modifier.padding(spacing.cardPadding), verticalArrangement = Arrangement.spacedBy(spacing.cardItemGap)) {
      Row(
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically,
        modifier = Modifier.fillMaxWidth(),
      ) {
        Text(title, style = MaterialTheme.typography.titleSmall, color = MaterialTheme.colorScheme.primary)
        SourceBadge(reviewStatus = reviewStatus)
      }
      ClinicalBulletList(
        items = items,
        bulletColor = MaterialTheme.colorScheme.primary,
        textStyle = MaterialTheme.typography.bodyMedium,
      )
      if (sources.isNotEmpty()) {
        HorizontalDivider(color = manoBorderColor())
        sources.forEach { src ->
          Text(
            text = "منبع: ${src.publisher} — ${src.title}",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
          )
          if (src.url.isNotBlank()) LtrText(text = src.url, color = manoSemanticAccent(InfoBlue, DarkSky))
        }
      }
    }
  }
}

@Composable
fun PharmacistCtaCard(
  title: String = "ارتباط با داروساز",
  subtitle: String = "اگر درباره غلظت دارو، نحوه اندازه‌گیری با سرنگ mL یا مراقبت حمایتی پرسشی دارید، پرسش خود را ثبت کنید.",
  onClick: () -> Unit,
  modifier: Modifier = Modifier,
) {
  val shape = ManoTheme.shapes.card
  val isDark = LocalManoDarkTheme.current
  val connectAccent = if (isDark) DarkPlum else PlumCare
  val connectTextAccent = if (isDark) DarkPlum else PlumCareInk
  val cardBg = if (isDark) DarkSurface else PureWhite
  Card(
    shape = shape,
    colors = CardDefaults.cardColors(containerColor = cardBg),
    border = BorderStroke(1.dp, connectAccent.copy(alpha = if (isDark) 0.34f else 0.22f)),
    elevation = CardDefaults.cardElevation(defaultElevation = 0.dp),
    modifier = modifier.fillMaxWidth().manoSmoothEntrance(staggerIndex = 0, distanceDp = 12.dp),
  ) {
    Column(
      modifier =
        Modifier
          .fillMaxWidth()
          .padding(ManoTheme.spacing.cardPadding),
      verticalArrangement = Arrangement.spacedBy(ManoTheme.spacing.cardItemGap),
    ) {
      Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(ManoTheme.spacing.inlineGap)) {
        Box(
          contentAlignment = Alignment.Center,
          modifier =
            Modifier
              .size(60.dp)
              .clip(CircleShape)
              .background(
                Brush.radialGradient(
                  colors =
                    listOf(
                      PureWhite.copy(alpha = if (isDark) 0.15f else 0.98f),
                      connectAccent.copy(alpha = if (isDark) 0.24f else 0.14f),
                    )
                )
              )
              .border(
                width = 1.4.dp,
                brush =
                  Brush.linearGradient(
                    colors =
                      listOf(
                        if (isDark) connectAccent.copy(alpha = 0.68f) else PureWhite.copy(alpha = 0.95f),
                        connectAccent.copy(alpha = 0.38f),
                      )
                  ),
                shape = CircleShape,
              )
              .drawBehind {
                drawArc(
                  color = PureWhite.copy(alpha = if (isDark) 0.26f else 0.85f),
                  startAngle = 205f,
                  sweepAngle = 110f,
                  useCenter = false,
                  topLeft = Offset(size.width * 0.12f, size.height * 0.08f),
                  size = androidx.compose.ui.geometry.Size(size.width * 0.76f, size.height * 0.44f),
                  style = Stroke(width = 2.4f, cap = StrokeCap.Round),
                )
              },
        ) {
          Image(
            painter = painterResource(id = R.drawable.img_mano_orbit_hero),
            contentDescription = "شخصیت مانو کید برای ارتباط با داروساز",
            contentScale = ContentScale.Fit,
            modifier = Modifier.fillMaxSize().padding(4.dp).clip(CircleShape),
          )
        }
        Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
          Text(title, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold, color = connectTextAccent)
          SourceBadge(reviewStatus = ReviewStatus.APPROVED)
        }
      }
      Text(subtitle, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurface)
      ManoButton(
        text = "پرسش از داروساز",
        onClick = onClick,
        variant = ManoButtonVariant.Tonal,
        fullWidth = true,
        leadingIcon = Icons.Rounded.LocalPharmacy,
        testTag = "pharmacist_cta_button",
      )
    }
  }
}

@Composable
fun ConsentBox(
  checked: Boolean,
  onCheckedChange: (Boolean) -> Unit,
  title: String,
  description: String,
  modifier: Modifier = Modifier,
) {
  val colors = ManoTheme.colors
  Surface(
    color = colors.gold.container,
    shape = ManoTheme.shapes.chip,
    border = BorderStroke(1.dp, colors.gold.accent.copy(alpha = 0.45f)),
    modifier = modifier.fillMaxWidth(),
  ) {
    val spacing = ManoTheme.spacing
    Row(
      verticalAlignment = Alignment.Top,
      modifier =
        Modifier
          .clickable { onCheckedChange(!checked) }
          .padding(spacing.cardPaddingCompact)
          .minimumInteractiveComponentSize()
          .testTag("consent_checkbox_row"),
    ) {
      Checkbox(checked = checked, onCheckedChange = onCheckedChange)
      Spacer(Modifier.width(spacing.xs))
      Column(verticalArrangement = Arrangement.spacedBy(spacing.textPairGap)) {
        Text(title, style = MaterialTheme.typography.titleSmall, color = MaterialTheme.colorScheme.onSurface)
        Text(description, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
      }
    }
  }
}

@Composable
fun ProgressTimeline(
  steps: List<String>,
  currentStepIndex: Int,
  modifier: Modifier = Modifier,
) {
  Row(
    modifier = modifier.fillMaxWidth(),
    horizontalArrangement = Arrangement.spacedBy(6.dp),
    verticalAlignment = Alignment.CenterVertically,
  ) {
    steps.forEachIndexed { index, label ->
      val active = index <= currentStepIndex
      val isCurrent = index == currentStepIndex
      val targetFill = if (active) 1f else 0f
      val fillFraction by androidx.compose.animation.core.animateFloatAsState(
        targetValue = targetFill,
        animationSpec = androidx.compose.animation.core.spring(
          dampingRatio = 0.84f,
          stiffness = 340f,
        ),
        label = "progress_segment_fill_$index",
      )
      val activeColor = MaterialTheme.colorScheme.primary
      val inactiveColor = MaterialTheme.colorScheme.outline.copy(alpha = 0.45f)
      val labelColor by androidx.compose.animation.animateColorAsState(
        targetValue = if (active) activeColor else MaterialTheme.colorScheme.onSurfaceVariant,
        animationSpec = com.example.ui.theme.ManoMotion.DrawerColorSpec,
        label = "progress_segment_label_$index",
      )
      val barHeight by androidx.compose.animation.core.animateDpAsState(
        targetValue = if (isCurrent) 7.dp else 6.dp,
        animationSpec = com.example.ui.theme.ManoMotion.TabAccentDpSpec,
        label = "progress_segment_height_$index",
      )
      Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
        Box(
          modifier =
            Modifier
              .fillMaxWidth()
              .height(barHeight)
              .clip(RoundedCornerShape(4.dp))
              .background(inactiveColor),
        ) {
          Box(
            modifier =
              Modifier
                .fillMaxWidth(fillFraction.coerceIn(0f, 1f))
                .height(barHeight)
                .clip(RoundedCornerShape(4.dp))
                .background(activeColor),
          )
        }
        Text(
          text = label,
          style = MaterialTheme.typography.labelSmall,
          fontWeight = if (isCurrent) FontWeight.Bold else FontWeight.Normal,
          color = labelColor,
          maxLines = 1,
          overflow = TextOverflow.Ellipsis,
        )
      }
    }
  }
}

@Composable
fun EmptyState(
  title: String,
  subtitle: String,
  pose: MascotPose = MascotPose.WAIT,
  actionLabel: String? = null,
  onAction: (() -> Unit)? = null,
  modifier: Modifier = Modifier,
) {
  Card(
    shape = RoundedCornerShape(18.dp),
    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
    border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline),
    modifier = modifier.fillMaxWidth(),
  ) {
    val spacing = ManoTheme.spacing
    Column(
      modifier = Modifier.padding(spacing.xl).fillMaxWidth(),
      horizontalAlignment = Alignment.CenterHorizontally,
      verticalArrangement = Arrangement.spacedBy(spacing.cardItemGap),
    ) {
      ManoPoseAvatar(pose = pose, size = 84.dp)
      Text(title, style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.onSurface)
      Text(subtitle, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
      if (actionLabel != null && onAction != null) {
        ManoButton(
          text = actionLabel,
          onClick = onAction,
          variant = ManoButtonVariant.Outlined,
          leadingIcon = Icons.Rounded.Refresh,
        )
      }
    }
  }
}

data class RadialTopicItem(
  val id: String,
  val titleFa: String,
  val subtitleFa: String,
  val icon: ImageVector,
  val accentRole: TopicAccentRole = TopicAccentRole.TEAL,
  val iconKind: PediatricIconKind? = null,
)

/**
 * Optional creative navigation: rotatable semicircular/radial topic selector
 * with a conventional accessible clickable list/grid fallback and zero forced motion.
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun RadialTopicSelector(
  topics: List<RadialTopicItem>,
  onSelectTopic: (RadialTopicItem) -> Unit,
  modifier: Modifier = Modifier,
) {
  var useRadialView by remember { mutableStateOf(false) }
  var wheelOffset by remember { mutableFloatStateOf(0f) }
  val animatedOffset by animateFloatAsState(
    targetValue = wheelOffset,
    animationSpec = spring(),
    label = "radialStep",
  )

  Column(modifier = modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(10.dp)) {
    Row(
      modifier = Modifier.fillMaxWidth(),
      horizontalArrangement = Arrangement.SpaceBetween,
      verticalAlignment = Alignment.CenterVertically,
    ) {
      Text(
        text = if (useRadialView) "چرخ موضوعات (قابل چرخش با دکمه)" else "فهرست سریع موضوعات",
        style = MaterialTheme.typography.labelLarge,
        color = MaterialTheme.colorScheme.onSurfaceVariant,
      )
      ManoButton(
        text = if (useRadialView) "نمایش فهرست استاندارد" else "نمای چرخ موضوعات",
        onClick = { useRadialView = !useRadialView },
        variant = ManoButtonVariant.Outlined,
        testTag = "toggle_radial_view",
      )
    }

    if (useRadialView) {
      val visibleCount = 4
      val startIndex = ((animatedOffset.toInt() % topics.size) + topics.size) % topics.size
      val displayed = (0 until visibleCount).map { idx -> topics[(startIndex + idx) % topics.size] }
      Surface(
        color = manoTintedSurface(AquaSurface, MaterialTheme.colorScheme.primary, lightAlpha = 0.72f, darkAlpha = 0.14f),
        shape = RoundedCornerShape(topStart = 96.dp, topEnd = 96.dp, bottomStart = 20.dp, bottomEnd = 20.dp),
        border = BorderStroke(1.dp, manoBorderColor()),
        modifier = Modifier.fillMaxWidth(),
      ) {
        Column(
          modifier = Modifier.padding(16.dp),
          horizontalAlignment = Alignment.CenterHorizontally,
          verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
          Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceEvenly,
          ) {
            ManoButton(
              text = "قبلی",
              onClick = { wheelOffset -= 1f },
              variant = ManoButtonVariant.Outlined,
              modifier = Modifier.semantics { contentDescription = "چرخش به موضوع قبلی" },
            )
            ManoButton(
              text = "بعدی",
              onClick = { wheelOffset += 1f },
              variant = ManoButtonVariant.Outlined,
              modifier = Modifier.semantics { contentDescription = "چرخش به موضوع بعدی" },
            )
          }
          FlowRow(
            maxItemsInEachRow = 2,
            horizontalArrangement = Arrangement.spacedBy(10.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
            modifier = Modifier.fillMaxWidth(),
          ) {
            displayed.forEach { item ->
              TopicCard(
                title = item.titleFa,
                subtitle = item.subtitleFa,
                icon = item.icon,
                accentColor = item.accentRole.resolveAccentColor(),
                iconKind = item.iconKind,
                onClick = { onSelectTopic(item) },
                modifier = Modifier.weight(1f, fill = true).fillMaxWidth(0.47f),
                testTag = "radial_topic_${item.id}",
              )
            }
          }
        }
      }
    }

    // Always keep direct accessible grid tiles available when standard mode is active
    if (!useRadialView) {
      val spacing = ManoTheme.spacing
      Column(verticalArrangement = Arrangement.spacedBy(spacing.sm)) {
        topics.chunked(2).forEach { pair ->
          Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(spacing.sm),
          ) {
            pair.forEach { item ->
              TopicCard(
                title = item.titleFa,
                subtitle = item.subtitleFa,
                icon = item.icon,
                accentColor = item.accentRole.resolveAccentColor(),
                iconKind = item.iconKind,
                onClick = { onSelectTopic(item) },
                modifier = Modifier.weight(1f),
                testTag = "concern_tile_${item.id}",
              )
            }
            if (pair.size == 1) {
              Spacer(Modifier.weight(1f))
            }
          }
        }
      }
    }
  }
}

@Composable
fun CoreNavigationCard(
  title: String,
  subtitle: String,
  badgeText: String,
  icon: ImageVector,
  accentColor: Color,
  containerColor: Color,
  iconContainerColor: Color,
  onClick: () -> Unit,
  testTag: String,
  modifier: Modifier = Modifier,
  iconKind: PediatricIconKind? = null,
) {
  val isDark = LocalManoDarkTheme.current
  val shape = ManoTheme.shapes.card
  val borderColor = if (isDark) accentColor.copy(alpha = 0.30f) else HairlineBorder
  Card(
    onClick = onClick,
    shape = shape,
    colors = CardDefaults.cardColors(containerColor = containerColor),
    border = BorderStroke(1.dp, borderColor),
    elevation = CardDefaults.cardElevation(defaultElevation = 0.dp),
    modifier =
      modifier
        .fillMaxWidth()
        .manoSmoothEntrance(staggerIndex = 0, distanceDp = 12.dp)
        .minimumInteractiveComponentSize()
        .testTag(testTag),
  ) {
    Row(
      modifier =
        Modifier
          .fillMaxWidth()
          .padding(ManoTheme.spacing.cardPadding),
      verticalAlignment = Alignment.CenterVertically,
      horizontalArrangement = Arrangement.spacedBy(ManoTheme.spacing.inlineGap),
    ) {
      // Thin refined colored accent strip beside the 3D icon medallion
      Box(
        modifier =
          Modifier
            .width(4.dp)
            .height(44.dp)
            .clip(RoundedCornerShape(50))
            .background(accentColor)
      )
      ManoIconMedallion(
        icon = icon,
        accentColor = accentColor,
        iconKind = iconKind,
        containerSize = ManoIconScale.MedallionXl,
        iconSize = ManoIconScale.Xl,
        cornerRadius = 15.dp,
        modifier = Modifier.background(iconContainerColor, RoundedCornerShape(15.dp)).testTag("${testTag}_icon"),
      )

      Column(
        modifier = Modifier.weight(1f),
        verticalArrangement = Arrangement.spacedBy(4.dp),
      ) {
        Row(
          verticalAlignment = Alignment.CenterVertically,
          horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
          Text(
            text = title,
            style = ManoTheme.typeScale.cardTitle.copy(fontWeight = FontWeight.Bold),
            color = MaterialTheme.colorScheme.onSurface,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
            modifier = Modifier.weight(1f, fill = false),
          )
          Surface(
            color = accentColor.copy(alpha = 0.14f),
            shape = RoundedCornerShape(50),
            border = BorderStroke(0.75.dp, accentColor.copy(alpha = 0.25f)),
          ) {
            Text(
              text = badgeText,
              style = MaterialTheme.typography.labelSmall,
              color = accentColor,
              maxLines = 1,
              modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp),
            )
          }
        }
        Text(
          text = subtitle,
          style = MaterialTheme.typography.bodySmall,
          color = MaterialTheme.colorScheme.onSurfaceVariant,
          maxLines = 2,
          overflow = TextOverflow.Ellipsis,
        )
      }

      Surface(
        color = if (isDark) accentColor.copy(alpha = 0.16f) else PureWhite.copy(alpha = 0.85f),
        shape = CircleShape,
        border = BorderStroke(0.75.dp, accentColor.copy(alpha = 0.22f)),
        modifier =
          Modifier
            .size(ManoIconScale.MedallionSm)
            .testTag("${testTag}_arrow"),
      ) {
        Box(contentAlignment = Alignment.Center) {
          Icon(
            imageVector = Icons.AutoMirrored.Rounded.ArrowForward,
            contentDescription = null,
            tint = accentColor,
            modifier = Modifier.size(ManoIconScale.Xs),
          )
        }
      }
    }
  }
}

@Composable
fun SectionCard(
  modifier: Modifier = Modifier,
  content: @Composable ColumnScope.() -> Unit,
) {
  val isDark = LocalManoDarkTheme.current
  val colors = ManoTheme.colors
  val shape = RoundedCornerShape(22.dp)
  val tonalBg = colors.glassSurface
  val glassRimBrush =
    Brush.verticalGradient(
      colors =
        if (isDark) {
          listOf(colors.glassRim, colors.border.copy(alpha = 0.64f))
        } else {
          listOf(colors.glassRim, colors.border.copy(alpha = 0.68f))
        },
    )
  Surface(
    shape = shape,
    color = tonalBg,
    border = BorderStroke(1.dp, glassRimBrush),
    shadowElevation = if (isDark) 3.dp else 5.dp,
    modifier = modifier.fillMaxWidth().manoSmoothEntrance(staggerIndex = 0, distanceDp = 12.dp),
  ) {
    Column(
      modifier =
        Modifier
          .fillMaxWidth()
          .padding(horizontal = 16.dp, vertical = 15.dp),
      verticalArrangement = Arrangement.spacedBy(ManoTheme.spacing.cardItemGap),
      content = content,
    )
  }
}
