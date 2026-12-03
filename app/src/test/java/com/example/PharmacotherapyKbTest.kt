package com.example

import com.example.domain.util.PharmacotherapyKb
import com.example.domain.util.RegimenAlertSeverity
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
  fun sharedPharmacotherapyKbLoadsAll20PriorityDrugsWithStrictReviewOnlyGating() {
    val data = PharmacotherapyKb.load(loadSharedJson())
    assertNotNull("Shared pediatric-pharmacotherapy-kb.json must pass strict Android validation", data)
    val kb = requireNotNull(data)
    assertEquals("REVIEW_ONLY", kb.mode)
    assertEquals("2026-12-03.pharmacotherapy.draft.2", kb.revision)
    assertFalse("Must never allow automatic family publication", kb.publishToFamilyAllowed)
    assertEquals(20, kb.entries.size)
    assertTrue(kb.entries.all { it.clinicalReviewStatus == "NEEDS_CLINICAL_REVIEW" })

    val dicyclomine = PharmacotherapyKb.findById(kb, "dicyclomine")
    assertNotNull(dicyclomine)
    assertTrue(dicyclomine!!.contraindications.contains("زیر ۶ ماه"))

    val amoxClav = PharmacotherapyKb.findById(kb, "amoxicillin-clavulanate")
    assertNotNull(amoxClav)
    assertTrue(amoxClav!!.weightBasedDosing.contains("آموکسی‌سیلین"))

    val salbutamol = PharmacotherapyKb.findById(kb, "salbutamol-inhaled")
    assertNotNull(salbutamol)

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

  @Test
  fun regimenGuardFlagsHighRiskDuplicatesInteractionsAndAlwaysEmitsDisclaimer() {
    val duplicateAmox = PharmacotherapyKb.evaluateRegimenAlerts(listOf("amoxicillin", "amoxicillin-clavulanate"))
    assertTrue(duplicateAmox.alerts.any { it.code == "DUPLICATE_AMOXICILLIN" && it.severity == RegimenAlertSeverity.HIGH })
    assertEquals(PharmacotherapyKb.REGIMEN_CHECK_DISCLAIMER_FA, duplicateAmox.disclaimerFa)

    val qtPair = PharmacotherapyKb.evaluateRegimenAlerts(listOf("ondansetron", "azithromycin"))
    assertTrue(qtPair.alerts.any { it.code == "QT_PROLONGATION_PAIR" && it.severity == RegimenAlertSeverity.HIGH })

    val steroidNsaid = PharmacotherapyKb.evaluateRegimenAlerts(listOf("prednisolone-oral", "ibuprofen"))
    assertTrue(steroidNsaid.alerts.any { it.code == "STEROID_NSAID_GI_RISK" && it.severity == RegimenAlertSeverity.MODERATE })

    val sedativeStack = PharmacotherapyKb.evaluateRegimenAlerts(listOf("diphenhydramine", "cetirizine"))
    assertTrue(sedativeStack.alerts.any { it.code == "ANTICHOLINERGIC_SEDATIVE_STACK" && it.severity == RegimenAlertSeverity.HIGH })

    val infantHazard = PharmacotherapyKb.evaluateRegimenAlerts(listOf("dicyclomine"))
    assertTrue(infantHazard.alerts.any { it.code == "DICYCLOMINE_INFANT_HAZARD" && it.severity == RegimenAlertSeverity.HIGH })

    val noAlertPair = PharmacotherapyKb.evaluateRegimenAlerts(listOf("acetaminophen", "peg-3350"))
    assertTrue(noAlertPair.alerts.isEmpty())
    assertEquals(PharmacotherapyKb.REGIMEN_CHECK_DISCLAIMER_FA, noAlertPair.disclaimerFa)
  }
}
