package com.example.domain.util

import com.example.domain.model.AgeBand
import java.util.Locale

data class HomeCarePriorityEvaluation(
  val isActiveFeverMode: Boolean,
  val badgeFa: String,
  val reasonFa: String,
  val latestTempCelsius: Float?,
  val hasActiveDoseWindow: Boolean,
)

object HomePriorityEngine {
  fun evaluate(
    snapshot: FeverDoseTimelineSnapshot,
    nowMs: Long = System.currentTimeMillis(),
  ): HomeCarePriorityEvaluation {
    val latestTemp = snapshot.latestTempCelsius
    val hasHighTemp = latestTemp != null && latestTemp >= 38.0f

    val cooldowns = FeverDoseTimelineEngine.evaluateCooldownStatuses(snapshot, nowMs)
    val maxRemainingMin = cooldowns.filter { it.dosesLast24h > 0 }.maxOfOrNull { it.minutesRemaining } ?: 0
    val hasActiveDoseWindow = maxRemainingMin > 0

    if (hasHighTemp) {
      return HomeCarePriorityEvaluation(
        isActiveFeverMode = true,
        badgeFa = "حالت پیگیری فعال تب",
        reasonFa = "آخرین دمای ثبت‌شده ${FeverDoseTimelineEngine.formatTempC(latestTemp!!)} است؛ ابزارهای تب، شمارشگر دوز و بررسی علائم در اولویت قرار گرفته‌اند.",
        latestTempCelsius = latestTemp,
        hasActiveDoseWindow = hasActiveDoseWindow,
      )
    }

    if (hasActiveDoseWindow) {
      val hrs = maxRemainingMin / 60
      val remM = maxRemainingMin % 60
      val dur = if (hrs > 0) {
        "${PersianNormalizer.toPersianDigits(hrs.toString())} ساعت" +
          if (remM > 0) " و ${PersianNormalizer.toPersianDigits(remM.toString())} دقیقه" else ""
      } else {
        "${PersianNormalizer.toPersianDigits(remM.toString())} دقیقه"
      }
      return HomeCarePriorityEvaluation(
        isActiveFeverMode = true,
        badgeFa = "پنجره فعال داروی تب‌بر",
        reasonFa = "حدود $dur تا پایان حداقل فاصله آخرین تب‌بر ثبت‌شده باقی مانده است.",
        latestTempCelsius = latestTemp,
        hasActiveDoseWindow = true,
      )
    }

    return HomeCarePriorityEvaluation(
      isActiveFeverMode = false,
      badgeFa = "پایش روتین کودک",
      reasonFa = "تب فعال یا فاصله دارویی باز در ۲۴ ساعت اخیر ثبت نشده است.",
      latestTempCelsius = latestTemp,
      hasActiveDoseWindow = false,
    )
  }

  fun ageBandFromExactMonths(ageMonths: Int): AgeBand =
    when {
      ageMonths < 3 -> AgeBand.NEWBORN
      ageMonths < 12 -> AgeBand.INFANT_3_12M
      ageMonths < 36 -> AgeBand.TODDLER_1_3Y
      ageMonths < 72 -> AgeBand.PRESCHOOL_3_6Y
      else -> AgeBand.SCHOOL_6_PLUS
    }

  /**
   * Conservative navigational filter for Product Atlas ("متناسب با سن کودک من").
   * Never asserts unverified items are clinically safe or dosed appropriately.
   */
  fun matchesConservativeAtlasAgeCue(searchableText: String, ageMonths: Int?): Boolean {
    if (ageMonths == null || ageMonths < 0) return true
    val t = PersianNormalizer.normalize(searchableText).lowercase(Locale.ROOT)
    val stage1 = Regex("""(?:شماره|مرحله|stage|step)\s*1\b|شروع از تولد|0\s*تا\s*6|0\s*[-–]\s*6\s*m""").containsMatchIn(t)
    val stage2 = Regex("""(?:شماره|مرحله|stage|step)\s*2\b|6\s*تا\s*12|6\s*[-–]\s*12\s*m""").containsMatchIn(t)
    val stage3 = Regex("""(?:شماره|مرحله|stage|step)\s*3\b|بالای\s*1\s*سال|12\s*ماه\+""").containsMatchIn(t)

    if (stage1 && ageMonths >= 6) return false
    if (stage2 && (ageMonths < 6 || ageMonths >= 12)) return false
    if (stage3 && ageMonths < 12) return false

    val over2y = Regex("""بالای\s*2\s*سال|2\+\s*years|زیر\s*2\s*سال\s*ممنوع""").containsMatchIn(t)
    val over6m = Regex("""بالای\s*6\s*ماه|از\s*6\s*ماه|6\+\s*months""").containsMatchIn(t)
    val over1y = Regex("""بالای\s*1\s*سال|از\s*1\s*سال|1\+\s*year|بالای\s*12\s*ماه""").containsMatchIn(t)
    val newborn = Regex("""نوزاد|0\s*-\s*6|0\s*تا\s*6\s*ماه""").containsMatchIn(t)

    if (over2y && ageMonths < 24) return false
    if (over6m && ageMonths < 6) return false
    if (over1y && ageMonths < 12) return false
    if (newborn && ageMonths >= 12) return false

    return when {
      stage1 || stage2 || stage3 -> true
      over2y && ageMonths >= 24 -> true
      over6m && ageMonths >= 6 -> true
      over1y && ageMonths >= 12 -> true
      newborn && ageMonths < 12 -> true
      else -> false
    }
  }
}
