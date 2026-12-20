package com.example

import java.io.File
import kotlinx.serialization.json.*
import org.junit.Assert.*
import org.junit.Test

class OutpatientSafetyReviewTest {
  private fun read(name: String): JsonObject {
    val relative = "docs/review/$name.json"
    val file = listOf(File(relative), File("..", relative)).firstOrNull { it.isFile }
      ?: error("Missing $relative")
    return Json.parseToJsonElement(file.readText()).jsonObject
  }

  @Test
  fun reviewCandidatesRemainCompleteAndDisabled() {
    val index = read("outpatient-medication-gap-804")
    val first = read("outpatient-clindamycin-safety-cases-804")
    val rest = read("outpatient-remaining-safety-cases-804")
    for (doc in listOf(index, first, rest)) {
      assertEquals("REVIEW_ONLY", doc.getValue("status").jsonPrimitive.content)
      assertFalse(doc.getValue("runtimeEnabled").jsonPrimitive.boolean)
      assertFalse(doc.getValue("clinicalApproved").jsonPrimitive.boolean)
    }
    val entries = index.getValue("entries").jsonArray.map { it.jsonObject }
    val remaining = rest.getValue("entries").jsonArray.map { it.jsonObject }
    val ids = listOf(first.getValue("drug").jsonPrimitive.content) +
      remaining.map { it.getValue("drug").jsonPrimitive.content }
    assertEquals(11, ids.size)
    assertEquals(11, ids.toSet().size)
    assertEquals(entries.map { it.getValue("id").jsonPrimitive.content }.sorted(), ids.sorted())
    val cases = first.getValue("proposedCases").jsonArray +
      remaining.flatMap { it.getValue("cases").jsonArray }
    assertEquals(34, cases.size)
    assertEquals(34, cases.map { it.jsonObject.getValue("id").jsonPrimitive.content }.toSet().size)
    assertFalse(index.getValue("doseCalculationEligible").jsonPrimitive.boolean)
    assertFalse(first.getValue("iranLabelVerified").jsonPrimitive.boolean)
    for (entry in entries + remaining) {
      assertFalse(entry.getValue("iranLabelVerified").jsonPrimitive.boolean)
    }
  }
}
