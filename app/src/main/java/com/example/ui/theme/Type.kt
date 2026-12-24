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
 * MANO Kid Unified Vazirmatn Typography System (Type.kt)
 *
 * - Unified Display, Headings, Body & Forms: Bundled local Vazirmatn (400/500/600/700/800)
 *   for 1:1 visual parity with the MANO Kid web platform.
 * - Explicit RTL paragraph handling, LineHeightStyle.Trim.None to prevent Persian diacritic
 *   clipping, tabular numerals ("tnum") for dosages/timelines, and LTR preservation for Latin
 *   generic drug monographs and concentration units.
 */
val VazirmatnFontFamily: FontFamily = FontFamily(
  Font(R.font.vazirmatn, FontWeight.Normal),
  Font(R.font.vazirmatn_medium, FontWeight.Medium),
  Font(R.font.vazirmatn_semibold, FontWeight.SemiBold),
  Font(R.font.vazirmatn_bold, FontWeight.Bold),
  Font(R.font.vazirmatn_extrabold, FontWeight.ExtraBold),
)

val IbmPlexArabicFamily: FontFamily = VazirmatnFontFamily
val ReadexProFontFamily: FontFamily = VazirmatnFontFamily
val VazirmatnClinicalFontFamily: FontFamily = VazirmatnFontFamily
val DisplayLalezarFamily: FontFamily = VazirmatnFontFamily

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
    val displayHero = displayHeadingStyle(FontWeight.Bold, 26.sp, 38.sp)
    val displayPage = displayHeadingStyle(FontWeight.Bold, 22.sp, 32.sp)
    val h1 = displayHeadingStyle(FontWeight.Bold, 20.5.sp, 30.sp)
    val h2 = displayHeadingStyle(FontWeight.Bold, 19.sp, 28.sp)
    val h3 = displayHeadingStyle(FontWeight.Bold, 17.5.sp, 26.sp)
    val h4 = displayHeadingStyle(FontWeight.SemiBold, 16.5.sp, 24.sp)
    val topBarTitle = displayHeadingStyle(FontWeight.Bold, 17.5.sp, 24.sp)
    val cardTitle = displayHeadingStyle(FontWeight.SemiBold, 15.sp, 22.5.sp)
    val compactTitle = displayHeadingStyle(FontWeight.SemiBold, 14.sp, 21.sp)
    val sectionTitle = displayHeadingStyle(FontWeight.Bold, 16.5.sp, 24.5.sp)
    val alertTitle = displayHeadingStyle(FontWeight.Bold, 15.sp, 22.5.sp)
  }

  object Body {
    val readingLarge = persianBodyStyle(FontWeight.Normal, 15.5.sp, 26.sp)
    val readingPrimary = persianBodyStyle(FontWeight.Normal, 14.5.sp, 24.5.sp)
    val readingStandard = persianBodyStyle(FontWeight.Normal, 13.5.sp, 22.5.sp)
    val supporting = persianBodyStyle(FontWeight.Normal, 12.5.sp, 20.5.sp)
  }

  object Captions {
    val overlineKicker = persianBodyStyle(FontWeight.SemiBold, 12.sp, 18.sp)
    val captionPrimary = persianBodyStyle(FontWeight.Normal, 12.sp, 20.sp)
    val captionMedium = persianBodyStyle(FontWeight.Medium, 12.sp, 18.sp)
    val captionMicro = persianBodyStyle(FontWeight.Medium, 11.5.sp, 18.sp)
    val navMicro = persianBodyStyle(FontWeight.Medium, 11.5.sp, 16.5.sp)
  }

  object Controls {
    val buttonPrimary = persianBodyStyle(FontWeight.SemiBold, 13.5.sp, 19.sp)
    val chipLabel = persianBodyStyle(FontWeight.Medium, 12.sp, 17.5.sp)
  }

  object ClinicalMetrics {
    val dosageHero = displayHeadingStyle(FontWeight.Bold, 24.sp, 32.sp, fontFeatureSettings = "tnum")
    val metricMedium = displayHeadingStyle(FontWeight.SemiBold, 17.sp, 23.sp, fontFeatureSettings = "tnum")
    val latinMonograph = TextStyle(
      fontFamily = VazirmatnFontFamily,
      fontWeight = FontWeight.Medium,
      fontSize = 12.sp,
      lineHeight = 18.sp,
      letterSpacing = 0.2.sp,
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
