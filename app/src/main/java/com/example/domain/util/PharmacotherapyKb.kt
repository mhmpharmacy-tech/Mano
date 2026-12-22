package com.example.domain.util

import java.security.MessageDigest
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

  val MEDSCAPE_REFERENCE_URLS: Map<String, String> = mapOf(
    "acetaminophen" to "https://reference.medscape.com/drug/tylenol-acetaminophen-343346",
    "ibuprofen" to "https://reference.medscape.com/drug/advil-motrin-ibuprofen-343289",
    "cetirizine" to "https://reference.medscape.com/drug/zyrtec-cetirizine-343384",
    "ketotifen" to "https://reference.medscape.com/drug/zaditor-alaway-ketotifen-ophthalmic-343652",
    "diphenhydramine" to "https://reference.medscape.com/drug/benadryl-diphenhydramine-343392",
    "ondansetron" to "https://reference.medscape.com/drug/zofran-ondansetron-342052",
    "oseltamivir" to "https://reference.medscape.com/drug/tamiflu-oseltamivir-342616",
    "famotidine" to "https://reference.medscape.com/drug/pepcid-famotidine-341989",
    "nystatin" to "https://reference.medscape.com/drug/mycostatin-nilstat-nystatin-342594",
    "metronidazole" to "https://reference.medscape.com/drug/flagyl-metronidazole-342566",
    "dicyclomine" to "https://reference.medscape.com/drug/bentyl-dicyclomine-341990",
    "hyoscine-butylbromide" to "https://reference.medscape.com/drug/scopolamine-342062",
    "amoxicillin" to "https://reference.medscape.com/drug/amoxil-amoxicillin-342473",
    "amoxicillin-clavulanate" to "https://reference.medscape.com/drug/augmentin-amoxicillin-clavulanate-342474",
    "azithromycin" to "https://reference.medscape.com/drug/zithromax-zmax-azithromycin-342523",
    "cefixime" to "https://reference.medscape.com/drug/suprax-cefixime-342505",
    "salbutamol-inhaled" to "https://reference.medscape.com/drug/proventil-hfa-ventolin-hfa-albuterol-343426",
    "prednisolone-oral" to "https://reference.medscape.com/drug/prednisolone-342745",
    "peg-3350" to "https://reference.medscape.com/drug/miralax-polyethylene-glycol-3350-342018",
    "clotrimazole-topical" to "https://reference.medscape.com/drug/lotrimin-af-clotrimazole-topical-343490",
    "cephalexin" to "https://reference.medscape.com/drug/keflex-cephalexin-342490",
    "budesonide-inhaled" to "https://reference.medscape.com/drug/pulmicort-flexhaler-budesonide-inhaled-343412",
    "fluticasone-propionate-inhaled" to "https://reference.medscape.com/drug/flovent-hfa-flovent-diskus-fluticasone-inhaled-343415",
    "montelukast" to "https://reference.medscape.com/drug/singulair-montelukast-343440",
    "desloratadine" to "https://reference.medscape.com/drug/clarinex-desloratadine-343387",
    "loratadine" to "https://reference.medscape.com/drug/claritin-loratadine-343400",
    "mupirocin-topical" to "https://reference.medscape.com/drug/bactroban-centany-mupirocin-343471",
    "hydrocortisone-topical" to "https://reference.medscape.com/drug/cortizone-10-hydrocortisone-topical-343523",
    "zinc-sulfate-oral" to "https://reference.medscape.com/drug/zinc-344452",
    "ors-low-osmolarity" to "https://reference.medscape.com/drug/electrolytes-oral-pedialyte-344432",
  )

  fun getMedscapeReferenceUrl(drugId: String): String? = MEDSCAPE_REFERENCE_URLS[drugId.trim()]

  const val REGIMEN_CHECK_DISCLAIMER_FA: String =
    "نبود هشدار در این بررسی‌گر محدود ۳۰ دارویی به‌معنای نبود تداخل دارویی، تداخل با مکمل‌ها/فرآورده‌های ترکیبی یا ایمن بودن نسخه نیست؛ ارزیابی جامع بر عهده داروساز و پزشک است."

  private val SEDATING_OR_ANTICHOLINERGIC_IDS =
    setOf("diphenhydramine", "cetirizine", "ketotifen", "dicyclomine", "hyoscine-butylbromide")

  private val NON_SEDATING_ANTIHISTAMINE_IDS =
    setOf("cetirizine", "loratadine", "desloratadine")

  private val BETA_LACTAM_IDS =
    setOf("amoxicillin", "amoxicillin-clavulanate", "cefixime", "cephalexin")

  fun evaluateRegimenAlerts(selectedDrugIds: Collection<String>): PharmacotherapyRegimenCheckResult {
    val uniqueIds = selectedDrugIds.map { it.trim() }.filter { it.isNotEmpty() }.distinct()
    val set = uniqueIds.toSet()
    val alerts = mutableListOf<PharmacotherapyRegimenAlert>()

    if ("amoxicillin" in set && "amoxicillin-clavulanate" in set) {
      alerts.add(
        PharmacotherapyRegimenAlert(
          code = "DUPLICATE_AMOXICILLIN",
          severity = RegimenAlertSeverity.HIGH,
          involvedIds = listOf("amoxicillin", "amoxicillin-clavulanate"),
          titleFa = "هم‌پوشانی مستقیم آموکسی‌سیلین و کوآموکسی‌کلاو",
          detailFa = "کوآموکسی‌کلاو حاوی آموکسی‌سیلین است؛ تجویز هم‌زمان هر دو باعث دوبرابر شدن ماده مؤثره آموکسی‌سیلین و خطای نسخه‌پیچی می‌شود.",
        ),
      )
    }

    val betaLactams = uniqueIds.filter { it in BETA_LACTAM_IDS }
    val onlyAmoxPair = betaLactams.size == 2 && "amoxicillin" in set && "amoxicillin-clavulanate" in set
    if (betaLactams.size >= 2 && !onlyAmoxPair) {
      alerts.add(
        PharmacotherapyRegimenAlert(
          code = "DUAL_BETA_LACTAM",
          severity = RegimenAlertSeverity.MODERATE,
          involvedIds = betaLactams,
          titleFa = "هم‌زمانی چند آنتی‌بیوتیک بتالاکتام خوراکی",
          detailFa = "مصرف هم‌زمان بیش از یک آنتی‌بیوتیک بتالاکتام (آموکسی‌سیلین/کوآموکسی‌کلاو/سفیکسیم/سفالکسین) معمولاً غیرضروری و نیازمند بازبینی فوری نسخه توسط پزشک و داروساز است.",
        ),
      )
    }

    if ("budesonide-inhaled" in set && "fluticasone-propionate-inhaled" in set) {
      alerts.add(
        PharmacotherapyRegimenAlert(
          code = "DUAL_INHALED_CORTICOSTEROID",
          severity = RegimenAlertSeverity.HIGH,
          involvedIds = listOf("budesonide-inhaled", "fluticasone-propionate-inhaled"),
          titleFa = "هم‌پوشانی دو کورتون استنشاقی (بودزوناید + فلوتیکازون)",
          detailFa = "تجویز هم‌زمان دو کورتیکواستروئید استنشاقی مجزا خطر برفک دهان، سرکوب محور آدرنال و اثر بر سرعت رشد قدی کودک را بالا می‌برد؛ نسخه را با پزشک بررسی کنید.",
        ),
      )
    }

    val nonSedatingAh = uniqueIds.filter { it in NON_SEDATING_ANTIHISTAMINE_IDS }
    if (nonSedatingAh.size >= 2) {
      val parentMetabolitePair = "loratadine" in set && "desloratadine" in set
      alerts.add(
        PharmacotherapyRegimenAlert(
          code = "DUPLICATE_NONSEDATING_ANTIHISTAMINE",
          severity = RegimenAlertSeverity.HIGH,
          involvedIds = nonSedatingAh,
          titleFa =
            if (parentMetabolitePair) {
              "تکرار مستقیم لوراتادین و دسلوراتادین (داروی مادر و متابولیت فعال)"
            } else {
              "هم‌پوشانی دو آنتی‌هیستامین نسل دوم (ستریزین / لوراتادین / دسلوراتادین)"
            },
          detailFa = "دسلوراتادین متابولیت فعال لوراتادین است و مصرف هم‌زمان بیش از یک آنتی‌هیستامین H1 نسل دوم تکرار درمانی غیرضروری محسوب می‌شود.",
        ),
      )
    }

    if ("ondansetron" in set && "azithromycin" in set) {
      alerts.add(
        PharmacotherapyRegimenAlert(
          code = "QT_PROLONGATION_PAIR",
          severity = RegimenAlertSeverity.HIGH,
          involvedIds = listOf("ondansetron", "azithromycin"),
          titleFa = "خطر تجمعی طولانی‌شدن فاصله QT قلبی (اندانسترون + آزیترومایسین)",
          detailFa = "هر دو دارو می‌توانند فاصله QT را طولانی کنند؛ به‌ویژه در کودکان مبتلا به استفراغ/اسهال با احتمال کاهش پتاسیم یا منیزیم نیازمند ارزیابی دقیق پزشک است.",
        ),
      )
    }

    val sedatingOverlap = uniqueIds.filter { it in SEDATING_OR_ANTICHOLINERGIC_IDS }
    if (sedatingOverlap.size >= 2) {
      alerts.add(
        PharmacotherapyRegimenAlert(
          code = "ANTICHOLINERGIC_SEDATIVE_STACK",
          severity = RegimenAlertSeverity.HIGH,
          involvedIds = sedatingOverlap,
          titleFa = "تجمع اثر خواب‌آوری و/یا آنتی‌کولینرژیک",
          detailFa = "هم‌زمانی بیش از یک آنتی‌هیستامین یا ضداسپاسم می‌تواند خواب‌آلودگی شدید، بی‌قراری پارادوکس، خشکی دهان، تاکی‌کاردی و در خردسالان خطر تنفسی ایجاد کند.",
        ),
      )
    }

    if ("prednisolone-oral" in set && "ibuprofen" in set) {
      alerts.add(
        PharmacotherapyRegimenAlert(
          code = "STEROID_NSAID_GI_RISK",
          severity = RegimenAlertSeverity.MODERATE,
          involvedIds = listOf("prednisolone-oral", "ibuprofen"),
          titleFa = "افزایش خطر تحریک گوارشی (پردنیزولون خوراکی + ایبوپروفن)",
          detailFa = "مصرف هم‌زمان کورتیکواستروئید سیستمیک با NSAID خطر تحریک یا خونریزی گوارشی را بالا می‌برد؛ در صورت نیاز تب‌بر جایگزین با پزشک بررسی شود.",
        ),
      )
    }

    if ("salbutamol-inhaled" in set && ("hyoscine-butylbromide" in set || "dicyclomine" in set)) {
      val anti = if ("dicyclomine" in set) "dicyclomine" else "hyoscine-butylbromide"
      alerts.add(
        PharmacotherapyRegimenAlert(
          code = "TACHYCARDIA_STACK",
          severity = RegimenAlertSeverity.MODERATE,
          involvedIds = listOf("salbutamol-inhaled", anti),
          titleFa = "احتمال تشدید تپش قلب (سالبوتامول + آنتی‌کولینرژیک)",
          detailFa = "هم‌زمانی بتاآگونیست استنشاقی و داروی آنتی‌کولینرژیک می‌تواند ضربان قلب کودک را به‌طور تجمعی افزایش دهد.",
        ),
      )
    }

    if ("dicyclomine" in set) {
      alerts.add(
        PharmacotherapyRegimenAlert(
          code = "DICYCLOMINE_INFANT_HAZARD",
          severity = RegimenAlertSeverity.HIGH,
          involvedIds = listOf("dicyclomine"),
          titleFa = "هشدار مطلق سنی دی‌سیکلومین در شیرخواران زیر ۶ ماه",
          detailFa = "دی‌سیکلومین در شیرخواران زیر ۶ ماه به‌طور مطلق منع مصرف دارد (گزارش آپنه، تشنج و مرگ در بروشور FDA).",
        ),
      )
    }

    if ("montelukast" in set) {
      alerts.add(
        PharmacotherapyRegimenAlert(
          code = "MONTELUKAST_NEUROPSYCHIATRIC_COUNSELING",
          severity = RegimenAlertSeverity.MODERATE,
          involvedIds = listOf("montelukast"),
          titleFa = "یادآور مشاوره اجباری هشدار جعبه سیاه مونته‌لوکاست",
          detailFa = "پیش از تحویل مونته‌لوکاست، به والدین درباره پایش کابوس شبانه، بدخوابی، بی‌قراری، پرخاشگری یا تغییر خلق کودک اطلاع‌رسانی شود (FDA Boxed Warning).",
        ),
      )
    }

    return PharmacotherapyRegimenCheckResult(
      selectedIds = uniqueIds,
      alerts = alerts,
      disclaimerFa = REGIMEN_CHECK_DISCLAIMER_FA,
    )
  }

  fun computeEntryFingerprint(entry: PharmacotherapyEntry): String {
    // Same UTF-8 byte-length framing and order as the web implementation.
    val fields = listOf(
      entry.id,
      entry.genericName,
      entry.genericNameFa,
      entry.brandNameContextFa,
      entry.pharmacologicClass,
      entry.mechanismOfAction,
      entry.indication,
      entry.pediatricDosing,
      entry.weightBasedDosing,
      entry.maximumSingleDose,
      entry.maximumDailyDose,
      entry.frequency,
      entry.duration,
      entry.minimumAge,
      entry.contraindications,
      entry.precautions,
      entry.renalAdjustment,
      entry.hepaticAdjustment,
      entry.drugInteractions,
      entry.adverseEffects,
      entry.monitoring,
      entry.administration,
      entry.storage,
      entry.counseling,
      entry.offLabelStatus,
      entry.evidenceSource.publisher,
      entry.evidenceSource.url,
      entry.evidenceSource.section,
      entry.evidenceSource.retrievedOn,
      entry.evidenceRevision,
      entry.clinicalReviewStatus,
    )
    val canonical = "mano-pharmacotherapy-v2:" + fields.joinToString("") { value ->
      value.toByteArray(Charsets.UTF_8).size.toString() + ":" + value
    }
    val digest = MessageDigest.getInstance("SHA-256").digest(canonical.toByteArray(Charsets.UTF_8))
    return digest.joinToString("") { "%02x".format(it) }
  }

  fun isSignOffCurrent(
    record: ClinicalSignOffRecord?,
    entry: PharmacotherapyEntry,
    kbRevision: String,
  ): Boolean {
    if (record == null) return false
    return record.drugId == entry.id &&
      record.kbRevision == kbRevision &&
      record.contentFingerprint == computeEntryFingerprint(entry)
  }

  fun buildSignOffAuditText(
    entry: PharmacotherapyEntry,
    record: ClinicalSignOffRecord,
    kbRevision: String,
  ): String {
    val current = isSignOffCurrent(record, entry, kbRevision)
    val decisionFa =
      if (record.decision == ClinicalSignOffDecision.APPROVED_BY_CLINICIAN) {
        "تأیید بالینی برای ارتقا به مرحله بعدی حاکمیت"
      } else {
        "نیازمند اصلاح پیش از تأیید"
      }
    val licenseSuffix = if (record.reviewerLicenseId.isNotBlank()) " · کد نظام: ${record.reviewerLicenseId}" else ""
    return listOf(
      "برگه ممیزی امضای بازبینی بالینی — مانو کید (مخصوص تیم داروسازی و حاکمیت بالینی)",
      "دارو: ${entry.genericNameFa} (${entry.genericName}) [${entry.id}]",
      "نسخه پایگاه دانش: ${record.kbRevision} | وضعیت اعتبار امضا: ${if (current) "معتبر برای همین نسخه" else "منقضی (محتوا تغییر کرده و نیازمند بازبینی مجدد است)"}",
      "تصمیم بازبین: $decisionFa",
      "بازبین: ${record.reviewerNameFa} (${record.reviewerRoleFa})$licenseSuffix",
      "تاریخ ثبت امضا: ${record.signedAtLabelFa} (${record.signedAtIso})",
      "اثرانگشت SHA-256 محتوا: ${record.contentFingerprint}",
      "یادداشت بالینی بازبین: ${record.reviewNoteFa.ifBlank { "—" }}",
      "یادداشت ایمنی: این امضا جهت قفل و ممیزی نسخه ثبت شده و به‌تنهایی باعث انتشار خودکار برای خانواده نمی‌شود.",
    ).joinToString("\n")
  }
}

enum class RegimenAlertSeverity {
  HIGH,
  MODERATE,
}

data class PharmacotherapyRegimenAlert(
  val code: String,
  val severity: RegimenAlertSeverity,
  val involvedIds: List<String>,
  val titleFa: String,
  val detailFa: String,
)

data class PharmacotherapyRegimenCheckResult(
  val selectedIds: List<String>,
  val alerts: List<PharmacotherapyRegimenAlert>,
  val disclaimerFa: String,
)

@Serializable
enum class ClinicalSignOffDecision {
  APPROVED_BY_CLINICIAN,
  CHANGES_REQUESTED,
}

@Serializable
data class ClinicalSignOffRecord(
  val id: String,
  val drugId: String,
  val kbRevision: String,
  val contentFingerprint: String,
  val reviewerNameFa: String,
  val reviewerRoleFa: String,
  val reviewerLicenseId: String = "",
  val decision: ClinicalSignOffDecision,
  val reviewNoteFa: String = "",
  val signedAtIso: String,
  val signedAtLabelFa: String,
)

