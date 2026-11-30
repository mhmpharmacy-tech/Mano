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
    assertEquals("#F8F7F2", ManoIdentityPalette.Background.toHexUpper())
    assertEquals("#FFFFFF", ManoIdentityPalette.Surface.toHexUpper())
    assertEquals("#DCE8DF", ManoIdentityPalette.SoftSage.toHexUpper())
    assertEquals("#426B59", ManoIdentityPalette.PrimaryMedicalGreen.toHexUpper())
    assertEquals("#243D35", ManoIdentityPalette.DeepForestText.toHexUpper())
    assertEquals("#52675D", ManoIdentityPalette.SecondaryText.toHexUpper())
    assertEquals("#E9E5F2", ManoIdentityPalette.SoftLavender.toHexUpper())
    assertEquals("#DCEFF0", ManoIdentityPalette.IntelligentCyan.toHexUpper())

    assertEquals("#287451", ManoIdentityPalette.Success.toHexUpper())
    assertEquals("#A36B19", ManoIdentityPalette.Caution.toHexUpper())
    assertEquals("#8A530B", ManoIdentityPalette.CautionInk.toHexUpper())
    assertEquals("#B93838", ManoIdentityPalette.Danger.toHexUpper())
    assertEquals("#356B96", ManoIdentityPalette.Info.toHexUpper())
    assertEquals("#2A587D", ManoIdentityPalette.InfoInk.toHexUpper())
  }

  @Test
  fun semanticTextPairsMeetWcagAaContrastThreshold() {
    val pairs: List<Pair<String, Pair<Color, Color>>> = listOf(
      "DeepForestText on WarmIvory" to (ManoIdentityPalette.DeepForestText to ManoIdentityPalette.WarmIvory),
      "DeepForestText on PureWhite" to (ManoIdentityPalette.DeepForestText to ManoIdentityPalette.PureWhite),
      "SecondaryText on WarmIvory" to (ManoIdentityPalette.SecondaryText to ManoIdentityPalette.WarmIvory),
      "SecondaryText on PureWhite" to (ManoIdentityPalette.SecondaryText to ManoIdentityPalette.PureWhite),
      "PureWhite on PrimaryMedicalGreen" to (ManoIdentityPalette.PureWhite to ManoIdentityPalette.PrimaryMedicalGreen),
      "Danger on DangerSurface" to (ManoIdentityPalette.Danger to ManoIdentityPalette.DangerSurface),
      "CautionInk on CautionSurface" to (ManoIdentityPalette.CautionInk to ManoIdentityPalette.CautionSurface),
      "InfoInk on InfoSurface" to (ManoIdentityPalette.InfoInk to ManoIdentityPalette.InfoSurface),
      "DeepForestText on SoftSage" to (ManoIdentityPalette.DeepForestText to ManoIdentityPalette.SoftSage),
      "Success on PureWhite" to (ManoIdentityPalette.Success to ManoIdentityPalette.PureWhite),
      "Success on SuccessSurface" to (ManoIdentityPalette.Success to ManoIdentityPalette.SuccessSurface),
      "PlumInk on SoftLavender" to (ManoIdentityPalette.PlumInk to ManoIdentityPalette.SoftLavender),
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
      "--mano-bg: #F8F7F2",
      "--mano-surface: #FFFFFF",
      "--mano-soft-sage: #DCE8DF",
      "--mano-primary: #426B59",
      "--mano-ink: #243D35",
      "--mano-muted: #52675D",
      "--mano-soft-lavender: #E9E5F2",
      "--mano-intelligent-cyan: #DCEFF0",
      "--mano-success: #287451",
      "--mano-caution: #A36B19",
      "--mano-caution-ink: #8A530B",
      "--mano-danger: #B93838",
      "--mano-info: #356B96",
      "--mano-info-ink: #2A587D",
      "--mano-touch-min: 48px",
      "--mano-radius-card: 18px",
      "--mano-radius-control: 14px",
      "font-family: \"Vazirmatn\"",
      "url(\"/fonts/vazirmatn.ttf\")",
      "@media (prefers-reduced-motion: reduce)",
    )
    requiredMappings.forEach { expected ->
      assertTrue("mano-tokens.css missing token/rule: $expected", css.contains(expected))
    }
    assertFalse("Public CSS must not depend on external Google Fonts CDN", css.contains("fonts.googleapis.com"))
    assertFalse("Public CSS must not depend on gstatic CDN", css.contains("fonts.gstatic.com"))

    val indexCss = File(root, "src/index.css").readText()
    listOf(
      "--mano-bg: #F8F7F2",
      "--mano-surface: #FFFFFF",
      "--mano-primary: #426B59",
      "--mano-ink: #243D35",
      "--mano-muted: #52675D",
      "--mano-bg: #0F1B1C",
      "--mano-primary: #A7E1DF",
      "\"Vazirmatn\"",
    ).forEach { expected ->
      assertTrue("src/index.css missing unified token: $expected", indexCss.contains(expected))
    }

    val appCss = File(root, "src/app.css").readText()
    listOf("--cream: #F8F7F2", "--teal: #426B59", "--ink: #243D35", "--teal: #A7E1DF").forEach { expected ->
      assertTrue("src/app.css missing unified token: $expected", appCss.contains(expected))
    }

    listOf("vit_d3", "iron", "zinc_multi", "probiotic", "omega3").forEach { key ->
      val webImg = File(root, "public/assets/images/img_supp_$key.jpg")
      val androidImg = File(root, "app/src/main/res/drawable/img_supp_$key.jpg")
      assertTrue("Missing web supplement image: ${webImg.path}", webImg.exists() && webImg.length() > 0L)
      assertTrue("Missing Android supplement drawable: ${androidImg.path}", androidImg.exists() && androidImg.length() > 0L)
    }
  }

  @Test
  fun publicWebPortalsKeepSecurityAndClinicalSafetyGuards() {
    val root = repoRoot()
    val pharmacistHtml = File(root, "public/pharmacist/index.html").readText()
    assertTrue(pharmacistHtml.contains("/assets/mano-tokens.css"))
    assertTrue(pharmacistHtml.contains("default-src 'none'"))
    assertTrue(pharmacistHtml.contains("connect-src 'none'"))
    assertTrue(pharmacistHtml.contains("font-src 'self'"))
    assertTrue(pharmacistHtml.contains("com.aistudio.manokids.rnkvpx"))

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
