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

// Read-only worksheet from the same validated bundled manifest. No user role or UI action can activate a rule.
data class ClinicalReviewSource(val publisher: String, val locator: String, val url: String)
data class ClinicalReviewRule(val id: String, val titleFa: String, val inputsFa: List<String>, val sources: List<ClinicalReviewSource>)
data class ClinicalReviewWorksheet(val revision: String, val rules: List<ClinicalReviewRule>)
val clinicalReviewGapsFa = listOf("تطبیق برچسب و فرآورده ایران","نسخه ثابت منبع و هش شواهد","حدود و استثناهای بالینی مستند","بررسی مستقل دو بازبین","تاریخ بازبینی و مجوز فعال‌سازی")
private val reviewInputLabels = mapOf("ageAtDose" to "سن زمان مصرف","weightAtDose" to "وزن اندازه‌گیری‌شده زمان مصرف","actualIngredient" to "ماده مؤثره واقعی","productLabel" to "برچسب واقعی فرآورده","recordedMass" to "مقدار ثبت‌شده به میلی‌گرم","clinicalExceptions" to "استثناهای بالینی","allProducts24h" to "تمام فرآورده‌های ۲۴ ساعت اخیر","completeExposureHistory" to "سابقه کامل مصرف","indication" to "اندیکاسیون","verifiedIngredientLists" to "فهرست اجزای تأییدشده","clinicianInstruction" to "دستور مکتوب پزشک","allergies" to "حساسیت‌ها","comorbidities" to "بیماری‌های همراه","concurrentMedications" to "داروهای هم‌زمان","hydration" to "وضعیت آب بدن")
fun clinicalReviewWorksheet(raw: String?): ClinicalReviewWorksheet? {
  if (ClinicalRuleReview.inspect(raw).pendingCount == null) return null
  return runCatching {
    val root = Json.parseToJsonElement(requireNotNull(raw)).jsonObject
    val sources = root.getValue("sources").jsonObject
    ClinicalReviewWorksheet(root.getValue("revision").jsonPrimitive.content, root.getValue("rules").jsonArray.map { item ->
      val rule = item.jsonObject
      ClinicalReviewRule(rule.getValue("id").jsonPrimitive.content, rule.getValue("titleFa").jsonPrimitive.content,
        rule.getValue("requiredInputs").jsonArray.map { input -> input.jsonPrimitive.content.let { reviewInputLabels[it] ?: it } },
        rule.getValue("sourceIds").jsonArray.map { source ->
          val s = sources.getValue(source.jsonPrimitive.content).jsonObject
          ClinicalReviewSource(s.getValue("publisher").jsonPrimitive.content, s.getValue("locator").jsonPrimitive.content, s.getValue("url").jsonPrimitive.content)
        })
    })
  }.getOrNull()
}
fun buildClinicalReviewWorksheetText(raw: String?, id: String): String? {
  val desk = clinicalReviewWorksheet(raw) ?: return null
  val rule = desk.rules.firstOrNull { it.id == id } ?: return null
  return buildList {
    add("MANO • پیش‌نویس بازبینی علمی؛ نه تأیید درمان")
    add("نسخه: ${desk.revision} | شناسه: ${rule.id}")
    add(rule.titleFa)
    add("ورودی‌های مورد نیاز: " + rule.inputsFa.joinToString("، "))
    rule.sources.forEach { add("${it.publisher} | ${it.locator} | ${it.url}") }
    add("موارد تکمیل‌نشده:")
    clinicalReviewGapsFa.forEach { add("□ $it") }
    add("نتیجه بررسی و دلیل: …")
    add("بازبین اول و تاریخ: …")
    add("بازبین مستقل و تاریخ: …")
    add("وضعیت: NEEDS_CLINICAL_REVIEW — فعال‌سازی: ممنوع")
    add("این برگه بدون اطلاعات بیمار و بدون ثبت تأیید رسمی است.")
  }.joinToString("\n")
}
