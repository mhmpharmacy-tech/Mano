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

  const val REGIMEN_CHECK_DISCLAIMER_FA: String =
    "نبود هشدار در این بررسی‌گر محدود ۲۰ دارویی به‌معنای نبود تداخل دارویی، تداخل با مکمل‌ها/فرآورده‌های ترکیبی یا ایمن بودن نسخه نیست؛ ارزیابی جامع بر عهده داروساز و پزشک است."

  private val SEDATING_OR_ANTICHOLINERGIC_IDS =
    setOf("diphenhydramine", "cetirizine", "ketotifen", "dicyclomine", "hyoscine-butylbromide")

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

    if ("cefixime" in set && ("amoxicillin" in set || "amoxicillin-clavulanate" in set)) {
      val partner = if ("amoxicillin-clavulanate" in set) "amoxicillin-clavulanate" else "amoxicillin"
      alerts.add(
        PharmacotherapyRegimenAlert(
          code = "DUAL_BETA_LACTAM",
          severity = RegimenAlertSeverity.MODERATE,
          involvedIds = listOf("cefixime", partner),
          titleFa = "هم‌زمانی دو آنتی‌بیوتیک بتالاکتام (سفیکسیم + آموکسی‌سیلین/کوآموکسی‌کلاو)",
          detailFa = "مصرف هم‌زمان دو آنتی‌بیوتیک بتالاکتام خوراکی معمولاً غیرضروری و نیازمند بازبینی فوری اندیکاسیون و نسخه توسط پزشک/داروساز است.",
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

    return PharmacotherapyRegimenCheckResult(
      selectedIds = uniqueIds,
      alerts = alerts,
      disclaimerFa = REGIMEN_CHECK_DISCLAIMER_FA,
    )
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

