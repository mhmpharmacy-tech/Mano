package com.example.domain.util

import com.example.domain.model.ChildProfileDemo
import com.example.domain.model.DoctorVisitDraft
import com.example.domain.model.GrowthMeasurement
import com.example.domain.model.PediatricTreatmentPlan
import com.example.domain.model.SavedLabReviewRecord
import com.example.domain.model.SavedSyrupScan
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

enum class ChildG6pdStatus(val id: String, val shortLabelFa: String) {
  UNKNOWN("unknown", "نامشخص (نیازمند بررسی)"),
  CONFIRMED_DEFICIENT("confirmed_deficient", "مبتلا به فاویسم (G6PD)"),
  NONE_REPORTED("none_reported", "گزارش نشده توسط والد"),
  ;

  companion object {
    fun fromId(raw: String?): ChildG6pdStatus =
      entries.firstOrNull { it.id == raw } ?: UNKNOWN
  }
}

enum class AllergyWarningStatus {
  REPORTED,
  NONE_REPORTED,
  UNKNOWN_VERIFY,
}

enum class WarningBadgeTone {
  CRITICAL_DANGER,
  CAUTION_VERIFY,
  NEUTRAL_SELF_REPORTED,
}

data class ClinicalWarningBadge(
  val codeEn: String,
  val titleFa: String,
  val detailFa: String,
  val tone: WarningBadgeTone,
  val itemsFa: List<String> = emptyList(),
)

data class VisitSheetKeyValue(
  val labelFa: String,
  val valueFa: String,
)

data class ClinicalVisitSheetData(
  val generatedAtLabelFa: String,
  val childAliasFa: String,
  val ageDisplayFa: String,
  val weightDisplayFa: String,
  val heightDisplayFa: String,
  val headCircumferenceDisplayFa: String = "ثبت نشده",
  val g6pdStatusEffective: ChildG6pdStatus,
  val g6pdAutoDetectedFromText: Boolean,
  val g6pdBadge: ClinicalWarningBadge,
  val allergyStatus: AllergyWarningStatus,
  val allergyBadge: ClinicalWarningBadge,
  val activeRedFlagTitleFa: String?,
  val activeRedFlagBodyFa: String?,
  val latestFeverFa: String,
  val peakFever24hFa: String?,
  val recentDoseLinesFa: List<String>,
  val antipyreticCountSummaryFa: String?,
  val currentMedsFa: String,
  val treatmentPlanLinesFa: List<String>,
  val growthSummaryLinesFa: List<String> = emptyList(),
  val syrupScanLinesFa: List<String>,
  val labSummaryLinesFa: List<String>,
  val consultationNoteLinesFa: List<String>,
  val disclaimerFa: String,
  val plainTextFa: String,
) {
  val identityFields: List<VisitSheetKeyValue>
    get() = listOf(
      VisitSheetKeyValue("نام مستعار کودک", childAliasFa),
      VisitSheetKeyValue("سن / رده سنی", ageDisplayFa),
      VisitSheetKeyValue("وزن ثبت‌شده", weightDisplayFa),
      VisitSheetKeyValue("قد ثبت‌شده", heightDisplayFa),
      VisitSheetKeyValue("دور سر ثبت‌شده", headCircumferenceDisplayFa),
    )
}

object ClinicalVisitSheetEngine {
  const val CLINICAL_DISCLAIMER_FA =
    "این برگه صرفاً خلاصه خوداظهاری والدین برای تسهیل ویزیت پزشک یا داروساز است و جایگزین معاینه، تشخیص یا نسخه پزشکی نیست. مقادیر خالی به‌معنای «نامشخص / نیازمند بررسی» هستند و پیش از تجویز باید دوباره تأیید شوند."

  private val g6pdKeywords = listOf(
    "فاویسم",
    "فاویزم",
    "g6pd",
    "g-6-pd",
    "favism",
    "باقلا",
    "گلوکز ۶ فسفات",
    "گلوکز 6 فسفات",
  )

  private val unknownAllergyTokens = setOf(
    "",
    "-",
    "—",
    "ثبت نشده",
    "ثبت‌نشده",
    "نامشخص",
    "نمیدانم",
    "نمی‌دانم",
    "بررسی نشده",
    "unknown",
    "n/a",
    "na",
  )

  private val noneAllergyTokens = setOf(
    "ندارد",
    "نداریم",
    "خیر",
    "هیچ",
    "هیچکدام",
    "هیچ‌کدام",
    "حساسیت ندارد",
    "بدون حساسیت",
    "موردی ندارد",
    "none",
    "no",
    "nkda",
    "nka",
    "no known allergies",
    "no known drug allergies",
  )

  fun containsG6pdSignal(vararg texts: String?): Boolean {
    val combined =
      texts
        .filterNotNull()
        .joinToString(" ")
        .lowercase(Locale.ROOT)
        .replace('ي', 'ی')
        .replace('ك', 'ک')
    return g6pdKeywords.any { keyword -> combined.contains(keyword) }
  }

  fun classifyAllergies(rawAllergiesFa: String?): Pair<AllergyWarningStatus, List<String>> {
    val trimmed = rawAllergiesFa?.trim().orEmpty()
    val normalized =
      trimmed
        .lowercase(Locale.ROOT)
        .replace('ي', 'ی')
        .replace('ك', 'ک')
        .replace(Regex("""\s+"""), " ")

    if (normalized in unknownAllergyTokens) {
      return AllergyWarningStatus.UNKNOWN_VERIFY to emptyList()
    }
    if (normalized in noneAllergyTokens) {
      return AllergyWarningStatus.NONE_REPORTED to emptyList()
    }

    val tokens =
      trimmed
        .split('،', ',', ';', '؛', '/', '+', '\n')
        .map { it.trim() }
        .filter { it.isNotEmpty() }
        .distinct()

    if (tokens.isEmpty()) {
      return AllergyWarningStatus.UNKNOWN_VERIFY to emptyList()
    }
    return AllergyWarningStatus.REPORTED to tokens
  }

  fun build(
    profile: ChildProfileDemo?,
    g6pdStatus: ChildG6pdStatus,
    timelineSnapshot: FeverDoseTimelineSnapshot,
    treatmentPlan: PediatricTreatmentPlan? = null,
    heightCmText: String = "",
    birthDateEpochMs: Long? = null,
    growthHistory: List<GrowthMeasurement> = emptyList(),
    recentSyrupScans: List<SavedSyrupScan> = emptyList(),
    recentLabReviews: List<SavedLabReviewRecord> = emptyList(),
    recentVisitDrafts: List<DoctorVisitDraft> = emptyList(),
    nowMs: Long = System.currentTimeMillis(),
  ): ClinicalVisitSheetData {
    val timestampFormat = SimpleDateFormat("yyyy/MM/dd · HH:mm", Locale.US)
    val generatedAtLabelFa = PersianNormalizer.toPersianDigits(timestampFormat.format(Date(nowMs)))

    val childAliasFa = profile?.aliasFa?.trim()?.takeIf { it.isNotEmpty() } ?: "نامشخص (ثبت‌نشده)"
    val exactAgeMonths =
      profile?.ageMonthsExact
        ?: LiquidDoseVisualizerEngine.initialAgeMonthsFromProfile(profile, birthDateEpochMs, nowMs)
    val ageDisplayFa =
      when {
        exactAgeMonths != null && exactAgeMonths >= 24 -> {
          val years = exactAgeMonths / 12
          val remMonths = exactAgeMonths % 12
          val yearsFa = PersianNormalizer.toPersianDigits(years.toString())
          if (remMonths == 0) "$yearsFa سال"
          else "$yearsFa سال و ${PersianNormalizer.toPersianDigits(remMonths.toString())} ماه"
        }
        exactAgeMonths != null -> "${PersianNormalizer.toPersianDigits(exactAgeMonths.toString())} ماه"
        !profile?.birthDateOrAgeFa.isNullOrBlank() ->
          PersianNormalizer.toPersianDigits(profile?.birthDateOrAgeFa?.trim().orEmpty())
        profile?.ageBand != null -> "${profile.ageBand.labelFa} (${profile.ageBand.rangeFa})"
        else -> "نامشخص — نیازمند بررسی"
      }

    val latestGrowthWeight = growthHistory.filter { it.weightKg > 0.0 }.maxByOrNull { it.recordedAtMs }
    val latestGrowthHeight = growthHistory.filter { (it.heightCm ?: 0.0) > 0.0 }.maxByOrNull { it.recordedAtMs }
    val latestGrowthHeadCirc = growthHistory.filter { (it.headCircumferenceCm ?: 0.0) > 0.0 }.maxByOrNull { it.recordedAtMs }

    val cleanWeight = profile?.weightKgText?.trim().orEmpty()
    val cleanWeightDate = profile?.weightDateFa?.trim().orEmpty()
    val weightDisplayFa =
      if (cleanWeight.isNotEmpty()) {
        val kgLabel = "${PersianNormalizer.toPersianDigits(cleanWeight)} کیلوگرم"
        if (cleanWeightDate.isNotEmpty()) "$kgLabel (تاریخ: ${PersianNormalizer.toPersianDigits(cleanWeightDate)})"
        else kgLabel
      } else if (latestGrowthWeight != null) {
        val wStr = FeverDoseCalculatorEngine.formatPersianDecimal(latestGrowthWeight.weightKg.toFloat())
        "$wStr کیلوگرم (ثبت‌شده در تاریخچه رشد)"
      } else {
        "نامشخص — نیازمند توزین"
      }

    val cleanHeight = heightCmText.trim()
    val heightDisplayFa =
      if (cleanHeight.isNotEmpty()) {
        "${PersianNormalizer.toPersianDigits(cleanHeight)} سانتی‌متر"
      } else if (latestGrowthHeight?.heightCm != null) {
        val hStr = FeverDoseCalculatorEngine.formatPersianDecimal(latestGrowthHeight.heightCm.toFloat())
        "$hStr سانتی‌متر (ثبت‌شده در تاریخچه رشد)"
      } else {
        "نامشخص"
      }

    val headCircumferenceDisplayFa =
      latestGrowthHeadCirc?.headCircumferenceCm?.let { hc ->
        val hcStr = FeverDoseCalculatorEngine.formatPersianDecimal(hc.toFloat())
        val dateSuffix = if (latestGrowthHeadCirc.recordedAtMs > 0L) {
          " (${VaccinationScheduleEngine.formatPersianDate(latestGrowthHeadCirc.recordedAtMs)})"
        } else {
          ""
        }
        "$hcStr سانتی‌متر$dateSuffix"
      } ?: "ثبت نشده"

    // Fail-safe G6PD detection: explicit CONFIRMED_DEFICIENT or text signal in allergies/meds
    val g6pdSignalInText = containsG6pdSignal(profile?.allergiesFa, profile?.currentMedsFa)
    val effectiveG6pd =
      if (g6pdStatus == ChildG6pdStatus.CONFIRMED_DEFICIENT || g6pdSignalInText) {
        ChildG6pdStatus.CONFIRMED_DEFICIENT
      } else {
        g6pdStatus
      }
    val g6pdAutoDetected = g6pdStatus != ChildG6pdStatus.CONFIRMED_DEFICIENT && g6pdSignalInText

    val g6pdBadge =
      when (effectiveG6pd) {
        ChildG6pdStatus.CONFIRMED_DEFICIENT ->
          ClinicalWarningBadge(
            codeEn = "G6PD ALERT",
            titleFa = "هشدار حیاتی فاویسم (کمبود آنزیم G6PD)",
            detailFa =
              if (g6pdAutoDetected) {
                "در سوابق کودک نشانه فاویسم/G6PD ثبت شده است. داروهای همولیززا (از جمله کوتریموکسازول، نیتروفورانتوئین، آسپرین/سالیسیلات و نفتالین) ممنوع‌اند؛ پیش از هر تجویز بررسی شود."
              } else {
                "کودک مبتلا به فاویسم (کمبود G6PD) است. پیش از تجویز هر دارو یا مکمل، فهرست داروهای همولیززا بررسی شود."
              },
            tone = WarningBadgeTone.CRITICAL_DANGER,
            itemsFa = listOf("تأیید ایمنی همولیز پیش از تجویز", "پرهیز از داروهای اکسیدان ممنوع"),
          )
        ChildG6pdStatus.UNKNOWN ->
          ClinicalWarningBadge(
            codeEn = "G6PD UNKNOWN",
            titleFa = "وضعیت فاویسم (G6PD): نامشخص",
            detailFa = "وضعیت فاویسم در پرونده ثبت نشده است؛ پیش از تجویز داروهای حساس از والدین استعلام شود.",
            tone = WarningBadgeTone.CAUTION_VERIFY,
          )
        ChildG6pdStatus.NONE_REPORTED ->
          ClinicalWarningBadge(
            codeEn = "G6PD SELF-REPORT",
            titleFa = "فاویسم (G6PD): توسط والد گزارش نشده",
            detailFa = "والدین ابتلا به فاویسم گزارش نکرده‌اند؛ در صورت نیاز بالینی به‌صورت حضوری تأیید شود.",
            tone = WarningBadgeTone.NEUTRAL_SELF_REPORTED,
          )
      }

    val (allergyStatus, allergyTokens) = classifyAllergies(profile?.allergiesFa)
    val allergyBadge =
      when (allergyStatus) {
        AllergyWarningStatus.REPORTED ->
          ClinicalWarningBadge(
            codeEn = "ALLERGY ALERT",
            titleFa = "هشدار حساسیت ثبت‌شده",
            detailFa = "پیش از تجویز دارو، آنتی‌بیوتیک یا فرآورده، تداخل با حساسیت‌های زیر بررسی شود:",
            tone = WarningBadgeTone.CRITICAL_DANGER,
            itemsFa = allergyTokens,
          )
        AllergyWarningStatus.UNKNOWN_VERIFY ->
          ClinicalWarningBadge(
            codeEn = "ALLERGY UNKNOWN",
            titleFa = "حساسیت دارویی و غذایی: نامشخص",
            detailFa = "اطلاعاتی ثبت نشده است؛ نبودن متن به‌معنای نداشتن حساسیت نیست و نیازمند پرسش حضوری است.",
            tone = WarningBadgeTone.CAUTION_VERIFY,
          )
        AllergyWarningStatus.NONE_REPORTED ->
          ClinicalWarningBadge(
            codeEn = "NKDA SELF-REPORT",
            titleFa = "حساسیت دارویی: گزارش نشده (NKDA)",
            detailFa = "والدین حساسیتی گزارش نکرده‌اند؛ این مورد جایگزین پرسش پزشک در ویزیت نیست.",
            tone = WarningBadgeTone.NEUTRAL_SELF_REPORTED,
          )
      }

    val highFeverAlert = FeverDoseTimelineEngine.evaluateHighFeverAlert(timelineSnapshot, profile)
    val latestTemp = timelineSnapshot.tempPoints.lastOrNull()
    val latestFeverFa =
      if (latestTemp != null) {
        val site = latestTemp.siteFa.takeIf { it.isNotBlank() }?.let { " ($it)" } ?: ""
        "${FeverDoseTimelineEngine.formatTempC(latestTemp.tempCelsius)} · ساعت ${PersianNormalizer.toPersianDigits(latestTemp.timeLabelFa)}$site"
      } else {
        "در ۲۴ ساعت اخیر تب ثبت نشده است"
      }

    val peakFever24hFa = timelineSnapshot.peakTemp24h?.let { FeverDoseTimelineEngine.formatTempC(it) }

    val recentDoseLinesFa =
      timelineSnapshot.dosePoints
        .asReversed()
        .take(6)
        .map { dose ->
          val amount = dose.volumeMlText.takeIf { it.isNotBlank() }?.let { " (${PersianNormalizer.toPersianDigits(it)})" } ?: ""
          val time = PersianNormalizer.toPersianDigits(dose.givenAtLabelFa)
          "${dose.medicationNameFa}$amount · ساعت $time"
        }

    val antipyreticCountSummaryFa =
      if (timelineSnapshot.doseCount24h > 0) {
        buildList {
          if (timelineSnapshot.acetaminophenCount24h > 0) {
            add("استامینوفن: ${PersianNormalizer.toPersianDigits(timelineSnapshot.acetaminophenCount24h.toString())} نوبت")
          }
          if (timelineSnapshot.ibuprofenCount24h > 0) {
            add("ایبوپروفن: ${PersianNormalizer.toPersianDigits(timelineSnapshot.ibuprofenCount24h.toString())} نوبت")
          }
          if (isEmpty()) {
            add("مجموع نوبت‌های ثبت‌شده ۲۴س: ${PersianNormalizer.toPersianDigits(timelineSnapshot.doseCount24h.toString())} نوبت")
          }
        }.joinToString(" · ")
      } else {
        null
      }

    val currentMedsFa = profile?.currentMedsFa?.trim()?.takeIf { it.isNotEmpty() } ?: "نامشخص / ثبت‌نشده"

    val treatmentPlanLinesFa =
      treatmentPlan?.medications.orEmpty().take(8).map { med ->
        val form = med.form.labelFa
        val dose = med.doseAmountFa.takeIf { it.isNotBlank() }?.let { " · مقدار: ${PersianNormalizer.toPersianDigits(it)}" } ?: ""
        val schedule = med.scheduleLabelFa.takeIf { it.isNotBlank() }?.let { " · ${PersianNormalizer.toPersianDigits(it)}" } ?: ""
        "${med.nameWithStrengthFa} ($form)$dose$schedule"
      }

    val growthSummaryLinesFa =
      growthHistory
        .sortedByDescending { it.recordedAtMs }
        .take(5)
        .map { entry ->
          val datePrefix =
            if (entry.recordedAtMs > 0L) "${VaccinationScheduleEngine.formatPersianDate(entry.recordedAtMs)}: "
            else ""
          "$datePrefix${entry.summaryFa()}"
        }

    val syrupScanLinesFa =
      recentSyrupScans.take(4).map { scan ->
        val conc = scan.concentrationDisplayFa.takeIf { it.isNotBlank() }?.let { " — $it" } ?: ""
        val verifiedTag = if (scan.confirmedByParent) " (تأیید والد)" else ""
        "${scan.drugNameFa}$conc$verifiedTag"
      }

    val labSummaryLinesFa =
      recentLabReviews.take(3).map { lab ->
        val date = lab.labDateFa.takeIf { it.isNotBlank() }?.let { " · ${PersianNormalizer.toPersianDigits(it)}" } ?: ""
        "${lab.panelTitleFa}$date: ${lab.headlineFa}"
      }

    val consultationNoteLinesFa =
      recentVisitDrafts.take(3).map { draft ->
        val rawBody = draft.parentNoteFa.takeIf { it.isNotBlank() } ?: draft.draftTextFa
        val bodyPreview = rawBody.trim().replace(Regex("""\s+"""), " ").take(180)
        val dateSuffix = draft.createdAtLabelFa.takeIf { it.isNotBlank() }?.let { " ($it)" } ?: ""
        "${draft.titleFa}$dateSuffix: $bodyPreview"
      }

    val plainTextFa =
      buildString {
        appendLine("برگه خلاصه بالینی ویزیت کودک — مانو کید")
        appendLine("تاریخ تنظیم: $generatedAtLabelFa")
        appendLine("----------------------------------------")
        appendLine("[${g6pdBadge.codeEn}] ${g6pdBadge.titleFa}: ${g6pdBadge.detailFa}")
        val allergyItemsSuffix = if (allergyBadge.itemsFa.isNotEmpty()) " (${allergyBadge.itemsFa.joinToString("، ")})" else ""
        appendLine("[${allergyBadge.codeEn}] ${allergyBadge.titleFa}$allergyItemsSuffix: ${allergyBadge.detailFa}")
        if (highFeverAlert != null) {
          appendLine("[RED FLAG] ${highFeverAlert.titleFa}: ${highFeverAlert.bodyFa}")
        }
        appendLine("----------------------------------------")
        appendLine("کودک: $childAliasFa | سن: $ageDisplayFa")
        appendLine("وزن: $weightDisplayFa | قد: $heightDisplayFa | دور سر: $headCircumferenceDisplayFa")
        appendLine("داروهای فعلی پروفایل: $currentMedsFa")
        appendLine("تب ۲۴ ساعت اخیر: $latestFeverFa${peakFever24hFa?.let { " (بیشینه: $it)" } ?: ""}")
        if (antipyreticCountSummaryFa != null) {
          appendLine("تعداد نوبت‌های ۲۴ ساعت اخیر: $antipyreticCountSummaryFa")
        }
        if (recentDoseLinesFa.isNotEmpty()) {
          appendLine("نوبت‌های ثبت‌شده تب‌بر:")
          recentDoseLinesFa.forEach { appendLine("• $it") }
        }
        if (treatmentPlanLinesFa.isNotEmpty()) {
          appendLine("برنامه درمانی ثبت‌شده:")
          treatmentPlanLinesFa.forEach { appendLine("• $it") }
        }
        if (growthSummaryLinesFa.isNotEmpty()) {
          appendLine("روند رشد و دور سر اخیر:")
          growthSummaryLinesFa.forEach { appendLine("• $it") }
        }
        if (syrupScanLinesFa.isNotEmpty()) {
          appendLine("بطری‌های اسکن‌شده اخیر:")
          syrupScanLinesFa.forEach { appendLine("• $it") }
        }
        if (labSummaryLinesFa.isNotEmpty()) {
          appendLine("خلاصه آزمایش‌های ثبت‌شده:")
          labSummaryLinesFa.forEach { appendLine("• $it") }
        }
        if (consultationNoteLinesFa.isNotEmpty()) {
          appendLine("یادداشت‌ها و پیش‌نویس‌های ویزیت:")
          consultationNoteLinesFa.forEach { appendLine("• $it") }
        }
        appendLine("----------------------------------------")
        append(CLINICAL_DISCLAIMER_FA)
      }

    return ClinicalVisitSheetData(
      generatedAtLabelFa = generatedAtLabelFa,
      childAliasFa = childAliasFa,
      ageDisplayFa = ageDisplayFa,
      weightDisplayFa = weightDisplayFa,
      heightDisplayFa = heightDisplayFa,
      headCircumferenceDisplayFa = headCircumferenceDisplayFa,
      g6pdStatusEffective = effectiveG6pd,
      g6pdAutoDetectedFromText = g6pdAutoDetected,
      g6pdBadge = g6pdBadge,
      allergyStatus = allergyStatus,
      allergyBadge = allergyBadge,
      activeRedFlagTitleFa = highFeverAlert?.titleFa,
      activeRedFlagBodyFa = highFeverAlert?.bodyFa,
      latestFeverFa = latestFeverFa,
      peakFever24hFa = peakFever24hFa,
      recentDoseLinesFa = recentDoseLinesFa,
      antipyreticCountSummaryFa = antipyreticCountSummaryFa,
      currentMedsFa = currentMedsFa,
      treatmentPlanLinesFa = treatmentPlanLinesFa,
      growthSummaryLinesFa = growthSummaryLinesFa,
      syrupScanLinesFa = syrupScanLinesFa,
      labSummaryLinesFa = labSummaryLinesFa,
      consultationNoteLinesFa = consultationNoteLinesFa,
      disclaimerFa = CLINICAL_DISCLAIMER_FA,
      plainTextFa = plainTextFa,
    )
  }
}
