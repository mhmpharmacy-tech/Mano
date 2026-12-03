package com.example

import com.example.domain.util.ClinicalSignOffDecision
import com.example.domain.util.ClinicalSignOffRecord
import com.example.domain.util.PharmacotherapyKb
import com.example.domain.util.RegimenAlertSeverity
import java.io.File
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotEquals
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
  fun sharedPharmacotherapyKbLoadsAll30PriorityDrugsWithStrictReviewOnlyGating() {
    val data = PharmacotherapyKb.load(loadSharedJson())
    assertNotNull("Shared pediatric-pharmacotherapy-kb.json must pass strict Android validation", data)
    val kb = requireNotNull(data)
    assertEquals("REVIEW_ONLY", kb.mode)
    assertEquals("2026-12-03.pharmacotherapy.draft.3", kb.revision)
    assertFalse("Must never allow automatic family publication", kb.publishToFamilyAllowed)
    assertEquals(30, kb.entries.size)
    assertTrue(kb.entries.all { it.clinicalReviewStatus == "NEEDS_CLINICAL_REVIEW" })

    val dicyclomine = PharmacotherapyKb.findById(kb, "dicyclomine")
    assertNotNull(dicyclomine)
    assertTrue(dicyclomine!!.contraindications.contains("زیر ۶ ماه"))

    val amoxClav = PharmacotherapyKb.findById(kb, "amoxicillin-clavulanate")
    assertNotNull(amoxClav)
    assertTrue(amoxClav!!.weightBasedDosing.contains("آموکسی‌سیلین"))

    val montelukast = PharmacotherapyKb.findById(kb, "montelukast")
    assertNotNull(montelukast)
    assertTrue(montelukast!!.precautions.contains("Boxed Warning") || montelukast.precautions.contains("روان‌پزشکی"))

    val ors = PharmacotherapyKb.findById(kb, "ors-low-osmolarity")
    assertNotNull(ors)
    assertTrue(ors!!.administration.contains("ساشه") && ors.administration.contains("آب"))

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
  fun regimenGuardFlagsWave1To3HighRiskDuplicatesInteractionsAndAlwaysEmitsDisclaimer() {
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

    // Wave 3 regimen guard checks
    val dualIcs = PharmacotherapyKb.evaluateRegimenAlerts(listOf("budesonide-inhaled", "fluticasone-propionate-inhaled"))
    assertTrue(dualIcs.alerts.any { it.code == "DUAL_INHALED_CORTICOSTEROID" && it.severity == RegimenAlertSeverity.HIGH })

    val duplicateAntihistamine = PharmacotherapyKb.evaluateRegimenAlerts(listOf("cetirizine", "loratadine"))
    assertTrue(
      duplicateAntihistamine.alerts.any {
        it.code == "DUPLICATE_NONSEDATING_ANTIHISTAMINE" && it.severity == RegimenAlertSeverity.HIGH
      },
    )

    val dualBetaLactam = PharmacotherapyKb.evaluateRegimenAlerts(listOf("amoxicillin", "cephalexin"))
    assertTrue(dualBetaLactam.alerts.any { it.code == "DUAL_BETA_LACTAM" && it.severity == RegimenAlertSeverity.MODERATE })

    val montelukastAlert = PharmacotherapyKb.evaluateRegimenAlerts(listOf("montelukast"))
    assertTrue(
      montelukastAlert.alerts.any {
        it.code == "MONTELUKAST_NEUROPSYCHIATRIC_COUNSELING" && it.severity == RegimenAlertSeverity.MODERATE
      },
    )

    val noAlertPair = PharmacotherapyKb.evaluateRegimenAlerts(listOf("acetaminophen", "ors-low-osmolarity"))
    assertTrue(noAlertPair.alerts.isEmpty())
    assertEquals(PharmacotherapyKb.REGIMEN_CHECK_DISCLAIMER_FA, noAlertPair.disclaimerFa)
  }

  @Test
  fun clinicalSignOffLedgerLocksVersionWithSha256AndDetectsStaleContent() {
    val kb = requireNotNull(PharmacotherapyKb.load(loadSharedJson()))
    val entry = requireNotNull(PharmacotherapyKb.findById(kb, "cephalexin"))
    val fingerprint = PharmacotherapyKb.computeEntryFingerprint(entry)
    assertEquals(64, fingerprint.length)
    assertTrue(fingerprint.all { it in '0'..'9' || it in 'a'..'f' })

    val record =
      ClinicalSignOffRecord(
        id = "signoff_1",
        drugId = entry.id,
        kbRevision = kb.revision,
        contentFingerprint = fingerprint,
        reviewerNameFa = "دکتر سارا احمدی",
        reviewerRoleFa = "داروساز بالینی اطفال",
        reviewerLicenseId = "12345",
        decision = ClinicalSignOffDecision.APPROVED_BY_CLINICIAN,
        reviewNoteFa = "دوزینگ و منبع FDA DailyMed بررسی شد",
        signedAtIso = "2026-12-03T12:00:00Z",
        signedAtLabelFa = "امروز ۱۲:۰۰",
      )
    assertTrue(PharmacotherapyKb.isSignOffCurrent(record, entry, kb.revision))

    val mutatedEntry = entry.copy(maximumDailyDose = "4000 mg/day (changed)")
    val mutatedFingerprint = PharmacotherapyKb.computeEntryFingerprint(mutatedEntry)
    assertNotEquals(fingerprint, mutatedFingerprint)
    assertFalse(
      "Sign-off must immediately become stale when clinical content changes",
      PharmacotherapyKb.isSignOffCurrent(record, mutatedEntry, kb.revision),
    )

    val auditText = PharmacotherapyKb.buildSignOffAuditText(entry, record, kb.revision)
    assertTrue(auditText.contains("دکتر سارا احمدی"))
    assertTrue(auditText.contains(fingerprint))
    assertTrue(auditText.contains("خودکار"))
  }

  @Test
  fun fingerprintCoversEveryClinicalFieldAndUsesSharedUtf8Vector() {
    val kb = requireNotNull(PharmacotherapyKb.load(loadSharedJson()))
    for (entry in kb.entries) {
      val fingerprint = PharmacotherapyKb.computeEntryFingerprint(entry)
      val mutations = listOf(
        entry.copy(id = "synthetic mutation | آزمون"),
        entry.copy(genericName = "synthetic mutation | آزمون"),
        entry.copy(genericNameFa = "synthetic mutation | آزمون"),
        entry.copy(brandNameContextFa = "synthetic mutation | آزمون"),
        entry.copy(pharmacologicClass = "synthetic mutation | آزمون"),
        entry.copy(mechanismOfAction = "synthetic mutation | آزمون"),
        entry.copy(indication = "synthetic mutation | آزمون"),
        entry.copy(pediatricDosing = "synthetic mutation | آزمون"),
        entry.copy(weightBasedDosing = "synthetic mutation | آزمون"),
        entry.copy(maximumSingleDose = "synthetic mutation | آزمون"),
        entry.copy(maximumDailyDose = "synthetic mutation | آزمون"),
        entry.copy(frequency = "synthetic mutation | آزمون"),
        entry.copy(duration = "synthetic mutation | آزمون"),
        entry.copy(minimumAge = "synthetic mutation | آزمون"),
        entry.copy(contraindications = "synthetic mutation | آزمون"),
        entry.copy(precautions = "synthetic mutation | آزمون"),
        entry.copy(renalAdjustment = "synthetic mutation | آزمون"),
        entry.copy(hepaticAdjustment = "synthetic mutation | آزمون"),
        entry.copy(drugInteractions = "synthetic mutation | آزمون"),
        entry.copy(adverseEffects = "synthetic mutation | آزمون"),
        entry.copy(monitoring = "synthetic mutation | آزمون"),
        entry.copy(administration = "synthetic mutation | آزمون"),
        entry.copy(storage = "synthetic mutation | آزمون"),
        entry.copy(counseling = "synthetic mutation | آزمون"),
        entry.copy(offLabelStatus = "synthetic mutation | آزمون"),
        entry.copy(evidenceRevision = "synthetic mutation | آزمون"),
        entry.copy(clinicalReviewStatus = "synthetic mutation | آزمون"),
        entry.copy(evidenceSource = entry.evidenceSource.copy(publisher = "synthetic mutation | آزمون")),
        entry.copy(evidenceSource = entry.evidenceSource.copy(url = "synthetic mutation | آزمون")),
        entry.copy(evidenceSource = entry.evidenceSource.copy(section = "synthetic mutation | آزمون")),
        entry.copy(evidenceSource = entry.evidenceSource.copy(retrievedOn = "synthetic mutation | آزمون")),
      )
      assertEquals(31, mutations.size)
      for (changed in mutations) assertNotEquals(fingerprint, PharmacotherapyKb.computeEntryFingerprint(changed))
    }
    val entry = kb.entries.first()
    val vector = entry.copy(
      id = "آزمون|x",
      genericName = "آزمون|x",
      genericNameFa = "آزمون|x",
      brandNameContextFa = "آزمون|x",
      pharmacologicClass = "آزمون|x",
      mechanismOfAction = "آزمون|x",
      indication = "آزمون|x",
      pediatricDosing = "آزمون|x",
      weightBasedDosing = "آزمون|x",
      maximumSingleDose = "آزمون|x",
      maximumDailyDose = "آزمون|x",
      frequency = "آزمون|x",
      duration = "آزمون|x",
      minimumAge = "آزمون|x",
      contraindications = "آزمون|x",
      precautions = "آزمون|x",
      renalAdjustment = "آزمون|x",
      hepaticAdjustment = "آزمون|x",
      drugInteractions = "آزمون|x",
      adverseEffects = "آزمون|x",
      monitoring = "آزمون|x",
      administration = "آزمون|x",
      storage = "آزمون|x",
      counseling = "آزمون|x",
      offLabelStatus = "آزمون|x",
      evidenceRevision = "آزمون|x",
      clinicalReviewStatus = "آزمون|x",
      evidenceSource = entry.evidenceSource.copy(
        publisher = "آزمون|x",
        url = "آزمون|x",
        section = "آزمون|x",
        retrievedOn = "آزمون|x",
      ),
    )
    assertEquals("8697570b8e16e68790fcd9255f5afa50077c9c5220682731f35ce51ce21c7176", PharmacotherapyKb.computeEntryFingerprint(vector))
  }
}
