package com.example

import com.example.data.ManoContentRepository
import com.example.domain.model.StaffAccessStatus
import com.example.domain.util.AssetProvenanceKind
import com.example.domain.util.MedicationClinicalBridge
import com.example.domain.util.MedicationSafetyTier
import com.example.domain.util.PharmacotherapyKb
import com.example.domain.util.ProductDisambiguation
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.File

class MedicationClinicalBridgeTest {
  private fun locateRepoFile(relativePath: String): File {
    val candidates = listOf(File(relativePath), File("..", relativePath))
    return candidates.firstOrNull { it.exists() }
      ?: error("Unable to locate $relativePath from ${File(".").absolutePath}")
  }

  @Test
  fun sharedCanonicalBridgeMatchesAllAndroidMedicationsAndLinksValidKbAndDossiers() {
    val bridgeRaw = locateRepoFile("src/data/clinical-rules/medication-clinical-bridge.json").readText()
    val kbRaw = locateRepoFile("src/data/clinical-rules/pediatric-pharmacotherapy-kb.json").readText()
    val dossierRaw = locateRepoFile("src/data/clinical-rules/international-clinical-dossiers.json").readText()

    val manifest = MedicationClinicalBridge.loadManifest(bridgeRaw)
    val kb = PharmacotherapyKb.load(kbRaw)
    val dossiers = MedicationClinicalBridge.parseInternationalDossiers(dossierRaw)

    assertNotNull("Shared canonical bridge manifest must parse and validate", manifest)
    assertNotNull("Shared Pharmacotherapy KB must parse and validate", kb)
    assertTrue("International dossiers must parse cleanly", dossiers.isNotEmpty())

    val allMeds = ManoContentRepository().medications
    assertEquals(allMeds.size, manifest!!.entries.size)

    val seenCanonical = mutableSetOf<String>()
    for (med in allMeds) {
      val entry = MedicationClinicalBridge.findBySlug(manifest, med.slug)
      assertNotNull("Missing canonical bridge entry for ${med.slug}", entry)
      assertTrue("Duplicate canonicalId ${entry!!.canonicalId}", seenCanonical.add(entry.canonicalId))

      for (kbId in entry.linkedPharmacotherapyIds) {
        assertNotNull("Broken KB link $kbId on ${med.slug}", PharmacotherapyKb.findById(kb, kbId))
      }
      for (dossierId in entry.linkedDossierIds) {
        val dossier = dossiers[dossierId]
        assertNotNull("Broken Iranian dossier link $dossierId on ${med.slug}", dossier)
        assertFalse(dossier!!.iranLabelVerified)
        assertFalse(dossier.clinicalApproved)
        assertFalse(dossier.doseCalculationEligible)
      }

      val provenance = ProductDisambiguation.resolveAssetProvenance(med.slug, hasEducationalDrawable = true)
      assertEquals(AssetProvenanceKind.EDUCATIONAL_ILLUSTRATION, provenance.kind)
      assertEquals(entry.assetProductId, provenance.assetId)
    }
  }

  @Test
  fun calmThreeTierSafetyHierarchyDistinguishesSupportiveCautionAndCriticalMeds() {
    val bridgeRaw = locateRepoFile("src/data/clinical-rules/medication-clinical-bridge.json").readText()
    val manifest = MedicationClinicalBridge.loadManifest(bridgeRaw)!!

    val saline = MedicationClinicalBridge.findBySlug(manifest, "saline-nasal-drops-spray")!!
    val simethicone = MedicationClinicalBridge.findBySlug(manifest, "simethicone-dimethicone-drops")!!
    val acetaminophen = MedicationClinicalBridge.findBySlug(manifest, "acetaminophen-pediatric")!!
    val coughCold = MedicationClinicalBridge.findBySlug(manifest, "otc-cough-cold-caution")!!
    val antibiotics = MedicationClinicalBridge.findBySlug(manifest, "antibiotic-suspensions-pediatric")!!

    assertEquals(MedicationSafetyTier.INFO, saline.resolvedSafetyTier())
    assertEquals("info", saline.dosageFormAlertSeverity)
    assertEquals(MedicationSafetyTier.INFO, simethicone.resolvedSafetyTier())

    assertEquals(MedicationSafetyTier.CAUTION, acetaminophen.resolvedSafetyTier())
    assertEquals("caution", acetaminophen.dosageFormAlertSeverity)
    assertEquals("danger", acetaminophen.avoidanceAlertSeverity)

    assertEquals(MedicationSafetyTier.CRITICAL, coughCold.resolvedSafetyTier())
    assertEquals("danger", coughCold.dosageFormAlertSeverity)
    assertEquals(MedicationSafetyTier.CRITICAL, antibiotics.resolvedSafetyTier())
    assertEquals("danger", antibiotics.avoidanceAlertSeverity)
  }

  @Test
  fun pharmacistReferenceGateStrictlyFailsClosedWithoutServerVerifiedPharmacist() {
    val bridgeRaw = locateRepoFile("src/data/clinical-rules/medication-clinical-bridge.json").readText()
    val kbRaw = locateRepoFile("src/data/clinical-rules/pediatric-pharmacotherapy-kb.json").readText()
    val dossierRaw = locateRepoFile("src/data/clinical-rules/international-clinical-dossiers.json").readText()

    val manifest = MedicationClinicalBridge.loadManifest(bridgeRaw)
    val kb = PharmacotherapyKb.load(kbRaw)
    val dossiers = MedicationClinicalBridge.parseInternationalDossiers(dossierRaw)

    val guestStatus = StaffAccessStatus(isVerifiedPharmacist = false, role = null)
    val invalidRoleStatus = StaffAccessStatus(isVerifiedPharmacist = true, role = "guest")
    val verifiedStatus = StaffAccessStatus(isVerifiedPharmacist = true, role = "pharmacist", pharmacyId = "pharm-01")

    // Unauthenticated user must fail closed even if staffAccess flag were stale
    assertFalse(MedicationClinicalBridge.canAccessPharmacistReference(false, verifiedStatus))
    assertNull(
      MedicationClinicalBridge.resolvePharmacistReference(
        "acetaminophen-pediatric",
        hasAuthenticatedUser = false,
        staffAccess = verifiedStatus,
        manifest = manifest,
        kbData = kb,
        dossiersById = dossiers,
      ),
    )

    // Family user fails closed
    assertFalse(MedicationClinicalBridge.canAccessPharmacistReference(true, guestStatus))
    assertNull(
      MedicationClinicalBridge.resolvePharmacistReference(
        "acetaminophen-pediatric",
        hasAuthenticatedUser = true,
        staffAccess = guestStatus,
        manifest = manifest,
        kbData = kb,
        dossiersById = dossiers,
      ),
    )

    // Non-pharmacist/admin role fails closed
    assertFalse(MedicationClinicalBridge.canAccessPharmacistReference(true, invalidRoleStatus))

    // Verified pharmacist resolves KB + REVIEW_ONLY Iranian dossiers
    assertTrue(MedicationClinicalBridge.canAccessPharmacistReference(true, verifiedStatus))
    val bundle =
      MedicationClinicalBridge.resolvePharmacistReference(
        "acetaminophen-pediatric",
        hasAuthenticatedUser = true,
        staffAccess = verifiedStatus,
        manifest = manifest,
        kbData = kb,
        dossiersById = dossiers,
      )
    assertNotNull(bundle)
    assertEquals("med_acetaminophen_pediatric", bundle!!.canonicalId)
    assertEquals(1, bundle.pharmacotherapyEntries.size)
    assertEquals("acetaminophen", bundle.pharmacotherapyEntries.first().id)
    assertEquals(2, bundle.iranianDossiers.size)
  }

  @Test
  fun evidenceUrlValidatorBlocksInsecureSchemes() {
    assertTrue(MedicationClinicalBridge.isSafeHttpsUrl("https://reference.medscape.com/drug/tylenol-acetaminophen-343346"))
    assertFalse(MedicationClinicalBridge.isSafeHttpsUrl("http://example.com"))
    assertFalse(MedicationClinicalBridge.isSafeHttpsUrl("javascript:alert(1)"))
    assertFalse(MedicationClinicalBridge.isSafeHttpsUrl("https://user:pass@example.com"))
  }
}
