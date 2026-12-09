package com.example.domain.util

import com.example.data.FeverLogCloud
import com.example.data.MedicationDoseLogCloud
import com.example.domain.model.AgeBand
import com.example.domain.model.ChildProfileDemo
import com.example.domain.model.MedicationMonograph
import com.example.ui.components.AlertSeverity
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import kotlin.math.roundToInt
import kotlinx.serialization.Serializable

object FeverDoseCalculatorEngine {
  fun formatPersianDecimal(value: Float): String {
    val rounded = (value * 10f).roundToInt() / 10f
    val raw = if (rounded % 1f == 0f) rounded.toInt().toString() else String.format(Locale.US, "%.1f", rounded)
    return PersianNormalizer.toPersianDigits(raw)
  }
}

enum class LiquidFormulationId(
  val id: String,
  val titleFa: String,
  val shortTagFa: String,
  val ingredientKey: String,
  val mgPerMl: Float,
  val mgAmount: Double,
  val perMlAmount: Double,
  val maxSyringeMl: Float,
  val minSafeAgeMonths: Int,
  val doseMgPerKg: Float,
  val minMgPerKg: Float,
  val maxMgPerKg: Float,
) {
  ACETAMINOPHEN_DROPS_100(
    id = "acetaminophen_drops_100",
    titleFa = "قطره استامینوفن ۱۰۰ میلی‌گرم / ۱ میلی‌لیتر",
    shortTagFa = "قطره ۱۰۰mg/1mL",
    ingredientKey = "ACETAMINOPHEN",
    mgPerMl = 100f,
    mgAmount = 100.0,
    perMlAmount = 1.0,
    maxSyringeMl = 3f,
    minSafeAgeMonths = 3,
    doseMgPerKg = 12.5f,
    minMgPerKg = 10f,
    maxMgPerKg = 15f,
  ),
  ACETAMINOPHEN_SYRUP_120_5(
    id = "acetaminophen_syrup_120_5",
    titleFa = "شربت استامینوفن ۱۲۰ میلی‌گرم / ۵ میلی‌لیتر",
    shortTagFa = "شربت ۱۲۰mg/5mL",
    ingredientKey = "ACETAMINOPHEN",
    mgPerMl = 24f,
    mgAmount = 120.0,
    perMlAmount = 5.0,
    maxSyringeMl = 10f,
    minSafeAgeMonths = 3,
    doseMgPerKg = 12.5f,
    minMgPerKg = 10f,
    maxMgPerKg = 15f,
  ),
  ACETAMINOPHEN_SYRUP_160_5(
    id = "acetaminophen_syrup_160_5",
    titleFa = "شربت استامینوفن ۱۶۰ میلی‌گرم / ۵ میلی‌لیتر",
    shortTagFa = "شربت ۱۶۰mg/5mL",
    ingredientKey = "ACETAMINOPHEN",
    mgPerMl = 32f,
    mgAmount = 160.0,
    perMlAmount = 5.0,
    maxSyringeMl = 10f,
    minSafeAgeMonths = 3,
    doseMgPerKg = 12.5f,
    minMgPerKg = 10f,
    maxMgPerKg = 15f,
  ),
  IBUPROFEN_SYRUP_100_5(
    id = "ibuprofen_syrup_100_5",
    titleFa = "سوسپانسیون ایبوپروفن ۱۰۰ میلی‌گرم / ۵ میلی‌لیتر",
    shortTagFa = "ایبوپروفن ۱۰۰mg/5mL",
    ingredientKey = "IBUPROFEN",
    mgPerMl = 20f,
    mgAmount = 100.0,
    perMlAmount = 5.0,
    maxSyringeMl = 10f,
    minSafeAgeMonths = 6,
    doseMgPerKg = 7.5f,
    minMgPerKg = 5f,
    maxMgPerKg = 10f,
  ),
  CETIRIZINE_SYRUP_5_5(
    id = "cetirizine_syrup_5_5",
    titleFa = "شربت ستیریزین ۵ میلی‌گرم / ۵ میلی‌لیتر",
    shortTagFa = "ستیریزین ۵mg/5mL",
    ingredientKey = "CETIRIZINE",
    mgPerMl = 1f,
    mgAmount = 5.0,
    perMlAmount = 5.0,
    maxSyringeMl = 10f,
    minSafeAgeMonths = 24,
    doseMgPerKg = 0.2f,
    minMgPerKg = 0.15f,
    maxMgPerKg = 0.25f,
  ),
  ;

  val shortLabelFa: String get() = shortTagFa
  val concentrationLabelFa: String get() = titleFa
  val maxSyringeScaleMl: Float get() = maxSyringeMl
  val intervalFa: String
    get() =
      when (this) {
        ACETAMINOPHEN_DROPS_100,
        ACETAMINOPHEN_SYRUP_120_5,
        ACETAMINOPHEN_SYRUP_160_5 -> "فاصله و سقف روزانه مطابق برچسب فرآورده و دستور داروساز/پزشک"
        IBUPROFEN_SYRUP_100_5 -> "هر ۶ تا ۸ ساعت همراه با شیر یا غذا (زیر ۶ ماه ممنوع)"
        CETIRIZINE_SYRUP_5_5 -> "روزی یک نوبت طبق دستور پزشک (قطره ایران ۱۰ mg/mL و ۱۰ برابر غلیظ‌تر از شربت است)"
      }
}

data class ClinicalDoseCalculationResult(
  val formulation: LiquidFormulationId,
  val isBlocked: Boolean,
  val isWeightBased: Boolean,
  val recommendedMl: Float,
  val minSafeMl: Float,
  val maxSafeMl: Float,
  val recommendedMg: Float,
  val alertSeverity: AlertSeverity,
  val alertTitleFa: String,
  val alertBodyFa: String,
)

object LiquidDoseVisualizerEngine {
  fun formatMl(value: Float): String = "${FeverDoseCalculatorEngine.formatPersianDecimal(value)} mL"

  fun parseAgeMonthsFromText(raw: String): Int? {
    val clean = PersianNormalizer.toAsciiDigits(raw).trim()
    // A plain integer is an explicit month entry; a range or prose is not.
    if (clean.matches(Regex("""[0-9]{1,3}"""))) return clean.toIntOrNull()?.takeIf { it in 0..144 }
    val parts = Regex("""(?:(\d{1,2})\s*سال)?(?:\s*(?:و\s*)?(\d{1,3})\s*ماه)?""").matchEntire(clean) ?: return null
    if (parts.groupValues[1].isEmpty() && parts.groupValues[2].isEmpty()) return null
    val years = parts.groupValues[1].toIntOrNull() ?: 0
    val months = parts.groupValues[2].toIntOrNull() ?: 0
    if (parts.groupValues[1].isNotEmpty() && months !in 0..11) return null
    if (parts.groupValues[1].isEmpty() && clean.startsWith("و")) return null
    return (years * 12 + months).takeIf { it in 0..144 }
  }

  fun initialAgeMonthsFromProfile(
    profile: ChildProfileDemo?,
    birthDateEpochMs: Long? = null,
    nowMs: Long = System.currentTimeMillis(),
  ): Int? {
    val exact = profile?.ageMonthsExact
    if (exact != null && exact !in 0..144) return null
    val textAge = profile?.birthDateOrAgeFa?.let { parseAgeMonthsFromText(it) }
    if (exact != null && textAge != null && exact != textAge) return null
    val explicit = exact ?: textAge
    if (birthDateEpochMs != null) {
      if (birthDateEpochMs <= 0L || birthDateEpochMs > nowMs) return null
      val birth = java.util.Calendar.getInstance().apply { timeInMillis = birthDateEpochMs }
      val now = java.util.Calendar.getInstance().apply { timeInMillis = nowMs }
      var months = (now.get(java.util.Calendar.YEAR) - birth.get(java.util.Calendar.YEAR)) * 12 +
        now.get(java.util.Calendar.MONTH) - birth.get(java.util.Calendar.MONTH)
      if (now.get(java.util.Calendar.DAY_OF_MONTH) < birth.get(java.util.Calendar.DAY_OF_MONTH)) months--
      if (months !in 0..144 || (explicit != null && explicit != months)) return null
      return months
    }
    // Age bands are navigation categories, never exact clinical measurements.
    return explicit
  }

  fun initialWeightKgFromProfile(profile: ChildProfileDemo?): Float? {
    val raw = profile?.weightKgText ?: return null
    return ClinicalNumberInput.decimal(raw)?.toFloat()?.takeIf { it in 2f..80f }
  }

  fun evaluate(
    formulation: LiquidFormulationId,
    ageMonths: Int?,
    weightKg: Float?,
    customMgPerMl: Float? = null,
  ): ClinicalDoseCalculationResult {
    fun blocked(title: String, body: String) = ClinicalDoseCalculationResult(
      formulation = formulation,
      isBlocked = true,
      isWeightBased = false,
      recommendedMl = 0f,
      minSafeMl = 0f,
      maxSafeMl = 0f,
      recommendedMg = 0f,
      alertSeverity = AlertSeverity.CAUTION,
      alertTitleFa = title,
      alertBodyFa = body,
    )
    // A different concentration is a different formulation, not an arithmetic override.
    if (customMgPerMl != null && (!customMgPerMl.isFinite() || customMgPerMl != formulation.mgPerMl)) {
      return blocked("غلظت فرآورده مطابقت ندارد", "غلظت ثبت‌شده باید دقیقاً با فرآورده انتخاب‌شده یکسان باشد. برای غلظت متفاوت از داروساز راهنمایی بگیرید.")
    }
    val effectiveMgPerMl = formulation.mgPerMl
    if (ageMonths == null || ageMonths !in 0..144) {
      return ClinicalDoseCalculationResult(
        formulation = formulation,
        isBlocked = true,
        isWeightBased = false,
        recommendedMl = 0f,
        minSafeMl = 0f,
        maxSafeMl = 0f,
        recommendedMg = 0f,
        alertSeverity = AlertSeverity.CAUTION,
        alertTitleFa = "سن کودک برای بررسی ایمنی ضروری است",
        alertBodyFa = "پیش از نمایش حجم روی سرنگ، سن کودک را به ماه وارد کنید تا منع سنی (مثل زیر ۳ یا ۶ ماه) بررسی شود.",
      )
    }

    if (ageMonths < formulation.minSafeAgeMonths) {
      return ClinicalDoseCalculationResult(
        formulation = formulation,
        isBlocked = true,
        isWeightBased = false,
        recommendedMl = 0f,
        minSafeMl = 0f,
        maxSafeMl = 0f,
        recommendedMg = 0f,
        alertSeverity = AlertSeverity.DANGER,
        alertTitleFa = "محدودیت سنی — نیازمند نظر پزشک",
        alertBodyFa = "برای کودک زیر ${PersianNormalizer.toPersianDigits(formulation.minSafeAgeMonths.toString())} ماه، محاسبه خانگی این فرآورده قفل است؛ حتماً با پزشک یا داروساز مشورت کنید.",
      )
    }

    if (weightKg == null || !weightKg.isFinite() || weightKg < 2.5f || weightKg > 75f) {
      return ClinicalDoseCalculationResult(
        formulation = formulation,
        isBlocked = true,
        isWeightBased = false,
        recommendedMl = 0f,
        minSafeMl = 0f,
        maxSafeMl = 0f,
        recommendedMg = 0f,
        alertSeverity = AlertSeverity.CAUTION,
        alertTitleFa = "وزن معتبر کودک ثبت نشده است",
        alertBodyFa = "برای نمایش محدوده آموزشی بر حسب میلی‌لیتر، وزن دقیق کودک (کیلوگرم) را وارد کنید.",
      )
    }

    if (formulation == LiquidFormulationId.CETIRIZINE_SYRUP_5_5) {
      val targetMg = if (ageMonths < 72) 2.5f else 5.0f
      val targetMl = targetMg / effectiveMgPerMl
      return ClinicalDoseCalculationResult(
        formulation = formulation,
        isBlocked = false,
        isWeightBased = false,
        recommendedMl = targetMl,
        minSafeMl = targetMl,
        maxSafeMl = targetMl,
        recommendedMg = targetMg,
        alertSeverity = AlertSeverity.INFO,
        alertTitleFa = "الگوی آموزشی ستیریزین بر اساس رده سنی",
        alertBodyFa = "این مقدار صرفاً نمایش آموزشی استاندارد بر اساس غلظت ۵mg/5mL است و جایگزین دستور پزشک یا داروساز نیست.",
      )
    }

    val rawRecMg = (weightKg * formulation.doseMgPerKg).coerceAtMost(
      if (formulation.ingredientKey == "ACETAMINOPHEN") 500f else 400f
    )
    val minMg = (weightKg * formulation.minMgPerKg).coerceAtMost(rawRecMg)
    val maxMg = (weightKg * formulation.maxMgPerKg).coerceAtMost(
      if (formulation.ingredientKey == "ACETAMINOPHEN") 500f else 400f
    )
    // Never clip an unrepresentable target to the syringe capacity.
    val stepMl = if (formulation == LiquidFormulationId.ACETAMINOPHEN_DROPS_100) 0.1 else 0.5
    val stepMg = stepMl * effectiveMgPerMl.toDouble()
    val lowerTick = kotlin.math.ceil(minMg / stepMg - 1e-6).toInt()
    val upperTick = kotlin.math.floor(maxMg / stepMg + 1e-6).toInt()
    val capacityTick = kotlin.math.floor(formulation.maxSyringeMl / stepMl + 1e-6).toInt()
    val representableUpperTick = minOf(upperTick, capacityTick)
    if (lowerTick > representableUpperTick || rawRecMg / effectiveMgPerMl > formulation.maxSyringeMl) {
      return blocked("حجم هدف با ابزار سازگار نیست", "برای انتخاب ابزار اندازه‌گیری یا شکل دارویی مناسب با داروساز مشورت کنید؛ حجم تخمینی نمایش داده نمی‌شود.")
    }
    val targetTick = (rawRecMg / stepMg).roundToInt().coerceIn(lowerTick, representableUpperTick)
    val recMl = (targetTick * stepMl).toFloat()
    val minMl = (lowerTick * stepMl).toFloat()
    val maxMl = (representableUpperTick * stepMl).toFloat()
    val actualMg = ((recMl * effectiveMgPerMl) * 10f).roundToInt() / 10f

    return ClinicalDoseCalculationResult(
      formulation = formulation,
      isBlocked = false,
      isWeightBased = true,
      recommendedMl = recMl,
      minSafeMl = minMl,
      maxSafeMl = maxMl,
      recommendedMg = actualMg,
      alertSeverity = AlertSeverity.SUCCESS,
      alertTitleFa = "نمایش آموزشی سرنگ بر اساس وزن و غلظت انتخاب‌شده",
      alertBodyFa = "پیش از کشیدن دارو، غلظت روی جعبه دارو را با ${formulation.shortTagFa} مطابقت دهید و فاصله و سقف روزانه متناسب با همان دارو و سن کودک را رعایت کنید.",
    )
  }
}

data class MedicationOverlapResult(
  val severity: AlertSeverity,
  val titleFa: String,
  val summaryFa: String,
  val actionStepsFa: List<String>,
)

object MedicationOverlapEngine {
  fun evaluatePair(medA: MedicationMonograph, medB: MedicationMonograph): MedicationOverlapResult {
    val pairText = PersianNormalizer.normalize("${medA.nameFa} ${medA.genericNameEn} ${medB.nameFa} ${medB.genericNameEn}")
    val aNorm = PersianNormalizer.normalize("${medA.nameFa} ${medA.genericNameEn}")
    val bNorm = PersianNormalizer.normalize("${medB.nameFa} ${medB.genericNameEn}")

    val aIsAcet = aNorm.contains("acetaminophen") || aNorm.contains("استامینوفن") || aNorm.contains("سرماخوردگی")
    val bIsAcet = bNorm.contains("acetaminophen") || bNorm.contains("استامینوفن") || bNorm.contains("سرماخوردگی")
    val aIsNsaid = aNorm.contains("ibuprofen") || aNorm.contains("ایبوپروفن")
    val bIsNsaid = bNorm.contains("ibuprofen") || bNorm.contains("ایبوپروفن")

    return when {
      medA.slug == medB.slug -> MedicationOverlapResult(
        severity = AlertSeverity.CAUTION,
        titleFa = "یک فرآورده دو بار انتخاب شده است",
        summaryFa = "مصرف تکراری یک دارو قبل از پایان فاصله زمانی ایمن می‌تواند منجر به بیش‌دوزی شود.",
        actionStepsFa = listOf(
          "فاصله زمانی مجاز و سقف نوبت ۲۴ ساعته را با داروساز چک کنید.",
          "هر نوبت مصرف را بلافاصله در دفترچه مصرف ثبت کنید.",
        ),
      )
      aIsAcet && bIsAcet -> MedicationOverlapResult(
        severity = AlertSeverity.DANGER,
        titleFa = "هشدار ماده مؤثر تکراری: استامینوفن!",
        summaryFa = "هر دو فرآورده انتخابی ممکن است حاوی استامینوفن باشند؛ مصرف هم‌زمان خطر آسیب کبدی ناشی از بیش‌دوزی دارد.",
        actionStepsFa = listOf(
          "از دادن هم‌زمان این دو دارو خودداری کنید.",
          "ترکیبات روی جعبه شربت سرماخوردگی را از نظر وجود Paracetamol/Acetaminophen بررسی کنید.",
          "پیش از ادامه مصرف با داروساز مشورت کنید.",
        ),
      )
      aIsNsaid && bIsNsaid -> MedicationOverlapResult(
        severity = AlertSeverity.DANGER,
        titleFa = "هشدار هم‌پوشانی داروهای ضدالتهاب (NSAID)",
        summaryFa = "مصرف هم‌زمان دو داروی هم‌خانواده ایبوپروفن مجاز نیست و عوارض گوارشی و کلیوی ایجاد می‌کند.",
        actionStepsFa = listOf("فقط یک فرآورده ضدالتهاب طبق تجویز پزشک مصرف شود."),
      )
      (aIsAcet && bIsNsaid) || (aIsNsaid && bIsAcet) -> MedicationOverlapResult(
        severity = AlertSeverity.CAUTION,
        titleFa = "نیازمند زمان‌بندی دقیق و نظر پزشک",
        summaryFa = "تناوب استامینوفن و ایبوپروفن در خانه بدون برنامه مکتوب پزشک یا داروساز می‌تواند باعث خطای فاصله دوز شود.",
        actionStepsFa = listOf(
          "در کودکان زیر ۶ ماه مصرف ایبوپروفن ممنوع است.",
          "ساعت دقیق هر نوبت را در خط زمانی تب ثبت کنید و با داروساز هماهنگ باشید.",
        ),
      )
      pairText.contains("antibiotic") || medA.category.id == "antibiotics" || medB.category.id == "antibiotics" -> MedicationOverlapResult(
        severity = AlertSeverity.INFO,
        titleFa = "بررسی تکمیل دوره و فاصله مصرف با کارشناس",
        summaryFa = "آنتی‌بیوتیک باید سر ساعت و تا پایان دوره کامل با فاصله مناسب از مکمل‌ها (مثل آهن یا زینک در برخی موارد) مصرف شود.",
        actionStepsFa = listOf("فاصله زمانی با لبنیات یا مکمل‌ها را روی برچسب داروخانه بخوانید."),
      )
      else -> MedicationOverlapResult(
        severity = AlertSeverity.SUCCESS,
        titleFa = "هم‌پوشانی تکراری آشکار شناسایی نشد (تأیید نهایی با داروساز)",
        summaryFa = "در مقایسه اولیه دو نام، ماده مؤثر مشابهی دیده نشد؛ با این حال همیشه برچسب ترکیبات جانبی شربت‌ها را چک کنید.",
        actionStepsFa = listOf(
          "نام برند تجاری روی جعبه را در صورت ابهام در بخش «پرسش از داروساز» ارسال کنید.",
        ),
      )
    }
  }
}

@Serializable
data class TimelineTempPoint(
  val id: String,
  val tempCelsius: Float,
  val siteFa: String,
  val timeLabelFa: String,
  val caregiverFa: String,
  val noteFa: String = "",
  val timestampMs: Long = System.currentTimeMillis(),
  val isSyncedCloud: Boolean = false,
)

@Serializable
data class RecordedLiquidLabel(
  val provenance: String = "unknown",
  val ingredient: String? = null,
  val strengthMg: Double? = null,
  val perMl: Double? = null,
  val weightAtDoseKg: Double? = null,
) {
  fun toCloudMap(): Map<String, Any> =
    if (provenance == "caregiver-reported" && ingredient != null && strengthMg != null && perMl != null)
      mapOf("provenance" to provenance, "ingredient" to ingredient, "strengthMg" to strengthMg, "perMl" to perMl) + (weightAtDoseKg?.takeIf { it.isFinite() && it in 3.0..40.0 }?.let { mapOf("weightAtDoseKg" to it) } ?: emptyMap())
    else mapOf("provenance" to "unknown")
}

fun parseReportedLiquidLabel(medication: String, strength: String, volume: String, confirmed: Boolean, weightAtDose: String = ""): RecordedLiquidLabel {
  if (!confirmed || medication !in setOf("acetaminophen", "ibuprofen")) return RecordedLiquidLabel()
  fun positive(raw: String): Double? {
    val text = recordedMassText(raw)
    if (!Regex("""\d+(?:\.\d+)?""").matches(text)) return null
    return text.toDoubleOrNull()?.takeIf { it.isFinite() && it > 0 && it <= 9007199254740991.0 }
  }
  val mg = positive(strength) ?: return RecordedLiquidLabel()
  val ml = positive(volume) ?: return RecordedLiquidLabel()
  if (!(mg / ml).isFinite()) return RecordedLiquidLabel()
  return RecordedLiquidLabel("caregiver-reported", medication, mg, ml, positive(weightAtDose)?.takeIf { it in 3.0..40.0 })
}

fun recordedLiquidLabelFromCloud(raw: Map<String, Any>?): RecordedLiquidLabel? {
  if (raw == null) return null
  if (raw["provenance"] != "caregiver-reported") return RecordedLiquidLabel()
  val ingredient = raw["ingredient"] as? String ?: return RecordedLiquidLabel()
  val mg = (raw["strengthMg"] as? Number)?.toDouble() ?: return RecordedLiquidLabel()
  val ml = (raw["perMl"] as? Number)?.toDouble() ?: return RecordedLiquidLabel()
  if (!raw.keys.containsAll(setOf("provenance", "ingredient", "strengthMg", "perMl")) || !setOf("provenance", "ingredient", "strengthMg", "perMl", "weightAtDoseKg").containsAll(raw.keys) ||
      ingredient !in setOf("acetaminophen", "ibuprofen") || !mg.isFinite() || !ml.isFinite() ||
      mg <= 0 || ml <= 0 || mg > 9007199254740991.0 || ml > 9007199254740991.0 || !(mg / ml).isFinite()) return RecordedLiquidLabel()
  return RecordedLiquidLabel("caregiver-reported", ingredient, mg, ml, (raw["weightAtDoseKg"] as? Number)?.toDouble()?.takeIf { it.isFinite() && it in 3.0..40.0 })
}

// Actual local administration date and time, not an inferred or clamped clock time.
fun parseActualDoseTimeMs(raw: String, nowMs: Long = System.currentTimeMillis()): Long? {
  val ascii = PersianNormalizer.toAsciiDigits(raw).trim()
  if (!Regex("""\d{4}-\d{2}-\d{2} \d{2}:\d{2}""").matches(ascii)) return null
  val sdf = SimpleDateFormat("yyyy-MM-dd HH:mm", Locale.US).apply { isLenient = false }
  val date = runCatching { sdf.parse(ascii) }.getOrNull() ?: return null
  return date.time.takeIf { it > 0 && it <= nowMs && sdf.format(date) == ascii }
}

fun isRecordedDoseAmountValid(raw: String): Boolean {
  val match = Regex("""^(\d+(?:\.\d+)?)\s*(mg|ml|قطره|عدد)$""").matchEntire(recordedMassText(raw)) ?: return false
  val amount = match.groupValues[1].toDoubleOrNull() ?: return false
  return amount.isFinite() && amount > 0 && (match.groupValues[2] != "قطره" || amount % 1.0 == 0.0)
}

@Serializable
data class TimelineDosePoint(
  val id: String,
  val medicationSlug: String,
  val medicationNameFa: String,
  val dosageFormFa: String,
  val volumeMlText: String,
  val timestampMs: Long = System.currentTimeMillis(),
  val givenAtLabelFa: String = "",
  val caregiverFa: String = "",
  val noteFa: String = "",
  val isSyncedCloud: Boolean = false,
  val reportedLiquidLabel: RecordedLiquidLabel? = null,
)

// Documentation arithmetic only; never infer concentration or safety from the drug name.
data class RecordedMassSummary(val knownMg: Double?, val knownCount: Int, val unknownCount: Int)

private fun recordedMassText(raw: String): String = raw.map { ch ->
  when (ch) {
    in '۰'..'۹' -> ('0'.code + ch.code - '۰'.code).toChar()
    in '٠'..'٩' -> ('0'.code + ch.code - '٠'.code).toChar()
    '٫' -> '.'
    else -> ch
  }
}.joinToString("").trim().lowercase(Locale.ROOT)

fun recordedSingleIngredientMassMg(dose: TimelineDosePoint, family: String): Double? {
  val slug = dose.medicationSlug.trim().lowercase(Locale.ROOT)
  val name = recordedMassText(dose.medicationNameFa)
  val identityMatches = when (family) {
    "acetaminophen" -> slug in setOf("acetaminophen", "acetaminophen-pediatric") && Regex("^(?:(?:قطره|شربت|سوسپانسیون) )?استامینوفن(?: کودکان)?$").matches(name)
    "ibuprofen" -> slug in setOf("ibuprofen", "ibuprofen-pediatric") && Regex("^(?:(?:قطره|شربت|سوسپانسیون) )?ایبوپروفن(?: کودکان)?$").matches(name)
    else -> false
  }
  if (!identityMatches) return null
  val amount = Regex("""^(\d+(?:\.\d+)?)\s*(mg|ml)$""").matchEntire(recordedMassText(dose.volumeMlText)) ?: return null
  val value = amount.groupValues[1].toDoubleOrNull()?.takeIf { it.isFinite() && it > 0 } ?: return null
  val evidence = dose.reportedLiquidLabel
  if (evidence != null) {
    val mg = evidence.strengthMg ?: return null
    val ml = evidence.perMl ?: return null
    if (evidence.provenance != "caregiver-reported" || evidence.ingredient != family ||
      !mg.isFinite() || !ml.isFinite() || mg <= 0 || ml <= 0 ||
      mg > 9007199254740991.0 || ml > 9007199254740991.0 || amount.groupValues[2] != "ml") return null
    val raw = recordedMassText(dose.dosageFormFa)
    val explicit = Regex("""^(?:(?:قطره|شربت|سوسپانسیون)\s+)?(\d+(?:\.\d+)?)\s*mg\s*/\s*(?:(\d+(?:\.\d+)?)\s*)?ml$""").matchEntire(raw)
    if (raw !in setOf("قطره", "شربت", "سوسپانسیون") &&
      (explicit == null || explicit.groupValues[1].toDoubleOrNull() != mg || explicit.groupValues[2].ifEmpty { "1" }.toDoubleOrNull() != ml)) return null
    return (value * mg / ml).takeIf { it.isFinite() && it > 0 }
  }
  if (amount.groupValues[2] == "mg") return value
  val strength = Regex("""^(?:(?:قطره|شربت|سوسپانسیون)\s+)?(\d+(?:\.\d+)?)\s*mg\s*/\s*(?:(\d+(?:\.\d+)?)\s*)?ml$""").matchEntire(recordedMassText(dose.dosageFormFa)) ?: return null
  val numerator = strength.groupValues[1].toDoubleOrNull() ?: return null
  val denominator = strength.groupValues[2].ifEmpty { "1" }.toDoubleOrNull() ?: return null
  val mg = value * numerator / denominator
  return mg.takeIf { numerator > 0 && denominator > 0 && it.isFinite() && it > 0 }
}

fun summarizeRecordedMass(doses: List<TimelineDosePoint>, family: String): RecordedMassSummary {
  var count = 0
  var total = 0.0
  doses.forEach { dose ->
    val mg = recordedSingleIngredientMassMg(dose, family)
    if (mg != null && (total + mg).isFinite()) { total += mg; count++ }
  }
  return RecordedMassSummary(if (count > 0) total else null, count, doses.size - count)
}

fun formatRecordedMassFa(summary: RecordedMassSummary): String {
  val amount = summary.knownMg?.let { "مجموع بخش قابل محاسبه ثبت‌ها: حدود " + String.format(Locale.ROOT, "%.6g", it) + " mg" } ?: "مقدار قابل محاسبه ثبت نشده"
  return "$amount؛ ${summary.unknownCount} ثبت با مقدار نامعلوم؛ اطلاعات گزارش‌شده و ناقص، نه تأیید دوز یا کل مصرف واقعی."
}

// Descriptive arithmetic, never an assessment of a safe dose or complete exposure.
data class RecordedWeightDose(val id: String, val timeLabelFa: String, val mgPerKg: Double, val weightKg: Double)
data class RecordedWeightMassSummary(val perDose: List<RecordedWeightDose>, val unavailableCount: Int, val totalMgPerKg: Double?)
fun summarizeRecordedWeightMass(doses: List<TimelineDosePoint>, family: String): RecordedWeightMassSummary {
  val perDose = mutableListOf<RecordedWeightDose>()
  var totalMg = 0.0
  doses.forEach { dose ->
    val label = dose.reportedLiquidLabel
    val kg = label?.weightAtDoseKg
    val mg = recordedSingleIngredientMassMg(dose, family)
    if (label?.provenance == "caregiver-reported" && kg != null && kg.isFinite() && kg in 3.0..40.0 && mg != null) {
      val ratio = mg / kg
      if (ratio.isFinite() && ratio > 0) {
        perDose.add(RecordedWeightDose(dose.id, dose.givenAtLabelFa, ratio, kg))
        totalMg += mg
      }
    }
  }
  val common = perDose.firstOrNull()?.weightKg
  val total = if (common != null && perDose.size == doses.size && perDose.all { it.weightKg == common }) (totalMg / common).takeIf { it.isFinite() && it > 0 } else null
  return RecordedWeightMassSummary(perDose, doses.size - perDose.size, total)
}
fun formatRecordedWeightMassFa(s: RecordedWeightMassSummary): String {
  val perDose = s.perDose.takeLast(4).joinToString("؛ ") { "${it.timeLabelFa}: حدود " + String.format(Locale.ROOT, "%.6g", it.mgPerKg) + " mg/kg" }
  val total = s.totalMgPerKg?.let { "مجموع همین ثبت‌ها: حدود " + String.format(Locale.ROOT, "%.6g", it) + " mg/kg" } ?: "مجموع mg/kg نامعلوم (اطلاعات ناقص یا وزن‌ها متفاوت)"
  return (if (perDose.isNotEmpty()) "$perDose؛ " else "") + "$total؛ ${s.unavailableCount} ثبت بدون محاسبه وزنی. محاسبه بر اساس وزن گزارش‌شده هر نوبت؛ نه کل مصرف واقعی یا تأیید ایمنی."
}

data class AntipyreticCooldownStatus(
  val recordedWeightMass: RecordedWeightMassSummary = RecordedWeightMassSummary(emptyList(), 0, null),
  val recordedMass: RecordedMassSummary = RecordedMassSummary(null, 0, 0),
  val medFamilyLabelFa: String,
  val medicationKey: String,
  val minIntervalHours: Int,
  val maxDoses24h: Int,
  val dosesLast24h: Int,
  val minutesRemaining: Int,
  val nextSafeDoseTimeLabelFa: String?,
  val lastCaregiverFa: String?,
  val duplicateCaregiverWarningFa: String?,
  val statusMessageFa: String,
)

data class FeverDoseTimelineSnapshot(
  val tempPoints: List<TimelineTempPoint>,
  val dosePoints: List<TimelineDosePoint>,
  val peakTemp24h: Float?,
  val latestTempCelsius: Float?,
  val doseCount24h: Int,
  val acetaminophenCount24h: Int,
  val ibuprofenCount24h: Int,
  val hasFeverAlert: Boolean,
  val tempPoints72h: List<TimelineTempPoint> = tempPoints,
  val dosePoints72h: List<TimelineDosePoint> = dosePoints,
) {
  val latestTempTimeFa: String get() = tempPoints.lastOrNull()?.timeLabelFa ?: ""
}

data class HighFeverClinicalAlert(
  val titleFa: String,
  val bodyFa: String,
  val tempCelsius: Float,
  val isNewbornEmergency: Boolean,
) {
  val summaryFa: String get() = bodyFa
}

object FeverDoseTimelineEngine {
  const val HIGH_FEVER_ALERT_THRESHOLD_C = 39.0f

  fun formatHourMinute(timestampMs: Long): String {
    val sdf = SimpleDateFormat("HH:mm", Locale.US)
    return PersianNormalizer.toPersianDigits(sdf.format(Date(timestampMs)))
  }

  fun formatTempC(temp: Float): String =
    "${FeverDoseCalculatorEngine.formatPersianDecimal(temp)} °C"

  fun formatDecimalFa(value: Float): String =
    FeverDoseCalculatorEngine.formatPersianDecimal(value)

  fun resolveDoseTimeMs(labelFa: String, fallbackMs: Long = System.currentTimeMillis()): Long? {
    val ascii = PersianNormalizer.toAsciiDigits(labelFa).trim()
    val match = Regex("(\\d{1,2}):(\\d{2})").find(ascii) ?: return null
    val hour = match.groupValues[1].toIntOrNull()?.coerceIn(0, 23) ?: return null
    val min = match.groupValues[2].toIntOrNull()?.coerceIn(0, 59) ?: return null
    val cal = java.util.Calendar.getInstance().apply {
      timeInMillis = fallbackMs
      set(java.util.Calendar.HOUR_OF_DAY, hour)
      set(java.util.Calendar.MINUTE, min)
      set(java.util.Calendar.SECOND, 0)
    }
    return cal.timeInMillis
  }

  fun buildSnapshot(
    cloudFeverLogs: List<FeverLogCloud> = emptyList(),
    localFeverLogs: List<TimelineTempPoint> = emptyList(),
    cloudDoseLogs: List<MedicationDoseLogCloud> = emptyList(),
    localDoseLogs: List<TimelineDosePoint> = emptyList(),
    nowMs: Long = System.currentTimeMillis(),
  ): FeverDoseTimelineSnapshot {
    val mergedTemps = (
      cloudFeverLogs.map { c ->
        TimelineTempPoint(
          id = c.id,
          tempCelsius = c.tempCelsius.toFloat(),
          siteFa = c.siteFa,
          timeLabelFa = c.recordedAtLabelFa.ifBlank { formatHourMinute(c.createdAt?.toDate()?.time ?: System.currentTimeMillis()) },
          caregiverFa = c.caregiverFa,
          noteFa = c.noteFa,
          timestampMs = c.createdAt?.toDate()?.time ?: System.currentTimeMillis(),
          isSyncedCloud = true,
        )
      } + localFeverLogs
      ).distinctBy { it.id }.sortedBy { it.timestampMs }

    val mergedDoses = (
      cloudDoseLogs.map { c ->
        val ts = c.administeredAtMs.takeIf { it > 0L } ?: c.createdAt?.toDate()?.time ?: System.currentTimeMillis()
        TimelineDosePoint(
          id = c.id,
          medicationSlug = c.medicationSlug,
          medicationNameFa = c.medicationNameFa,
          dosageFormFa = c.dosageFormFa,
          volumeMlText = c.volumeMlText,
          reportedLiquidLabel = recordedLiquidLabelFromCloud(c.reportedLiquidLabel),
          timestampMs = ts,
          givenAtLabelFa = c.givenAtLabelFa.ifBlank { formatHourMinute(ts) },
          noteFa = c.noteFa,
          isSyncedCloud = true,
        )
      } + localDoseLogs
      ).distinctBy { it.id }.sortedBy { it.timestampMs }

    // Same bounded window as web; persisted logs remain untouched.
    val cutoff24h = nowMs - 24L * 3600L * 1000L
    val cutoff72h = nowMs - 72L * 3600L * 1000L
    val window = cutoff24h..(nowMs + 60_000L)
    val window72 = cutoff72h..(nowMs + 60_000L)
    val temps24 = mergedTemps.filter { it.timestampMs in window }
    val doses24 = mergedDoses.filter { it.timestampMs in window }
    val temps72 = mergedTemps.filter { it.timestampMs in window72 }
    val doses72 = mergedDoses.filter { it.timestampMs in window72 }
    val peak24 = temps24.maxOfOrNull { it.tempCelsius }
    val latest = temps24.lastOrNull()?.tempCelsius
    val acetCount = doses24.count {
      val n = PersianNormalizer.normalize("${it.medicationSlug} ${it.medicationNameFa}")
      n.contains("acetaminophen") || n.contains("استامینوفن")
    }
    val ibuCount = doses24.count {
      val n = PersianNormalizer.normalize("${it.medicationSlug} ${it.medicationNameFa}")
      n.contains("ibuprofen") || n.contains("ایبوپروفن")
    }

    return FeverDoseTimelineSnapshot(
      tempPoints = temps24,
      dosePoints = doses24,
      peakTemp24h = peak24,
      latestTempCelsius = latest,
      doseCount24h = doses24.size,
      acetaminophenCount24h = acetCount,
      ibuprofenCount24h = ibuCount,
      hasFeverAlert = (latest ?: 0f) >= HIGH_FEVER_ALERT_THRESHOLD_C,
      tempPoints72h = temps72,
      dosePoints72h = doses72,
    )
  }

  fun evaluateHighFeverAlert(
    snapshot: FeverDoseTimelineSnapshot,
    childProfile: ChildProfileDemo?,
  ): HighFeverClinicalAlert? {
    val latest = snapshot.tempPoints.lastOrNull() ?: return null
    val ageMonths = childProfile?.ageMonthsExact
      ?: LiquidDoseVisualizerEngine.initialAgeMonthsFromProfile(childProfile)
    val isUnder3Months = (ageMonths != null && ageMonths < 3) ||
      (ageMonths == null && childProfile?.ageBand == AgeBand.NEWBORN)
    return when {
      isUnder3Months && latest.tempCelsius >= 38.0f -> HighFeverClinicalAlert(
        titleFa = "هشدار فوری تب در نوزاد زیر ۳ ماه",
        bodyFa = "دمای ${formatTempC(latest.tempCelsius)} برای نوزاد زیر ۳ ماه نیازمند ارزیابی فوری اورژانس پزشکی است. از دادن داروی خودسرانه خودداری کنید.",
        tempCelsius = latest.tempCelsius,
        isNewbornEmergency = true,
      )
      latest.tempCelsius > HIGH_FEVER_ALERT_THRESHOLD_C -> HighFeverClinicalAlert(
        titleFa = "هشدار تب بالا (${formatTempC(latest.tempCelsius)})",
        bodyFa = "ثبت دمای بالای ۳۹ درجه نیازمند پایش علائم خطر (بی‌حالی، تنگی نفس، تشنج، کاهش ادرار) و تماس با پزشک یا اورژانس در صورت تداوم است.",
        tempCelsius = latest.tempCelsius,
        isNewbornEmergency = false,
      )
      else -> null
    }
  }

  private fun formatDurationFa(totalMinutes: Int): String {
    val clean = totalMinutes.coerceAtLeast(0)
    val h = clean / 60
    val m = clean % 60
    return when {
      h == 0 -> "${PersianNormalizer.toPersianDigits(m.toString())} دقیقه"
      m == 0 -> "${PersianNormalizer.toPersianDigits(h.toString())} ساعت"
      else -> "${PersianNormalizer.toPersianDigits(h.toString())} ساعت و ${PersianNormalizer.toPersianDigits(m.toString())} دقیقه"
    }
  }

  private fun extractCaregiver(dose: TimelineDosePoint): String? {
    val direct = dose.caregiverFa.trim()
    if (direct.isNotEmpty()) return direct
    val note = dose.noteFa.trim()
    if (note.startsWith("مراقب:")) {
      return note.removePrefix("مراقب:").substringBefore("•").trim().ifEmpty { null }
    }
    return note.takeIf { it == "مادر" || it == "پدر" || it == "همراه" || it == "پرستار" }
  }

  private fun evaluateFamilyCooldown(
    medFamilyLabelFa: String,
    medicationKey: String,
    doses24h: List<TimelineDosePoint>,
    minIntervalHours: Int,
    maxDoses24h: Int,
    nowMs: Long,
  ): AntipyreticCooldownStatus {
    val sortedDesc = doses24h.sortedByDescending { it.timestampMs }
    val latest = sortedDesc.firstOrNull()
      ?: return AntipyreticCooldownStatus(
        medFamilyLabelFa = medFamilyLabelFa,
        medicationKey = medicationKey,
        minIntervalHours = minIntervalHours,
        maxDoses24h = maxDoses24h,
        recordedMass = summarizeRecordedMass(doses24h, medicationKey),
      recordedWeightMass = summarizeRecordedWeightMass(doses24h, medicationKey),
        dosesLast24h = 0,
        minutesRemaining = 0,
        nextSafeDoseTimeLabelFa = null,
        lastCaregiverFa = null,
        duplicateCaregiverWarningFa = null,
        statusMessageFa = "در ۲۴ ساعت اخیر نوبتی ثبت نشده؛ نبود ثبت به معنی عدم مصرف نیست.",
      )

    val elapsedMin = ((nowMs - latest.timestampMs) / 60_000L).toInt().coerceAtLeast(0)
    val minReqMin = minIntervalHours * 60
    val remainingMin = (minReqMin - elapsedMin).coerceAtLeast(0)
    val nextSafeDoseTimeMs = latest.timestampMs + minReqMin * 60_000L
    val lastCaregiver = extractCaregiver(latest)

    val overlap = sortedDesc.zipWithNext().firstOrNull { (newer, older) -> newer.timestampMs - older.timestampMs < minReqMin * 60_000L }
    val hasShortOverlap = overlap != null
    val nextSafeLabelFa = if (!hasShortOverlap && doses24h.size < maxDoses24h && remainingMin > 0) formatHourMinute(nextSafeDoseTimeMs) else null
    val duplicateWarning =
      when {
        hasShortOverlap -> {
          val gapMin = (((requireNotNull(overlap).let { it.first.timestampMs - it.second.timestampMs }) / 60_000L).toInt()).coerceAtLeast(0)
          "هشدار دوز تکراری بین مراقبان: دو نوبت $medFamilyLabelFa با فاصله فقط ${formatDurationFa(gapMin)} (کمتر از ${PersianNormalizer.toPersianDigits(minIntervalHours.toString())} ساعت) ثبت شده است؛ پیش از نوبت دیگر با پزشک یا داروساز هماهنگ کنید."
        }
        nextSafeLabelFa != null -> {
          val whoPart = if (lastCaregiver != null) " توسط «$lastCaregiver»" else ""
          val shownTime = latest.givenAtLabelFa.ifBlank { formatHourMinute(latest.timestampMs) }
          "محافظت دوز تکراری بین مراقبان: آخرین نوبت $medFamilyLabelFa در ساعت $shownTime$whoPart ثبت شده؛ پایان حداقل فاصله زمانی ساعت $nextSafeLabelFa است؛ مجوز مصرف نیست."
        }
        else -> null
      }

    val statusMsg =
      when {
        doses24h.size >= maxDoses24h ->
          "سقف ۲۴ ساعته (${PersianNormalizer.toPersianDigits(doses24h.size.toString())} از ${PersianNormalizer.toPersianDigits(maxDoses24h.toString())}) پر شده است؛ پیش از دوز جدید با پزشک مشورت کنید."
        hasShortOverlap -> "فاصله کوتاه میان ثبت‌ها؛ پیش از نوبت دیگر هماهنگ کنید."
        remainingMin > 0 ->
          "${formatDurationFa(remainingMin)} تا پایان حداقل فاصله زمانی باقی مانده؛ مجوز مصرف نیست."
        else ->
          "حداقل فاصله زمانی سپری شده؛ ایمنی دوز بررسی نشده است."
      }

    return AntipyreticCooldownStatus(
      medFamilyLabelFa = medFamilyLabelFa,
      medicationKey = medicationKey,
      minIntervalHours = minIntervalHours,
      maxDoses24h = maxDoses24h,
      recordedMass = summarizeRecordedMass(doses24h, medicationKey),
      recordedWeightMass = summarizeRecordedWeightMass(doses24h, medicationKey),
      dosesLast24h = doses24h.size,
      minutesRemaining = remainingMin,
      nextSafeDoseTimeLabelFa = nextSafeLabelFa,
      lastCaregiverFa = lastCaregiver,
      duplicateCaregiverWarningFa = duplicateWarning,
      statusMessageFa = statusMsg,
    )
  }

  fun evaluateCooldownStatuses(
    snapshot: FeverDoseTimelineSnapshot,
    nowMs: Long = System.currentTimeMillis(),
  ): List<AntipyreticCooldownStatus> {
    val cutoff24h = nowMs - 24L * 3600L * 1000L
    val doses24 = snapshot.dosePoints.filter { it.timestampMs in cutoff24h..(nowMs + 60_000L) }
    val acetDoses = doses24.filter {
      val n = PersianNormalizer.normalize("${it.medicationSlug} ${it.medicationNameFa} ${it.dosageFormFa}")
      n.contains("acetaminophen") || n.contains("paracetamol") || n.contains("استامینوفن") || n.contains("otc-cough-cold")
    }
    val ibuDoses = doses24.filter {
      val n = PersianNormalizer.normalize("${it.medicationSlug} ${it.medicationNameFa} ${it.dosageFormFa}")
      n.contains("ibuprofen") || n.contains("ایبوپروفن") || n.contains("بروفن")
    }
    return listOf(
      evaluateFamilyCooldown("خانواده استامینوفن", "acetaminophen", acetDoses, 4, 5, nowMs),
      evaluateFamilyCooldown("خانواده ایبوپروفن", "ibuprofen", ibuDoses, 6, 4, nowMs),
    )
  }
}
