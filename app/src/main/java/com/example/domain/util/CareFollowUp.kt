package com.example.domain.util

enum class SymptomTrend(val id: String, val labelFa: String) {
  IMPROVING("IMPROVING", "علائم بهتر شده است"),
  UNCHANGED("UNCHANGED", "تغییری نکرده است"),
  WORSENING("WORSENING", "علائم بدتر شده است"),
}

enum class MedicationAdherence(val id: String, val labelFa: String) {
  TAKEN_AS_DIRECTED("TAKEN_AS_DIRECTED", "مطابق کارت مراقبت مصرف شده"),
  REFUSAL_OR_MISSED("REFUSAL_OR_MISSED", "امتناع کودک یا فراموشی نوبت"),
  STOPPED_EARLY("STOPPED_EARLY", "مصرف پیش از موعد متوقف شده"),
}

enum class CareFollowUpActionLevel {
  URGENT_ESCALATION,
  PHARMACIST_REVIEW,
  CONTINUE_HOME_MONITORING,
}

data class CareFollowUpAdverseFlag(
  val id: String,
  val labelFa: String,
  val isRedFlag: Boolean,
)

data class CareFollowUpInput(
  val symptomTrend: SymptomTrend,
  val adherence: MedicationAdherence,
  val adverseFlagIds: Set<String>,
  val parentNoteFa: String = "",
)

data class CareFollowUpEvaluation(
  val actionLevel: CareFollowUpActionLevel,
  val headlineFa: String,
  val guidanceFa: String,
  val activeRedFlags: List<CareFollowUpAdverseFlag>,
  val activeNonUrgentFlags: List<CareFollowUpAdverseFlag>,
  val nextStepsFa: List<String>,
)

data class ContinueCareContext(
  val childAliasFa: String = "",
  val childAgeLabelFa: String = "",
  val childWeightKgText: String = "",
  val activeCareCardTitleFa: String = "",
  val latestTempSummaryFa: String = "",
  val latestDoseSummaryFa: String = "",
)

object CareFollowUp {
  val ADVERSE_FLAGS: List<CareFollowUpAdverseFlag> =
    listOf(
      CareFollowUpAdverseFlag("rash_or_swelling", "کهیر، بثورات پوستی جدید یا تورم لب/صورت", isRedFlag = true),
      CareFollowUpAdverseFlag("breathing_trouble", "تنگی نفس، خس‌خس یا تنفس سریع/سخت", isRedFlag = true),
      CareFollowUpAdverseFlag("severe_lethargy_or_dehydration", "بی‌حالی شدید، خواب‌آلودگی غیرعادی یا علائم کم‌آبی (پوشک خشک)", isRedFlag = true),
      CareFollowUpAdverseFlag("persistent_high_fever", "تب بالای ۳۹ درجه، تداوم تب بیش از ۷۲ ساعت یا تب ۳۸+ در نوزاد زیر ۳ ماه", isRedFlag = true),
      CareFollowUpAdverseFlag("vomiting_or_stomach_upset", "استفراغ پس از دارو، دل‌درد یا اسهال خفیف", isRedFlag = false),
    )

  fun evaluate(input: CareFollowUpInput): CareFollowUpEvaluation {
    val activeFlags = ADVERSE_FLAGS.filter { it.id in input.adverseFlagIds }
    val activeRedFlags = activeFlags.filter { it.isRedFlag }
    val activeNonUrgentFlags = activeFlags.filter { !it.isRedFlag }

    if (activeRedFlags.isNotEmpty() || input.symptomTrend == SymptomTrend.WORSENING) {
      val hasAllergyOrBreathing =
        activeRedFlags.any { it.id == "rash_or_swelling" || it.id == "breathing_trouble" }
      return CareFollowUpEvaluation(
        actionLevel = CareFollowUpActionLevel.URGENT_ESCALATION,
        headlineFa = "ارجاع فوری: نیازمند ارزیابی پزشک یا مراجعه فوری به مرکز اورژانس",
        guidanceFa =
          if (hasAllergyOrBreathing) {
            "وجود بثورات/تورم یا مشکل تنفسی می‌تواند نشانه واکنش حساسیتی یا اورژانس باشد. نوبت بعدی دارو را تا ارزیابی پزشک ندهید و فوراً به پزشک یا مرکز اورژانس مراجعه کنید."
          } else {
            "بدتر شدن علائم یا وجود نشانه خطر در منزل نیازمند معاینه فوری پزشک اطفال یا مراجعه به اورژانس است."
          },
        activeRedFlags = activeRedFlags,
        activeNonUrgentFlags = activeNonUrgentFlags,
        nextStepsFa =
          listOf(
            "کارت مراقبت فعلی و بطری داروهای مصرفی کودک را همراه خود به پزشک یا اورژانس ببرید.",
            "خلاصه پیگیری زیر را برای صرفه‌جویی در زمان ویزیت کپی و به کادر درمان نشان دهید.",
          ),
      )
    }

    if (
      input.adherence != MedicationAdherence.TAKEN_AS_DIRECTED ||
      input.symptomTrend == SymptomTrend.UNCHANGED ||
      activeNonUrgentFlags.isNotEmpty()
    ) {
      return CareFollowUpEvaluation(
        actionLevel = CareFollowUpActionLevel.PHARMACIST_REVIEW,
        headlineFa = "نیازمند بازبینی داروساز برای ادامه مراقبت",
        guidanceFa =
          "فراموشی نوبت، امتناع کودک، عارضه گوارشی خفیف یا بدون تغییر ماندن علائم باید توسط داروساز یا پزشک بازبینی شود. هرگز دوز بعدی را دو برابر نکنید.",
        activeRedFlags = activeRedFlags,
        activeNonUrgentFlags = activeNonUrgentFlags,
        nextStepsFa =
          listOf(
            "خلاصه «ادامه مراقبت قبلی» را کپی کرده و در بخش سؤال از داروساز یا مراجعه حضوری ارائه دهید.",
            "در صورت استفراغ بلافاصله پس از دارو، پیش از تکرار دوز حتماً با داروساز یا پزشک هماهنگ کنید.",
          ),
      )
    }

    return CareFollowUpEvaluation(
      actionLevel = CareFollowUpActionLevel.CONTINUE_HOME_MONITORING,
      headlineFa = "روند رو به بهبود — ادامه مراقبت مطابق کارت فعلی",
      guidanceFa =
        "علائم کودک در مسیر بهبود است و نشانه خطر ثبت نشده است. دوره مراقبت را مطابق دستور کارت ادامه دهید و در صورت تغییر وضعیت دوباره پیگیری ثبت کنید.",
      activeRedFlags = activeRedFlags,
      activeNonUrgentFlags = activeNonUrgentFlags,
      nextStepsFa =
        listOf(
          "فاصله بین نوبت‌ها و مقدار دقیق mL با سرنگ مدرج را همچنان ثبت و بررسی کنید.",
          "در صورت بازگشت تب یا بروز هر نشانه جدید، بلافاصله پیگیری جدید ثبت کنید.",
        ),
    )
  }

  fun buildContinueCareSummaryFa(
    input: CareFollowUpInput,
    evaluation: CareFollowUpEvaluation,
    context: ContinueCareContext = ContinueCareContext(),
  ): String {
    val lines = mutableListOf<String>()
    lines.add("گزارش پیگیری در منزل و ادامه مراقبت قبلی — مانو کید")
    val childParts = buildList {
      if (context.childAliasFa.isNotBlank()) add("کودک: ${context.childAliasFa.trim()}")
      if (context.childAgeLabelFa.isNotBlank()) add("سن: ${context.childAgeLabelFa.trim()}")
      if (context.childWeightKgText.isNotBlank()) add("وزن: ${context.childWeightKgText.trim()} کیلوگرم")
    }
    if (childParts.isNotEmpty()) lines.add(childParts.joinToString(" · "))
    if (context.activeCareCardTitleFa.isNotBlank()) lines.add("کارت مراقبت فعال: ${context.activeCareCardTitleFa.trim()}")
    if (context.latestTempSummaryFa.isNotBlank()) lines.add("آخرین تب ثبت‌شده: ${context.latestTempSummaryFa.trim()}")
    if (context.latestDoseSummaryFa.isNotBlank()) lines.add("آخرین دوز ثبت‌شده: ${context.latestDoseSummaryFa.trim()}")

    lines.add("روند علائم در منزل: ${input.symptomTrend.labelFa}")
    lines.add("وضعیت مصرف دارو: ${input.adherence.labelFa}")

    val allFlags = evaluation.activeRedFlags + evaluation.activeNonUrgentFlags
    if (allFlags.isNotEmpty()) {
      lines.add("علائم یا عوارض گزارش‌شده: ${allFlags.joinToString("؛ ") { it.labelFa }}")
    } else {
      lines.add("علائم هشدار یا عارضه جدید گزارش نشده است.")
    }

    if (input.parentNoteFa.isNotBlank()) {
      lines.add("یادداشت والد: ${input.parentNoteFa.trim()}")
    }

    lines.add("نتیجه پایش ساختاریافته: ${evaluation.headlineFa}")
    lines.add("توضیح ایمنی: این گزارش جهت تسهیل بازبینی داروساز یا پزشک تنظیم شده و جایگزین معاینه بالینی نیست.")
    return lines.joinToString("\n")
  }
}
