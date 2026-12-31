package com.example.ui.theme

import androidx.compose.animation.ContentTransform
import androidx.compose.animation.EnterTransition
import androidx.compose.animation.ExitTransition
import androidx.compose.animation.core.CubicBezierEasing
import androidx.compose.animation.core.Easing
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.SpringSpec
import androidx.compose.animation.core.TweenSpec
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.animation.expandVertically
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.animation.scaleOut
import androidx.compose.animation.shrinkVertically
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.animation.togetherWith
import androidx.compose.ui.Alignment
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.IntSize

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

  /** Soft damped spring for sliding/collapsible supplement category bars & inline drawers. */
  val DrawerSizeSpring: SpringSpec<IntSize> =
    spring(
      dampingRatio = 0.85f,
      stiffness = 340f,
    )

  /** Responsive spring for chevron rotation, nudge, and tactile press micro-motion on drawer bars. */
  val DrawerFloatSpring: SpringSpec<Float> =
    spring(
      dampingRatio = 0.78f,
      stiffness = 380f,
    )

  /** Smooth surface/border color morphing for active category bars and tabs. */
  val DrawerColorSpec: TweenSpec<Color> =
    tween(
      durationMillis = 220,
      easing = FluidTab,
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

  /** Smooth M3 spring expand + fade-in for sliding/collapsible supplement category drawers. */
  fun drawerExpandEnter(): EnterTransition =
    expandVertically(
      animationSpec = DrawerSizeSpring,
      expandFrom = Alignment.Top,
    ) + fadeIn(animationSpec = fadeEnterSpec(230))

  /** Crisp emphasized-accelerate shrink + fade-out for closing supplement category drawers. */
  fun drawerCollapseExit(): ExitTransition =
    shrinkVertically(
      animationSpec = tween(durationMillis = 220, easing = EmphasizedAccelerate),
      shrinkTowards = Alignment.Top,
    ) + fadeOut(animationSpec = fadeExitSpec(160))

  /** Fluid RTL slide-and-settle entrance for dedicated supplement category hub views. */
  fun categoryHubEnter(): EnterTransition =
    slideInHorizontally(animationSpec = slideSpec(300)) { fullWidth -> -fullWidth / 10 } +
      fadeIn(animationSpec = fadeEnterSpec(240)) +
      scaleIn(animationSpec = scaleEnterSpec(280), initialScale = 0.985f)

  /** Clean RTL exit transition when closing a dedicated supplement category hub. */
  fun categoryHubExit(): ExitTransition =
    slideOutHorizontally(animationSpec = exitSlideSpec(210)) { fullWidth -> -fullWidth / 12 } +
      fadeOut(animationSpec = fadeExitSpec(170)) +
      scaleOut(animationSpec = tween(190, easing = EmphasizedAccelerate), targetScale = 0.988f)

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

  /** Smooth RTL slide-and-settle entrance when navigating into the symptom checker section. */
  fun symptomScreenEnter(fromLeft: Boolean = false): EnterTransition {
    val sign = if (fromLeft) 1 else -1
    return fadeIn(animationSpec = fadeEnterSpec(240)) +
      slideInHorizontally(animationSpec = slideSpec(290)) { fullWidth -> sign * (fullWidth / 9) } +
      scaleIn(animationSpec = scaleEnterSpec(290), initialScale = 0.986f)
  }

  /** Crisp emphasized-accelerate departure when leaving the symptom checker section. */
  fun symptomScreenExit(toRight: Boolean = false): ExitTransition {
    val sign = if (toRight) -1 else 1
    return fadeOut(animationSpec = fadeExitSpec(170)) +
      slideOutHorizontally(animationSpec = exitSlideSpec(200)) { fullWidth -> sign * (fullWidth / 14) } +
      scaleOut(animationSpec = tween(180, easing = EmphasizedAccelerate), targetScale = 0.992f)
  }

  /**
   * Directional RTL step transition for symptom screening wizard (symptom -> age/temp -> red flags -> outcome).
   * Keeps critical outcome and red-flag checklists brisk (< 280ms) with zero artificial delay.
   */
  fun symptomStepTransform(movingForward: Boolean): ContentTransform {
    val enterSign = if (movingForward) -1 else 1
    return (
      fadeIn(animationSpec = fadeEnterSpec(210)) +
        slideInHorizontally(animationSpec = slideSpec(260)) { fullWidth -> enterSign * (fullWidth / 10) } +
        scaleIn(animationSpec = scaleEnterSpec(260), initialScale = 0.988f)
      ) togetherWith (
      fadeOut(animationSpec = fadeExitSpec(135)) +
        slideOutHorizontally(animationSpec = exitSlideSpec(170)) { fullWidth -> -enterSign * (fullWidth / 14) } +
        scaleOut(animationSpec = tween(150, easing = EmphasizedAccelerate), targetScale = 0.994f)
      )
  }

  /** Gentle cross-fade + vertical settle when switching symptom flows (e.g., fever <-> abdominal pain). */
  fun symptomFlowContentTransform(): ContentTransform =
    (
      fadeIn(animationSpec = fadeEnterSpec(200)) +
        scaleIn(animationSpec = scaleEnterSpec(230), initialScale = 0.99f)
      ) togetherWith (
      fadeOut(animationSpec = fadeExitSpec(120)) +
        scaleOut(animationSpec = tween(140, easing = EmphasizedAccelerate), targetScale = 0.994f)
      )

  /** Brisk inline expand + fade for conditional screening inputs (temperature, exact age, companions, alerts). */
  fun screeningFieldEnter(): EnterTransition =
    expandVertically(
      animationSpec = spring(dampingRatio = 0.86f, stiffness = 380f),
      expandFrom = Alignment.Top,
    ) + fadeIn(animationSpec = fadeEnterSpec(190))

  /** Crisp collapse for conditional screening inputs and validation hints. */
  fun screeningFieldExit(): ExitTransition =
    shrinkVertically(
      animationSpec = tween(durationMillis = 170, easing = EmphasizedAccelerate),
      shrinkTowards = Alignment.Top,
    ) + fadeOut(animationSpec = fadeExitSpec(120))

  /** Standard stagger delay (ms) per card index, capped cleanly for crisp cascade. */
  fun staggerDelayMs(index: Int): Long = (index.coerceIn(0, 6) * 48L)

  val TactilePressSpring: SpringSpec<Float> =
    spring(
      dampingRatio = Spring.DampingRatioMediumBouncy,
      stiffness = 520f,
    )

  /** Responsive low-bouncy spring for pointer-hover card scaling and chevron glide. */
  val HoverScaleSpring: SpringSpec<Float> =
    spring(
      dampingRatio = 0.72f,
      stiffness = 400f,
    )

  /** Smooth damped spring for hover elevation, vertical lift, and border emphasis. */
  val HoverLiftDpSpring: SpringSpec<Dp> =
    spring(
      dampingRatio = 0.76f,
      stiffness = 380f,
    )

  /** Expressive delicate-bounce spring for icon medallion pop and micro-tilt on hover. */
  val HoverTiltSpring: SpringSpec<Float> =
    spring(
      dampingRatio = 0.62f,
      stiffness = 360f,
    )

  /** Crisp spring for hover border highlight thickness transitions. */
  val HoverBorderWidthSpring: SpringSpec<Dp> =
    spring(
      dampingRatio = 0.80f,
      stiffness = 420f,
    )
}
