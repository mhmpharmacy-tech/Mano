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
 * Unified Theme & Color Source of Truth for MANO Kid.
 * Approved Identity Palette:
 * - Background (Warm Ivory): #F8F7F2
 * - Surface (Pure White): #FFFFFF
 * - Soft Sage: #DCE8DF
 * - Primary Medical Green: #426B59
 * - Deep Forest Text: #243D35
 * - Secondary Text: #52675D
 * - Soft Lavender: #E9E5F2
 * - Intelligent Cyan: #DCEFF0
 */
object ManoIdentityPalette {
  // Approved Core Identity Tokens
  val Background = Color(0xFFF8F7F2)
  val Surface = Color(0xFFFFFFFF)
  val SoftSage = Color(0xFFDCE8DF)
  val PrimaryMedicalGreen = Color(0xFF426B59)
  val DeepForestText = Color(0xFF243D35)
  val SecondaryText = Color(0xFF52675D)
  val SoftLavender = Color(0xFFE9E5F2)
  val IntelligentCyan = Color(0xFFDCEFF0)

  // Semantic Identity Aliases
  val WarmIvory = Background
  val PureWhite = Surface
  val MutedSage = SoftSage
  val MutedSageWash = Color(0xFFEDF4EF)
  val MutedSageMist = Color(0xFF9AC5B3)
  val MutedSageAccent = PrimaryMedicalGreen
  val DeepForest = PrimaryMedicalGreen
  val DeepForestHover = Color(0xFF335547)

  // Orbit Care Plus & Supporting Tonal Surfaces
  val OrbitCyan = Color(0xFFA7E1DF)
  val OrbitCyanWash = IntelligentCyan
  val WarmSand = Color(0xFFE3DFD3)
  val SkySurface = Color(0xFFDCEAF4)

  // Clinical Ink Hierarchy (DeepForestText = 11.71:1, MutedSlate = 7.67:1 AAA on PureWhite)
  val MidnightInk = DeepForestText
  val MutedSlate = Color(0xFF46564F)

  // Approved Semantic Clinical Status (Light Mode)
  val Success = Color(0xFF287451)
  val Caution = Color(0xFFA36B19)
  val Danger = Color(0xFFB93838)
  val Info = Color(0xFF356B96)

  val DangerCrimson = Danger
  val DangerSurface = Color(0xFFFDECEE)
  val CautionAmber = Caution
  val CautionInk = Color(0xFF8A530B)
  val CautionSurface = Color(0xFFFDF5E6)
  val InfoBlue = Info
  val InfoInk = Color(0xFF2A587D)
  val InfoSurface = SkySurface
  val PlumCare = Color(0xFF5E4E86)
  val PlumInk = Color(0xFF473A68)
  val SuccessSage = Success
  val SuccessSurface = MutedSageWash

  // Synchronized Dark Clinical Palette
  val DarkBackground = Color(0xFF0F1B1C)
  val DarkSurface = Color(0xFF172728)
  val DarkSurfaceHigh = Color(0xFF1F3436)
  val DarkBorder = Color(0xFF2A4244)
  val DarkPrimary = OrbitCyan
  val DarkOnPrimary = Color(0xFF0F1B1C)
  val DarkTextPrimary = WarmIvory
  val DarkTextMuted = Color(0xFFB2C2BC)
  val DarkSage = Color(0xFF84C4A8)
  val DarkCoral = Color(0xFFF28B95)
  val DarkSky = Color(0xFF7CC6EE)
  val DarkGold = Color(0xFFE0C997)
  val DarkPlum = Color(0xFFC9BEDE)
  val DarkErrorContainer = Color(0xFF4A1D22)
  val DarkOnErrorContainer = Color(0xFFFDECEE)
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

// Semantic & Topic Spectrum Tokens
val JadeCare = ManoIdentityPalette.PrimaryMedicalGreen
val JadeCareInk = ManoIdentityPalette.DeepForestText
val JadeSurface = ManoIdentityPalette.IntelligentCyan
val CoralCare = ManoIdentityPalette.DangerCrimson
val CoralCareInk = ManoIdentityPalette.DangerCrimson
val CoralSurface = ManoIdentityPalette.DangerSurface
val SkyCare = ManoIdentityPalette.InfoBlue
val SkyCareInk = ManoIdentityPalette.InfoInk
val SkySurface = ManoIdentityPalette.SkySurface
val OliveCare = ManoIdentityPalette.PrimaryMedicalGreen
val OliveCareInk = ManoIdentityPalette.DeepForestText
val OliveSurface = ManoIdentityPalette.SoftSage
val OrangeCare = ManoIdentityPalette.CautionAmber
val OrangeCareInk = ManoIdentityPalette.CautionInk
val OrangeSurface = ManoIdentityPalette.CautionSurface
val CalmAquaCare = Color(0xFF0D7C7F)
val CalmAquaInk = ManoIdentityPalette.DeepForestText
val CalmAquaSurface = ManoIdentityPalette.IntelligentCyan
val ChampagneCare = ManoIdentityPalette.CautionAmber
val ChampagneSurface = ManoIdentityPalette.CautionSurface
val SageCare = ManoIdentityPalette.PrimaryMedicalGreen
val SageSurface = ManoIdentityPalette.SoftSage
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
val DarkJade = ManoIdentityPalette.OrbitCyan
val DarkCoral = ManoIdentityPalette.DarkCoral
val DarkSky = ManoIdentityPalette.DarkSky
val DarkOlive = ManoIdentityPalette.DarkSage
val DarkOrange = ManoIdentityPalette.DarkGold
val DarkAqua = ManoIdentityPalette.DarkSky
val DarkSage = ManoIdentityPalette.DarkSage
val DarkPlum = ManoIdentityPalette.DarkPlum
val DarkGold = ManoIdentityPalette.DarkGold

// Atmosphere & Frosted Overlay Tokens
val HeroDarkMid = ManoIdentityPalette.DarkSurface
val HeroLightMid = ManoIdentityPalette.IntelligentCyan
val ParticleTealTint = ManoIdentityPalette.OrbitCyan
val MascotOrbDarkMid = ManoIdentityPalette.DarkSurfaceHigh
val MascotOrbDarkEdge = ManoIdentityPalette.DarkBackground
val OrbLabelDarkScrim = ManoIdentityPalette.DarkBackground
val ConciergeDarkStart = ManoIdentityPalette.DarkSurface
val ConciergeDarkMid = ManoIdentityPalette.DarkBackground
val ConciergeLightMid = ManoIdentityPalette.DeepForestText
val GlassLightOverlay = Color(0xF5FFFFFF)
val GlassLightDock = Color(0xF7FFFFFF)
val ChartGridLight = ManoIdentityPalette.WarmSand
val HeroWarmCream = ManoIdentityPalette.WarmIvory

// Minimal Topic Spectrum Aliases
val MinimalTeal = ManoIdentityPalette.PrimaryMedicalGreen
val MinimalTealDark = ManoIdentityPalette.OrbitCyan
val MinimalRose = ManoIdentityPalette.DangerCrimson
val MinimalRoseDark = ManoIdentityPalette.DarkCoral
val MinimalSky = ManoIdentityPalette.InfoBlue
val MinimalSkyDark = ManoIdentityPalette.DarkSky
val MinimalMint = ManoIdentityPalette.PrimaryMedicalGreen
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
val RxEmeraldMid = ManoIdentityPalette.MutedSageAccent
val RxIvoryPaper = ManoIdentityPalette.WarmIvory
val RxGoldClassic = ManoIdentityPalette.MutedSageAccent
val RxInkObsidian = ManoIdentityPalette.DeepForestText
val RxDarkHeader = ManoIdentityPalette.DarkBackground
val RxDarkSurface = ManoIdentityPalette.DarkSurface
val RxDarkCard = ManoIdentityPalette.DarkSurfaceHigh
val RxDarkCardHighlight = ManoIdentityPalette.DarkBorder
val RxDarkGold = ManoIdentityPalette.DarkSage
val RxDarkTextPrimary = ManoIdentityPalette.WarmIvory
val RxDarkTextMuted = ManoIdentityPalette.DarkTextMuted

val CyanBorderLight = Color(0xFFBEE3E3)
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
  cautionBadge = Color(0xFFF0B44D), skyHalo = Color(0xFFBFE9FF), shadowTint = Color(0x161E4A56),
  porcelainLight = PureWhite, porcelainMid = Color(0xFFFCF9F4), porcelainWarm = Color(0xFFFBF8F3),
  porcelainFootMid = Color(0xFFF6F1E9), porcelainShade = Color(0xFFEFE9DF), porcelainEdge = Color(0xFFEDE6DA),
  porcelainEarShade = Color(0xFFEBE4D9), porcelainFootEdge = Color(0xFFE5DDD2),
  visorLight = Color(0xFF1B404A), visorMid = Color(0xFF102A31), visorDeep = Color(0xFF0A1B20), eyePupilDark = Color(0xFF0A2026),
)

val LightManoIllustrationColors = ManoIllustrationColors(
  mascot = SharedMascotColors,
  syringe = ManoSyringeColors(
    liquidStart = KidLime, liquidEnd = DeepTeal, barrelStroke = Color(0xFF4A5A53),
    barrelFill = PureWhite, plunger = DeepTeal, tick = DarkInk.copy(alpha = 0.78f),
    labNozzle = Color(0xFFB5D8DE), labStopper = Color(0xFF1F4E5F), labRod = Color(0xFF7CA4B0),
    labThumb = Color(0xFF356373), labBarrelStroke = Color(0xFF457484), labTick = Color(0xFF183D49),
    thermoMarker = Color(0xFF1F2D36),
  ),
  orbHaloGradient = listOf(PureWhite, OrbHaloCream, OrbHaloSky),
  duoHeaderCare = ManoDuoPalette(SoftSage, HairlineBorder, DeepTeal, KidLime, CautionAmber, PureWhite),
  duoTabSupplements = ManoDuoPalette(CautionSurface, Color(0xFFEEDBBE), CautionAmber, ManoIdentityPalette.PrimaryMedicalGreen, Color(0xFFECD5A6), PureWhite),
  duoTabHygiene = ManoDuoPalette(SoftSage, HairlineBorder, DeepTeal, SkyCare, LightMint, PureWhite),
  duoVitaminD = ManoDuoPalette(Color(0xFFFFF5DD), Color(0xFFF2DFB4), Color(0xFFC5841F), Color(0xFFF6C667), Color(0xFFFFE7AE), PureWhite),
  duoIronDrops = ManoDuoPalette(Color(0xFFFEEFE9), Color(0xFFF5D4C7), Color(0xFFC75E49), Color(0xFFF09E8B), Color(0xFFF6C488), PureWhite),
  duoProbiotic = ManoDuoPalette(Color(0xFFEAF4FC), Color(0xFFCBE1F3), Color(0xFF2B7EB3), Color(0xFF88C8EB), Color(0xFF67C4A7), PureWhite),
  duoZincCream = ManoDuoPalette(Color(0xFFE9F5EC), Color(0xFFCBE5D2), Color(0xFF156E4F), Color(0xFF76C79A), Color(0xFFEDC26C), PureWhite),
  duoGentleWash = ManoDuoPalette(Color(0xFFE5F6F5), Color(0xFFC5E8E6), Color(0xFF17847E), Color(0xFF7ED4CE), Color(0xFFB7ECE9), PureWhite),
  duoOralCare = ManoDuoPalette(Color(0xFFF1EEFC), Color(0xFFDCD4F5), Color(0xFF6651B8), Color(0xFFB3A4EC), Color(0xFF4FB89F), PureWhite),
)

val DarkManoIllustrationColors = ManoIllustrationColors(
  mascot = SharedMascotColors,
  syringe = ManoSyringeColors(
    liquidStart = TealGlow, liquidEnd = SeaGreen, barrelStroke = Color(0xFFA7B8B0),
    barrelFill = DarkSurfaceHigh, plunger = DarkSage, tick = Color(0xFFF2F5F1),
    labNozzle = Color(0xFFB5D8DE), labStopper = Color(0xFF1F4E5F), labRod = Color(0xFF7CA4B0),
    labThumb = Color(0xFF5A8D9E), labBarrelStroke = Color(0xFF6BA3B5), labTick = Color(0xFFEDF9F7),
    thermoMarker = Color(0xFFEDF9F7),
  ),
  orbHaloGradient = listOf(PureWhite, OrbHaloCream, OrbHaloSky),
  duoHeaderCare = ManoDuoPalette(DarkSurfaceHigh, DarkBorder, DarkPrimary, DarkSage, DarkGold, DarkSurface),
  duoTabSupplements = ManoDuoPalette(Color(0xFF332917), Color(0xFF5A4929), DarkGold, DarkPrimary, Color(0xFFF2DFB4), Color(0xFF231C11)),
  duoTabHygiene = ManoDuoPalette(DarkSurfaceHigh, DarkBorder, DarkPrimary, DarkSage, SkySurface, DarkSurface),
  duoVitaminD = ManoDuoPalette(Color(0xFF362D18), Color(0xFF69562A), Color(0xFFF4CA69), Color(0xFFD69A32), Color(0xFFFFE5A5), Color(0xFF241E11)),
  duoIronDrops = ManoDuoPalette(Color(0xFF3B2420), Color(0xFF72443B), Color(0xFFF49783), Color(0xFFC8604B), Color(0xFFFAC08B), Color(0xFF271715)),
  duoProbiotic = ManoDuoPalette(Color(0xFF1A3142), Color(0xFF335C7B), Color(0xFF7EC8F4), Color(0xFF3E94CB), Color(0xFF9AE5CE), Color(0xFF122330)),
  duoZincCream = ManoDuoPalette(Color(0xFF1C382B), Color(0xFF366852), Color(0xFF78D8A8), Color(0xFF42A174), Color(0xFFF0CF7E), Color(0xFF14271E)),
  duoGentleWash = ManoDuoPalette(Color(0xFF18363A), Color(0xFF30676E), Color(0xFF75DCE2), Color(0xFF3CA3AA), Color(0xFFBEEFF2), Color(0xFF112629)),
  duoOralCare = ManoDuoPalette(Color(0xFF2B2742), Color(0xFF534C7C), Color(0xFFB8A9F5), Color(0xFF7B6BC9), Color(0xFF8BE2CD), Color(0xFF1D1B2E)),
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
  val sectionGap: Dp = 14.dp,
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
  val featuredCard: RoundedCornerShape = RoundedCornerShape(18.dp),
  val heroCard: RoundedCornerShape = RoundedCornerShape(20.dp),
  val floatingDock: RoundedCornerShape = RoundedCornerShape(22.dp),
  val pill: RoundedCornerShape = RoundedCornerShape(50),
)

val DefaultManoComponentShapes = ManoComponentShapes()
val LocalManoComponentShapes = staticCompositionLocalOf { DefaultManoComponentShapes }

val ManoShapes = Shapes(
  small = RoundedCornerShape(12.dp),
  medium = RoundedCornerShape(18.dp),
  large = RoundedCornerShape(20.dp),
  extraLarge = RoundedCornerShape(24.dp),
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
  val heroBannerTint: Color,
  val streamLoadingTint: Color,
  val cream: ManoColorFamily,
  val sage: ManoColorFamily,
  val cyan: ManoColorFamily,
  val sky: ManoColorFamily,
  val coral: ManoColorFamily,
  val gold: ManoColorFamily,
  val lavender: ManoColorFamily,
  val illustration: ManoIllustrationColors,
)

val LightManoSemanticColors = ManoSemanticColors(
  isDark = false,
  background = ManoIdentityPalette.Background,
  card = ManoIdentityPalette.Surface,
  elevated = ManoIdentityPalette.SoftSage,
  track = ManoIdentityPalette.Background,
  border = ManoIdentityPalette.WarmSand,
  divider = ManoIdentityPalette.WarmSand,
  ink = ManoIdentityPalette.DeepForestText,
  muted = ManoIdentityPalette.SecondaryText,
  onPrimary = ManoIdentityPalette.Surface,
  heroStart = ManoIdentityPalette.Background,
  heroEnd = ManoIdentityPalette.SoftSage.copy(alpha = 0.72f),
  heroBannerTint = ManoIdentityPalette.MutedSageWash,
  streamLoadingTint = ManoIdentityPalette.SoftLavender,
  cream = ManoColorFamily(ManoIdentityPalette.PrimaryMedicalGreen, ManoIdentityPalette.DeepForestText, ManoIdentityPalette.Background, ManoIdentityPalette.WarmSand),
  sage = ManoColorFamily(ManoIdentityPalette.PrimaryMedicalGreen, ManoIdentityPalette.DeepForestText, ManoIdentityPalette.SoftSage, ManoIdentityPalette.MutedSageMist.copy(alpha = 0.55f)),
  cyan = ManoColorFamily(ManoIdentityPalette.PrimaryMedicalGreen, ManoIdentityPalette.DeepForestText, ManoIdentityPalette.IntelligentCyan, ManoIdentityPalette.OrbitCyan.copy(alpha = 0.72f)),
  sky = ManoColorFamily(ManoIdentityPalette.Info, ManoIdentityPalette.InfoInk, ManoIdentityPalette.InfoSurface, ManoIdentityPalette.Info.copy(alpha = 0.24f)),
  coral = ManoColorFamily(ManoIdentityPalette.Danger, ManoIdentityPalette.Danger, ManoIdentityPalette.DangerSurface, ManoIdentityPalette.Danger.copy(alpha = 0.24f)),
  gold = ManoColorFamily(ManoIdentityPalette.Caution, ManoIdentityPalette.CautionInk, ManoIdentityPalette.CautionSurface, Color(0xFFEEDBBE)),
  lavender = ManoColorFamily(ManoIdentityPalette.PlumCare, ManoIdentityPalette.PlumInk, ManoIdentityPalette.SoftLavender, ManoIdentityPalette.PlumCare.copy(alpha = 0.24f)),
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
  heroBannerTint = ManoIdentityPalette.DarkPrimary.copy(alpha = 0.14f),
  streamLoadingTint = ManoIdentityPalette.DarkPlum.copy(alpha = 0.14f),
  cream = ManoColorFamily(ManoIdentityPalette.DarkSage, ManoIdentityPalette.DarkTextPrimary, ManoIdentityPalette.DarkSurface, ManoIdentityPalette.DarkBorder),
  sage = ManoColorFamily(ManoIdentityPalette.DarkSage, ManoIdentityPalette.DarkSage, ManoIdentityPalette.DarkSurfaceHigh, ManoIdentityPalette.DarkBorder),
  cyan = ManoColorFamily(ManoIdentityPalette.DarkPrimary, ManoIdentityPalette.DarkPrimary, ManoIdentityPalette.DarkSurfaceHigh, ManoIdentityPalette.DarkBorder),
  sky = ManoColorFamily(ManoIdentityPalette.DarkSky, ManoIdentityPalette.DarkSky, Color(0xFF1A3142), Color(0xFF335C7B)),
  coral = ManoColorFamily(ManoIdentityPalette.DarkCoral, ManoIdentityPalette.DarkCoral, ManoIdentityPalette.DarkErrorContainer, Color(0xFF72443B)),
  gold = ManoColorFamily(ManoIdentityPalette.DarkGold, ManoIdentityPalette.DarkGold, Color(0xFF332917), Color(0xFF5A4929)),
  lavender = ManoColorFamily(ManoIdentityPalette.DarkPlum, ManoIdentityPalette.DarkPlum, Color(0xFF2B2742), Color(0xFF534C7C)),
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
  secondary = ManoIdentityPalette.PrimaryMedicalGreen,
  onSecondary = ManoIdentityPalette.Surface,
  secondaryContainer = ManoIdentityPalette.MutedSageWash,
  onSecondaryContainer = ManoIdentityPalette.DeepForestText,
  tertiary = ManoIdentityPalette.Info,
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
  primaryContainer = ManoIdentityPalette.DarkSurfaceHigh,
  onPrimaryContainer = ManoIdentityPalette.DarkTextPrimary,
  secondary = ManoIdentityPalette.DarkSage,
  onSecondary = ManoIdentityPalette.DarkOnPrimary,
  secondaryContainer = ManoIdentityPalette.DarkSurfaceHigh,
  onSecondaryContainer = ManoIdentityPalette.DarkTextPrimary,
  tertiary = ManoIdentityPalette.DarkPlum,
  onTertiary = ManoIdentityPalette.DarkOnPrimary,
  tertiaryContainer = ManoIdentityPalette.DarkSurfaceHigh,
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
  surfaceContainerHigh = ManoIdentityPalette.DarkSurfaceHigh,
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
