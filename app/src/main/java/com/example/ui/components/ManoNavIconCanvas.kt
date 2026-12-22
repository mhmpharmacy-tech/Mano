package com.example.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.graphics.lerp
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.text.PlatformTextStyle
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.ui.theme.DarkManoSemanticColors
import com.example.ui.theme.LightManoSemanticColors
import com.example.ui.theme.VazirmatnFontFamily
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.sin

/**
 * Official MANO Kid sculptural brand crest in Calm Sage Clinical-Minimal palette:
 * - Sculpted forest-green / sage "M" monogram (#28594B -> #A9C4AE / dark #84C4A8)
 * - Soft sage & warm gold orbital arc wrapping gently around the monogram
 * - Subtle gold clinical spark accents radiating from the top-right peak
 */
@Composable
fun ManoBrandCrest(
  modifier: Modifier = Modifier,
  size: Dp = 44.dp,
  isDark: Boolean = false,
) {
  val palette = if (isDark) DarkManoSemanticColors else LightManoSemanticColors
  Canvas(modifier = modifier.size(size)) {
    val w = this.size.width
    val h = this.size.height

    val deepShadow = if (isDark) palette.card else palette.ink
    val forestBody = palette.cyan.accent
    val sageBright = palette.sage.accent
    val rimHighlight = if (isDark) palette.ink else palette.cyan.container
    val goldAccent = palette.cream.accent

    // Soft ambient teal-sage halo behind the "M"
    drawCircle(
      brush =
        Brush.radialGradient(
          listOf(
            forestBody.copy(alpha = if (isDark) 0.26f else 0.18f),
            Color.Transparent,
          )
        ),
      center = Offset(w * 0.48f, h * 0.56f),
      radius = w * 0.50f,
    )

    // Back half of the tilted orbital ring
    rotate(degrees = -24f, pivot = Offset(w * 0.50f, h * 0.58f)) {
      drawArc(
        brush =
          Brush.linearGradient(
            colors = listOf(deepShadow.copy(alpha = 0.55f), sageBright.copy(alpha = 0.80f)),
            start = Offset(w * 0.08f, h * 0.44f),
            end = Offset(w * 0.92f, h * 0.70f),
          ),
        startAngle = 195f,
        sweepAngle = 155f,
        useCenter = false,
        topLeft = Offset(w * 0.06f, h * 0.43f),
        size = Size(w * 0.88f, h * 0.30f),
        style = Stroke(width = w * 0.058f, cap = StrokeCap.Round),
      )
    }

    // Sculpted "M" monogram (grounding shadow layer)
    val mPath =
      Path().apply {
        moveTo(w * 0.24f, h * 0.78f)
        lineTo(w * 0.24f, h * 0.32f)
        cubicTo(w * 0.24f, h * 0.22f, w * 0.35f, h * 0.22f, w * 0.41f, h * 0.31f)
        lineTo(w * 0.50f, h * 0.46f)
        lineTo(w * 0.59f, h * 0.31f)
        cubicTo(w * 0.65f, h * 0.22f, w * 0.76f, h * 0.22f, w * 0.76f, h * 0.32f)
        lineTo(w * 0.76f, h * 0.78f)
      }
    drawPath(
      path = mPath,
      color = deepShadow.copy(alpha = if (isDark) 0.72f else 0.34f),
      style = Stroke(width = w * 0.172f, cap = StrokeCap.Round, join = StrokeJoin.Round),
    )

    // Primary Cyan-Teal to Forest Sage body stroke of the "M"
    drawPath(
      path = mPath,
      brush =
        Brush.linearGradient(
          colors = listOf(forestBody, sageBright, deepShadow),
          start = Offset(w * 0.20f, h * 0.20f),
          end = Offset(w * 0.78f, h * 0.82f),
        ),
      style = Stroke(width = w * 0.145f, cap = StrokeCap.Round, join = StrokeJoin.Round),
    )

    // Soft inner highlight crest running along the top-left ridge of "M"
    val mSpecular =
      Path().apply {
        moveTo(w * 0.225f, h * 0.73f)
        lineTo(w * 0.225f, h * 0.31f)
        cubicTo(w * 0.225f, h * 0.23f, w * 0.33f, h * 0.23f, w * 0.39f, h * 0.31f)
        lineTo(w * 0.49f, h * 0.45f)
        lineTo(w * 0.59f, h * 0.30f)
        cubicTo(w * 0.65f, h * 0.23f, w * 0.745f, h * 0.23f, w * 0.745f, h * 0.31f)
      }
    drawPath(
      path = mSpecular,
      brush =
        Brush.linearGradient(
          colors = listOf(rimHighlight.copy(alpha = 0.78f), forestBody.copy(alpha = 0.28f)),
          start = Offset(w * 0.22f, h * 0.22f),
          end = Offset(w * 0.75f, h * 0.60f),
        ),
      style = Stroke(width = w * 0.038f, cap = StrokeCap.Round, join = StrokeJoin.Round),
    )

    // Front arc of the tilted orbital ring
    rotate(degrees = -24f, pivot = Offset(w * 0.50f, h * 0.58f)) {
      drawArc(
        brush =
          Brush.linearGradient(
            colors = listOf(forestBody, rimHighlight, goldAccent),
            start = Offset(w * 0.06f, h * 0.58f),
            end = Offset(w * 0.94f, h * 0.52f),
          ),
        startAngle = 8f,
        sweepAngle = 166f,
        useCenter = false,
        topLeft = Offset(w * 0.06f, h * 0.43f),
        size = Size(w * 0.88f, h * 0.30f),
        style = Stroke(width = w * 0.064f, cap = StrokeCap.Round),
      )
    }

    // Refined warm gold clinical care sparks at top-right shoulder of "M"
    val rayStroke = w * 0.044f
    drawLine(
      color = goldAccent,
      start = Offset(w * 0.75f, h * 0.18f),
      end = Offset(w * 0.77f, h * 0.08f),
      strokeWidth = rayStroke,
      cap = StrokeCap.Round,
    )
    drawLine(
      color = goldAccent,
      start = Offset(w * 0.82f, h * 0.22f),
      end = Offset(w * 0.90f, h * 0.13f),
      strokeWidth = rayStroke,
      cap = StrokeCap.Round,
    )
  }
}

/**
 * Official brand "MANO [Kid]" wordmark lockup in Expanded Cyan-Teal & Forest Sage palette.
 */
@Composable
fun ManoKidWordmark(
  isDark: Boolean,
  modifier: Modifier = Modifier,
  fontSize: TextUnit = 18.sp,
) {
  val palette = if (isDark) DarkManoSemanticColors else LightManoSemanticColors
  val manoInk = palette.ink
  val pillStart = palette.cyan.accent
  val pillEnd = palette.sage.accent
  val pillText = palette.onPrimary
  val goldAccent = palette.cream.accent
  CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Ltr) {
    Row(
      modifier = modifier,
      verticalAlignment = Alignment.CenterVertically,
      horizontalArrangement = Arrangement.spacedBy(5.dp),
    ) {
      @Suppress("DEPRECATION")
      val wordmarkPlatformStyle = PlatformTextStyle(includeFontPadding = false)
      Text(
        text = "MANO",
        style =
          TextStyle(
            fontFamily = VazirmatnFontFamily,
            fontSize = fontSize,
            lineHeight = (fontSize.value + 3f).sp,
            fontWeight = FontWeight.ExtraBold,
            letterSpacing = 1.0.sp,
            platformStyle = wordmarkPlatformStyle,
          ),
        color = manoInk,
      )
      Box(contentAlignment = Alignment.TopEnd) {
        Box(
          contentAlignment = Alignment.Center,
          modifier =
            Modifier
              .clip(RoundedCornerShape(8.dp))
              .background(
                Brush.linearGradient(
                  listOf(pillStart, pillEnd)
                )
              )
              .padding(horizontal = 7.5.dp, vertical = 2.5.dp),
        ) {
          Text(
            text = "Kid",
            style =
              TextStyle(
                fontFamily = VazirmatnFontFamily,
                fontSize = (fontSize.value * 0.84f).sp,
                lineHeight = (fontSize.value * 0.96f).sp,
                fontWeight = FontWeight.ExtraBold,
                letterSpacing = 0.35.sp,
                platformStyle = wordmarkPlatformStyle,
              ),
            color = pillText,
          )
        }
        // Subtle warm gold care dot at top-right corner of the Kid pill
        Canvas(modifier = Modifier.size(8.dp).offset(x = 3.dp, y = (-3).dp)) {
          drawCircle(
            color = goldAccent,
            radius = size.minDimension * 0.36f,
          )
        }
      }
    }
  }
}

/**
 * Algorithmic parameterized Canvas iconography for MANO Kid's 5 core navigation pillars:
 * خانه (nav_home), علائم (nav_symptoms), داروها (nav_medicines), رشد (nav_growth), پرسش‌ها (nav_faq).
 *
 * Uses continuous `selectionProgress` (0f..1f) to morph dual-layer opacity, pulse nodes,
 * and harmonic geometric strokes smoothly without harsh corners.
 */
@Composable
fun ManoAlgorithmicNavIcon(
  tabTag: String,
  selectionProgress: Float,
  accentColor: Color,
  inactiveColor: Color,
  modifier: Modifier = Modifier,
) {
  val t = selectionProgress.coerceIn(0f, 1f)
  val tint = lerp(inactiveColor, accentColor, t)

  Canvas(modifier = modifier) {
    val w = size.width
    val h = size.height
    val strokeW = w * (0.068f + 0.010f * t)

    if (t > 0.05f) {
      drawCircle(
        brush =
          Brush.radialGradient(
            listOf(
              accentColor.copy(alpha = 0.12f * t),
              Color.Transparent,
            )
          ),
        center = Offset(w * 0.5f, h * 0.5f),
        radius = w * 0.48f,
      )
    }

    when (tabTag) {
      "nav_home" -> drawHomeSanctuaryGlyph(w, h, strokeW, t, tint, accentColor)
      "nav_symptoms" -> drawSymptomPulseGlyph(w, h, strokeW, t, tint, accentColor)
      "nav_fever" -> drawFeverCalculatorGlyph(w, h, strokeW, t, tint, accentColor)
      "nav_all" -> drawAllToolsGridGlyph(w, h, strokeW, t, tint, accentColor)
      "nav_supplements_hygiene" -> drawSupplementsHygieneGlyph(w, h, strokeW, t, tint, accentColor)
      "nav_pharmacist" -> drawPharmacistCareGlyph(w, h, strokeW, t, tint, accentColor)
      "nav_medicines" -> drawMedicineSyringeGlyph(w, h, strokeW, t, tint, accentColor)
      "nav_growth" -> drawGrowthBloomGlyph(w, h, strokeW, t, tint, accentColor)
      else -> drawDocumentedQaGlyph(w, h, strokeW, t, tint, accentColor)
    }
  }
}

private fun DrawScope.drawHomeSanctuaryGlyph(
  w: Float,
  h: Float,
  strokeW: Float,
  t: Float,
  tint: Color,
  accentColor: Color,
) {
  val bodyPath =
    Path().apply {
      moveTo(w * 0.20f, h * 0.45f)
      lineTo(w * 0.20f, h * 0.77f)
      quadraticTo(w * 0.20f, h * 0.85f, w * 0.28f, h * 0.85f)
      lineTo(w * 0.72f, h * 0.85f)
      quadraticTo(w * 0.80f, h * 0.85f, w * 0.80f, h * 0.77f)
      lineTo(w * 0.80f, h * 0.45f)
      lineTo(w * 0.50f, h * 0.20f)
      close()
    }
  if (t > 0.04f) {
    drawPath(path = bodyPath, color = accentColor.copy(alpha = 0.20f * t))
  }
  drawPath(
    path = bodyPath,
    color = tint,
    style = Stroke(width = strokeW, cap = StrokeCap.Round, join = StrokeJoin.Round),
  )

  // Protective arched roof canopy
  val roofPath =
    Path().apply {
      moveTo(w * 0.12f, h * 0.48f)
      quadraticTo(w * 0.34f, h * 0.26f, w * 0.50f, h * 0.17f)
      quadraticTo(w * 0.66f, h * 0.26f, w * 0.88f, h * 0.48f)
    }
  drawPath(
    path = roofPath,
    color = tint,
    style = Stroke(width = strokeW * 1.08f, cap = StrokeCap.Round, join = StrokeJoin.Round),
  )

  // Caring inner heart in sanctuary center (blooms smoothly with selection)
  val heartScale = 0.85f + 0.18f * t
  val hx = w * 0.50f
  val hy = h * 0.67f
  val heartPath =
    Path().apply {
      moveTo(hx, hy)
      cubicTo(hx - w * 0.14f * heartScale, hy - h * 0.08f, hx - w * 0.15f * heartScale, hy - h * 0.20f, hx - w * 0.06f * heartScale, hy - h * 0.22f)
      cubicTo(hx - w * 0.02f, hy - h * 0.23f, hx, hy - h * 0.19f, hx, hy - h * 0.17f)
      cubicTo(hx, hy - h * 0.19f, hx + w * 0.02f, hy - h * 0.23f, hx + w * 0.06f * heartScale, hy - h * 0.22f)
      cubicTo(hx + w * 0.15f * heartScale, hy - h * 0.20f, hx + w * 0.14f * heartScale, hy - h * 0.08f, hx, hy)
      close()
    }
  drawPath(path = heartPath, color = tint.copy(alpha = 0.42f + 0.58f * t))
}

private fun DrawScope.drawSymptomPulseGlyph(
  w: Float,
  h: Float,
  strokeW: Float,
  t: Float,
  tint: Color,
  accentColor: Color,
) {
  // Algorithmic golden-curve clinical shield
  val shield =
    Path().apply {
      moveTo(w * 0.50f, h * 0.14f)
      cubicTo(w * 0.72f, h * 0.17f, w * 0.83f, h * 0.24f, w * 0.83f, h * 0.44f)
      cubicTo(w * 0.83f, h * 0.67f, w * 0.65f, h * 0.83f, w * 0.50f, h * 0.89f)
      cubicTo(w * 0.35f, h * 0.83f, w * 0.17f, h * 0.67f, w * 0.17f, h * 0.44f)
      cubicTo(w * 0.17f, h * 0.24f, w * 0.28f, h * 0.17f, w * 0.50f, h * 0.14f)
      close()
    }
  if (t > 0.04f) {
    drawPath(path = shield, color = accentColor.copy(alpha = 0.19f * t))
  }
  drawPath(
    path = shield,
    color = tint,
    style = Stroke(width = strokeW, cap = StrokeCap.Round, join = StrokeJoin.Round),
  )

  // Dynamic calm ECG wave whose amplitude responds smoothly to selectionProgress
  val peak = 0.07f + 0.06f * t
  val pulsePath =
    Path().apply {
      moveTo(w * 0.26f, h * 0.52f)
      lineTo(w * 0.38f, h * 0.52f)
      lineTo(w * 0.45f, h * (0.52f - peak))
      lineTo(w * 0.53f, h * (0.52f + peak * 0.9f))
      lineTo(w * 0.60f, h * (0.52f - peak * 0.45f))
      lineTo(w * 0.66f, h * 0.52f)
      lineTo(w * 0.74f, h * 0.52f)
    }
  drawPath(
    path = pulsePath,
    color = tint,
    style = Stroke(width = strokeW * 0.92f, cap = StrokeCap.Round, join = StrokeJoin.Round),
  )
}

private fun DrawScope.drawMedicineSyringeGlyph(
  w: Float,
  h: Float,
  strokeW: Float,
  t: Float,
  tint: Color,
  accentColor: Color,
) {
  // Algorithmic tilted capsule / precision pediatric bottle + droplet
  rotate(degrees = -34f + 6f * t, pivot = Offset(w * 0.50f, h * 0.50f)) {
    val bodyRectTopLeft = Offset(w * 0.35f, h * 0.20f)
    val bodyRectSize = Size(w * 0.30f, h * 0.58f)
    if (t > 0.04f) {
      drawRoundRect(
        color = accentColor.copy(alpha = 0.20f * t),
        topLeft = bodyRectTopLeft,
        size = bodyRectSize,
        cornerRadius = CornerRadius(w * 0.15f, w * 0.15f),
      )
    }
    drawRoundRect(
      color = tint,
      topLeft = bodyRectTopLeft,
      size = bodyRectSize,
      cornerRadius = CornerRadius(w * 0.15f, w * 0.15f),
      style = Stroke(width = strokeW),
    )
    // Lower liquid fill segment
    drawRoundRect(
      color = tint.copy(alpha = 0.30f + 0.55f * t),
      topLeft = Offset(w * 0.375f, h * 0.50f),
      size = Size(w * 0.25f, h * 0.25f),
      cornerRadius = CornerRadius(w * 0.12f, w * 0.12f),
    )
    // Calibrated dosage scale ticks
    listOf(0.36f, 0.45f, 0.54f).forEach { ty ->
      drawLine(
        color = tint,
        start = Offset(w * 0.36f, h * ty),
        end = Offset(w * 0.45f, h * ty),
        strokeWidth = strokeW * 0.72f,
        cap = StrokeCap.Round,
      )
    }
  }
}

private fun DrawScope.drawGrowthBloomGlyph(
  w: Float,
  h: Float,
  strokeW: Float,
  t: Float,
  tint: Color,
  accentColor: Color,
) {
  // Grounded gentle hill baseline
  val ground =
    Path().apply {
      moveTo(w * 0.22f, h * 0.82f)
      quadraticTo(w * 0.50f, h * 0.74f, w * 0.78f, h * 0.82f)
    }
  drawPath(
    path = ground,
    color = tint.copy(alpha = 0.72f + 0.28f * t),
    style = Stroke(width = strokeW * 0.90f, cap = StrokeCap.Round),
  )

  // Rising stem
  drawLine(
    color = tint,
    start = Offset(w * 0.50f, h * 0.78f),
    end = Offset(w * 0.50f, h * (0.38f - 0.06f * t)),
    strokeWidth = strokeW,
    cap = StrokeCap.Round,
  )

  // Unfurling twin parametric leaves
  val spread = 0.04f * t
  val rightLeaf =
    Path().apply {
      moveTo(w * 0.50f, h * 0.56f)
      cubicTo(w * 0.52f, h * (0.34f - spread), w * 0.74f, h * (0.30f - spread), w * 0.82f, h * (0.36f - spread))
      cubicTo(w * 0.77f, h * 0.52f, w * 0.62f, h * 0.58f, w * 0.50f, h * 0.56f)
      close()
    }
  val leftLeaf =
    Path().apply {
      moveTo(w * 0.50f, h * 0.62f)
      cubicTo(w * 0.46f, h * (0.42f - spread), w * 0.27f, h * (0.39f - spread), w * 0.19f, h * (0.45f - spread))
      cubicTo(w * 0.24f, h * 0.58f, w * 0.39f, h * 0.63f, w * 0.50f, h * 0.62f)
      close()
    }
  if (t > 0.04f) {
    drawPath(rightLeaf, color = accentColor.copy(alpha = 0.22f * t))
    drawPath(leftLeaf, color = accentColor.copy(alpha = 0.18f * t))
  }
  drawPath(rightLeaf, color = tint, style = Stroke(width = strokeW * 0.95f, join = StrokeJoin.Round))
  drawPath(leftLeaf, color = tint, style = Stroke(width = strokeW * 0.95f, join = StrokeJoin.Round))

  // Milestone 4-point star at crown
  val starCx = w * 0.50f
  val starCy = h * 0.22f
  val starR = w * (0.09f + 0.04f * t)
  val starPath = Path()
  for (i in 0 until 8) {
    val angle = (i * PI / 4.0) - PI / 2.0
    val r = if (i % 2 == 0) starR else starR * 0.36f
    val px = starCx + (r * cos(angle)).toFloat()
    val py = starCy + (r * sin(angle)).toFloat()
    if (i == 0) starPath.moveTo(px, py) else starPath.lineTo(px, py)
  }
  starPath.close()
  drawPath(starPath, color = tint)
}

private fun DrawScope.drawDocumentedQaGlyph(
  w: Float,
  h: Float,
  strokeW: Float,
  t: Float,
  tint: Color,
  accentColor: Color,
) {
  // Soft rounded conversation bubble with reassuring guide lines
  val bubblePath =
    Path().apply {
      moveTo(w * 0.24f, h * 0.20f)
      lineTo(w * 0.76f, h * 0.20f)
      quadraticTo(w * 0.86f, h * 0.20f, w * 0.86f, h * 0.30f)
      lineTo(w * 0.86f, h * 0.63f)
      quadraticTo(w * 0.86f, h * 0.73f, w * 0.76f, h * 0.73f)
      lineTo(w * 0.65f, h * 0.73f)
      lineTo(w * 0.52f, h * 0.85f)
      lineTo(w * 0.47f, h * 0.73f)
      lineTo(w * 0.24f, h * 0.73f)
      quadraticTo(w * 0.14f, h * 0.73f, w * 0.14f, h * 0.63f)
      lineTo(w * 0.14f, h * 0.30f)
      quadraticTo(w * 0.14f, h * 0.20f, w * 0.24f, h * 0.20f)
      close()
    }
  if (t > 0.04f) {
    drawPath(bubblePath, color = accentColor.copy(alpha = 0.20f * t))
  }
  drawPath(
    path = bubblePath,
    color = tint,
    style = Stroke(width = strokeW, cap = StrokeCap.Round, join = StrokeJoin.Round),
  )

  // Serene curved question/answer guide bars + glowing verification node
  drawLine(
    color = tint,
    start = Offset(w * 0.30f, h * 0.39f),
    end = Offset(w * 0.58f, h * 0.39f),
    strokeWidth = strokeW * 0.90f,
    cap = StrokeCap.Round,
  )
  drawLine(
    color = tint.copy(alpha = 0.78f),
    start = Offset(w * 0.30f, h * 0.53f),
    end = Offset(w * 0.70f, h * 0.53f),
    strokeWidth = strokeW * 0.90f,
    cap = StrokeCap.Round,
  )
  drawCircle(
    color = tint,
    center = Offset(w * 0.70f, h * 0.39f),
    radius = w * (0.045f + 0.02f * t),
  )
}

private fun DrawScope.drawSupplementsHygieneGlyph(
  w: Float,
  h: Float,
  strokeW: Float,
  t: Float,
  tint: Color,
  accentColor: Color,
) {
  // Pure hygiene droplet paired with a protective vitamin leaf sparkle
  val dropPath =
    Path().apply {
      moveTo(w * 0.44f, h * 0.16f)
      cubicTo(w * 0.58f, h * 0.36f, w * 0.68f, h * 0.50f, w * 0.68f, h * 0.63f)
      cubicTo(w * 0.68f, h * 0.78f, w * 0.57f, h * 0.86f, w * 0.44f, h * 0.86f)
      cubicTo(w * 0.31f, h * 0.86f, w * 0.20f, h * 0.78f, w * 0.20f, h * 0.63f)
      cubicTo(w * 0.20f, h * 0.50f, w * 0.30f, h * 0.36f, w * 0.44f, h * 0.16f)
      close()
    }
  if (t > 0.04f) {
    drawPath(path = dropPath, color = accentColor.copy(alpha = 0.20f * t))
  }
  drawPath(
    path = dropPath,
    color = tint,
    style = Stroke(width = strokeW, cap = StrokeCap.Round, join = StrokeJoin.Round),
  )

  // Inner soft reflection arc inside droplet
  val shine =
    Path().apply {
      moveTo(w * 0.32f, h * 0.62f)
      quadraticTo(w * 0.33f, h * 0.73f, w * 0.42f, h * 0.75f)
    }
  drawPath(
    path = shine,
    color = tint.copy(alpha = 0.65f + 0.35f * t),
    style = Stroke(width = strokeW * 0.75f, cap = StrokeCap.Round),
  )

  // Vitamin sparkle star at upper right
  val sx = w * 0.76f
  val sy = h * 0.30f
  val sr = w * (0.11f + 0.03f * t)
  drawLine(tint, Offset(sx, sy - sr), Offset(sx, sy + sr), strokeW * 0.85f, StrokeCap.Round)
  drawLine(tint, Offset(sx - sr, sy), Offset(sx + sr, sy), strokeW * 0.85f, StrokeCap.Round)
}

private fun DrawScope.drawPharmacistCareGlyph(
  w: Float,
  h: Float,
  strokeW: Float,
  t: Float,
  tint: Color,
  accentColor: Color,
) {
  // Rounded consultation bubble housing a reassuring pharmacy cross
  val bubblePath =
    Path().apply {
      moveTo(w * 0.24f, h * 0.17f)
      lineTo(w * 0.76f, h * 0.17f)
      quadraticTo(w * 0.86f, h * 0.17f, w * 0.86f, h * 0.27f)
      lineTo(w * 0.86f, h * 0.64f)
      quadraticTo(w * 0.86f, h * 0.74f, w * 0.76f, h * 0.74f)
      lineTo(w * 0.63f, h * 0.74f)
      lineTo(w * 0.50f, h * 0.86f)
      lineTo(w * 0.44f, h * 0.74f)
      lineTo(w * 0.24f, h * 0.74f)
      quadraticTo(w * 0.14f, h * 0.74f, w * 0.14f, h * 0.64f)
      lineTo(w * 0.14f, h * 0.27f)
      quadraticTo(w * 0.14f, h * 0.17f, w * 0.24f, h * 0.17f)
      close()
    }
  if (t > 0.04f) {
    drawPath(path = bubblePath, color = accentColor.copy(alpha = 0.20f * t))
  }
  drawPath(
    path = bubblePath,
    color = tint,
    style = Stroke(width = strokeW, cap = StrokeCap.Round, join = StrokeJoin.Round),
  )

  // Pharmacy plus emblem inside the consultation bubble
  val cx = w * 0.50f
  val cy = h * 0.455f
  val arm = w * (0.14f + 0.02f * t)
  drawLine(tint, Offset(cx, cy - arm), Offset(cx, cy + arm), strokeW * 1.05f, StrokeCap.Round)
  drawLine(tint, Offset(cx - arm, cy), Offset(cx + arm, cy), strokeW * 1.05f, StrokeCap.Round)
}

private fun DrawScope.drawFeverCalculatorGlyph(
  w: Float,
  h: Float,
  strokeW: Float,
  t: Float,
  tint: Color,
  accentColor: Color,
) {
  // Crisp clinical dose calculator & thermometer glyph matching mockup's "تب‌بر" tab
  val cardTopLeft = Offset(w * 0.21f, h * 0.14f)
  val cardSize = Size(w * 0.58f, h * 0.72f)
  val corner = CornerRadius(w * 0.12f, w * 0.12f)
  if (t > 0.04f) {
    drawRoundRect(
      color = accentColor.copy(alpha = 0.18f * t),
      topLeft = cardTopLeft,
      size = cardSize,
      cornerRadius = corner,
    )
  }
  drawRoundRect(
    color = tint,
    topLeft = cardTopLeft,
    size = cardSize,
    cornerRadius = corner,
    style = Stroke(width = strokeW),
  )
  // Top dose readout display bar
  drawRoundRect(
    color = tint.copy(alpha = 0.32f + 0.45f * t),
    topLeft = Offset(w * 0.31f, h * 0.25f),
    size = Size(w * 0.38f, h * 0.14f),
    cornerRadius = CornerRadius(w * 0.04f, w * 0.04f),
  )
  // 2x2 keypad dots representing weight/dose entry
  val dotR = w * (0.048f + 0.008f * t)
  listOf(0.37f, 0.63f).forEach { rx ->
    listOf(0.55f, 0.71f).forEach { ry ->
      drawCircle(color = tint, radius = dotR, center = Offset(w * rx, h * ry))
    }
  }
}

private fun DrawScope.drawAllToolsGridGlyph(
  w: Float,
  h: Float,
  strokeW: Float,
  t: Float,
  tint: Color,
  accentColor: Color,
) {
  // Four clean rounded squares matching mockup's "همه" tab
  val boxSize = Size(w * 0.27f, h * 0.27f)
  val corner = CornerRadius(w * 0.07f, w * 0.07f)
  val coords = listOf(
    Offset(w * 0.18f, h * 0.18f),
    Offset(w * 0.55f, h * 0.18f),
    Offset(w * 0.18f, h * 0.55f),
    Offset(w * 0.55f, h * 0.55f),
  )
  coords.forEach { topLeft ->
    if (t > 0.04f) {
      drawRoundRect(
        color = accentColor.copy(alpha = 0.22f * t),
        topLeft = topLeft,
        size = boxSize,
        cornerRadius = corner,
      )
    }
    drawRoundRect(
      color = tint,
      topLeft = topLeft,
      size = boxSize,
      cornerRadius = corner,
      style = Stroke(width = strokeW * 0.96f),
    )
  }
}

