package com.example

import com.example.ui.screens.parseCompositionEvidence
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import java.io.File

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34])
class IranianCompositionEvidenceTest {
  @Test
  fun bundledCompositionEvidenceParsesSafelyWithoutApprovals() {
    val file = sequenceOf(
      File("src/data/clinical-rules/iranian-composition-evidence.json"),
      File("../src/data/clinical-rules/iranian-composition-evidence.json"),
    ).first { it.isFile }
    val parsed = parseCompositionEvidence(file.readText(Charsets.UTF_8))

    assertTrue("Expected at least 174 entries, got ${parsed.size}", parsed.size >= 174)
    val nystat = requireNotNull(parsed["family:nystat-jaber"])
    assertEquals("12 mL", nystat.pack)
    assertEquals("100000 IU/mL", nystat.reportedStrength)

    val kimazi = requireNotNull(parsed["family:nystatin-kimazi"])
    assertNull("Unconfirmed volume must remain null", kimazi.pack)

    val pediabestIron = requireNotNull(parsed["family:pediabest-iron"])
    assertEquals("30 mL", pediabestIron.pack)
    assertEquals("7 mg / 1 mL", pediabestIron.reportedStrength)

    val fefol = requireNotNull(parsed["family:fefol-kids-immunity-120"])
    assertEquals(13, fefol.ingredients.size)

    val argibest = requireNotNull(parsed["family:argibest-nutribest"])
    assertEquals("250 mg / 5 mL", argibest.reportedStrength)
    assertEquals("150 mL", argibest.pack)

    val felip = requireNotNull(parsed["family:hihealth-felip-30"])
    assertEquals("7 mg / 1 mL", felip.reportedStrength)

    val felipFort = requireNotNull(parsed["family:hihealth-felip-fort-30"])
    assertEquals("15 mg / 1 mL", felipFort.reportedStrength)

    val supplex = requireNotNull(parsed["family:supplex-multivitamin-mineral-300"])
    assertEquals("300 mL", supplex.pack)

    val pediabestCough = requireNotNull(parsed["family:pediabest-cough"])
    assertEquals("35 mg عصاره برگ پیچک / 5 mL", pediabestCough.reportedStrength)
    assertEquals("150 mL", pediabestCough.pack)

    val tussiyan = requireNotNull(parsed["family:tussiyan-kids-goldaru"])
    assertEquals("0.7–0.9 mg تیمول / 5 mL", tussiyan.reportedStrength)

    val peliomPlus = requireNotNull(parsed["family:peliom-plus-behshad-120"])
    assertEquals("120 mL", peliomPlus.pack)
    assertNull(peliomPlus.reportedStrength)
    assertTrue(peliomPlus.ingredients.any { "0.244 g / 100 mL" in it })
    assertTrue(peliomPlus.ingredients.any { "0.7 g / 100 mL" in it })
    assertTrue(peliomPlus.ingredients.none { "1.8 g" in it || "/ 5 mL" in it })

    val osteocare = requireNotNull(parsed["base:vitabiotics-osteocare"])
    assertTrue(osteocare.ingredients.contains("کلسیم — 500 mg / 10 mL"))
    assertTrue(osteocare.ingredients.none { "300 mg" in it })

    val kid3Fort = requireNotNull(parsed["family:bsk-kid3-fort-15"])
    assertNull(kid3Fort.reportedStrength)
    assertTrue(kid3Fort.note.contains("۱۲٬۰۰۰"))
    assertTrue(kid3Fort.ingredients.none { "IU" in it || "/mL" in it })

    val fefolDrops = requireNotNull(parsed["base:intrapharm-fefol-kids"])
    assertTrue(fefolDrops.reportedStrength?.startsWith("7 mg / 1 mL") == true)
    assertTrue(fefolDrops.note.contains("۱۴ میلی‌گرم"))
    assertTrue(fefolDrops.ingredients.none { "14 mg" in it })

    val irofixForte = requireNotNull(parsed["family:dayonix-irofix-forte-drops-30"])
    assertNull(irofixForte.reportedStrength)
    assertTrue(irofixForte.ingredients.single().contains("15 mg / 1 mL"))

    val feroglobinPlus = requireNotNull(parsed["family:vitabiotics-feroglobin-plus-liquid-200"])
    assertNull(feroglobinPlus.reportedStrength)
    assertTrue(feroglobinPlus.ingredients.contains("آهن — 24 mg / 10 mL"))
    assertTrue(feroglobinPlus.note.contains("خارج از یخچال"))
    assertTrue(feroglobinPlus.note.contains("۳ ماه"))

    val asmavit = requireNotNull(parsed["family:asmavit-vitabiotics"])
    assertNull(asmavit.reportedStrength)
    assertTrue(asmavit.ingredients.contains("آهن — 5 mg / 10 mL"))
    assertTrue(asmavit.ingredients.none { "زینک" in it || "/ 5 mL" in it })
    assertTrue(asmavit.note.contains("البرز دارو"))

    val thymex = requireNotNull(parsed["family:thymex-irandarouk"])
    assertEquals("1.1 mg تیمول / 5 mL", thymex.reportedStrength)

    val osteoQuinone = requireNotNull(parsed["base:osteo-quinone-syrup"])
    assertEquals("300 mL", osteoQuinone.pack)
    assertTrue(osteoQuinone.note?.contains("وارفارین") == true)
    assertNull(osteoQuinone.reportedStrength)
    assertEquals(
      listOf("کلسیم — 125 mg / 5 mL", "ویتامین D3 — 200 IU / 5 mL", "ویتامین K2 — 22.5 mcg / 5 mL"),
      osteoQuinone.ingredients,
    )

    val sanostol = requireNotNull(parsed["base:sanostol-omega3"])
    assertEquals("155 mL", sanostol.pack)
    assertNull(sanostol.reportedStrength)
    assertEquals(
      listOf("روغن ماهی — 2000 mg / 10 mL", "مجموع امگا ۳ — 600 mg / 10 mL"),
      sanostol.ingredients,
    )

    val irofixSyrup = requireNotNull(parsed["family:dayonix-irofix-syrup-150"])
    assertTrue(irofixSyrup.ingredients.any { it.contains("20 mg / 5 mL") })

    val pediabestSleep = requireNotNull(parsed["base:pediabest-sleep"])
    assertTrue(pediabestSleep.ingredients.any { it.contains("1 mg / 10 mL") })
    assertTrue(pediabestSleep.ingredients.any { it.contains("250 mg / 10 mL") })

    val gripe = requireNotNull(parsed["family:gripe-mixture-nurse-harveyse"])
    assertEquals("145 mL", gripe.pack)
    assertTrue(gripe.note?.contains("زیر ۱ ماه") == true)

    val bskColief = requireNotNull(parsed["family:bsk-colief-30"])
    assertEquals("30 mL", bskColief.pack)
    assertEquals("سایمتیکون 40 mg / 1 mL", bskColief.reportedStrength)

    val bbCold = requireNotNull(parsed["family:bb-cold-goldaru"])
    assertTrue("bb-cold-goldaru must flag 28 vs 30 g conflict", bbCold.pack?.contains("تعارض") == true)

    val honeyKeys = listOf(
      "family:pelargin-kids",
      "family:pediabest-cough",
      "family:zingavish-artiman",
      "family:aras-co-night-60",
      "family:artiman-thyme-120",
      "family:thymex-plus-irandarouk-140",
      "family:vitabiotics-feroglobin-b12-liquid-200",
    )
    assertTrue(
      "All honey-containing products must warn against use under 1 year",
      honeyKeys.all { parsed[it]?.note?.contains("زیر ۱ سال") == true },
    )

    assertTrue(parsed.values.all { row -> row.sources.isNotEmpty() && row.sources.all { it.startsWith("https://") } })
  }

  @Test
  fun rejectsClinicalApprovalOrVerifiedLabelPromotionsAndNonHttpsSources() {
    val approvedRoot = """{"schemaVersion":1,"clinicalApprovalGranted":true,"entries":[{"productKey":"base:x","ingredients":["A"],"sources":["https://example.com"],"labelVerified":false}]}"""
    assertTrue(parseCompositionEvidence(approvedRoot).isEmpty())

    val mixedEntries = """{"schemaVersion":1,"clinicalApprovalGranted":false,"entries":[
      {"productKey":"base:verified","ingredients":["A"],"sources":["https://example.com"],"labelVerified":true},
      {"productKey":"base:ok","ingredients":["B"],"sources":["http://insecure.example","https://safe.example"],"labelVerified":false}
    ]}"""
    val parsed = parseCompositionEvidence(mixedEntries)
    assertEquals(setOf("base:ok"), parsed.keys)
    assertEquals(listOf("https://safe.example"), parsed.getValue("base:ok").sources)
  }
}
