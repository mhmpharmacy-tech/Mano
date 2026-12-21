package com.example.domain.util

import java.util.Locale
import kotlin.math.ceil

enum class DoseCountdownFamily {
  ACETAMINOPHEN,
  IBUPROFEN,
  OTHER,
}

enum class DoseCountdownState {
  WAITING,
  CAP_REACHED,
  OVERLAP_REVIEW,
  ELAPSED,
  NO_RECENT_LOG,
  NOT_TRACKED,
}

data class DoseCountdownEvaluation(
  val family: DoseCountdownFamily,
  val familyLabelFa: String,
  val minIntervalHours: Int,
  val maxDoses24h: Int,
  val dosesLast24h: Int,
  val state: DoseCountdownState,
  val remainingMs: Long,
  val elapsedFraction: Float,
  val countdownHhMmFa: String,
  val countdownHhMmSsFa: String,
  val earliestNextTimeMs: Long?,
  val earliestNextTimeLabelFa: String?,
  val lastDoseLabelFa: String?,
  val crossFormulationWarningFa: String?,
  val headlineFa: String,
  val sublineFa: String,
)

object FeverDoseCountdownEngine {
  private const val WINDOW_24H_MS = 24L * 3600L * 1000L

  fun resolveFamily(formulationId: LiquidFormulationId): DoseCountdownFamily =
    when (formulationId.ingredientKey.uppercase(Locale.US)) {
      "ACETAMINOPHEN" -> DoseCountdownFamily.ACETAMINOPHEN
      "IBUPROFEN" -> DoseCountdownFamily.IBUPROFEN
      else -> DoseCountdownFamily.OTHER
    }

  fun formatHhMm(remainingMs: Long): String {
    val totalMinutes = ceil(remainingMs.coerceAtLeast(0L) / 60_000.0).toLong()
    val hh = totalMinutes / 60L
    val mm = totalMinutes % 60L
    return String.format(Locale.US, "%02d:%02d", hh, mm)
  }

  fun formatHhMmSs(remainingMs: Long): String {
    val totalSeconds = ceil(remainingMs.coerceAtLeast(0L) / 1_000.0).toLong()
    val hh = totalSeconds / 3600L
    val mm = (totalSeconds % 3600L) / 60L
    val ss = totalSeconds % 60L
    return String.format(Locale.US, "%02d:%02d:%02d", hh, mm, ss)
  }

  private fun isAcetaminophenDose(dose: TimelineDosePoint): Boolean {
    val n = PersianNormalizer.normalize("${dose.medicationSlug} ${dose.medicationNameFa} ${dose.dosageFormFa}")
    return n.contains("acetaminophen") || n.contains("paracetamol") || n.contains("استامینوفن") || n.contains("otc-cough-cold")
  }

  private fun isIbuprofenDose(dose: TimelineDosePoint): Boolean {
    val n = PersianNormalizer.normalize("${dose.medicationSlug} ${dose.medicationNameFa} ${dose.dosageFormFa}")
    return n.contains("ibuprofen") || n.contains("ایبوپروفن") || n.contains("بروفن")
  }

  private fun isDifferentFormulation(lastDose: TimelineDosePoint, selected: LiquidFormulationId): Boolean {
    val lastText = PersianNormalizer.normalize("${lastDose.medicationSlug} ${lastDose.medicationNameFa} ${lastDose.dosageFormFa}")
    val selText = PersianNormalizer.normalize("${selected.id} ${selected.titleFa}")
    val lastDrops = lastText.contains("drop") || lastText.contains("قطره")
    val selDrops = selText.contains("drop") || selText.contains("قطره")
    val lastSyrup = lastText.contains("syrup") || lastText.contains("شربت") || lastText.contains("سوسپانسیون")
    val selSyrup = selText.contains("syrup") || selText.contains("شربت") || selText.contains("سوسپانسیون")
    if (lastDrops != selDrops && (lastDrops || lastSyrup) && (selDrops || selSyrup)) return true
    val last160 = lastText.contains("160")
    val sel160 = selText.contains("160")
    val last120 = lastText.contains("120")
    val sel120 = selText.contains("120")
    return (last160 && sel120) || (last120 && sel160)
  }

  fun evaluate(
    selectedFormulation: LiquidFormulationId,
    snapshot: FeverDoseTimelineSnapshot,
    nowMs: Long = System.currentTimeMillis(),
  ): DoseCountdownEvaluation {
    val family = resolveFamily(selectedFormulation)
    if (family == DoseCountdownFamily.OTHER) {
      return DoseCountdownEvaluation(
        family = family,
        familyLabelFa = "این فرآورده",
        minIntervalHours = 0,
        maxDoses24h = 0,
        dosesLast24h = 0,
        state = DoseCountdownState.NOT_TRACKED,
        remainingMs = 0L,
        elapsedFraction = 0f,
        countdownHhMmFa = PersianNormalizer.toPersianDigits("00:00"),
        countdownHhMmSsFa = PersianNormalizer.toPersianDigits("00:00:00"),
        earliestNextTimeMs = null,
        earliestNextTimeLabelFa = null,
        lastDoseLabelFa = null,
        crossFormulationWarningFa = null,
        headlineFa = "شمارشگر فاصله دوز برای خانواده استامینوفن و ایبوپروفن فعال است",
        sublineFa = "زمان مصرف این فرآورده را مطابق برچسب و دستور پزشک یا داروساز بررسی کنید.",
      )
    }

    val isAcet = family == DoseCountdownFamily.ACETAMINOPHEN
    val minIntervalHours = if (isAcet) 4 else 6
    val maxDoses24h = if (isAcet) 5 else 4
    val familyLabelFa = if (isAcet) "استامینوفن" else "ایبوپروفن"
    val minIntervalMs = minIntervalHours * 3600L * 1000L
    val cutoff24h = nowMs - WINDOW_24H_MS

    val matching = snapshot.dosePoints
      .filter { it.timestampMs in cutoff24h..(nowMs + 60_000L) }
      .filter { if (isAcet) isAcetaminophenDose(it) else isIbuprofenDose(it) }
      .sortedByDescending { it.timestampMs }

    if (matching.isEmpty()) {
      return DoseCountdownEvaluation(
        family = family,
        familyLabelFa = familyLabelFa,
        minIntervalHours = minIntervalHours,
        maxDoses24h = maxDoses24h,
        dosesLast24h = 0,
        state = DoseCountdownState.NO_RECENT_LOG,
        remainingMs = 0L,
        elapsedFraction = 1f,
        countdownHhMmFa = PersianNormalizer.toPersianDigits("00:00"),
        countdownHhMmSsFa = PersianNormalizer.toPersianDigits("00:00:00"),
        earliestNextTimeMs = null,
        earliestNextTimeLabelFa = null,
        lastDoseLabelFa = null,
        crossFormulationWarningFa = null,
        headlineFa = "نوبتی از $familyLabelFa در ۲۴ ساعت اخیر ثبت نشده است",
        sublineFa = "حداقل فاصله استاندارد رایج: ${PersianNormalizer.toPersianDigits(minIntervalHours.toString())} ساعت. نبود ثبت به معنی مصرف‌نشدن نیست.",
      )
    }

    val latest = matching.first()
    val shownTime = latest.givenAtLabelFa.ifBlank { FeverDoseTimelineEngine.formatHourMinute(latest.timestampMs) }
    val lastDoseLabelFa = "${latest.medicationNameFa} · ساعت $shownTime"
    val elapsedMs = (nowMs - latest.timestampMs).coerceAtLeast(0L)
    val remainingMs = (minIntervalMs - elapsedMs).coerceAtLeast(0L)
    val elapsedFraction = (elapsedMs.toFloat() / minIntervalMs.toFloat()).coerceIn(0f, 1f)
    val earliestNextMs = latest.timestampMs + minIntervalMs
    val earliestNextLabelFa = FeverDoseTimelineEngine.formatHourMinute(earliestNextMs)

    val hasShortOverlap = matching.zipWithNext().any { (newer, older) -> newer.timestampMs - older.timestampMs < minIntervalMs }
    val crossWarning =
      if (remainingMs > 0L && isDifferentFormulation(latest, selectedFormulation)) {
        "هشدار تداخل غلظت/فرم دارو: آخرین نوبت $familyLabelFa با فرم یا غلظت متفاوت (${latest.medicationNameFa}) در ساعت $shownTime ثبت شده است. هر دو فرم از یک ماده مؤثره محسوب می‌شوند و نباید هم‌زمان یا پیش از پایان فاصله ${PersianNormalizer.toPersianDigits(minIntervalHours.toString())} ساعته مصرف شوند."
      } else {
        null
      }

    val hhmmFa = PersianNormalizer.toPersianDigits(formatHhMm(remainingMs))
    val hhmmssFa = PersianNormalizer.toPersianDigits(formatHhMmSs(remainingMs))

    return when {
      matching.size >= maxDoses24h -> DoseCountdownEvaluation(
        family = family,
        familyLabelFa = familyLabelFa,
        minIntervalHours = minIntervalHours,
        maxDoses24h = maxDoses24h,
        dosesLast24h = matching.size,
        state = DoseCountdownState.CAP_REACHED,
        remainingMs = remainingMs,
        elapsedFraction = elapsedFraction,
        countdownHhMmFa = hhmmFa,
        countdownHhMmSsFa = hhmmssFa,
        earliestNextTimeMs = null,
        earliestNextTimeLabelFa = null,
        lastDoseLabelFa = lastDoseLabelFa,
        crossFormulationWarningFa = crossWarning,
        headlineFa = "سقف ۲۴ ساعته $familyLabelFa پر شده است (${PersianNormalizer.toPersianDigits(matching.size.toString())} از ${PersianNormalizer.toPersianDigits(maxDoses24h.toString())})",
        sublineFa = "پیش از هر نوبت جدید حتماً با پزشک یا داروساز مشورت کنید.",
      )
      hasShortOverlap -> DoseCountdownEvaluation(
        family = family,
        familyLabelFa = familyLabelFa,
        minIntervalHours = minIntervalHours,
        maxDoses24h = maxDoses24h,
        dosesLast24h = matching.size,
        state = DoseCountdownState.OVERLAP_REVIEW,
        remainingMs = remainingMs,
        elapsedFraction = elapsedFraction,
        countdownHhMmFa = hhmmFa,
        countdownHhMmSsFa = hhmmssFa,
        earliestNextTimeMs = null,
        earliestNextTimeLabelFa = null,
        lastDoseLabelFa = lastDoseLabelFa,
        crossFormulationWarningFa = crossWarning,
        headlineFa = "فاصله کوتاه میان نوبت‌های ثبت‌شده $familyLabelFa",
        sublineFa = "بین دو نوبت اخیر کمتر از ${PersianNormalizer.toPersianDigits(minIntervalHours.toString())} ساعت فاصله ثبت شده است؛ پیش از نوبت بعدی با داروساز هماهنگ کنید.",
      )
      remainingMs > 0L -> DoseCountdownEvaluation(
        family = family,
        familyLabelFa = familyLabelFa,
        minIntervalHours = minIntervalHours,
        maxDoses24h = maxDoses24h,
        dosesLast24h = matching.size,
        state = DoseCountdownState.WAITING,
        remainingMs = remainingMs,
        elapsedFraction = elapsedFraction,
        countdownHhMmFa = hhmmFa,
        countdownHhMmSsFa = hhmmssFa,
        earliestNextTimeMs = earliestNextMs,
        earliestNextTimeLabelFa = earliestNextLabelFa,
        lastDoseLabelFa = lastDoseLabelFa,
        crossFormulationWarningFa = crossWarning,
        headlineFa = "$hhmmFa تا پایان حداقل فاصله ${PersianNormalizer.toPersianDigits(minIntervalHours.toString())} ساعته",
        sublineFa = "زودترین زمان پایان فاصله ثبت‌شده: ساعت $earliestNextLabelFa (این شمارشگر مجوز مصرف نیست).",
      )
      else -> DoseCountdownEvaluation(
        family = family,
        familyLabelFa = familyLabelFa,
        minIntervalHours = minIntervalHours,
        maxDoses24h = maxDoses24h,
        dosesLast24h = matching.size,
        state = DoseCountdownState.ELAPSED,
        remainingMs = 0L,
        elapsedFraction = 1f,
        countdownHhMmFa = PersianNormalizer.toPersianDigits("00:00"),
        countdownHhMmSsFa = PersianNormalizer.toPersianDigits("00:00:00"),
        earliestNextTimeMs = null,
        earliestNextTimeLabelFa = null,
        lastDoseLabelFa = lastDoseLabelFa,
        crossFormulationWarningFa = null,
        headlineFa = "حداقل فاصله ${PersianNormalizer.toPersianDigits(minIntervalHours.toString())} ساعته $familyLabelFa سپری شده است",
        sublineFa = "تعداد ثبت ۲۴ ساعته: ${PersianNormalizer.toPersianDigits(matching.size.toString())} از ${PersianNormalizer.toPersianDigits(maxDoses24h.toString())} نوبت. پیش از هر نوبت نیاز کودک و برچسب بطری را بررسی کنید.",
      )
    }
  }
}
