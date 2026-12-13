package com.example.ui.theme

import androidx.compose.animation.ContentTransform
import androidx.compose.animation.core.CubicBezierEasing
import androidx.compose.animation.core.Easing
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.SpringSpec
import androidx.compose.animation.core.TweenSpec
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.animation.scaleOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.animation.togetherWith
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.IntOffset

/**
 * Centralized Material 3 Expressive & Fluid Motion Tokens for MANO Kid.
 * Mirrors the Web CSS curves (`--mano-ease-emphasized-decel`, `--mano-ease-fluid-tab`,
 * `--mano-ease-emphasized-accel`) for 1:1 cross-platform choreography.
 */
object ManoMotion {
  /** Ultra-smooth M3 Emphasized Decelerate curve for entering pages, sheets, and cards. */
  val EmphasizedDecelerate: Easing = CubicBezierEasing(0.05f, 0.7f, 0.1f, 1.0f)

  /** Crisp M3 Emphasized Accelerate curve for departing screens and panels. */
  val EmphasizedAccelerate: Easing = CubicBezierEasing(0.3f, 0.0f, 0.8f, 0.15f)

  /** Silky exponential glide curve for sliding tab indicators and color morphing. */
  val FluidTab: Easing = CubicBezierEasing(0.22f, 1.0f, 0.36f, 1.0f)

  /** Gentle critically-damped spring for card vertical float & subtle scale settle. */
  val CardEntranceSpring: SpringSpec<Float> =
    spring(
      dampingRatio = 0.86f,
      stiffness = 290f,
    )

  /** Fast smooth alpha reveal paired with CardEntranceSpring so cards never pop harshly. */
  val CardFadeSpec: TweenSpec<Float> =
    tween(
      durationMillis = 320,
      easing = EmphasizedDecelerate,
    )

  /** Fluid spring for horizontal sliding tab indicator pills across RTL bottom & segmented bars. */
  val TabIndicatorSpring: SpringSpec<Float> =
    spring(
      dampingRatio = 0.78f,
      stiffness = 340f,
    )

  /** Expressive subtle-bounce spring for active tab icon micro-emphasis. */
  val TabIconSpring: SpringSpec<Float> =
    spring(
      dampingRatio = 0.64f,
      stiffness = 410f,
    )

  /** Smooth width/dimension animation for active tab top accents. */
  val TabAccentDpSpec: SpringSpec<Dp> =
    spring(
      dampingRatio = 0.76f,
      stiffness = 380f,
    )

  /** Smooth slide offset spec for RTL screen navigation and tab panels. */
  fun slideSpec(durationMillis: Int = 300): TweenSpec<IntOffset> =
    tween(durationMillis = durationMillis, easing = EmphasizedDecelerate)

  fun exitSlideSpec(durationMillis: Int = 200): TweenSpec<IntOffset> =
    tween(durationMillis = durationMillis, easing = EmphasizedAccelerate)

  fun fadeEnterSpec(durationMillis: Int = 240): TweenSpec<Float> =
    tween(durationMillis = durationMillis, easing = EmphasizedDecelerate)

  fun fadeExitSpec(durationMillis: Int = 170): TweenSpec<Float> =
    tween(durationMillis = durationMillis, easing = EmphasizedAccelerate)

  fun scaleEnterSpec(durationMillis: Int = 300): TweenSpec<Float> =
    tween(durationMillis = durationMillis, easing = EmphasizedDecelerate)

  /** Directional RTL content transition for in-screen segmented tab views. */
  fun tabContentTransform(movingForward: Boolean): ContentTransform {
    val direction = if (movingForward) -1 else 1
    return (
      fadeIn(animationSpec = fadeEnterSpec(240)) +
        slideInHorizontally(animationSpec = slideSpec(280)) { fullWidth -> direction * (fullWidth / 14) } +
        scaleIn(animationSpec = scaleEnterSpec(280), initialScale = 0.988f)
      ) togetherWith (
      fadeOut(animationSpec = fadeExitSpec(150)) +
        slideOutHorizontally(animationSpec = exitSlideSpec(190)) { fullWidth -> -direction * (fullWidth / 18) } +
        scaleOut(animationSpec = tween(170, easing = EmphasizedAccelerate), targetScale = 0.992f)
      )
  }

  /** Standard stagger delay (ms) per card index, capped cleanly for crisp cascade. */
  fun staggerDelayMs(index: Int): Long = (index.coerceIn(0, 6) * 48L)

  val TactilePressSpring: SpringSpec<Float> =
    spring(
      dampingRatio = Spring.DampingRatioMediumBouncy,
      stiffness = 520f,
    )
}
