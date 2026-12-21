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

    assertTrue("Expected at least 60 entries, got ${parsed.size}", parsed.size >= 60)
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
    assertTrue(parsed.values.all { row -> row.sources.all { it.startsWith("https://") } })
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
