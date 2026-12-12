package com.example

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.luminance
import com.example.ui.components.ManoComponentDefaults
import com.example.ui.theme.ManoIdentityPalette
import com.example.ui.theme.ManoShapes
import java.io.File
import kotlin.math.max
import kotlin.math.min
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class ManoDesignTokenParityTest {

  private fun repoRoot(): File {
    var dir: File? = File(".").canonicalFile
    repeat(6) {
      if (dir != null && File(dir, "settings.gradle.kts").exists() && File(dir, "public").exists()) {
        return dir!!
      }
      dir = dir?.parentFile
    }
    return File(".").canonicalFile
  }

  private fun contrastRatio(foreground: Color, background: Color): Float {
    val l1 = foreground.luminance()
    val l2 = background.luminance()
    val lighter = max(l1, l2)
    val darker = min(l1, l2)
    return (lighter + 0.05f) / (darker + 0.05f)
  }

  private fun Color.toHexUpper(): String {
    val r = (red * 255f + 0.5f).toInt().coerceIn(0, 255)
    val g = (green * 255f + 0.5f).toInt().coerceIn(0, 255)
    val b = (blue * 255f + 0.5f).toInt().coerceIn(0, 255)
    return String.format("#%02X%02X%02X", r, g, b)
  }

  @Test
  fun identityPaletteHexesMatchApprovedSpecification() {
    assertEquals("#FBF9F4", ManoIdentityPalette.Background.toHexUpper())
    assertEquals("#FFFFFF", ManoIdentityPalette.Surface.toHexUpper())
    assertEquals("#E1F3F0", ManoIdentityPalette.SoftSage.toHexUpper())
    assertEquals("#0F5C58", ManoIdentityPalette.PrimaryMedicalGreen.toHexUpper())
    assertEquals("#122B2A", ManoIdentityPalette.DeepForestText.toHexUpper())
    assertEquals("#476260", ManoIdentityPalette.SecondaryText.toHexUpper())
    assertEquals("#EFEBF8", ManoIdentityPalette.SoftLavender.toHexUpper())
    assertEquals("#E1F1F7", ManoIdentityPalette.IntelligentCyan.toHexUpper())
    assertEquals("#FBF1DC", ManoIdentityPalette.PreviewBannerSurface.toHexUpper())
    assertEquals("#EAD19E", ManoIdentityPalette.PreviewBannerBorder.toHexUpper())
    assertEquals("#6B410B", ManoIdentityPalette.PreviewBannerInk.toHexUpper())

    // Hero Atmospheric Deep Gradient Tokens
    assertEquals("#0C3D42", ManoIdentityPalette.HeroDeepStart.toHexUpper())
    assertEquals("#135D5B", ManoIdentityPalette.HeroDeepMid.toHexUpper())
    assertEquals("#1F4A68", ManoIdentityPalette.HeroDeepEnd.toHexUpper())
    assertEquals("#4CC9B8", ManoIdentityPalette.HeroLuminousGlow.toHexUpper())
    assertEquals("#F2A679", ManoIdentityPalette.HeroWarmHalo.toHexUpper())

    // 6 Curated Harmonic Clinical & Icon Families
    assertEquals("#266B45", ManoIdentityPalette.Success.toHexUpper())
    assertEquals("#945B10", ManoIdentityPalette.Caution.toHexUpper())
    assertEquals("#74450A", ManoIdentityPalette.CautionInk.toHexUpper())
    assertEquals("#B84231", ManoIdentityPalette.Danger.toHexUpper())
    assertEquals("#165E7D", ManoIdentityPalette.Info.toHexUpper())
    assertEquals("#124C66", ManoIdentityPalette.InfoInk.toHexUpper())
    assertEquals("#5B458B", ManoIdentityPalette.PlumCare.toHexUpper())
    assertEquals("#483572", ManoIdentityPalette.PlumInk.toHexUpper())

    // Synchronized Low-Glare Night Care Dark Mode
    assertEquals("#0F1413", ManoIdentityPalette.DarkBackground.toHexUpper())
    assertEquals("#171F1E", ManoIdentityPalette.DarkSurface.toHexUpper())
    assertEquals("#58BFB3", ManoIdentityPalette.DarkPrimary.toHexUpper())
    assertEquals("#EAE6DC", ManoIdentityPalette.DarkTextPrimary.toHexUpper())
  }

  @Test
  fun semanticTextPairsMeetWcagAaContrastThreshold() {
    val pairs: List<Pair<String, Pair<Color, Color>>> = listOf(
      "DeepForestText on WarmIvory" to (ManoIdentityPalette.DeepForestText to ManoIdentityPalette.WarmIvory),
      "DeepForestText on PureWhite" to (ManoIdentityPalette.DeepForestText to ManoIdentityPalette.PureWhite),
      "SecondaryText on WarmIvory" to (ManoIdentityPalette.SecondaryText to ManoIdentityPalette.WarmIvory),
      "SecondaryText on PureWhite" to (ManoIdentityPalette.SecondaryText to ManoIdentityPalette.PureWhite),
      "PureWhite on PrimaryMedicalGreen" to (ManoIdentityPalette.PureWhite to ManoIdentityPalette.PrimaryMedicalGreen),
      "PreviewBannerInk on PreviewBannerSurface" to (ManoIdentityPalette.PreviewBannerInk to ManoIdentityPalette.PreviewBannerSurface),
      "Danger on DangerSurface" to (ManoIdentityPalette.Danger to ManoIdentityPalette.DangerSurface),
      "CautionInk on CautionSurface" to (ManoIdentityPalette.CautionInk to ManoIdentityPalette.CautionSurface),
      "InfoInk on InfoSurface" to (ManoIdentityPalette.InfoInk to ManoIdentityPalette.InfoSurface),
      "DeepForestText on SoftSage" to (ManoIdentityPalette.DeepForestText to ManoIdentityPalette.SoftSage),
      "Success on PureWhite" to (ManoIdentityPalette.Success to ManoIdentityPalette.PureWhite),
      "Success on SuccessSurface" to (ManoIdentityPalette.Success to ManoIdentityPalette.SuccessSurface),
      "PlumInk on SoftLavender" to (ManoIdentityPalette.PlumInk to ManoIdentityPalette.SoftLavender),
      "HeroOnSurface on HeroDeepStart" to (ManoIdentityPalette.HeroOnSurface to ManoIdentityPalette.HeroDeepStart),
      "HeroOnSurface on HeroDeepMid" to (ManoIdentityPalette.HeroOnSurface to ManoIdentityPalette.HeroDeepMid),
      "DarkTextPrimary on DarkBackground" to (ManoIdentityPalette.DarkTextPrimary to ManoIdentityPalette.DarkBackground),
      "DarkTextPrimary on DarkSurface" to (ManoIdentityPalette.DarkTextPrimary to ManoIdentityPalette.DarkSurface),
      "DarkTextMuted on DarkSurface" to (ManoIdentityPalette.DarkTextMuted to ManoIdentityPalette.DarkSurface),
      "DarkPrimary on DarkBackground" to (ManoIdentityPalette.DarkPrimary to ManoIdentityPalette.DarkBackground),
      "DarkOnPrimary on DarkPrimary" to (ManoIdentityPalette.DarkOnPrimary to ManoIdentityPalette.DarkPrimary),
      "DarkCoral on DarkErrorContainer" to (ManoIdentityPalette.DarkCoral to ManoIdentityPalette.DarkErrorContainer),
      "DarkGold on DarkPreviewBannerSurface" to (ManoIdentityPalette.DarkGold to ManoIdentityPalette.DarkPreviewBannerSurface),
      "DarkSky on DarkSkyContainer" to (ManoIdentityPalette.DarkSky to ManoIdentityPalette.DarkSkyContainer),
      "DarkSage on DarkOliveContainer" to (ManoIdentityPalette.DarkSage to ManoIdentityPalette.DarkOliveContainer),
      "DarkPlum on DarkPlumContainer" to (ManoIdentityPalette.DarkPlum to ManoIdentityPalette.DarkPlumContainer),
    )

    pairs.forEach { (label, pair) ->
      val ratio = contrastRatio(pair.first, pair.second)
      assertTrue("$label contrast $ratio must be >= 4.5", ratio >= 4.5f)
    }
  }

  @Test
  fun sharedWebTokensCssMatchesAndroidPaletteAndTypography() {
    val root = repoRoot()
    val cssFile = File(root, "public/assets/mano-tokens.css")
    assertTrue("Missing public/assets/mano-tokens.css", cssFile.exists())
    val css = cssFile.readText()

    val requiredMappings = listOf(
      "--mano-bg: #FBF9F4",
      "--mano-surface: #FFFFFF",
      "--mano-soft-sage: #E1F3F0",
      "--mano-primary: #0F5C58",
      "--mano-ink: #122B2A",
      "--mano-muted: #476260",
      "--mano-soft-lavender: #EFEBF8",
      "--mano-intelligent-cyan: #E1F1F7",
      "--mano-banner-bg: #FBF1DC",
      "--mano-banner-border: #EAD19E",
      "--mano-banner-ink: #6B410B",
      "--mano-hero-start: #0C3D42",
      "--mano-hero-mid: #135D5B",
      "--mano-hero-end: #1F4A68",
      "--mano-success: #266B45",
      "--mano-caution: #945B10",
      "--mano-caution-ink: #74450A",
      "--mano-danger: #B84231",
      "--mano-info: #165E7D",
      "--mano-info-ink: #124C66",
      "--mano-plum: #5B458B",
      "--mano-touch-min: 48px",
      "--mano-radius-card: 18px",
      "--mano-radius-control: 14px",
      "font-family: \"Vazirmatn\"",
      "url(\"/fonts/vazirmatn.ttf\")",
      "url(\"/fonts/vazirmatn_medium.ttf\")",
      "url(\"/fonts/vazirmatn_semibold.ttf\")",
      "url(\"/fonts/vazirmatn_bold.ttf\")",
      "url(\"/fonts/vazirmatn_extrabold.ttf\")",
      "@media (prefers-reduced-motion: reduce)",
    )
    requiredMappings.forEach { expected ->
      assertTrue("mano-tokens.css missing token/rule: $expected", css.contains(expected))
    }
    assertFalse("Public CSS must not depend on external Google Fonts CDN", css.contains("fonts.googleapis.com"))
    assertFalse("Public CSS must not depend on gstatic CDN", css.contains("fonts.gstatic.com"))

    val indexCss = File(root, "src/index.css").readText()
    listOf(
      "--mano-bg: #FBF9F4",
      "--mano-surface: #FFFFFF",
      "--mano-primary: #0F5C58",
      "--mano-ink: #122B2A",
      "--mano-muted: #476260",
      "--mano-bg: #0F1413",
      "--mano-surface: #171F1E",
      "--mano-primary: #58BFB3",
      "--mano-ink: #EAE6DC",
      "--font-sans: \"Vazirmatn\"",
      "--font-display: \"Vazirmatn\"",
    ).forEach { expected ->
      assertTrue("src/index.css missing unified token: $expected", indexCss.contains(expected))
    }

    val appCss = File(root, "src/app.css").readText()
    listOf(
      "--cream: #FBF9F4",
      "--teal: #0F5C58",
      "--ink: #122B2A",
      "--cream: #0F1413",
      "--teal: #58BFB3",
      "--ink: #EAE6DC",
    ).forEach { expected ->
      assertTrue("src/app.css missing unified token: $expected", appCss.contains(expected))
    }

    listOf(
      "--mano-bg: #0F1413",
      "--mano-surface: #171F1E",
      "--mano-primary: #58BFB3",
      "--mano-ink: #EAE6DC",
    ).forEach { expected ->
      assertTrue("mano-tokens.css missing dark token: $expected", css.contains(expected))
    }

    // Both platforms deliberately use the unified local Vazirmatn type system.
    listOf("vazirmatn", "vazirmatn_medium", "vazirmatn_semibold", "vazirmatn_bold", "vazirmatn_extrabold").forEach { name ->
      val webFont = File(root, "public/fonts/$name.ttf")
      val androidFont = File(root, "app/src/main/res/font/$name.ttf")
      assertTrue("Missing web Vazirmatn font: ${webFont.path}", webFont.exists() && webFont.length() > 0L)
      assertTrue("Missing Android Vazirmatn font: ${androidFont.path}", androidFont.exists() && androidFont.length() > 0L)
      assertTrue("Web must declare local font $name", indexCss.contains("url(\"/fonts/$name.ttf\")"))
    }
    assertEquals(com.example.ui.theme.VazirmatnFontFamily, com.example.ui.theme.ReadexProFontFamily)
    assertEquals(com.example.ui.theme.VazirmatnFontFamily, com.example.ui.theme.VazirmatnClinicalFontFamily)

    val webHero = File(root, "public/assets/images/img_mano_hero_banner.jpg")
    val androidHero = File(root, "app/src/main/res/drawable/img_mano_hero_banner.jpg")
    assertTrue("Missing web hero banner image: ${webHero.path}", webHero.exists() && webHero.length() > 0L)
    assertTrue("Missing Android hero banner drawable: ${androidHero.path}", androidHero.exists() && androidHero.length() > 0L)

    listOf(
      "img_supp_vit_d3.jpg",
      "img_supp_iron.jpg",
      "img_supp_zinc_multi.jpg",
      "img_supp_probiotic.jpg",
      "img_supp_omega3.jpg",
      "img_hyg_diaper_cream.jpg",
      "img_hyg_bath_shampoo.jpg",
      "img_hyg_oral_teeth.jpg",
      "img_hyg_nose_eye_ear.jpg",
      "img_hyg_hands_bottles.jpg",
      "img_prod_iron_liposomal.jpg",
      "img_prod_iron_syrup.jpg",
      "img_prod_multi_syrup.jpg",
      "img_prod_probiotic_drop.jpg",
      "img_prod_probiotic_sachet.jpg",
    ).forEach { fileName ->
      val webImg = File(root, "public/assets/images/$fileName")
      val androidImg = File(root, "app/src/main/res/drawable/$fileName")
      assertTrue("Missing web product photo: ${webImg.path}", webImg.exists() && webImg.length() > 0L)
      assertTrue("Missing Android product photo: ${androidImg.path}", androidImg.exists() && androidImg.length() > 0L)
    }
  }

  @Test
  fun publicWebPortalsKeepSecurityAndClinicalSafetyGuards() {
    val root = repoRoot()
    val pharmacistHtml = File(root, "public/pharmacist/index.html").readText()
    assertTrue(pharmacistHtml.contains("/assets/mano-tokens.css"))
    assertTrue(pharmacistHtml.contains("default-src 'none'"))
    // The redesigned portal uses a same-origin, read-only health probe and an external script.
    assertTrue(pharmacistHtml.contains("connect-src 'self'"))
    assertTrue(pharmacistHtml.contains("font-src 'self'"))
    assertTrue(pharmacistHtml.contains("script-src 'self'"))
    assertTrue(!pharmacistHtml.contains("'unsafe-inline'"))
    assertTrue(pharmacistHtml.contains("src=\"/pharmacist/portal.js\""))
    val pharmacistJs = File(root, "public/pharmacist/portal.js").readText()
    assertTrue(pharmacistJs.contains("fetch('/api/health'"))
    assertTrue(pharmacistJs.contains("com.aistudio.manokids.rnkvpx"))

    val careHtml = File(root, "public/care/index.html").readText()
    assertTrue(careHtml.contains("/assets/mano-tokens.css"))
    assertTrue(careHtml.contains("id=\"offline-banner\""))
    assertTrue(careHtml.contains("id=\"login\""))
    assertTrue(careHtml.contains("id=\"refresh\""))
    assertTrue(careHtml.contains("id=\"cards\""))

    val careJs = File(root, "public/care/care.js").readText()
    assertTrue(careJs.contains("window.confirm("))
    assertTrue(careJs.contains("syncOfflineBanner"))
    assertTrue(careJs.contains("navigator.onLine"))
  }

  @Test
  fun androidUiFilesDoNotContainHardcodedHexColorsOutsideTheme() {
    val root = repoRoot()
    val uiDir = File(root, "app/src/main/java/com/example/ui")
    assertTrue(uiDir.exists())
    val hexPattern = Regex("""Color\s*\(\s*0x[0-9A-Fa-f]{6,8}\s*\)""")
    val violations = mutableListOf<String>()

    uiDir.walkTopDown()
      .filter { it.isFile && it.extension == "kt" }
      .filter { !it.canonicalPath.contains("${File.separator}ui${File.separator}theme${File.separator}") }
      .forEach { file ->
        file.readLines().forEachIndexed { idx, line ->
          if (hexPattern.containsMatchIn(line)) {
            violations.add("${file.name}:${idx + 1}: $line")
          }
        }
      }

    assertTrue("Found hardcoded Color(0x...) outside ui/theme: $violations", violations.isEmpty())
    assertEquals(48f, ManoComponentDefaults.ButtonMinHeight.value, 0.01f)
    assertTrue(ManoShapes.medium == ManoComponentDefaults.CardShape)
  }
}
