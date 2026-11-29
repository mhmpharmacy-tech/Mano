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
 * MANO Kid Typography System (Type.kt)
 *
 * Implements bundled static Vazirmatn font weights across all Material 3 Typography
 * slots with explicit RTL paragraph handling, non-clipped Persian diacritics line-height
 * behavior, restrained clinical heading weights, and LTR preservation for English drug
 * names, medical abbreviations, and units.
 */
val VazirmatnFontFamily: FontFamily = FontFamily(
  Font(R.font.vazirmatn, FontWeight.Normal),
  Font(R.font.vazirmatn_medium, FontWeight.Medium),
  Font(R.font.vazirmatn_semibold, FontWeight.SemiBold),
  Font(R.font.vazirmatn_bold, FontWeight.Bold),
  Font(R.font.vazirmatn_extrabold, FontWeight.ExtraBold),
)

val VazirmatnClinicalFontFamily: FontFamily = VazirmatnFontFamily
val IbmPlexArabicFamily: FontFamily = VazirmatnFontFamily
val DisplayLalezarFamily: FontFamily = VazirmatnFontFamily

private val PersianLineHeightStyle = LineHeightStyle(
  alignment = LineHeightStyle.Alignment.Center,
  trim = LineHeightStyle.Trim.None,
)

private fun persianStyle(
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
    val displayHero = persianStyle(FontWeight.Bold, 28.sp, 40.sp)
    val displayPage = persianStyle(FontWeight.Bold, 25.sp, 36.sp)
    val h1 = persianStyle(FontWeight.Bold, 23.sp, 33.sp)
    val h2 = persianStyle(FontWeight.SemiBold, 21.sp, 31.sp)
    val h3 = persianStyle(FontWeight.SemiBold, 19.sp, 28.sp)
    val h4 = persianStyle(FontWeight.SemiBold, 18.sp, 26.sp)
    val topBarTitle = persianStyle(FontWeight.SemiBold, 17.5.sp, 25.sp)
    val cardTitle = persianStyle(FontWeight.SemiBold, 16.sp, 24.sp)
    val compactTitle = persianStyle(FontWeight.Medium, 14.5.sp, 22.sp)
    val sectionTitle = persianStyle(FontWeight.SemiBold, 18.sp, 26.sp)
    val alertTitle = persianStyle(FontWeight.SemiBold, 16.sp, 24.sp)
  }

  object Body {
    val readingLarge = persianStyle(FontWeight.Normal, 16.sp, 28.sp)
    val readingPrimary = persianStyle(FontWeight.Normal, 15.sp, 26.sp)
    val readingStandard = persianStyle(FontWeight.Normal, 14.sp, 24.sp)
    val supporting = persianStyle(FontWeight.Normal, 13.sp, 22.sp)
  }

  object Captions {
    val overlineKicker = persianStyle(FontWeight.SemiBold, 12.sp, 19.sp)
    val captionPrimary = persianStyle(FontWeight.Normal, 12.5.sp, 21.5.sp)
    val captionMedium = persianStyle(FontWeight.Medium, 12.5.sp, 19.sp)
    val captionMicro = persianStyle(FontWeight.Medium, 12.sp, 20.sp)
    val navMicro = persianStyle(FontWeight.Medium, 12.sp, 17.sp)
  }

  object Controls {
    val buttonPrimary = persianStyle(FontWeight.SemiBold, 14.sp, 20.sp)
    val chipLabel = persianStyle(FontWeight.Medium, 12.5.sp, 18.sp)
  }

  object ClinicalMetrics {
    val dosageHero = persianStyle(FontWeight.Bold, 26.sp, 32.sp, fontFeatureSettings = "tnum")
    val metricMedium = persianStyle(FontWeight.SemiBold, 18.sp, 24.sp, fontFeatureSettings = "tnum")
    val latinMonograph = TextStyle(
      fontFamily = VazirmatnFontFamily,
      fontWeight = FontWeight.Medium,
      fontSize = 12.sp,
      lineHeight = 18.sp,
      letterSpacing = 0.2.sp,
      textDirection = TextDirection.Ltr,
      lineHeightStyle = PersianLineHeightStyle,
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
