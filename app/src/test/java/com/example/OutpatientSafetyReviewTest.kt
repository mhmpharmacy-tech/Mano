package com.example

import android.app.Application
import android.content.res.Resources
import com.example.domain.util.MedicationClinicalBridge
import java.io.File
import kotlinx.serialization.json.*
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], application = Application::class)
class OutpatientSafetyReviewTest {
  private fun source(path: String): String =
    (listOf(File(path), File("..", path)).firstOrNull { it.isFile }
      ?: error("Missing $path")).readText()

  private fun read(name: String) =
    Json.parseToJsonElement(source("docs/review/outpatient-$name-804.json")).jsonObject

  private fun JsonObject.rows(key: String) = getValue(key).jsonArray.map { it.jsonObject }
  private fun JsonObject.text(key: String) = getValue(key).jsonPrimitive.content
  private fun JsonObject.strings(key: String) = getValue(key).jsonArray.map {
    require(it.jsonPrimitive.isString)
    it.jsonPrimitive.content
  }

  private val index = read("medication-gap")
  private val first = read("clindamycin-safety-cases")
  private val rest = read("remaining-safety-cases")
  private val book = read("review-rules")
  private val validation = read("safety-validation")
  private val rules = book.rows("rules")
  private val candidates = listOf(first) + rest.rows("entries")
  private val safetyIds = setOf("benzocaine", "codeine", "doxycycline", "lidocaine",
    "promethazine", "pseudoephedrine", "tramadol")
  private val drugs = index.rows("entries").map { it.text("id") }.toSet() + safetyIds
  private fun cases(group: JsonObject) =
    group.rows(if (group == first) "proposedCases" else "cases")

  private data class Result(val codes: Set<String>, val urgent: Boolean, val matched: List<JsonObject>)

  // Only raw observations enter this test interpreter. A non-urgent result remains held.
  private fun assess(drug: String, age: JsonElement?, facts: List<String>): Result {
    val months = (age as? JsonPrimitive)?.takeUnless { it.isString }?.intOrNull?.takeIf { it in 0..215 }
    val codes = mutableSetOf<String>()
    if (months == null) codes.add("AGE_UNKNOWN")
    if (drug !in drugs) codes.add("UNKNOWN_DRUG")
    val matched = rules.filter { rule ->
      val under = rule["underMonths"]?.jsonPrimitive?.int
      (rule.text("drug") == "*" || rule.text("drug") == drug) &&
        (under == null || (months != null && months < under)) &&
        ("all" !in rule || rule.strings("all").all { it in facts }) &&
        ("any" !in rule || rule.strings("any").any { it in facts })
    }
    matched.forEach { codes.add(it.text("code")) }
    return Result(codes, matched.any { it["urgent"] == JsonPrimitive(true) }, matched)
  }

  @Test
  fun candidatesRemainOutsideTheMedicationBridge() {
    val disabled = listOf("runtimeEnabled", "clinicalApproved", "doseCalculationEligible", "iranLabelVerified")
    for (doc in listOf(index, first, rest, book, validation)) {
      assertEquals("REVIEW_ONLY", doc.text("status"))
      disabled.forEach { key -> assertEquals(key, JsonPrimitive(false), doc.getValue(key)) }
    }
    assertEquals("pediatric outpatient", index.text("scope"))
    assertEquals(listOf("methylprednisolone systemic", "natamycin"), index.strings("deferred"))
    val ids = index.rows("entries").map { entry ->
      disabled.forEach { key -> assertEquals(key, JsonPrimitive(false), entry.getValue(key)) }
      entry.text("id")
    }
    assertEquals(11, ids.size)
    assertEquals(11, ids.toSet().size)
    assertEquals(ids.sorted(), candidates.map { it.text("drug") }.sorted())
    val references = book.getValue("safetyReferences").jsonObject
    assertEquals(safetyIds, references.keys)
    for (ref in references.values) {
      val urls = ref.jsonObject.strings("sources")
      assertTrue(urls.isNotEmpty() && urls.all { it.startsWith("https://") })
    }
    val caseIds = candidates.flatMap { group ->
      assertEquals(JsonPrimitive(false), group.getValue("iranLabelVerified"))
      assertTrue(group.text("source").startsWith("https://"))
      assertTrue(group.strings("sourceSections").isNotEmpty())
      assertEquals(if (group.text("drug") == "clindamycin") 4 else 3, cases(group).size)
      cases(group).map { it.text("id") }
    }
    assertEquals(34, caseIds.size)
    assertEquals(34, caseIds.toSet().size)
    val bridge = MedicationClinicalBridge.loadManifest(source("src/data/clinical-rules/medication-clinical-bridge.json"))
    assertNotNull(bridge)
    assertEquals(false, bridge?.policy?.publishUnapprovedDossiersToFamilyAllowed)
    for (id in drugs + setOf("beclometasone", "aluminium-hydroxide")) {
      assertNull(id, MedicationClinicalBridge.findBySlug(bridge, id))
    }
  }

  @Test
  fun all34ScenariosAnd53ControlsExerciseTheSharedReviewRules() {
    val observed = mutableSetOf<JsonObject>()
    for (rule in rules) {
      assertTrue(rule.text("drug") == "*" || rule.text("drug") in drugs)
      assertTrue(rule.text("code").isNotBlank())
      assertTrue(listOf("all", "any").any { it in rule && rule.strings(it).isNotEmpty() })
      rule["urgent"]?.let { assertEquals(JsonPrimitive(true), it) }
      rule["underMonths"]?.jsonPrimitive?.let { assertTrue(!it.isString && it.int in 1..216) }
    }
    val assets = RuntimeEnvironment.getApplication().assets
    val packaged = assets.open("outpatient-review.json").bufferedReader().use { Json.parseToJsonElement(it.readText()) }
    assertEquals(Json.parseToJsonElement(source("src/data/clinical-rules/outpatient-review.json")), packaged)
    fun verify(drug: String, row: JsonObject, label: String) {
      val result = assess(drug, row.getValue("ageMonths"), row.strings("facts"))
      assertEquals(label, row.getValue("urgentAssessmentReview"), JsonPrimitive(result.urgent))
      assertEquals(label, row.strings("expectedCodes").sorted(), result.codes.sorted())
      val age = (row["ageMonths"] as? JsonPrimitive)?.takeUnless { it.isString }?.intOrNull
      val facts = row.strings("facts")
      val actual = MedicationClinicalBridge.reviewOutpatientExposure(assets, drug, age, facts)
      assertEquals(label, row.strings("expectedCodes").sorted(), actual.codes)
      assertEquals(label, if (result.urgent) "URGENT" else "HOLD", actual.disposition)
      assertEquals(label, false, actual.clinicalApproved)
      assertEquals(label, false, actual.doseCalculationEligible)
      assertEquals(label, actual, MedicationClinicalBridge.reviewOutpatientExposure(assets, drug, age, (facts + facts).reversed()))
      observed.addAll(result.matched)
    }
    for (group in candidates) {
      for (row in cases(group)) {
        assertTrue(row.text("id").isNotBlank() && row.strings("expectedCodes").isNotEmpty())
        verify(group.text("drug"), row, row.text("id"))
      }
    }
    val controls = validation.rows("controls")
    assertEquals(53, controls.size)
    controls.forEachIndexed { i, row -> verify(row.text("drug"), row, "control $i") }
    assertTrue("Untested rules: ${rules - observed}", observed.containsAll(rules))
  }

  @Test
  fun invalidAgeCannotSuppressUrgentReferral() {
    val assets = RuntimeEnvironment.getApplication().assets
    for (age in listOf(null, JsonNull, JsonPrimitive(-1), JsonPrimitive(1.5),
      JsonPrimitive("12"), JsonPrimitive(true), JsonPrimitive(216))) {
      val result = assess("unknown", age, listOf("overdose:suspected", "weight:unknown"))
      assertTrue(result.urgent)
      assertEquals(setOf("AGE_UNKNOWN", "UNKNOWN_DRUG", "POSSIBLE_POISONING", "MISSING_WEIGHT"), result.codes)
    }
    for (age in listOf(null, -1, 216)) {
      val actual = MedicationClinicalBridge.reviewOutpatientExposure(assets, "unknown", age, listOf("overdose:suspected", "weight:unknown"))
      assertEquals("URGENT", actual.disposition)
      assertEquals(listOf("AGE_UNKNOWN", "MISSING_WEIGHT", "POSSIBLE_POISONING", "UNKNOWN_DRUG"), actual.codes)
      assertEquals(false, actual.clinicalApproved)
      assertEquals(false, actual.doseCalculationEligible)
    }
    for (drug in drugs) {
      val held = MedicationClinicalBridge.reviewOutpatientExposure(assets, drug, 120, emptyList())
      assertEquals("HOLD", held.disposition)
      assertTrue(held.codes.isEmpty())
      assertEquals(false, held.clinicalApproved)
      assertEquals(false, held.doseCalculationEligible)
      assertEquals("URGENT", MedicationClinicalBridge.reviewOutpatientExposure(assets, drug, 0, listOf("ingestion:accidental")).disposition)
      assertTrue(assess(drug, JsonPrimitive(120), emptyList()).codes.isEmpty())
      assertTrue(assess(drug, JsonPrimitive(0), listOf("ingestion:accidental")).urgent)
    }
  }

  @Test
  fun p0ExposureBoundariesRemainReviewOnly() {
    val assets = RuntimeEnvironment.getApplication().assets
    val fixture = read("p0-boundaries")
    assertEquals("REVIEW_ONLY", fixture.text("status"))
    val controls = fixture.rows("controls")
    assertEquals(safetyIds, controls.map { it.text("drug") }.toSet())
    assertEquals(controls.size, controls.map { it.text("id") }.toSet().size)

    for (row in controls) {
      val id = row.text("id")
      val drug = row.text("drug")
      val age = row.getValue("ageMonths").jsonPrimitive.intOrNull
      val facts = row.strings("facts")
      val actual = MedicationClinicalBridge.reviewOutpatientExposure(assets, drug, age, facts)
      assertEquals(id, row.text("disposition"), actual.disposition)
      assertEquals(id, false, actual.clinicalApproved)
      assertEquals(id, false, actual.doseCalculationEligible)
      for (code in row.strings("requiredCodes")) {
        assertTrue("$id: missing $code", code in actual.codes)
      }
      for (code in row.strings("forbiddenCodes")) {
        assertTrue("$id: unexpected $code", code !in actual.codes)
      }
      val repeated = MedicationClinicalBridge.reviewOutpatientExposure(assets, drug, age, (facts + facts).reversed())
      assertEquals(id, actual, repeated)
    }
  }

  @Test
  fun missingPackagedReviewBookReturnsUnavailable() {
    val actual = MedicationClinicalBridge.reviewOutpatientExposure(
      Resources.getSystem().assets, "codeine", null, listOf("ingestion:accidental"),
    )
    assertEquals("UNAVAILABLE", actual.disposition)
    assertEquals(listOf("REVIEW_UNAVAILABLE"), actual.codes)
    assertEquals(false, actual.clinicalApproved)
    assertEquals(false, actual.doseCalculationEligible)
  }
}
