package com.example

import com.example.domain.util.PharmacotherapyKb
import java.io.File
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class PharmacotherapyKbTest {
  private fun loadSharedJson(): String {
    val candidates = listOf(
      File("src/data/clinical-rules/pediatric-pharmacotherapy-kb.json"),
      File("../src/data/clinical-rules/pediatric-pharmacotherapy-kb.json"),
    )
    return candidates.first { it.exists() }.readText(Charsets.UTF_8)
  }

  @Test
  fun sharedPharmacotherapyKbLoadsAll12PriorityDrugsWithStrictReviewOnlyGating() {
    val data = PharmacotherapyKb.load(loadSharedJson())
    assertNotNull("Shared pediatric-pharmacotherapy-kb.json must pass strict Android validation", data)
    val kb = requireNotNull(data)
    assertEquals("REVIEW_ONLY", kb.mode)
    assertFalse("Must never allow automatic family publication", kb.publishToFamilyAllowed)
    assertEquals(12, kb.entries.size)
    assertTrue(kb.entries.all { it.clinicalReviewStatus == "NEEDS_CLINICAL_REVIEW" })

    val dicyclomine = PharmacotherapyKb.findById(kb, "dicyclomine")
    assertNotNull(dicyclomine)
    assertTrue(dicyclomine!!.contraindications.contains("زیر ۶ ماه"))

    val hyoscineMatches = PharmacotherapyKb.search(kb, "هیوسین")
    assertEquals(1, hyoscineMatches.size)
    assertEquals("hyoscine-butylbromide", hyoscineMatches.first().id)

    val arabicNormalized = PharmacotherapyKb.search(kb, "سيتيريزين")
    assertEquals(1, arabicNormalized.size)
    assertEquals("cetirizine", arabicNormalized.first().id)
  }

  @Test
  fun failsClosedWhenPublishAllowedOrPaywalledSourceClaimed() {
    val validJson = loadSharedJson()
    val tamperedPublish = validJson.replace("\"publishToFamilyAllowed\": false", "\"publishToFamilyAllowed\": true")
    assertNull(PharmacotherapyKb.load(tamperedPublish))

    val tamperedSource = validJson.replace("FDA DailyMed (NIH)", "UpToDate Pediatric Lexicomp")
    assertNull(PharmacotherapyKb.load(tamperedSource))
  }
}
