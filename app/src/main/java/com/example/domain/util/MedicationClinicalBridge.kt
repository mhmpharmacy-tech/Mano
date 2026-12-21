package com.example.domain.util

import com.example.domain.model.StaffAccessStatus
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json

enum class MedicationSafetyTier(val id: String, val labelFa: String) {
  INFO("INFO", "راهنمای حمایتی"),
  CAUTION("CAUTION", "نیازمند دقت غلظت/سن"),
  CRITICAL("CRITICAL", "محدودیت حساس اطفال"),
}

@Serializable
data class MedicationBridgePolicy(
  val singleSourceOfTruth: Boolean = false,
  val pharmacistReferenceRequiresVerifiedStaff: Boolean = false,
  val publishUnapprovedDossiersToFamilyAllowed: Boolean = true,
  val threeTierCalmSafetyHierarchy: List<String> = emptyList(),
)

@Serializable
data class MedicationClinicalBridgeEntry(
  val canonicalId: String,
  val slug: String,
  val aliasSlugs: List<String> = emptyList(),
  val assetProductId: String,
  val safetyTier: String,
  val safetyTierLabelFa: String,
  val safetyRationaleFa: String,
  val dosageFormAlertSeverity: String,
  val avoidanceAlertSeverity: String,
  val linkedPharmacotherapyIds: List<String> = emptyList(),
  val linkedDossierIds: List<String> = emptyList(),
  val searchableKeywordsFa: List<String> = emptyList(),
  val pendingCartonAudit: Boolean = true,
  val verificationNoteFa: String,
) {
  fun resolvedSafetyTier(): MedicationSafetyTier =
    when (safetyTier.uppercase()) {
      "CRITICAL" -> MedicationSafetyTier.CRITICAL
      "CAUTION" -> MedicationSafetyTier.CAUTION
      else -> MedicationSafetyTier.INFO
    }
}

@Serializable
data class MedicationClinicalBridgeManifest(
  val schemaVersion: Int,
  val bridgeVersion: String,
  val policy: MedicationBridgePolicy,
  val entries: List<MedicationClinicalBridgeEntry>,
)

@Serializable
data class InternationalDossierSourceNative(
  val authority: String = "",
  val title: String = "",
  val url: String = "",
)

@Serializable
data class InternationalDossierNative(
  val id: String = "",
  val classNameFa: String = "",
  val scopeFa: String = "",
  val ageRestrictionFa: String = "",
  val warningsFa: List<String> = emptyList(),
  val interactionsFa: List<String> = emptyList(),
  val administrationFa: String = "",
  val sources: List<InternationalDossierSourceNative> = emptyList(),
  val iranLabelVerified: Boolean = true,
  val clinicalApproved: Boolean = true,
  val doseCalculationEligible: Boolean = true,
)

@Serializable
private data class InternationalDossierRegistryRaw(
  val schemaVersion: Int = 0,
  val mode: String = "",
  val dossiers: List<InternationalDossierNative> = emptyList(),
)

data class PharmacistMedicationReferenceBundleNative(
  val canonicalId: String,
  val kbRevision: String,
  val pharmacotherapyEntries: List<PharmacotherapyEntry>,
  val iranianDossiers: List<InternationalDossierNative>,
  val unresolvedVerificationNoteFa: String,
  val pendingCartonAudit: Boolean,
)

object MedicationClinicalBridge {
  // Only the bundled review book is accepted. No treatment or dose is released.
  fun reviewOutpatientExposure(
    assets: android.content.res.AssetManager,
    drug: String,
    ageMonths: Int?,
    facts: Collection<String>,
  ): OutpatientReview {
    val book = runCatching {
      assets.open("outpatient-review.json").bufferedReader().use {
        Json.decodeFromString(OutpatientBook.serializer(), it.readText())
      }.also {
        require(it.status == "REVIEW_ONLY" && !it.doseCalculationEligible &&
          it.rules.size == 52 && it.drugs.toSet().size == 18)
      }
    }.getOrNull() ?: return OutpatientReview(listOf("REVIEW_UNAVAILABLE"), "UNAVAILABLE")
    val age = ageMonths?.takeIf { it in 0..215 }
    val codes = sortedSetOf<String>()
    if (age == null) codes.add("AGE_UNKNOWN")
    if (drug !in book.drugs) codes.add("UNKNOWN_DRUG")
    var urgent = false
    for (rule in book.rules) {
      if (rule.drug != "*" && rule.drug != drug) continue
      val limit = rule.underMonths
      if (limit != null && (age == null || age >= limit)) continue
      if (!rule.all.all { it in facts } || rule.any?.none { it in facts } == true) continue
      codes.add(rule.code)
      if (rule.urgent) urgent = true
    }
    return OutpatientReview(codes.toList(), if (urgent) "URGENT" else "HOLD")
  }

  data class OutpatientReview(val codes: List<String>, val disposition: String) {
    val doseCalculationEligible: Boolean get() = false
    val clinicalApproved: Boolean get() = false
  }

  @Serializable
  private data class OutpatientBook(
    val status: String,
    val doseCalculationEligible: Boolean,
    val drugs: List<String>,
    val rules: List<OutpatientRule>,
  )

  @Serializable
  private data class OutpatientRule(
    val drug: String,
    val code: String,
    val all: List<String> = emptyList(),
    val any: List<String>? = null,
    val underMonths: Int? = null,
    val urgent: Boolean = false,
  )

  private val json = Json { ignoreUnknownKeys = true }
  private val validTiers = setOf("INFO", "CAUTION", "CRITICAL")
  private val validSeverities = setOf("info", "caution", "danger")

  fun loadManifest(raw: String?): MedicationClinicalBridgeManifest? = runCatching {
    val parsed = json.decodeFromString<MedicationClinicalBridgeManifest>(requireNotNull(raw))
    if (!isValidManifest(parsed)) null else parsed
  }.getOrNull()

  fun isValidManifest(manifest: MedicationClinicalBridgeManifest?): Boolean {
    if (manifest == null) return false
    if (
      manifest.schemaVersion != 1 ||
      manifest.bridgeVersion.isBlank() ||
      !manifest.policy.singleSourceOfTruth ||
      !manifest.policy.pharmacistReferenceRequiresVerifiedStaff ||
      manifest.policy.publishUnapprovedDossiersToFamilyAllowed ||
      manifest.entries.isEmpty()
    ) {
      return false
    }
    val seenIds = mutableSetOf<String>()
    val seenSlugs = mutableSetOf<String>()
    for (entry in manifest.entries) {
      if (
        entry.canonicalId.isBlank() ||
        entry.slug.isBlank() ||
        entry.assetProductId.isBlank() ||
        entry.safetyTier !in validTiers ||
        entry.dosageFormAlertSeverity !in validSeverities ||
        entry.avoidanceAlertSeverity !in validSeverities ||
        entry.safetyTierLabelFa.isBlank() ||
        entry.safetyRationaleFa.isBlank() ||
        entry.verificationNoteFa.isBlank()
      ) {
        return false
      }
      if (!seenIds.add(entry.canonicalId) || !seenSlugs.add(entry.slug)) {
        return false
      }
      for (alias in entry.aliasSlugs) {
        if (alias.isBlank() || !seenSlugs.add(alias)) {
          return false
        }
      }
    }
    return true
  }

  fun findBySlug(
    manifest: MedicationClinicalBridgeManifest?,
    slug: String,
  ): MedicationClinicalBridgeEntry? =
    manifest?.entries?.firstOrNull { it.slug == slug || slug in it.aliasSlugs }

  /**
   * Fail-closed role gate for the in-medication Pharmacist Reference tab on Android.
   * Requires both an active authenticated user identity and server-verified pharmacist/admin staff claim.
   */
  fun canAccessPharmacistReference(
    hasAuthenticatedUser: Boolean,
    staffAccess: StaffAccessStatus?,
  ): Boolean {
    if (!hasAuthenticatedUser || staffAccess == null) return false
    val roleOk = staffAccess.role == "pharmacist" || staffAccess.role == "admin"
    return staffAccess.isVerifiedPharmacist && roleOk
  }

  fun buildPharmacotherapyReviewSheet(
    entry: PharmacotherapyEntry,
    kbRevision: String,
  ): String =
    listOf(
      "برگه بازبینی تخصصی فارماکوتراپی اطفال — وضعیت: ${entry.clinicalReviewStatus}",
      "نسخه پایگاه دانش: $kbRevision | انتشار برای خانواده: غیرمجاز (REVIEW_ONLY)",
      "نام ژنریک: ${entry.genericName} (${entry.genericNameFa})",
      "زمینه فرآورده ایران: ${entry.brandNameContextFa}",
      "دوزینگ وزنی: ${entry.weightBasedDosing}",
      "دوزینگ اطفال: ${entry.pediatricDosing}",
      "حداکثر تک‌دوز: ${entry.maximumSingleDose} | حداکثر روزانه: ${entry.maximumDailyDose}",
      "حداقل سن: ${entry.minimumAge}",
      "موارد منع مصرف: ${entry.contraindications}",
      "تداخلات دارویی: ${entry.drugInteractions}",
      "مشاوره داروساز: ${entry.counseling}",
      "منبع: ${entry.evidenceSource.publisher} (${entry.evidenceSource.url} | ${entry.evidenceSource.retrievedOn})",
      "SHA-256: ${PharmacotherapyKb.computeEntryFingerprint(entry)}",
    ).joinToString("\n")

  fun isSafeHttpsUrl(rawUrl: String?): Boolean {
    val trimmed = rawUrl?.trim() ?: return false
    if (!trimmed.startsWith("https://")) return false
    val withoutScheme = trimmed.removePrefix("https://")
    return withoutScheme.isNotBlank() && !withoutScheme.contains("@") && !withoutScheme.startsWith("/")
  }

  fun parseInternationalDossiers(raw: String?): Map<String, InternationalDossierNative> {
    if (raw.isNullOrBlank()) return emptyMap()
    return runCatching {
      val root = json.decodeFromString<InternationalDossierRegistryRaw>(raw)
      if (root.schemaVersion != 1) return emptyMap()
      if (root.mode != "international_reference_dossier_review_only") return emptyMap()
      val result = linkedMapOf<String, InternationalDossierNative>()
      for (item in root.dossiers) {
        // Fail closed: reject any dossier attempting to bypass REVIEW_ONLY safety flags
        if (item.iranLabelVerified || item.clinicalApproved || item.doseCalculationEligible) continue

        val id = item.id.trim()
        val classNameFa = item.classNameFa.trim()
        val scopeFa = item.scopeFa.trim()
        val ageRestrictionFa = item.ageRestrictionFa.trim()
        val administrationFa = item.administrationFa.trim()
        if (id.isEmpty() || classNameFa.isEmpty() || scopeFa.isEmpty()) continue

        val warnings = item.warningsFa.map { it.trim() }.filter { it.isNotEmpty() }
        val interactions = item.interactionsFa.map { it.trim() }.filter { it.isNotEmpty() }
        val sources = item.sources.mapNotNull { src ->
          val authority = src.authority.trim()
          val title = src.title.trim()
          val url = src.url.trim()
          if (authority.isNotEmpty() && title.isNotEmpty() && isSafeHttpsUrl(url)) {
            InternationalDossierSourceNative(authority, title, url)
          } else {
            null
          }
        }
        if (warnings.size >= 2 && sources.size >= 2) {
          result[id] = InternationalDossierNative(
            id = id,
            classNameFa = classNameFa,
            scopeFa = scopeFa,
            ageRestrictionFa = ageRestrictionFa,
            warningsFa = warnings,
            interactionsFa = interactions,
            administrationFa = administrationFa,
            sources = sources,
            iranLabelVerified = false,
            clinicalApproved = false,
            doseCalculationEligible = false,
          )
        }
      }
      result
    }.getOrDefault(emptyMap())
  }

  /**
   * Resolves linked professional Pharmacotherapy KB monographs and unapproved Iranian clinical dossiers.
   * Always fails closed (returns null) unless the session passes [canAccessPharmacistReference].
   */
  fun resolvePharmacistReference(
    slug: String,
    hasAuthenticatedUser: Boolean,
    staffAccess: StaffAccessStatus?,
    manifest: MedicationClinicalBridgeManifest?,
    kbData: PharmacotherapyKbData?,
    dossiersById: Map<String, InternationalDossierNative>,
  ): PharmacistMedicationReferenceBundleNative? {
    if (!canAccessPharmacistReference(hasAuthenticatedUser, staffAccess)) return null
    val entry = findBySlug(manifest, slug) ?: return null
    val kbEntries = entry.linkedPharmacotherapyIds.mapNotNull { id ->
      PharmacotherapyKb.findById(kbData, id)
    }
    val linkedDossiers = entry.linkedDossierIds.mapNotNull { id ->
      dossiersById[id]?.takeIf { !it.iranLabelVerified && !it.clinicalApproved && !it.doseCalculationEligible }
    }
    return PharmacistMedicationReferenceBundleNative(
      canonicalId = entry.canonicalId,
      kbRevision = kbData?.revision ?: "UNKNOWN",
      pharmacotherapyEntries = kbEntries,
      iranianDossiers = linkedDossiers,
      unresolvedVerificationNoteFa = entry.verificationNoteFa,
      pendingCartonAudit = entry.pendingCartonAudit,
    )
  }
}
