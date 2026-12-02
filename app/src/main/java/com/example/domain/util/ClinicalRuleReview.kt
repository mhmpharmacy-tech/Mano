package com.example.domain.util

import kotlinx.serialization.json.*

const val CLINICAL_RULE_NOTICE_FA = "قواعد بالینی دوز و تداخل هنوز فعال نشده‌اند؛ اطلاعات ثبت‌شده نیازمند بررسی داروساز است."

data class ClinicalRuleReviewStatus(val pendingCount: Int?, val activeCount: Int = 0) {
  val noticeFa: String get() = if (pendingCount != null) CLINICAL_RULE_NOTICE_FA else "رجیستر قواعد بالینی قابل اعتبارسنجی نیست؛ قواعد فعال نیستند و بررسی داروساز لازم است."
}

object ClinicalRuleReview {
  private val ids = setOf("acet-single", "acet-24h", "ibu-single", "ibu-24h", "age-indication", "duplicate-ingredient", "alternation", "contraindications")
  fun inspect(raw: String?): ClinicalRuleReviewStatus = runCatching {
    val root = Json.parseToJsonElement(requireNotNull(raw)).jsonObject
    require(root["schemaVersion"]?.jsonPrimitive?.intOrNull == 1)
    require(root["releaseMode"]?.jsonPrimitive?.content == "REVIEW_ONLY")
    require(root["revision"]?.jsonPrimitive?.content?.isNotBlank() == true)
    val sources = root.getValue("sources").jsonObject
    val rules = root.getValue("rules").jsonArray.map { it.jsonObject }
    require(rules.size == ids.size && rules.map { it.getValue("id").jsonPrimitive.content }.toSet() == ids)
    require(rules.all { r ->
      r["status"]?.jsonPrimitive?.content == "NEEDS_CLINICAL_REVIEW" &&
      listOf("thresholds","frozenEvidenceHash","localIranLabel","reviewDue").all { r[it] == JsonNull } &&
      r["reviewers"]?.jsonArray?.isEmpty() == true &&
      r["titleFa"]?.jsonPrimitive?.content?.isNotBlank() == true &&
      r["ingredient"]?.jsonPrimitive?.content in setOf("acetaminophen","ibuprofen","both") &&
      r["requiredInputs"]?.jsonArray?.let { it.isNotEmpty() && it.all { x -> x.jsonPrimitive.isString && x.jsonPrimitive.content.isNotBlank() } } == true &&
      r["sourceIds"]?.jsonArray?.let { it.isNotEmpty() && it.all { x -> x.jsonPrimitive.content in sources.keys } } == true
    })
    require(sources.values.all { s ->
      val o = s.jsonObject
      listOf("publisher","locator","retrievedOn").all { o[it]?.jsonPrimitive?.content?.isNotBlank() == true } &&
        o["url"]?.jsonPrimitive?.content?.startsWith("https://") == true
    })
    ClinicalRuleReviewStatus(rules.size)
  }.getOrElse { ClinicalRuleReviewStatus(null) }
}
