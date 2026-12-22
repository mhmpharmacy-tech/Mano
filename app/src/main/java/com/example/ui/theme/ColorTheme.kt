package com.example.ui.theme

import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp

/**
 * Unified Theme & Color Source of Truth for MANO Kid (Editorial Pediatric Sanctuary).
 *
 * Expanded Curated 6-Family Harmonic Palette (1:1 Parity with Web mano-tokens.css & index.css):
 * - Canvas (Warm Pearl Silk): #FBF9F4 | Surface (Porcelain): #FFFFFF | Hairline: #E5E0D5
 * - Deep Cypress Ink: #122B2A | Muted Pine: #476260
 * - Hero Atmospheric Gradient: #0C3D42 -> #135D5B -> #1F4A68 (Glow #4CC9B8, Apricot #F2A679)
 * - 6 Controlled Icon & Category Families (never monochrome, never garish rainbow):
 *   1. Emerald-Teal (Core Care / Fever Control): #0F5C58 on #E1F3F0
 *   2. Lagoon-Cyan (Scanner / Medicines / Devices): #165E7D on #E1F1F7
 *   3. Terracotta-Coral (Symptoms / Alerts / Safety): #B84231 on #FCECE7
 *   4. Warm Honey-Amber (Supplements / Timers / Notice): #945B10 on #FBF1DC
 *   5. Botanical Olive-Sage (Growth / Nutrition / Hygiene): #266B45 on #E7F3E8
 *   6. Muted Iris-Plum (Vaccines / Treatment Plan / Pharmacist / FAQ): #5B458B on #EFEBF8
 * - Synchronized Low-Glare Night Care Dark Mode (#0F1413 obsidian canvas, #171F1E card, #58BFB3 calm teal).
 */
object ManoIdentityPalette {
  // Core Canvas & Primary Identity Tokens
  val Background = Color(0xFFFBF9F4)
  val Surface = Color(0xFFFFFFFF)
  val SoftSage = Color(0xFFE1F3F0)
  val PrimaryMedicalGreen = Color(0xFF0F5C58)
  val DeepForestText = Color(0xFF122B2A)
  val SecondaryText = Color(0xFF476260)
  val SoftLavender = Color(0xFFEFEBF8)
  val IntelligentCyan = Color(0xFFE1F1F7)

  // Semantic Identity Aliases
  val WarmIvory = Background
  val PureWhite = Surface
  val MutedSage = SoftSage
  val MutedSageWash = Color(0xFFF1F7F5)
  val MutedSageMist = Color(0xFF7CB8AE)
  val MutedSageAccent = PrimaryMedicalGreen
  val DeepForest = PrimaryMedicalGreen
  val DeepForestHover = Color(0xFF0B4643)

  // Bespoke Deep-Gradient Hero Banner Tokens
  val HeroDeepStart = Color(0xFF0C3D42)
  val HeroDeepMid = Color(0xFF135D5B)
  val HeroDeepEnd = Color(0xFF1F4A68)
  val HeroDarkDeepStart = Color(0xFF0B1E20)
  val HeroDarkDeepMid = Color(0xFF112F2E)
  val HeroDarkDeepEnd = Color(0xFF172B3A)
  val HeroLuminousGlow = Color(0xFF4CC9B8)
  val HeroWarmHalo = Color(0xFFF2A679)
  val HeroDarkLuminousGlow = Color(0xFF3FA69B)
  val HeroDarkWarmHalo = Color(0xFFD9956C)
  val HeroGlassSurface = Color(0x26FFFFFF)
  val HeroGlassBorder = Color(0x45FFFFFF)
  val HeroOnSurface = Color(0xFFFFFFFF)
  val HeroOnSurfaceMuted = Color(0xFFD5E9E6)

  // Educational Preview Notice Banner Tokens (Family 4 — Honey Amber)
  val PreviewBannerSurface = Color(0xFFFBF1DC)
  val PreviewBannerBorder = Color(0xFFEAD19E)
  val PreviewBannerInk = Color(0xFF6B410B)

  // Orbit & Supporting Tonal Surfaces
  val OrbitCyan = Color(0xFF58BFB3)
  val OrbitCyanWash = IntelligentCyan
  val WarmSand = Color(0xFFE5E0D5)
  val SkySurface = IntelligentCyan

  // Clinical Ink Hierarchy (DeepForestText > 14:1, SecondaryText > 6.3:1 on PureWhite)
  val MidnightInk = DeepForestText
  val MutedSlate = Color(0xFF3E5654)

  // Curated 6-Family Harmonic Spectrum (Light Mode — WCAG AA >= 4.5:1)
  // 1. Emerald-Teal
  val EmeraldBorder = Color(0xFFBCE2DC)
  // 2. Lagoon-Cyan
  val Info = Color(0xFF165E7D)
  val InfoInk = Color(0xFF124C66)
  val InfoSurface = IntelligentCyan
  val InfoBorder = Color(0xFFBCDCE9)
  // 3. Terracotta-Coral
  val Danger = Color(0xFFB84231)
  val DangerCrimson = Danger
  val DangerSurface = Color(0xFFFCECE7)
  val DangerBorder = Color(0xFFF2C9BE)
  // 4. Warm Honey-Amber
  val Caution = Color(0xFF945B10)
  val CautionAmber = Caution
  val CautionInk = Color(0xFF74450A)
  val CautionSurface = Color(0xFFFBF1DC)
  // 5. Botanical Olive-Sage
  val Success = Color(0xFF266B45)
  val SuccessSage = Success
  val SuccessSurface = Color(0xFFE7F3E8)
  val SuccessBorder = Color(0xFFC4E0C7)
  // 6. Muted Iris-Plum
  val PlumCare = Color(0xFF5B458B)
  val PlumInk = Color(0xFF483572)
  val PlumBorder = Color(0xFFD5CBEA)

  // Legacy alias compatibility
  val InfoBlue = Info

  // Synchronized Low-Glare Night Care Dark Palette (Soft Warm Obsidian + Muted Eye-Comfort Accents)
  val DarkBackground = Color(0xFF0F1413)
  val DarkSurface = Color(0xFF171F1E)
  val DarkSurfaceHigh = Color(0xFF1F2A28)
  val DarkBorder = Color(0xFF2C3A38)
  val DarkPrimary = Color(0xFF58BFB3)
  val DarkOnPrimary = Color(0xFF0D1514)
  val DarkTextPrimary = Color(0xFFEAE6DC)
  val DarkTextMuted = Color(0xFF9FB2AE)

  // 6 Curated Families — Low-Glare Night Comfort Accents & Deep Dimmed Containers
  val DarkTealContainer = Color(0xFF172B29)
  val DarkTealBorder = Color(0xFF284744)
  val DarkSky = Color(0xFF6AB3D3)
  val DarkSkyContainer = Color(0xFF162733)
  val DarkSkyBorder = Color(0xFF274457)
  val DarkCoral = Color(0xFFEE8678)
  val DarkErrorContainer = Color(0xFF331D1B)
  val DarkOnErrorContainer = Color(0xFFF9DFDA)
  val DarkCoralBorder = Color(0xFF5E332F)
  val DarkGold = Color(0xFFE5B96B)
  val DarkPreviewBannerSurface = Color(0xFF2E2414)
  val DarkPreviewBannerBorder = Color(0xFF524022)
  val DarkPreviewBannerInk = Color(0xFFF5DEB3)
  val DarkSage = Color(0xFF74C295)
  val DarkOliveContainer = Color(0xFF182B21)
  val DarkOliveBorder = Color(0xFF2A4D3A)
  val DarkPlum = Color(0xFFB6A4E3)
  val DarkPlumContainer = Color(0xFF231E33)
  val DarkPlumBorder = Color(0xFF423861)

  // Deep Calming Navy-Teal Night Glass & Nocturnal Atmosphere Tokens
  val DarkNocturneNavyWash = Color(0xFF0E2938)
  val DarkNocturneTealGlow = Color(0xFF144B52)
  val DarkNocturneIndigoDepth = Color(0xFF132236)
  val DarkGlassNavySurface = Color(0xFF11222B)
  val DarkGlassNavyStrong = Color(0xFF142A35)
  val DarkGlassMoonlightRim = Color(0xFF84E0D6)
  val PackshotStageLight = Color(0xFFFFFFFF)
  val PackshotStageDark = Color(0xFFF3F7F6)
}

// Core Identity Aliases
val WarmIvory = ManoIdentityPalette.WarmIvory
val PureWhite = ManoIdentityPalette.PureWhite
val MutedSage = ManoIdentityPalette.SoftSage
val SoftSage = ManoIdentityPalette.SoftSage
val MutedSageWash = ManoIdentityPalette.MutedSageWash
val DeepForest = ManoIdentityPalette.PrimaryMedicalGreen
val DeepScreen = ManoIdentityPalette.DeepForestText
val MidnightInk = ManoIdentityPalette.DeepForestText
val DarkInk = ManoIdentityPalette.DeepForestText
val MutedSlate = ManoIdentityPalette.MutedSlate
val SecondaryText = ManoIdentityPalette.SecondaryText
val OrbitCyan = ManoIdentityPalette.OrbitCyan
val IntelligentCyan = ManoIdentityPalette.IntelligentCyan
val SoftLavender = ManoIdentityPalette.SoftLavender
val WarmSand = ManoIdentityPalette.WarmSand
val HairlineBorder = ManoIdentityPalette.WarmSand
val ShadowSlate = ManoIdentityPalette.DeepForestText

val TealGlow = ManoIdentityPalette.OrbitCyan
val CleanWhite = ManoIdentityPalette.MutedSageWash
val KidLime = ManoIdentityPalette.MutedSageMist
val KidLimeInk = ManoIdentityPalette.PrimaryMedicalGreen
val SparkYellow = ManoIdentityPalette.CautionAmber
val MetallicSilver = ManoIdentityPalette.WarmSand
val GlassCyanRim = ManoIdentityPalette.OrbitCyan
val DeepTealGlass = ManoIdentityPalette.DarkBackground

val DeepTeal = ManoIdentityPalette.PrimaryMedicalGreen
val DeepTealHover = ManoIdentityPalette.DeepForestHover
val SeaGreen = ManoIdentityPalette.PrimaryMedicalGreen
val LightMint = ManoIdentityPalette.SoftSage
val AquaSurface = ManoIdentityPalette.IntelligentCyan

val SoftSkyHalo = ManoIdentityPalette.SkySurface
val SoftMintHalo = ManoIdentityPalette.OrbitCyan
val SoftMintCard = ManoIdentityPalette.Background
val SoftSkyElevated = ManoIdentityPalette.SoftSage
val AquaBreeze = ManoIdentityPalette.SkySurface
val MintFrost = ManoIdentityPalette.IntelligentCyan
val SkyLavenderWash = ManoIdentityPalette.SoftLavender
val PeachMilk = ManoIdentityPalette.Background
val SilkMint = ManoIdentityPalette.SoftSage
val SoftApricot = ManoIdentityPalette.Background
val PaleWarmSand = ManoIdentityPalette.CautionSurface
val AccentGold = ManoIdentityPalette.CautionAmber
val GoldSurface = ManoIdentityPalette.CautionSurface

// Semantic & Topic Spectrum Tokens (Mapped cleanly across the 6 harmonic families)
val JadeCare = ManoIdentityPalette.PrimaryMedicalGreen
val JadeCareInk = ManoIdentityPalette.DeepForestText
val JadeSurface = ManoIdentityPalette.SoftSage
val CoralCare = ManoIdentityPalette.DangerCrimson
val CoralCareInk = ManoIdentityPalette.DangerCrimson
val CoralSurface = ManoIdentityPalette.DangerSurface
val SkyCare = ManoIdentityPalette.InfoBlue
val SkyCareInk = ManoIdentityPalette.InfoInk
val SkySurface = ManoIdentityPalette.SkySurface
val OliveCare = ManoIdentityPalette.SuccessSage
val OliveCareInk = ManoIdentityPalette.SuccessSage
val OliveSurface = ManoIdentityPalette.SuccessSurface
val OrangeCare = ManoIdentityPalette.CautionAmber
val OrangeCareInk = ManoIdentityPalette.CautionInk
val OrangeSurface = ManoIdentityPalette.CautionSurface
val CalmAquaCare = ManoIdentityPalette.Info
val CalmAquaInk = ManoIdentityPalette.InfoInk
val CalmAquaSurface = ManoIdentityPalette.IntelligentCyan
val ChampagneCare = ManoIdentityPalette.CautionAmber
val ChampagneSurface = ManoIdentityPalette.CautionSurface
val SageCare = ManoIdentityPalette.SuccessSage
val SageSurface = ManoIdentityPalette.SuccessSurface
val PlumCare = ManoIdentityPalette.PlumCare
val PlumCareInk = ManoIdentityPalette.PlumInk
val PlumSurface = ManoIdentityPalette.SoftLavender
val MangoCare = ManoIdentityPalette.CautionAmber
val MangoSurface = ManoIdentityPalette.CautionSurface
val AquaCare = ManoIdentityPalette.InfoBlue
val StrawberryCare = ManoIdentityPalette.DangerCrimson

val DangerCrimson = ManoIdentityPalette.DangerCrimson
val DangerSurface = ManoIdentityPalette.DangerSurface
val CautionAmber = ManoIdentityPalette.CautionAmber
val CautionSurface = ManoIdentityPalette.CautionSurface
val InfoBlue = ManoIdentityPalette.InfoBlue
val InfoSurface = ManoIdentityPalette.InfoSurface
val SuccessEmerald = ManoIdentityPalette.SuccessSage
val SuccessSurface = ManoIdentityPalette.SuccessSurface

// Dark Theme Token Aliases
val DarkBackground = ManoIdentityPalette.DarkBackground
val DarkSurface = ManoIdentityPalette.DarkSurface
val DarkSurfaceHigh = ManoIdentityPalette.DarkSurfaceHigh
val DarkSurfaceVariant = ManoIdentityPalette.DarkSurfaceHigh
val DarkPrimary = ManoIdentityPalette.DarkPrimary
val DarkOnPrimary = ManoIdentityPalette.DarkOnPrimary
val DarkTextPrimary = ManoIdentityPalette.DarkTextPrimary
val DarkTextMuted = ManoIdentityPalette.DarkTextMuted
val DarkBorder = ManoIdentityPalette.DarkBorder
val DarkErrorContainer = ManoIdentityPalette.DarkErrorContainer
val DarkOnErrorContainer = ManoIdentityPalette.DarkOnErrorContainer
val DarkJade = ManoIdentityPalette.DarkPrimary
val DarkCoral = ManoIdentityPalette.DarkCoral
val DarkSky = ManoIdentityPalette.DarkSky
val DarkOlive = ManoIdentityPalette.DarkSage
val DarkOrange = ManoIdentityPalette.DarkGold
val DarkAqua = ManoIdentityPalette.DarkSky
val DarkSage = ManoIdentityPalette.DarkSage
val DarkPlum = ManoIdentityPalette.DarkPlum
val DarkGold = ManoIdentityPalette.DarkGold

// Atmosphere & Frosted Overlay Tokens
val HeroDarkMid = ManoIdentityPalette.HeroDarkDeepMid
val HeroLightMid = ManoIdentityPalette.HeroDeepMid
val ParticleTealTint = ManoIdentityPalette.HeroLuminousGlow
// Light artwork surfaces shared by the mascot frame; keep colors in the theme.
val MascotOrbLightMid = Color(0xFFF0F8F6)
val MascotOrbLightEdge = Color(0xFFDDEFF1)
val MascotOrbLightRim = Color(0xFFD2E7E3)
val MascotOrbLightAqua = Color(0xFFA7DEDC)
val MascotOrbLightLavender = Color(0xFFDCDFF0)
val MascotOrbDarkMid = ManoIdentityPalette.DarkSurfaceHigh
val MascotOrbDarkEdge = ManoIdentityPalette.DarkBackground
val OrbLabelDarkScrim = ManoIdentityPalette.DarkBackground
val ConciergeDarkStart = ManoIdentityPalette.HeroDarkDeepStart
val ConciergeDarkMid = ManoIdentityPalette.HeroDarkDeepEnd
val ConciergeLightMid = ManoIdentityPalette.HeroDeepEnd
val GlassLightOverlay = Color(0xF5FFFFFF)
val GlassLightDock = Color(0xF7FFFFFF)
val ChartGridLight = ManoIdentityPalette.WarmSand
val HeroWarmCream = ManoIdentityPalette.WarmIvory

// Topic Spectrum Aliases (6 distinct harmonic accents)
val MinimalTeal = ManoIdentityPalette.PrimaryMedicalGreen
val MinimalTealDark = ManoIdentityPalette.DarkPrimary
val MinimalRose = ManoIdentityPalette.DangerCrimson
val MinimalRoseDark = ManoIdentityPalette.DarkCoral
val MinimalSky = ManoIdentityPalette.InfoBlue
val MinimalSkyDark = ManoIdentityPalette.DarkSky
val MinimalMint = ManoIdentityPalette.SuccessSage
val MinimalMintDark = ManoIdentityPalette.DarkSage
val MinimalLavender = ManoIdentityPalette.PlumCare
val MinimalLavenderDark = ManoIdentityPalette.DarkPlum
val MinimalApricot = ManoIdentityPalette.CautionAmber
val MinimalApricotDark = ManoIdentityPalette.DarkGold
val MinimalAqua = ManoIdentityPalette.InfoBlue
val MinimalAquaDark = ManoIdentityPalette.DarkSky
val MinimalBerry = ManoIdentityPalette.DangerCrimson
val MinimalBerryDark = ManoIdentityPalette.DarkCoral
val MinimalGold = ManoIdentityPalette.CautionAmber
val MinimalGoldDark = ManoIdentityPalette.DarkGold

// Care Card & Clinical Surface Palette
val RxEmeraldDeep = ManoIdentityPalette.PrimaryMedicalGreen
val RxEmeraldMid = ManoIdentityPalette.HeroDeepMid
val RxIvoryPaper = ManoIdentityPalette.WarmIvory
val RxGoldClassic = ManoIdentityPalette.CautionAmber
val RxInkObsidian = ManoIdentityPalette.DeepForestText
val RxDarkHeader = ManoIdentityPalette.HeroDarkDeepStart
val RxDarkSurface = ManoIdentityPalette.DarkSurface
val RxDarkCard = ManoIdentityPalette.DarkSurfaceHigh
val RxDarkCardHighlight = ManoIdentityPalette.DarkBorder
val RxDarkGold = ManoIdentityPalette.DarkGold
val RxDarkTextPrimary = ManoIdentityPalette.DarkTextPrimary
val RxDarkTextMuted = ManoIdentityPalette.DarkTextMuted

val CyanBorderLight = ManoIdentityPalette.InfoBorder
val HeroTintLight = ManoIdentityPalette.MutedSageWash
val PlumTintLight = ManoIdentityPalette.SoftLavender
val OrbHaloCream = ManoIdentityPalette.WarmIvory
val OrbHaloSky = ManoIdentityPalette.IntelligentCyan

// Illustration & Component Palettes (Mascot, Syringe, Duo-Tone)
@Immutable
data class ManoMascotColors(
  val champagneHighlight: Color, val champagneCore: Color, val champagneDeep: Color,
  val seafoamLight: Color, val seafoamCore: Color, val seafoamDeep: Color,
  val leafLight: Color, val leafMid: Color, val leafDark: Color,
  val skyMintGlow: Color, val roseBlush: Color, val cautionEye: Color,
  val cautionBadge: Color, val skyHalo: Color, val shadowTint: Color,
  val porcelainLight: Color, val porcelainMid: Color, val porcelainWarm: Color,
  val porcelainFootMid: Color, val porcelainShade: Color, val porcelainEdge: Color,
  val porcelainEarShade: Color, val porcelainFootEdge: Color,
  val visorLight: Color, val visorMid: Color, val visorDeep: Color, val eyePupilDark: Color,
)

@Immutable
data class ManoSyringeColors(
  val liquidStart: Color, val liquidEnd: Color, val barrelStroke: Color,
  val barrelFill: Color, val plunger: Color, val tick: Color,
  val labNozzle: Color, val labStopper: Color, val labRod: Color,
  val labThumb: Color, val labBarrelStroke: Color, val labTick: Color, val thermoMarker: Color,
)

@Immutable
data class ManoDuoPalette(
  val backdrop: Color, val border: Color, val primary: Color,
  val secondary: Color, val highlight: Color, val surfaceFill: Color,
)

@Immutable
data class ManoIllustrationColors(
  val mascot: ManoMascotColors,
  val syringe: ManoSyringeColors,
  val orbHaloGradient: List<Color>,
  val duoHeaderCare: ManoDuoPalette,
  val duoTabSupplements: ManoDuoPalette,
  val duoTabHygiene: ManoDuoPalette,
  val duoVitaminD: ManoDuoPalette,
  val duoIronDrops: ManoDuoPalette,
  val duoProbiotic: ManoDuoPalette,
  val duoZincCream: ManoDuoPalette,
  val duoGentleWash: ManoDuoPalette,
  val duoOralCare: ManoDuoPalette,
)

private val SharedMascotColors = ManoMascotColors(
  champagneHighlight = Color(0xFFFAF3DF), champagneCore = Color(0xFFD6BE84), champagneDeep = Color(0xFFB19557),
  seafoamLight = Color(0xFF9DF2DF), seafoamCore = Color(0xFF28B5A0), seafoamDeep = Color(0xFF0E7D70),
  leafLight = Color(0xFFAFE87A), leafMid = Color(0xFF6BBF4E), leafDark = Color(0xFF2C7F4D),
  skyMintGlow = Color(0xFF8EFCE8), roseBlush = Color(0xFFFF9DB2), cautionEye = Color(0xFFFDE08E),
  cautionBadge = Color(0xFFF0B44D), skyHalo = Color(0xFFBFE9FF), shadowTint = Color(0x16122B2A),
  porcelainLight = PureWhite, porcelainMid = Color(0xFFFCF9F4), porcelainWarm = Color(0xFFFBF8F3),
  porcelainFootMid = Color(0xFFF6F1E9), porcelainShade = Color(0xFFEFE9DF), porcelainEdge = Color(0xFFEDE6DA),
  porcelainEarShade = Color(0xFFEBE4D9), porcelainFootEdge = Color(0xFFE5DDD2),
  visorLight = Color(0xFF1B404A), visorMid = Color(0xFF102A31), visorDeep = Color(0xFF0A1B20), eyePupilDark = Color(0xFF0A2026),
)

val LightManoIllustrationColors = ManoIllustrationColors(
  mascot = SharedMascotColors,
  syringe = ManoSyringeColors(
    liquidStart = KidLime, liquidEnd = DeepTeal, barrelStroke = Color(0xFF476260),
    barrelFill = PureWhite, plunger = DeepTeal, tick = DarkInk.copy(alpha = 0.78f),
    labNozzle = Color(0xFFB5D8DE), labStopper = Color(0xFF165E7D), labRod = Color(0xFF7CA4B0),
    labThumb = Color(0xFF1F4A68), labBarrelStroke = Color(0xFF3E6C7E), labTick = Color(0xFF122B2A),
    thermoMarker = Color(0xFF122B2A),
  ),
  orbHaloGradient = listOf(PureWhite, OrbHaloCream, OrbHaloSky),
  duoHeaderCare = ManoDuoPalette(SoftSage, ManoIdentityPalette.EmeraldBorder, DeepTeal, KidLime, CautionAmber, PureWhite),
  duoTabSupplements = ManoDuoPalette(CautionSurface, ManoIdentityPalette.PreviewBannerBorder, CautionAmber, DeepTeal, Color(0xFFF4DCAA), PureWhite),
  duoTabHygiene = ManoDuoPalette(SuccessSurface, ManoIdentityPalette.SuccessBorder, SuccessEmerald, InfoBlue, SoftSage, PureWhite),
  duoVitaminD = ManoDuoPalette(Color(0xFFFBF1DC), Color(0xFFEAD19E), Color(0xFF945B10), Color(0xFFF0C674), Color(0xFFFFE7AE), PureWhite),
  duoIronDrops = ManoDuoPalette(Color(0xFFFCECE7), Color(0xFFF2C9BE), Color(0xFFB84231), Color(0xFFF2A679), Color(0xFFF6C488), PureWhite),
  duoProbiotic = ManoDuoPalette(Color(0xFFE1F1F7), Color(0xFFBCDCE9), Color(0xFF165E7D), Color(0xFF75C9EE), Color(0xFF4CC9B8), PureWhite),
  duoZincCream = ManoDuoPalette(Color(0xFFE7F3E8), Color(0xFFC4E0C7), Color(0xFF266B45), Color(0xFF7ED4A3), Color(0xFFF0C674), PureWhite),
  duoGentleWash = ManoDuoPalette(Color(0xFFE1F3F0), Color(0xFFBCE2DC), Color(0xFF0F5C58), Color(0xFF66DFD1), Color(0xFFB7ECE9), PureWhite),
  duoOralCare = ManoDuoPalette(Color(0xFFEFEBF8), Color(0xFFD5CBEA), Color(0xFF5B458B), Color(0xFFC4B3F0), Color(0xFF4CC9B8), PureWhite),
)

val DarkManoIllustrationColors = ManoIllustrationColors(
  mascot = SharedMascotColors,
  syringe = ManoSyringeColors(
    liquidStart = ManoIdentityPalette.DarkPrimary, liquidEnd = SeaGreen, barrelStroke = ManoIdentityPalette.DarkTextMuted,
    barrelFill = DarkSurfaceHigh, plunger = DarkPrimary, tick = ManoIdentityPalette.DarkTextPrimary,
    labNozzle = Color(0xFF9CC0C6), labStopper = Color(0xFF1D4856), labRod = Color(0xFF6E94A0),
    labThumb = Color(0xFF4E7C8B), labBarrelStroke = Color(0xFF5B8C9C), labTick = ManoIdentityPalette.DarkTextPrimary,
    thermoMarker = ManoIdentityPalette.DarkTextPrimary,
  ),
  orbHaloGradient = listOf(DarkSurfaceHigh, DarkSurface, ManoIdentityPalette.DarkTealContainer),
  duoHeaderCare = ManoDuoPalette(ManoIdentityPalette.DarkTealContainer, ManoIdentityPalette.DarkTealBorder, DarkPrimary, DarkSage, DarkGold, DarkSurface),
  duoTabSupplements = ManoDuoPalette(ManoIdentityPalette.DarkPreviewBannerSurface, ManoIdentityPalette.DarkPreviewBannerBorder, DarkGold, DarkPrimary, ManoIdentityPalette.DarkPreviewBannerInk, Color(0xFF221B10)),
  duoTabHygiene = ManoDuoPalette(ManoIdentityPalette.DarkOliveContainer, ManoIdentityPalette.DarkOliveBorder, DarkSage, DarkSky, DarkSurfaceHigh, DarkSurface),
  duoVitaminD = ManoDuoPalette(ManoIdentityPalette.DarkPreviewBannerSurface, ManoIdentityPalette.DarkPreviewBannerBorder, DarkGold, Color(0xFFC89640), ManoIdentityPalette.DarkPreviewBannerInk, Color(0xFF221B10)),
  duoIronDrops = ManoDuoPalette(ManoIdentityPalette.DarkErrorContainer, ManoIdentityPalette.DarkCoralBorder, DarkCoral, Color(0xFFB85B49), Color(0xFFEBC092), Color(0xFF241615)),
  duoProbiotic = ManoDuoPalette(ManoIdentityPalette.DarkSkyContainer, ManoIdentityPalette.DarkSkyBorder, DarkSky, Color(0xFF3E89B5), DarkPrimary, Color(0xFF121F28)),
  duoZincCream = ManoDuoPalette(ManoIdentityPalette.DarkOliveContainer, ManoIdentityPalette.DarkOliveBorder, DarkSage, Color(0xFF3F8E67), DarkGold, Color(0xFF13221A)),
  duoGentleWash = ManoDuoPalette(ManoIdentityPalette.DarkTealContainer, ManoIdentityPalette.DarkTealBorder, DarkPrimary, Color(0xFF398C92), Color(0xFFB6DEDB), Color(0xFF122120)),
  duoOralCare = ManoDuoPalette(ManoIdentityPalette.DarkPlumContainer, ManoIdentityPalette.DarkPlumBorder, DarkPlum, Color(0xFF7264B4), DarkPrimary, Color(0xFF1A1727)),
)

@Immutable
data class ManoSpacing(
  val xxs: Dp = 4.dp,
  val xs: Dp = 6.dp,
  val sm: Dp = 8.dp,
  val md: Dp = 12.dp,
  val lg: Dp = 16.dp,
  val xl: Dp = 24.dp,
  val screenHorizontal: Dp = 16.dp,
  val screenBottomClearance: Dp = 96.dp,
  val sectionGap: Dp = 16.dp,
  val cardPadding: Dp = 16.dp,
  val cardPaddingCompact: Dp = 12.dp,
  val cardItemGap: Dp = 10.dp,
  val inlineGap: Dp = 8.dp,
  val textPairGap: Dp = 4.dp,
  val chipGap: Dp = 8.dp,
) {
  val screenContentPadding: PaddingValues
    get() = PaddingValues(start = screenHorizontal, top = 12.dp, end = screenHorizontal, bottom = screenBottomClearance)
}

val DefaultManoSpacing = ManoSpacing()
val LocalManoSpacing = staticCompositionLocalOf { DefaultManoSpacing }

@Immutable
data class ManoComponentShapes(
  val chip: RoundedCornerShape = RoundedCornerShape(12.dp),
  val innerSurface: RoundedCornerShape = RoundedCornerShape(14.dp),
  val compactCard: RoundedCornerShape = RoundedCornerShape(16.dp),
  val card: RoundedCornerShape = RoundedCornerShape(18.dp),
  val featuredCard: RoundedCornerShape = RoundedCornerShape(20.dp),
  val heroCard: RoundedCornerShape = RoundedCornerShape(20.dp),
  val floatingDock: RoundedCornerShape = RoundedCornerShape(18.dp),
  val pill: RoundedCornerShape = RoundedCornerShape(50),
)

val DefaultManoComponentShapes = ManoComponentShapes()
val LocalManoComponentShapes = staticCompositionLocalOf { DefaultManoComponentShapes }

val ManoShapes = Shapes(
  small = RoundedCornerShape(12.dp),
  medium = RoundedCornerShape(18.dp),
  large = RoundedCornerShape(20.dp),
  extraLarge = RoundedCornerShape(20.dp),
)

@Immutable
data class ManoColorFamily(val accent: Color, val accentInk: Color, val container: Color, val border: Color)

@Immutable
data class ManoSemanticColors(
  val isDark: Boolean,
  val background: Color,
  val card: Color,
  val elevated: Color,
  val track: Color,
  val border: Color,
  val divider: Color,
  val ink: Color,
  val muted: Color,
  val onPrimary: Color,
  val heroStart: Color,
  val heroEnd: Color,
  val heroDeepStart: Color,
  val heroDeepMid: Color,
  val heroDeepEnd: Color,
  val heroGlow: Color,
  val heroWarmHalo: Color,
  val heroOnDark: Color,
  val heroOnDarkMuted: Color,
  val heroGlass: Color,
  val heroGlassBorder: Color,
  val heroBannerTint: Color,
  val streamLoadingTint: Color,
  val glassSurface: Color,
  val glassStrong: Color,
  val glassRim: Color,
  val nightNavyHalo: Color,
  val nightTealHalo: Color,
  val nightIndigoHalo: Color,
  val packshotStage: Color,
  val cream: ManoColorFamily,
  val sage: ManoColorFamily,
  val olive: ManoColorFamily,
  val cyan: ManoColorFamily,
  val sky: ManoColorFamily,
  val coral: ManoColorFamily,
  val gold: ManoColorFamily,
  val lavender: ManoColorFamily,
  val previewBanner: ManoColorFamily,
  val illustration: ManoIllustrationColors,
)

val LightManoSemanticColors = ManoSemanticColors(
  isDark = false,
  background = ManoIdentityPalette.Background,
  card = ManoIdentityPalette.Surface,
  elevated = ManoIdentityPalette.MutedSageWash,
  track = ManoIdentityPalette.Background,
  border = ManoIdentityPalette.WarmSand,
  divider = ManoIdentityPalette.WarmSand,
  ink = ManoIdentityPalette.DeepForestText,
  muted = ManoIdentityPalette.SecondaryText,
  onPrimary = ManoIdentityPalette.Surface,
  heroStart = ManoIdentityPalette.Background,
  heroEnd = ManoIdentityPalette.SoftSage.copy(alpha = 0.72f),
  heroDeepStart = ManoIdentityPalette.HeroDeepStart,
  heroDeepMid = ManoIdentityPalette.HeroDeepMid,
  heroDeepEnd = ManoIdentityPalette.HeroDeepEnd,
  heroGlow = ManoIdentityPalette.HeroLuminousGlow,
  heroWarmHalo = ManoIdentityPalette.HeroWarmHalo,
  heroOnDark = ManoIdentityPalette.HeroOnSurface,
  heroOnDarkMuted = ManoIdentityPalette.HeroOnSurfaceMuted,
  heroGlass = ManoIdentityPalette.HeroGlassSurface,
  heroGlassBorder = ManoIdentityPalette.HeroGlassBorder,
  heroBannerTint = ManoIdentityPalette.MutedSageWash,
  streamLoadingTint = ManoIdentityPalette.SoftLavender,
  glassSurface = ManoIdentityPalette.Surface.copy(alpha = 0.88f),
  glassStrong = ManoIdentityPalette.Surface.copy(alpha = 0.94f),
  glassRim = ManoIdentityPalette.Surface.copy(alpha = 0.92f),
  nightNavyHalo = ManoIdentityPalette.MutedSageWash.copy(alpha = 0.85f),
  nightTealHalo = ManoIdentityPalette.OrbitCyan.copy(alpha = 0.24f),
  nightIndigoHalo = ManoIdentityPalette.IntelligentCyan.copy(alpha = 0.34f),
  packshotStage = ManoIdentityPalette.PackshotStageLight,
  cream = ManoColorFamily(ManoIdentityPalette.PrimaryMedicalGreen, ManoIdentityPalette.DeepForestText, ManoIdentityPalette.Background, ManoIdentityPalette.WarmSand),
  sage = ManoColorFamily(ManoIdentityPalette.PrimaryMedicalGreen, ManoIdentityPalette.PrimaryMedicalGreen, ManoIdentityPalette.SoftSage, ManoIdentityPalette.EmeraldBorder),
  olive = ManoColorFamily(ManoIdentityPalette.Success, ManoIdentityPalette.Success, ManoIdentityPalette.SuccessSurface, ManoIdentityPalette.SuccessBorder),
  cyan = ManoColorFamily(ManoIdentityPalette.Info, ManoIdentityPalette.InfoInk, ManoIdentityPalette.IntelligentCyan, ManoIdentityPalette.InfoBorder),
  sky = ManoColorFamily(ManoIdentityPalette.Info, ManoIdentityPalette.InfoInk, ManoIdentityPalette.InfoSurface, ManoIdentityPalette.InfoBorder),
  coral = ManoColorFamily(ManoIdentityPalette.Danger, ManoIdentityPalette.Danger, ManoIdentityPalette.DangerSurface, ManoIdentityPalette.DangerBorder),
  gold = ManoColorFamily(ManoIdentityPalette.Caution, ManoIdentityPalette.CautionInk, ManoIdentityPalette.CautionSurface, ManoIdentityPalette.PreviewBannerBorder),
  lavender = ManoColorFamily(ManoIdentityPalette.PlumCare, ManoIdentityPalette.PlumInk, ManoIdentityPalette.SoftLavender, ManoIdentityPalette.PlumBorder),
  previewBanner = ManoColorFamily(ManoIdentityPalette.Caution, ManoIdentityPalette.PreviewBannerInk, ManoIdentityPalette.PreviewBannerSurface, ManoIdentityPalette.PreviewBannerBorder),
  illustration = LightManoIllustrationColors,
)

val DarkManoSemanticColors = ManoSemanticColors(
  isDark = true,
  background = ManoIdentityPalette.DarkBackground,
  card = ManoIdentityPalette.DarkSurface,
  elevated = ManoIdentityPalette.DarkSurfaceHigh,
  track = ManoIdentityPalette.DarkBackground,
  border = ManoIdentityPalette.DarkBorder,
  divider = ManoIdentityPalette.DarkBorder,
  ink = ManoIdentityPalette.DarkTextPrimary,
  muted = ManoIdentityPalette.DarkTextMuted,
  onPrimary = ManoIdentityPalette.DarkOnPrimary,
  heroStart = ManoIdentityPalette.DarkSurface,
  heroEnd = ManoIdentityPalette.DarkSurfaceHigh,
  heroDeepStart = ManoIdentityPalette.HeroDarkDeepStart,
  heroDeepMid = ManoIdentityPalette.HeroDarkDeepMid,
  heroDeepEnd = ManoIdentityPalette.HeroDarkDeepEnd,
  heroGlow = ManoIdentityPalette.HeroDarkLuminousGlow,
  heroWarmHalo = ManoIdentityPalette.HeroDarkWarmHalo,
  heroOnDark = ManoIdentityPalette.HeroOnSurface,
  heroOnDarkMuted = ManoIdentityPalette.HeroOnSurfaceMuted,
  heroGlass = ManoIdentityPalette.HeroGlassSurface,
  heroGlassBorder = ManoIdentityPalette.HeroGlassBorder,
  heroBannerTint = ManoIdentityPalette.DarkPrimary.copy(alpha = 0.14f),
  streamLoadingTint = ManoIdentityPalette.DarkPlum.copy(alpha = 0.14f),
  glassSurface = ManoIdentityPalette.DarkGlassNavySurface.copy(alpha = 0.86f),
  glassStrong = ManoIdentityPalette.DarkGlassNavyStrong.copy(alpha = 0.94f),
  glassRim = ManoIdentityPalette.DarkGlassMoonlightRim.copy(alpha = 0.24f),
  nightNavyHalo = ManoIdentityPalette.DarkNocturneNavyWash.copy(alpha = 0.82f),
  nightTealHalo = ManoIdentityPalette.DarkNocturneTealGlow.copy(alpha = 0.42f),
  nightIndigoHalo = ManoIdentityPalette.DarkNocturneIndigoDepth.copy(alpha = 0.58f),
  packshotStage = ManoIdentityPalette.PackshotStageDark,
  cream = ManoColorFamily(ManoIdentityPalette.DarkPrimary, ManoIdentityPalette.DarkTextPrimary, ManoIdentityPalette.DarkSurface, ManoIdentityPalette.DarkBorder),
  sage = ManoColorFamily(ManoIdentityPalette.DarkPrimary, ManoIdentityPalette.DarkPrimary, ManoIdentityPalette.DarkTealContainer, ManoIdentityPalette.DarkTealBorder),
  olive = ManoColorFamily(ManoIdentityPalette.DarkSage, ManoIdentityPalette.DarkSage, ManoIdentityPalette.DarkOliveContainer, ManoIdentityPalette.DarkOliveBorder),
  cyan = ManoColorFamily(ManoIdentityPalette.DarkSky, ManoIdentityPalette.DarkSky, ManoIdentityPalette.DarkSkyContainer, ManoIdentityPalette.DarkSkyBorder),
  sky = ManoColorFamily(ManoIdentityPalette.DarkSky, ManoIdentityPalette.DarkSky, ManoIdentityPalette.DarkSkyContainer, ManoIdentityPalette.DarkSkyBorder),
  coral = ManoColorFamily(ManoIdentityPalette.DarkCoral, ManoIdentityPalette.DarkCoral, ManoIdentityPalette.DarkErrorContainer, ManoIdentityPalette.DarkCoralBorder),
  gold = ManoColorFamily(ManoIdentityPalette.DarkGold, ManoIdentityPalette.DarkGold, ManoIdentityPalette.DarkPreviewBannerSurface, ManoIdentityPalette.DarkPreviewBannerBorder),
  lavender = ManoColorFamily(ManoIdentityPalette.DarkPlum, ManoIdentityPalette.DarkPlum, ManoIdentityPalette.DarkPlumContainer, ManoIdentityPalette.DarkPlumBorder),
  previewBanner = ManoColorFamily(ManoIdentityPalette.DarkGold, ManoIdentityPalette.DarkPreviewBannerInk, ManoIdentityPalette.DarkPreviewBannerSurface, ManoIdentityPalette.DarkPreviewBannerBorder),
  illustration = DarkManoIllustrationColors,
)

val LocalManoDarkTheme = staticCompositionLocalOf { false }
val LocalManoColors = staticCompositionLocalOf { LightManoSemanticColors }

object ManoTheme {
  val colors: ManoSemanticColors
    @Composable @ReadOnlyComposable get() = LocalManoColors.current

  val typeScale: ManoTypeScale
    @Composable @ReadOnlyComposable get() = LocalManoTypeScale.current

  val spacing: ManoSpacing
    @Composable @ReadOnlyComposable get() = LocalManoSpacing.current

  val shapes: ManoComponentShapes
    @Composable @ReadOnlyComposable get() = LocalManoComponentShapes.current
}

private val ManoLightColorScheme = lightColorScheme(
  primary = ManoIdentityPalette.PrimaryMedicalGreen,
  onPrimary = ManoIdentityPalette.Surface,
  primaryContainer = ManoIdentityPalette.SoftSage,
  onPrimaryContainer = ManoIdentityPalette.DeepForestText,
  secondary = ManoIdentityPalette.Info,
  onSecondary = ManoIdentityPalette.Surface,
  secondaryContainer = ManoIdentityPalette.IntelligentCyan,
  onSecondaryContainer = ManoIdentityPalette.DeepForestText,
  tertiary = ManoIdentityPalette.PlumCare,
  onTertiary = ManoIdentityPalette.Surface,
  tertiaryContainer = ManoIdentityPalette.SoftLavender,
  onTertiaryContainer = ManoIdentityPalette.DeepForestText,
  background = ManoIdentityPalette.Background,
  onBackground = ManoIdentityPalette.DeepForestText,
  surface = ManoIdentityPalette.Surface,
  onSurface = ManoIdentityPalette.DeepForestText,
  surfaceVariant = ManoIdentityPalette.MutedSageWash,
  onSurfaceVariant = ManoIdentityPalette.SecondaryText,
  surfaceContainerLowest = ManoIdentityPalette.Surface,
  surfaceContainerLow = ManoIdentityPalette.Background,
  surfaceContainer = ManoIdentityPalette.MutedSageWash,
  surfaceContainerHigh = ManoIdentityPalette.SoftSage,
  surfaceTint = ManoIdentityPalette.PrimaryMedicalGreen,
  outline = ManoIdentityPalette.WarmSand,
  outlineVariant = ManoIdentityPalette.WarmSand,
  error = ManoIdentityPalette.Danger,
  onError = ManoIdentityPalette.Surface,
  errorContainer = ManoIdentityPalette.DangerSurface,
  onErrorContainer = ManoIdentityPalette.Danger,
)

private val ManoDarkColorScheme = darkColorScheme(
  primary = ManoIdentityPalette.DarkPrimary,
  onPrimary = ManoIdentityPalette.DarkOnPrimary,
  primaryContainer = ManoIdentityPalette.DarkTealContainer,
  onPrimaryContainer = ManoIdentityPalette.DarkTextPrimary,
  secondary = ManoIdentityPalette.DarkSky,
  onSecondary = ManoIdentityPalette.DarkOnPrimary,
  secondaryContainer = ManoIdentityPalette.DarkSkyContainer,
  onSecondaryContainer = ManoIdentityPalette.DarkTextPrimary,
  tertiary = ManoIdentityPalette.DarkPlum,
  onTertiary = ManoIdentityPalette.DarkOnPrimary,
  tertiaryContainer = ManoIdentityPalette.DarkPlumContainer,
  onTertiaryContainer = ManoIdentityPalette.DarkTextPrimary,
  background = ManoIdentityPalette.DarkBackground,
  onBackground = ManoIdentityPalette.DarkTextPrimary,
  surface = ManoIdentityPalette.DarkSurface,
  onSurface = ManoIdentityPalette.DarkTextPrimary,
  surfaceVariant = ManoIdentityPalette.DarkSurfaceHigh,
  onSurfaceVariant = ManoIdentityPalette.DarkTextMuted,
  surfaceContainerLowest = ManoIdentityPalette.DarkBackground,
  surfaceContainerLow = ManoIdentityPalette.DarkSurface,
  surfaceContainer = ManoIdentityPalette.DarkSurfaceHigh,
  surfaceContainerHigh = ManoIdentityPalette.DarkTealContainer,
  surfaceTint = ManoIdentityPalette.DarkPrimary,
  outline = ManoIdentityPalette.DarkBorder,
  outlineVariant = ManoIdentityPalette.DarkBorder,
  error = ManoIdentityPalette.DarkCoral,
  onError = ManoIdentityPalette.DarkBackground,
  errorContainer = ManoIdentityPalette.DarkErrorContainer,
  onErrorContainer = ManoIdentityPalette.DarkOnErrorContainer,
)

@Composable
fun ManoKidsTheme(
  darkTheme: Boolean = false,
  content: @Composable () -> Unit,
) {
  val colorScheme = if (darkTheme) ManoDarkColorScheme else ManoLightColorScheme
  val semanticColors = if (darkTheme) DarkManoSemanticColors else LightManoSemanticColors

  CompositionLocalProvider(
    LocalLayoutDirection provides LayoutDirection.Rtl,
    LocalManoDarkTheme provides darkTheme,
    LocalManoColors provides semanticColors,
    LocalManoTypeScale provides DefaultManoTypeScale,
    LocalManoSpacing provides DefaultManoSpacing,
    LocalManoComponentShapes provides DefaultManoComponentShapes,
  ) {
    MaterialTheme(
      colorScheme = colorScheme,
      typography = ManoTypography,
      shapes = ManoShapes,
      content = content,
    )
  }
}

@Composable
fun manoCardSurface(): Color = ManoTheme.colors.card

@Composable
fun manoElevatedSurface(): Color = ManoTheme.colors.elevated

@Composable
fun manoBorderColor(): Color = ManoTheme.colors.border

@Composable
fun manoSemanticAccent(lightAccent: Color, darkAccent: Color): Color =
  if (LocalManoDarkTheme.current) darkAccent else lightAccent

@Composable
fun manoTintedSurface(
  lightSurface: Color,
  darkAccent: Color,
  lightAlpha: Float = 1f,
  darkAlpha: Float = 0.16f,
): Color = if (LocalManoDarkTheme.current) darkAccent.copy(alpha = darkAlpha) else lightSurface.copy(alpha = lightAlpha)

@Composable
fun manoChartGridColor(): Color = ManoTheme.colors.border

@Composable
fun manoChartAxisHex(): Int = ManoTheme.colors.muted.toArgb()

@Composable
fun manoChartRailColor(): Color =
  if (LocalManoDarkTheme.current) ManoIdentityPalette.DarkSurfaceHigh else ManoIdentityPalette.MutedSageWash
