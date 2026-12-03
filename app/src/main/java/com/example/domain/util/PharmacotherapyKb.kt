package com.example.domain.util

import java.util.Locale
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json

const val PHARMACOTHERAPY_UNKNOWN_FA =
  "رکوردی با این نام در پایگاه دانش فعلی یافت نشد؛ نبود رکورد به معنای ایمن یا مجاز بودن مصرف نیست (UNKNOWN / NEEDS_CLINICAL_REVIEW)."

@Serializable
data class PharmacotherapyEvidenceSource(
  val publisher: String,
  val url: String,
  val section: String,
  val retrievedOn: String,
)

@Serializable
data class PharmacotherapyEntry(
  val id: String,
  val genericName: String,
  val genericNameFa: String,
  val brandNameContextFa: String,
  val pharmacologicClass: String,
  val mechanismOfAction: String,
  val indication: String,
  val pediatricDosing: String,
  val weightBasedDosing: String,
  val maximumSingleDose: String,
  val maximumDailyDose: String,
  val frequency: String,
  val duration: String,
  val minimumAge: String,
  val contraindications: String,
  val precautions: String,
  val renalAdjustment: String,
  val hepaticAdjustment: String,
  val drugInteractions: String,
  val adverseEffects: String,
  val monitoring: String,
  val administration: String,
  val storage: String,
  val counseling: String,
  val offLabelStatus: String,
  val evidenceSource: PharmacotherapyEvidenceSource,
  val evidenceRevision: String,
  val clinicalReviewStatus: String,
)

@Serializable
data class PharmacotherapyKbData(
  val schemaVersion: Int,
  val revision: String,
  val mode: String,
  val publishToFamilyAllowed: Boolean,
  val retrievedOn: String,
  val reviewers: List<String>,
  val frozenEvidenceHash: String?,
  val limitationsFa: List<String>,
  val entries: List<PharmacotherapyEntry>,
)

object PharmacotherapyKb {
  private val paywalledPattern = Regex("uptodate|lexicomp|harriet\\s+lane", RegexOption.IGNORE_CASE)

  fun load(raw: String?): PharmacotherapyKbData? = runCatching {
    val data = Json.decodeFromString<PharmacotherapyKbData>(requireNotNull(raw))
    require(data.schemaVersion == 1)
    require(data.mode == "REVIEW_ONLY")
    require(!data.publishToFamilyAllowed)
    require(data.revision.isNotBlank() && data.retrievedOn.isNotBlank())
    require(data.reviewers.isEmpty() && data.frozenEvidenceHash == null)
    require(data.limitationsFa.size >= 4 && data.limitationsFa.all { it.isNotBlank() })
    require(data.entries.isNotEmpty())

    val ids = mutableSetOf<String>()
    val generics = mutableSetOf<String>()
    for (e in data.entries) {
      require(e.clinicalReviewStatus == "NEEDS_CLINICAL_REVIEW")
      val requiredFields = listOf(
        e.id, e.genericName, e.genericNameFa, e.brandNameContextFa, e.pharmacologicClass,
        e.mechanismOfAction, e.indication, e.pediatricDosing, e.weightBasedDosing,
        e.maximumSingleDose, e.maximumDailyDose, e.frequency, e.duration, e.minimumAge,
        e.contraindications, e.precautions, e.renalAdjustment, e.hepaticAdjustment,
        e.drugInteractions, e.adverseEffects, e.monitoring, e.administration, e.storage,
        e.counseling, e.offLabelStatus, e.evidenceRevision,
      )
      require(requiredFields.all { it.isNotBlank() })
      require(
        e.evidenceSource.publisher.isNotBlank() &&
          e.evidenceSource.section.isNotBlank() &&
          e.evidenceSource.retrievedOn.isNotBlank() &&
          e.evidenceSource.url.startsWith("https://"),
      )
      require(!paywalledPattern.containsMatchIn(e.evidenceSource.publisher))
      require(!paywalledPattern.containsMatchIn(e.evidenceSource.url))
      require(ids.add(e.id))
      require(generics.add(e.genericName.lowercase(Locale.ROOT)))
    }
    data
  }.getOrNull()

  private fun norm(query: String): String =
    query
      .trim()
      .lowercase(Locale.ROOT)
      .replace('ي', 'ی')
      .replace('ى', 'ی')
      .replace('ك', 'ک')
      .replace(Regex("[\\s\u200c]+"), " ")

  fun search(data: PharmacotherapyKbData?, query: String): List<PharmacotherapyEntry> {
    if (data == null) return emptyList()
    val q = norm(query)
    if (q.isBlank()) return data.entries
    return data.entries.filter { entry ->
      norm("${entry.id} ${entry.genericName} ${entry.genericNameFa} ${entry.pharmacologicClass}")
        .contains(q)
    }
  }

  fun findById(data: PharmacotherapyKbData?, id: String): PharmacotherapyEntry? =
    data?.entries?.firstOrNull { it.id == id.trim() }
}
