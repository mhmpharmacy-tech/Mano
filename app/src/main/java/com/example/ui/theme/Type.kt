package com.example.ui.theme

import androidx.compose.material3.Typography
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.LineHeightStyle
import androidx.compose.ui.text.style.TextDirection
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.sp
import com.example.R

/**
 * MANO Kid Dual-Font Typography System (Type.kt)
 *
 * - Display & Headings: Bundled local IBM Plex Sans Arabic (full-Persian geometric display voice
 *   with genuine 400/500/600/700 weights — exported as ReadexProFontFamily for token parity).
 * - Body, Clinical Prose & Forms: Bundled local Vazirmatn (ultra-legible Persian clinical body
 *   text with genuine 400/500/600/700/800 weights).
 * - Explicit RTL paragraph handling, LineHeightStyle.Trim.None to prevent Persian diacritic
 *   clipping, tabular numerals ("tnum") for dosages/timelines, and LTR preservation for Latin
 *   generic drug monographs and concentration units.
 */
val IbmPlexArabicFamily: FontFamily = FontFamily(
  Font(R.font.ibm_plex_sans_arabic, FontWeight.Normal),
  Font(R.font.ibm_plex_sans_arabic_medium, FontWeight.Medium),
  Font(R.font.ibm_plex_sans_arabic_semibold, FontWeight.SemiBold),
  Font(R.font.ibm_plex_sans_arabic_bold, FontWeight.Bold),
  Font(R.font.vazirmatn_extrabold, FontWeight.ExtraBold),
)

val ReadexProFontFamily: FontFamily = IbmPlexArabicFamily

val VazirmatnFontFamily: FontFamily = FontFamily(
  Font(R.font.vazirmatn, FontWeight.Normal),
  Font(R.font.vazirmatn_medium, FontWeight.Medium),
  Font(R.font.vazirmatn_semibold, FontWeight.SemiBold),
  Font(R.font.vazirmatn_bold, FontWeight.Bold),
  Font(R.font.vazirmatn_extrabold, FontWeight.ExtraBold),
)

val VazirmatnClinicalFontFamily: FontFamily = VazirmatnFontFamily
val DisplayLalezarFamily: FontFamily = ReadexProFontFamily

private val PersianLineHeightStyle = LineHeightStyle(
  alignment = LineHeightStyle.Alignment.Center,
  trim = LineHeightStyle.Trim.None,
)

private fun displayHeadingStyle(
  weight: FontWeight,
  size: TextUnit,
  lineHeight: TextUnit,
  fontFeatureSettings: String? = null,
): TextStyle =
  TextStyle(
    fontFamily = ReadexProFontFamily,
    fontWeight = weight,
    fontSize = size,
    lineHeight = lineHeight,
    letterSpacing = 0.sp,
    textDirection = TextDirection.Rtl,
    lineHeightStyle = PersianLineHeightStyle,
    fontFeatureSettings = fontFeatureSettings,
  )

private fun persianBodyStyle(
  weight: FontWeight,
  size: TextUnit,
  lineHeight: TextUnit,
  fontFeatureSettings: String? = null,
): TextStyle =
  TextStyle(
    fontFamily = VazirmatnFontFamily,
    fontWeight = weight,
    fontSize = size,
    lineHeight = lineHeight,
    letterSpacing = 0.sp,
    textDirection = TextDirection.Rtl,
    lineHeightStyle = PersianLineHeightStyle,
    fontFeatureSettings = fontFeatureSettings,
  )

object VazirmatnClinicalStyles {
  object Headings {
    val displayHero = displayHeadingStyle(FontWeight.Bold, 28.sp, 42.sp)
    val displayPage = displayHeadingStyle(FontWeight.Bold, 24.sp, 36.sp)
    val h1 = displayHeadingStyle(FontWeight.Bold, 22.sp, 34.sp)
    val h2 = displayHeadingStyle(FontWeight.Bold, 20.sp, 31.sp)
    val h3 = displayHeadingStyle(FontWeight.Bold, 18.5.sp, 28.sp)
    val h4 = displayHeadingStyle(FontWeight.SemiBold, 17.5.sp, 26.sp)
    val topBarTitle = displayHeadingStyle(FontWeight.Bold, 18.sp, 25.sp)
    val cardTitle = displayHeadingStyle(FontWeight.SemiBold, 15.5.sp, 24.sp)
    val compactTitle = displayHeadingStyle(FontWeight.SemiBold, 14.5.sp, 22.sp)
    val sectionTitle = displayHeadingStyle(FontWeight.Bold, 17.5.sp, 26.sp)
    val alertTitle = displayHeadingStyle(FontWeight.Bold, 16.sp, 24.sp)
  }

  object Body {
    val readingLarge = persianBodyStyle(FontWeight.Normal, 16.sp, 28.sp)
    val readingPrimary = persianBodyStyle(FontWeight.Normal, 15.sp, 26.sp)
    val readingStandard = persianBodyStyle(FontWeight.Normal, 14.sp, 24.sp)
    val supporting = persianBodyStyle(FontWeight.Normal, 13.sp, 22.sp)
  }

  object Captions {
    val overlineKicker = persianBodyStyle(FontWeight.SemiBold, 12.sp, 19.sp)
    val captionPrimary = persianBodyStyle(FontWeight.Normal, 12.5.sp, 21.5.sp)
    val captionMedium = persianBodyStyle(FontWeight.Medium, 12.5.sp, 19.sp)
    val captionMicro = persianBodyStyle(FontWeight.Medium, 12.sp, 20.sp)
    val navMicro = persianBodyStyle(FontWeight.Medium, 11.5.sp, 17.sp)
  }

  object Controls {
    val buttonPrimary = persianBodyStyle(FontWeight.SemiBold, 14.sp, 20.sp)
    val chipLabel = persianBodyStyle(FontWeight.Medium, 12.5.sp, 18.sp)
  }

  object ClinicalMetrics {
    val dosageHero = displayHeadingStyle(FontWeight.Bold, 26.sp, 34.sp, fontFeatureSettings = "tnum")
    val metricMedium = displayHeadingStyle(FontWeight.SemiBold, 18.sp, 24.sp, fontFeatureSettings = "tnum")
    val latinMonograph = TextStyle(
      fontFamily = IbmPlexArabicFamily,
      fontWeight = FontWeight.Medium,
      fontSize = 12.sp,
      lineHeight = 18.sp,
      letterSpacing = 0.25.sp,
      textDirection = TextDirection.Ltr,
      lineHeightStyle = PersianLineHeightStyle,
      fontFeatureSettings = "tnum",
    )
  }
}

@Immutable
data class ManoTypeScale(
  val heroDisplay: TextStyle,
  val screenTitle: TextStyle,
  val sectionHeader: TextStyle,
  val cardTitle: TextStyle,
  val cardSubtitle: TextStyle,
  val clinicalBody: TextStyle,
  val clinicalBodyCompact: TextStyle,
  val clinicalAlertTitle: TextStyle,
  val clinicalNumericHero: TextStyle,
  val clinicalNumericMedium: TextStyle,
  val sectionKicker: TextStyle,
  val actionLabel: TextStyle,
  val chipLabel: TextStyle,
  val microCaption: TextStyle,
  val latinTechnical: TextStyle,
)

val DefaultManoTypeScale = ManoTypeScale(
  heroDisplay = VazirmatnClinicalStyles.Headings.displayPage,
  screenTitle = VazirmatnClinicalStyles.Headings.h2,
  sectionHeader = VazirmatnClinicalStyles.Headings.sectionTitle,
  cardTitle = VazirmatnClinicalStyles.Headings.cardTitle,
  cardSubtitle = VazirmatnClinicalStyles.Body.supporting,
  clinicalBody = VazirmatnClinicalStyles.Body.readingPrimary,
  clinicalBodyCompact = VazirmatnClinicalStyles.Body.readingStandard,
  clinicalAlertTitle = VazirmatnClinicalStyles.Headings.alertTitle,
  clinicalNumericHero = VazirmatnClinicalStyles.ClinicalMetrics.dosageHero,
  clinicalNumericMedium = VazirmatnClinicalStyles.ClinicalMetrics.metricMedium,
  sectionKicker = VazirmatnClinicalStyles.Captions.overlineKicker,
  actionLabel = VazirmatnClinicalStyles.Controls.buttonPrimary,
  chipLabel = VazirmatnClinicalStyles.Controls.chipLabel,
  microCaption = VazirmatnClinicalStyles.Captions.captionMicro,
  latinTechnical = VazirmatnClinicalStyles.ClinicalMetrics.latinMonograph,
)

val LocalManoTypeScale = staticCompositionLocalOf { DefaultManoTypeScale }
val ManoClinicalNumericLarge: TextStyle = VazirmatnClinicalStyles.ClinicalMetrics.dosageHero
val ManoClinicalNumericMedium: TextStyle = VazirmatnClinicalStyles.ClinicalMetrics.metricMedium
val ManoEditorialKicker: TextStyle = VazirmatnClinicalStyles.Captions.overlineKicker
val ManoLatinTechnicalStyle: TextStyle = VazirmatnClinicalStyles.ClinicalMetrics.latinMonograph

val MaterialTypography: Typography = Typography(
  displayLarge = VazirmatnClinicalStyles.Headings.displayHero,
  displayMedium = VazirmatnClinicalStyles.Headings.displayPage,
  displaySmall = VazirmatnClinicalStyles.Headings.h1,
  headlineLarge = VazirmatnClinicalStyles.Headings.h2,
  headlineMedium = VazirmatnClinicalStyles.Headings.h3,
  headlineSmall = VazirmatnClinicalStyles.Headings.h4,
  titleLarge = VazirmatnClinicalStyles.Headings.topBarTitle,
  titleMedium = VazirmatnClinicalStyles.Headings.cardTitle,
  titleSmall = VazirmatnClinicalStyles.Headings.compactTitle,
  bodyLarge = VazirmatnClinicalStyles.Body.readingLarge,
  bodyMedium = VazirmatnClinicalStyles.Body.readingStandard,
  bodySmall = VazirmatnClinicalStyles.Captions.captionPrimary,
  labelLarge = VazirmatnClinicalStyles.Controls.buttonPrimary,
  labelMedium = VazirmatnClinicalStyles.Captions.captionMedium,
  labelSmall = VazirmatnClinicalStyles.Captions.navMicro,
)

val ManoTypography: Typography = MaterialTypography
