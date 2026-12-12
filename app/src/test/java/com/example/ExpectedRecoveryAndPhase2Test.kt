package com.example

import com.example.data.ManoSourcesAndClinicalSeed
import com.example.domain.util.AssetProvenanceKind
import com.example.domain.util.ExpectedRecovery
import com.example.domain.util.HygieneTopicFilter
import com.example.domain.util.PharmacotherapyKb
import com.example.domain.util.ProductDisambiguation
import com.example.domain.util.RecoveryScenarioId
import com.example.domain.util.SupplementTimingCatalog
import com.example.domain.util.SupplementTopicFilter
import com.example.ui.components.FormulaCategoryFilter
import com.example.ui.components.PediatricSuspensionAndFormulaCatalog
import java.io.File
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class ExpectedRecoveryAndPhase2Test {
  private fun loadSharedPharmacotherapyJson(): String {
    val candidates = listOf(
      File("src/data/clinical-rules/pediatric-pharmacotherapy-kb.json"),
      File("../src/data/clinical-rules/pediatric-pharmacotherapy-kb.json"),
    )
    return candidates.first { it.exists() }.readText(Charsets.UTF_8)
  }

  @Test
  fun expectedRecoveryCoversFivePathwaysAndMatchesHintsDeterministically() {
    assertEquals(5, ExpectedRecovery.GUIDES.size)
    ExpectedRecovery.GUIDES.forEach { guide ->
      assertTrue(guide.shortTitleFa.isNotBlank())
      assertTrue(guide.titleFa.isNotBlank())
      assertTrue(guide.typicalTimelineFa.isNotBlank())
      assertTrue(guide.expectedCourseFa.size >= 2)
      assertTrue(guide.courseCompletionRuleFa.isNotBlank())
      assertTrue(guide.mildExpectedFa.isNotBlank())
      assertTrue(guide.redFlagEscalationFa.isNotBlank())
      assertTrue(guide.doNotDoFa.isNotBlank())
    }

    assertEquals(
      listOf(RecoveryScenarioId.ANTIBIOTIC_COURSE, RecoveryScenarioId.ANTIPYRETIC_EXPECTATION),
      ExpectedRecovery.suggestScenarioIds("آموکسی‌سیلین و تب"),
    )
    assertEquals(
      listOf(RecoveryScenarioId.POST_VIRAL_COUGH),
      ExpectedRecovery.suggestScenarioIds("سرفه و اسپری بینی"),
    )
    assertEquals(
      listOf(RecoveryScenarioId.ACUTE_GASTROENTERITIS_ORS),
      ExpectedRecovery.suggestScenarioIds("اسهال و ORS"),
    )
    assertEquals(
      listOf(RecoveryScenarioId.IRON_SUPPLEMENT_EXPECTATION),
      ExpectedRecovery.suggestScenarioIds("قطره آهن"),
    )
    assertEquals(
      emptyList<RecoveryScenarioId>(),
      ExpectedRecovery.suggestScenarioIds(null),
    )
    assertTrue(ExpectedRecovery.suggestScenarioIds("آنتی‌هیستامین و آسم").isEmpty())
    assertTrue(ExpectedRecovery.suggestScenarioIds("ویتامین D").isEmpty())
  }

  @Test
  fun recoveryTopicsRejectUnrelatedSubstringsAndNormalizePersian() {
    listOf("تبدیل واحد","آهنگ کودک","horses","ironic","آنتی‌هیستامین","تبریک").forEach { assertTrue(ExpectedRecovery.suggestScenarioIds(it).isEmpty()) }
    assertEquals(listOf(RecoveryScenarioId.ANTIBIOTIC_COURSE),ExpectedRecovery.suggestScenarioIds("آنتي‌بيوتيك"))
    assertEquals(listOf(RecoveryScenarioId.ANTIPYRETIC_EXPECTATION),ExpectedRecovery.suggestScenarioIds("ibuprofen"))
    val iron=ExpectedRecovery.GUIDES.first { it.id==RecoveryScenarioId.IRON_SUPPLEMENT_EXPECTATION }.expectedCourseFa.joinToString(" ")
    assertTrue(iron.contains("داخل گونه"))
    assertFalse(iron.contains("عقب دهان") || iron.contains("عقب زبان"))
  }

  @Test
  fun assetProvenanceAndMedscapeUrlsRemainConsistentWithClinicalSafety() {
    listOf(
      "var_iron_sideral",
      "var_iron_liposofer_forte",
      "var_iron_irofix_syrup",
      "var_iron_vitaglobin_tonic",
      "var_multi_vivakids_drops",
      "var_multi_fefol_kids_immunity",
    ).forEach { id ->
      val verified = ProductDisambiguation.resolveAssetProvenance(id)
      assertEquals("Expected VERIFIED_PACKAGING for $id", AssetProvenanceKind.VERIFIED_PACKAGING, verified.kind)
    }

    listOf(
      "var_vit_ad_camvit",
      "var_vit_ad_vivakids",
      "var_vit_d3_dearbear",
      "var_iron_felip_fort",
      "var_multi_mim_zinc",
      "var_zinc_sulfate_syrup",
      "var_prob_yomogi_caps",
      "var_omega3_syrup",
      "hyg_irox_sweet_sleep",
      "hyg_matilda_gentle_shampoo",
      "hyg_ardene_solaris_kids",
      "biomil-plus-1",
      "supramil-2",
      "cerelac-rice",
      "cerelac-wheat-honey",
      "zingavish-syrup",
      "restanex-mometasone-spray",
    ).forEach { id ->
      val unbundled = ProductDisambiguation.resolveAssetProvenance(id)
      assertEquals("Expected PENDING_VERIFICATION for unbundled $id", AssetProvenanceKind.PENDING_VERIFICATION, unbundled.kind)
    }

    val quarantinedFerrofort = ProductDisambiguation.resolveAssetProvenance("var_iron_ferrofort", hasEducationalDrawable = true)
    assertEquals(AssetProvenanceKind.PENDING_VERIFICATION, quarantinedFerrofort.kind)
    assertTrue(quarantinedFerrofort.detailFa.contains("واترمارک"))

    val canonicalFerrofort = ProductDisambiguation.resolveAssetProvenance("abidi-ferro-fort-children", hasEducationalDrawable = true)
    assertEquals(AssetProvenanceKind.PENDING_VERIFICATION, canonicalFerrofort.kind)
    val supplementFerrofort = ProductDisambiguation.resolveAssetProvenance("supp_iron_ferrofort", hasEducationalDrawable = true)
    assertEquals(AssetProvenanceKind.PENDING_VERIFICATION, supplementFerrofort.kind)

    val quarantinedPediabest = ProductDisambiguation.resolveAssetProvenance("supp_iron_pediabest", hasEducationalDrawable = true)
    assertEquals(AssetProvenanceKind.PENDING_VERIFICATION, quarantinedPediabest.kind)

    val pendingBebelac3 = ProductDisambiguation.resolveAssetProvenance("bebelac-3", hasEducationalDrawable = false)
    assertEquals(AssetProvenanceKind.PENDING_VERIFICATION, pendingBebelac3.kind)

    val educational =
      ProductDisambiguation.resolveAssetProvenance(
        productIdOrSlug = "acetaminophen-pediatric",
        hasEducationalDrawable = true,
      )
    assertEquals(AssetProvenanceKind.EDUCATIONAL_ILLUSTRATION, educational.kind)
    assertFalse(educational.labelFa.contains("بسته‌بندی اصلی تأییدشده"))

    val pending = ProductDisambiguation.resolveAssetProvenance("var_vit_ad_drops")
    assertEquals(AssetProvenanceKind.PENDING_VERIFICATION, pending.kind)

    val kb = requireNotNull(PharmacotherapyKb.load(loadSharedPharmacotherapyJson()))
    assertEquals("REVIEW_ONLY", kb.mode)
    assertFalse(kb.publishToFamilyAllowed)
    assertEquals(30, kb.entries.size)
    kb.entries.forEach { entry ->
      val url = PharmacotherapyKb.getMedscapeReferenceUrl(entry.id)
      assertNotNull("Missing Medscape URL for ${entry.id}", url)
      assertTrue(url!!.startsWith("https://reference.medscape.com/drug/"))
    }
    assertNull(PharmacotherapyKb.getMedscapeReferenceUrl("unknown-id"))
  }

  @Test
  fun parentMedicationGuardsDeviceGuidesAndSafeSleepArticleAreSeeded() {
    assertEquals(10, ManoSourcesAndClinicalSeed.medications.size)
    val expectedRxSlugs = setOf(
      "cetirizine-pediatric",
      "amoxicillin-suspension",
      "otc-cough-cold-caution",
    )
    ManoSourcesAndClinicalSeed.medications.forEach { med ->
      assertTrue("Missing parentPracticalTipFa for ${med.slug}", med.parentPracticalTipFa.trim().length > 10)
      assertEquals(expectedRxSlugs.contains(med.slug), med.isPrescriptionOnly)
    }

    val deviceIds = ManoSourcesAndClinicalSeed.deviceGuides.map { it.id }.toSet()
    assertTrue("device_nasal_oral_inhaler_spacer" in deviceIds)
    assertTrue("device_dropper_iron_dental_care" in deviceIds)

    val safeSleep = ManoSourcesAndClinicalSeed.articles.firstOrNull { it.slug == "safe-sleep-and-routine" }
    assertNotNull("Missing safe-sleep-and-routine article", safeSleep)
    val joinedBody = (listOf(safeSleep!!.shortAnswerFa) + safeSleep.selfCarePointsFa + safeSleep.caregiverMistakesFa).joinToString("\n")
    assertTrue(joinedBody.contains("ABC"))
    assertTrue(joinedBody.contains("آنتی‌هیستامین") || joinedBody.contains("سرماخوردگی"))
  }

  @Test
  fun supplementTopicFiltersTimingMatrixAndFormulaFiltersAreConsistent() {
    assertEquals(6, SupplementTopicFilter.entries.size)
    assertEquals(9, HygieneTopicFilter.entries.size)
    assertEquals(6, SupplementTopicFilter.entries.map { it.iconKey }.toSet().size)
    assertEquals(9, HygieneTopicFilter.entries.map { it.iconKey }.toSet().size)
    assertEquals(
      setOf(
        "hyg_sun_eczema_scalp",
        "hyg_anti_lice",
        "hyg_oral_teeth",
        "hyg_feeding_baby_gear",
        "hyg_bath_skin",
        "hyg_diaper",
        "hyg_nose_eye_ear",
        "hyg_hands_nails_bottles",
      ),
      HygieneTopicFilter.entries.filter { it != HygieneTopicFilter.ALL }.map { it.id }.toSet(),
    )
    assertEquals(4, SupplementTimingCatalog.DAILY_TIMING_SLOTS.size)
    assertEquals(4, SupplementTimingCatalog.DAILY_TIMING_SLOTS.map { it.iconKey }.toSet().size)

    val coveredTopics = SupplementTimingCatalog.DAILY_TIMING_SLOTS.flatMap { it.relatedTopicIds }.toSet()
    SupplementTopicFilter.entries.filter { it != SupplementTopicFilter.ALL }.forEach { topic ->
      assertTrue("Missing timing slot for ${topic.id}", topic.id in coveredTopics)
    }

    val ironSlot = SupplementTimingCatalog.DAILY_TIMING_SLOTS.first { it.id == "between_meals_iron" }
    assertTrue(ironSlot.interactionRuleFa.contains("شیر") && ironSlot.interactionRuleFa.contains("زینک"))

    val probioticSlot = SupplementTimingCatalog.DAILY_TIMING_SLOTS.first { it.id == "warm_food_probiotic" }
    assertTrue(probioticSlot.interactionRuleFa.contains("آنتی‌بیوتیک"))

    assertEquals(5, PediatricSuspensionAndFormulaCatalog.filterFormulaGroups(FormulaCategoryFilter.ALL).size)
    val baseGroups = PediatricSuspensionAndFormulaCatalog.filterFormulaGroups(FormulaCategoryFilter.BASE_1_3)
    assertEquals(3, baseGroups.size)
    assertTrue(baseGroups.all { !it.requiresClinicianOrder })

    val specialtyGroups = PediatricSuspensionAndFormulaCatalog.filterFormulaGroups(FormulaCategoryFilter.SPECIALTY)
    assertEquals(2, specialtyGroups.size)
    assertTrue(specialtyGroups.all { it.requiresClinicianOrder })
  }
}
