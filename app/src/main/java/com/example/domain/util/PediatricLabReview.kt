package com.example.domain.util

enum class PediatricLabPanelId(val id: String) {
  CBC("cbc"),
  URINALYSIS("urinalysis"),
  INFLAMMATION("inflammation"),
  IRON_VITD("iron_vitd"),
  NEONATAL_BILIRUBIN_TSH("neonatal_bilirubin_tsh"),
}

enum class LabRangeComparison {
  INCOMPLETE,
  REQUIRES_LAB_RANGE,
  BELOW_LAB_REF,
  WITHIN_LAB_REF,
  ABOVE_LAB_REF,
}

enum class LabReviewUrgency {
  URGENT_PHYSICIAN_OR_115,
  PHYSICIAN_REVIEW_RECOMMENDED,
  NEEDS_REFERENCE_RANGE,
  DISCUSS_WITH_CLINICIAN,
  EMPTY,
}

data class PediatricLabParameterSpec(
  val id: String,
  val labelFa: String,
  val codeEn: String,
  val commonUnits: List<String>,
  val parentGuidanceFa: String,
)

data class PediatricLabPanelSpec(
  val id: PediatricLabPanelId,
  val titleFa: String,
  val subtitleFa: String,
  val ageContextWarningFa: String,
  val pharmacistPreparationTipsFa: List<String>,
  val parameters: List<PediatricLabParameterSpec>,
)

data class PediatricLabRedFlagSpec(
  val id: String,
  val labelFa: String,
  val urgentAdviceFa: String,
)

data class LabParameterEntryInput(
  val parameterId: String,
  val measuredValueText: String = "",
  val unitText: String = "",
  val refMinText: String = "",
  val refMaxText: String = "",
)

data class LabParameterEvaluation(
  val parameterId: String,
  val labelFa: String,
  val codeEn: String,
  val measuredValue: Double?,
  val unit: String,
  val refMin: Double?,
  val refMax: Double?,
  val comparison: LabRangeComparison,
  val statusLabelFa: String,
  val noteFa: String,
)

data class PediatricLabReviewResult(
  val panel: PediatricLabPanelSpec,
  val evaluations: List<LabParameterEvaluation>,
  val activeRedFlags: List<PediatricLabRedFlagSpec>,
  val urgency: LabReviewUrgency,
  val headlineFa: String,
  val actionGuidanceFa: String,
  val nonDiagnosticDisclaimerFa: String,
)

data class PediatricLabBriefContext(
  val childAliasFa: String = "",
  val childAgeLabelFa: String = "",
  val childWeightKgText: String = "",
  val labDateFa: String = "",
  val samplingOrNotesFa: String = "",
)

object PediatricLabReview {
  const val NON_DIAGNOSTIC_DISCLAIMER_FA: String =
    "مانو ابزار سازمان‌دهی و مقایسه با بازه مرجع چاپ‌شده آزمایشگاه است و هیچ‌گونه تشخیص پزشکی، تأیید سلامت یا تجویز دارو انجام نمی‌دهد. تفسیر نهایی آزمایش کودک فقط بر عهده پزشک معالج است."

  val RED_FLAGS: List<PediatricLabRedFlagSpec> =
    listOf(
      PediatricLabRedFlagSpec(
        id = "neonatal_jaundice_under_14d",
        labelFa = "نوزاد زیر ۱۴ روز با زردی پوست/چشم یا افزایش بیلی‌روبین",
        urgentAdviceFa = "ارزیابی بیلی‌روبین نوزاد وابسته به سن ساعتی و نمودار تخصصی است و نیاز به بررسی فوری پزشک/بخش نوزادان دارد.",
      ),
      PediatricLabRedFlagSpec(
        id = "fever_with_abnormal_ua",
        labelFa = "تب همراه با تغییر آزمایش ادرار، بی‌قراری شدید یا سوزش ادرار",
        urgentAdviceFa = "احتمال عفونت ادراری تب‌دار در کودک نیازمند معاینه سریع پزشک و بررسی کشت ادرار است.",
      ),
      PediatricLabRedFlagSpec(
        id = "pallor_petechiae_bleeding",
        labelFa = "رنگ‌پریدگی شدید، کبودی بی‌دلیل، نقاط قرمز پوستی یا خونریزی",
        urgentAdviceFa = "این علائم همراه با آزمایش خون نیازمند مراجعه فوری به اورژانس یا پزشک اطفال است.",
      ),
      PediatricLabRedFlagSpec(
        id = "dehydration_or_breathing_distress",
        labelFa = "خواب‌آلودگی شدید، تنگی نفس، تشنج یا ناتوانی در نوشیدن مایعات",
        urgentAdviceFa = "معطل پاسخ آزمایش نمانید؛ بلافاصله به نزدیک‌ترین مرکز اورژانس اطفال مراجعه کنید.",
      ),
    )

  val PANELS: List<PediatricLabPanelSpec> =
    listOf(
      PediatricLabPanelSpec(
        id = PediatricLabPanelId.CBC,
        titleFa = "شمارش کامل خون (CBC)",
        subtitleFa = "هموگلوبین، گلبول سفید، پلاکت و شاخص حجم گلبول (MCV)",
        ageContextWarningFa = "بازه طبیعی Hb، WBC و MCV از بدو تولد تا سن مدرسه کاملاً تغییر می‌کند؛ فقط بازه چاپ‌شده روی برگه آزمایشگاه معتبر است.",
        pharmacistPreparationTipsFa = listOf(
          "نام کامل آزمایشگاه، تاریخ نمونه‌گیری و سن دقیق کودک هنگام آزمایش را در برگه همراه داشته باشید.",
          "مصرف اخیر مکمل آهن یا عفونت ویروسی چند روز گذشته را حتماً به پزشک و داروساز اطلاع دهید.",
        ),
        parameters = listOf(
          PediatricLabParameterSpec("hb", "هموگلوبین (Hb)", "Hb", listOf("g/dL"), "مقدار Hb و بازه مرجع سنی درج‌شده در ستون Reference برگه را دقیق وارد کنید."),
          PediatricLabParameterSpec("wbc", "گلبول سفید (WBC)", "WBC", listOf("10^3/µL", "/µL"), "واحد گزارش (مثلاً هزار در میکرولیتر) در آزمایشگاه‌ها متفاوت است؛ دقیقاً مطابق برگه ثبت شود."),
          PediatricLabParameterSpec("plt", "پلاکت (PLT)", "PLT", listOf("10^3/µL", "/µL"), "مقدار پلاکت به تنهایی تفسیر نمی‌شود و باید کنار علائم بالینی و لام خون بررسی شود."),
          PediatricLabParameterSpec("mcv", "حجم متوسط گلبول (MCV)", "MCV", listOf("fL"), "MCV در کودکان خردسال با بزرگسالان متفاوت است و کنار فریتین و تالاسمی مینور بررسی می‌شود."),
        ),
      ),
      PediatricLabPanelSpec(
        id = PediatricLabPanelId.URINALYSIS,
        titleFa = "آزمایش و کشت ادرار (U/A & U/C)",
        subtitleFa = "گلبول سفید ادرار، گلبول قرمز و شمارش کلونی کشت ادرار",
        ageContextWarningFa = "روش نمونه‌گیری ادرار (کیسه ادرار، میانه ادرار یا کاتتر) در احتمال آلودگی نمونه و تفسیر کشت حیاتی است.",
        pharmacistPreparationTipsFa = listOf(
          "حتماً یادداشت کنید نمونه با کیسه ادرار گرفته شده یا نمونه میانه تمیز (Clean Catch).",
          "اگر کودک پیش از آزمایش آنتی‌بیوتیک مصرف کرده، به پزشک اطلاع دهید تا نتیجه کشت درست تفسیر شود.",
        ),
        parameters = listOf(
          PediatricLabParameterSpec("ua_wbc", "گلبول سفید ادرار (WBC/HPF)", "U/A WBC", listOf("/HPF"), "عدد بالایی که روی برگه چاپ شده را با بازه مرجع ثبت کنید."),
          PediatricLabParameterSpec("ua_rbc", "گلبول قرمز ادرار (RBC/HPF)", "U/A RBC", listOf("/HPF"), "وجود RBC در ادرار همراه با علائم یا تغییر رنگ ادرار نیاز به بررسی پزشک دارد."),
          PediatricLabParameterSpec("uc_cfu", "شمارش کلونی کشت ادرار (CFU/mL)", "U/C CFU", listOf("CFU/mL"), "نوع میکروب و جدول آنتی‌بیوگرام را در یادداشت برای پزشک یا داروساز بنویسید."),
        ),
      ),
      PediatricLabPanelSpec(
        id = PediatricLabPanelId.INFLAMMATION,
        titleFa = "شاخص‌های التهاب (CRP / ESR)",
        subtitleFa = "پروتئین واکنشی C و سرعت رسوب گلبول قرمز",
        ageContextWarningFa = "واحد CRP می‌تواند mg/L یا mg/dL (ده برابر تفاوت!) باشد. هرگز بدون تطبیق واحد برگه قضاوت نکنید.",
        pharmacistPreparationTipsFa = listOf(
          "واحد چاپ‌شده کنار عدد CRP (mg/L در برابر mg/dL) را دو بار چک کنید.",
          "بالا بودن CRP یا ESR علت التهاب (ویروسی یا باکتریایی) را به تنهایی مشخص نمی‌کند و جایگزین معاینه نیست.",
        ),
        parameters = listOf(
          PediatricLabParameterSpec("crp", "CRP (پروتئین واکنشی C)", "CRP", listOf("mg/L", "mg/dL"), "واحد دقیق روی برگه و سقف مرجع آزمایشگاه (Ref Max) را وارد کنید."),
          PediatricLabParameterSpec("esr", "ESR (ساعت اول)", "ESR", listOf("mm/hr"), "ESR به‌تنهایی تشخیص‌دهنده نیست و باید همراه علائم بالینی بررسی شود."),
        ),
      ),
      PediatricLabPanelSpec(
        id = PediatricLabPanelId.IRON_VITD,
        titleFa = "آهن، فریتین و ویتامین D",
        subtitleFa = "ارزیابی ذخایر آهن و سطح ۲۵-هیدروکسی ویتامین D",
        ageContextWarningFa = "فریتین در زمان عفونت یا تب می‌تواند به‌طور کاذب بالا نشان داده شود؛ مکمل‌ها را هرگز بدون نظر پزشک تغییر ندهید.",
        pharmacistPreparationTipsFa = listOf(
          "نام برند و غلظت دقیق قطره یا شربت آهن/ویتامین D مصرفی کودک را کنار برگه آزمایش بنویسید.",
          "برای ویتامین D حتماً واحد ng/mL در برابر nmol/L را از برگه بررسی کنید.",
        ),
        parameters = listOf(
          PediatricLabParameterSpec("vit_d", "ویتامین D (25-OH)", "25-OH Vit D", listOf("ng/mL", "nmol/L"), "واحد ng/mL با nmol/L حدود ۲.۵ برابر تفاوت دارد؛ دقیقاً مطابق برگه وارد کنید."),
          PediatricLabParameterSpec("ferritin", "فریتین (Ferritin)", "Ferritin", listOf("ng/mL", "µg/L"), "اگر کودک هنگام آزمایش تب یا سرماخوردگی داشته، در یادداشت ذکر کنید."),
          PediatricLabParameterSpec("serum_iron", "آهن سرم (Serum Iron)", "Serum Iron", listOf("µg/dL"), "زمان نمونه‌گیری و مصرف اخیر قطره آهن روی نتیجه اثر می‌گذارد."),
        ),
      ),
      PediatricLabPanelSpec(
        id = PediatricLabPanelId.NEONATAL_BILIRUBIN_TSH,
        titleFa = "بیلی‌روبین و غربالگری تیروئید نوزاد",
        subtitleFa = "بیلی‌روبین تام، بیلی‌روبین مستقیم و TSH غربالگری",
        ageContextWarningFa = "تفسیر بیلی‌روبین نوزاد فقط بر اساس سن ساعتی نوزاد، هفته تولد (رسیده یا نارس) و نمودار درمانی پزشک ممکن است.",
        pharmacistPreparationTipsFa = listOf(
          "سن دقیق نوزاد بر حسب ساعت/روز هنگام خون‌گیری و هفته بارداری هنگام تولد را حتماً یادداشت کنید.",
          "افزایش بیلی‌روبین مستقیم (Direct) یا تغییر رنگ مدفوع/ادرار نیازمند ارزیابی فوری پزشک اطفال است.",
        ),
        parameters = listOf(
          PediatricLabParameterSpec("total_bili", "بیلی‌روبین تام (Total Bilirubin)", "Total Bili", listOf("mg/dL", "µmol/L"), "بازه مرجع نوزادی وابسته به ساعت تولد است؛ در صورت زردی زیر ۱۴ روز فوراً با پزشک تماس بگیرید."),
          PediatricLabParameterSpec("direct_bili", "بیلی‌روبین مستقیم (Direct Bilirubin)", "Direct Bili", listOf("mg/dL", "µmol/L"), "بازه مرجع چاپ‌شده آزمایشگاه را ثبت کنید؛ بالا بودن بیلی‌روبین مستقیم مهم است."),
          PediatricLabParameterSpec("neonatal_tsh", "هورمون TSH نوزاد / کودک", "TSH", listOf("mIU/L", "µIU/mL"), "محدوده TSH در روزهای اول تولد با ماه‌های بعد فرق دارد؛ نتیجه غربالگری را سریع به پزشک نشان دهید."),
        ),
      ),
    )

  fun getPanel(panelId: PediatricLabPanelId): PediatricLabPanelSpec =
    PANELS.firstOrNull { it.id == panelId } ?: PANELS.first()

  fun parseLabDecimal(raw: String): Double? {
    val sb = StringBuilder(raw.length)
    for (ch in raw.trim()) {
      when {
        ch in '۰'..'۹' -> sb.append(('0'.code + (ch.code - '۰'.code)).toChar())
        ch in '٠'..'٩' -> sb.append(('0'.code + (ch.code - '٠'.code)).toChar())
        ch == ',' || ch == '،' || ch == '٫' -> sb.append('.')
        else -> sb.append(ch)
      }
    }
    val normalized = sb.toString()
    if (normalized.isEmpty()) return null
    if (!Regex("^-?\\d+(\\.\\d+)?$").matches(normalized)) return null
    val parsed = normalized.toDoubleOrNull() ?: return null
    if (!parsed.isFinite() || parsed < 0.0) return null
    return parsed
  }

  fun evaluate(
    panelId: PediatricLabPanelId,
    entries: List<LabParameterEntryInput>,
    checkedRedFlagIds: Set<String>,
  ): PediatricLabReviewResult {
    val panel = getPanel(panelId)
    val entryMap = entries.associateBy { it.parameterId }
    val activeRedFlags = RED_FLAGS.filter { it.id in checkedRedFlagIds }

    val evaluations =
      panel.parameters.map { param ->
        val input = entryMap[param.id]
        val measuredValue = input?.let { parseLabDecimal(it.measuredValueText) }
        val refMin = input?.let { parseLabDecimal(it.refMinText) }
        val refMax = input?.let { parseLabDecimal(it.refMaxText) }
        val unit = input?.unitText?.trim()?.ifEmpty { null } ?: param.commonUnits.firstOrNull().orEmpty()

        if (measuredValue == null) {
          LabParameterEvaluation(
            parameterId = param.id,
            labelFa = param.labelFa,
            codeEn = param.codeEn,
            measuredValue = null,
            unit = unit,
            refMin = refMin,
            refMax = refMax,
            comparison = LabRangeComparison.INCOMPLETE,
            statusLabelFa = "ثبت نشده",
            noteFa = "در صورت وجود روی برگه آزمایش، مقدار و بازه مرجع چاپ‌شده را وارد کنید.",
          )
        } else {
          val invalidRange = refMin != null && refMax != null && refMin > refMax
          when {
            (refMin == null && refMax == null) || invalidRange ->
              LabParameterEvaluation(
                parameterId = param.id,
                labelFa = param.labelFa,
                codeEn = param.codeEn,
                measuredValue = measuredValue,
                unit = unit,
                refMin = if (invalidRange) null else refMin,
                refMax = if (invalidRange) null else refMax,
                comparison = LabRangeComparison.REQUIRES_LAB_RANGE,
                statusLabelFa = "نیازمند بازه مرجع آزمایشگاه",
                noteFa =
                  if (invalidRange) "حداقل مرجع از حداکثر بیشتر وارد شده است؛ بازه چاپ‌شده برگه را اصلاح کنید."
                  else "بازه مرجع سنی در کودکان ثابت نیست؛ برای مقایسه ساختاریافته، حداقل یا حداکثر مرجع چاپ‌شده روی برگه را وارد کنید.",
              )
            refMin != null && measuredValue < refMin ->
              LabParameterEvaluation(
                parameterId = param.id,
                labelFa = param.labelFa,
                codeEn = param.codeEn,
                measuredValue = measuredValue,
                unit = unit,
                refMin = refMin,
                refMax = refMax,
                comparison = LabRangeComparison.BELOW_LAB_REF,
                statusLabelFa = "پایین‌تر از بازه مرجع برگه",
                noteFa = "مقدار واردشده کمتر از حداقل مرجع چاپ‌شده آزمایشگاه است؛ جهت تفسیر بالینی به پزشک نشان دهید.",
              )
            refMax != null && measuredValue > refMax ->
              LabParameterEvaluation(
                parameterId = param.id,
                labelFa = param.labelFa,
                codeEn = param.codeEn,
                measuredValue = measuredValue,
                unit = unit,
                refMin = refMin,
                refMax = refMax,
                comparison = LabRangeComparison.ABOVE_LAB_REF,
                statusLabelFa = "بالاتر از بازه مرجع برگه",
                noteFa = "مقدار واردشده بیشتر از حداکثر مرجع چاپ‌شده آزمایشگاه است؛ جهت تفسیر بالینی به پزشک نشان دهید.",
              )
            else ->
              LabParameterEvaluation(
                parameterId = param.id,
                labelFa = param.labelFa,
                codeEn = param.codeEn,
                measuredValue = measuredValue,
                unit = unit,
                refMin = refMin,
                refMax = refMax,
                comparison = LabRangeComparison.WITHIN_LAB_REF,
                statusLabelFa = "در محدوده مرجع چاپ‌شده برگه",
                noteFa = "این مقدار درون بازه چاپ‌شده آزمایشگاه قرار دارد؛ با این حال تفسیر نهایی کنار علائم کودک با پزشک است.",
              )
          }
        }
      }

    val entered = evaluations.filter { it.comparison != LabRangeComparison.INCOMPLETE }
    val hasOutOfRange =
      entered.any {
        it.comparison == LabRangeComparison.BELOW_LAB_REF || it.comparison == LabRangeComparison.ABOVE_LAB_REF
      }
    val hasMissingRange = entered.any { it.comparison == LabRangeComparison.REQUIRES_LAB_RANGE }

    return when {
      activeRedFlags.isNotEmpty() ->
        PediatricLabReviewResult(
          panel = panel,
          evaluations = evaluations,
          activeRedFlags = activeRedFlags,
          urgency = LabReviewUrgency.URGENT_PHYSICIAN_OR_115,
          headlineFa = "هشدار فوری: نیازمند ارزیابی سریع پزشک یا مراجعه فوری به مرکز اورژانس",
          actionGuidanceFa =
            "دست‌کم یک نشانه هشدار انتخاب شده است. هرگز به اتکای نتیجه آزمایش مراجعه اورژانسی را به تعویق نیندازید و برگه آزمایش را همراه خود به پزشک یا اورژانس ببرید.",
          nonDiagnosticDisclaimerFa = NON_DIAGNOSTIC_DISCLAIMER_FA,
        )
      entered.isEmpty() ->
        PediatricLabReviewResult(
          panel = panel,
          evaluations = evaluations,
          activeRedFlags = activeRedFlags,
          urgency = LabReviewUrgency.EMPTY,
          headlineFa = "آماده ثبت ساختاریافته مقادیر برگه آزمایش",
          actionGuidanceFa =
            "مقادیر چاپ‌شده و بازه مرجع (Reference Range) همان آزمایشگاه را وارد کنید تا خلاصه شفاف برای پزشک یا داروساز آماده شود.",
          nonDiagnosticDisclaimerFa = NON_DIAGNOSTIC_DISCLAIMER_FA,
        )
      hasOutOfRange ->
        PediatricLabReviewResult(
          panel = panel,
          evaluations = evaluations,
          activeRedFlags = activeRedFlags,
          urgency = LabReviewUrgency.PHYSICIAN_REVIEW_RECOMMENDED,
          headlineFa = "مقدار خارج از بازه مرجع چاپ‌شده آزمایشگاه ثبت شد",
          actionGuidanceFa =
            "خلاصه ساختاریافته زیر را برای بررسی پزشک اطفال (و هماهنگی مکمل یا دارو با داروساز) آماده کنید. هیچ دارویی را خودسرانه شروع یا قطع نکنید.",
          nonDiagnosticDisclaimerFa = NON_DIAGNOSTIC_DISCLAIMER_FA,
        )
      hasMissingRange ->
        PediatricLabReviewResult(
          panel = panel,
          evaluations = evaluations,
          activeRedFlags = activeRedFlags,
          urgency = LabReviewUrgency.NEEDS_REFERENCE_RANGE,
          headlineFa = "بازه مرجع چاپ‌شده آزمایشگاه ناقص است",
          actionGuidanceFa =
            "مانو بازه طبیعی ثابت برای همه کودکان فرض نمی‌کند. لطفاً حداقل یا حداکثر بازه مرجع چاپ‌شده روی برگه را وارد کنید تا مقایسه انجام شود.",
          nonDiagnosticDisclaimerFa = NON_DIAGNOSTIC_DISCLAIMER_FA,
        )
      else ->
        PediatricLabReviewResult(
          panel = panel,
          evaluations = evaluations,
          activeRedFlags = activeRedFlags,
          urgency = LabReviewUrgency.DISCUSS_WITH_CLINICIAN,
          headlineFa = "مقادیر ثبت‌شده در محدوده مرجع چاپ‌شده همین آزمایشگاه هستند",
          actionGuidanceFa =
            "قرار گرفتن در بازه مرجع به‌تنهایی به‌معنای عدم نیاز به ویزیت نیست؛ خلاصه زیر را در ویزیت بعدی یا هنگام مشورت با داروساز همراه داشته باشید.",
          nonDiagnosticDisclaimerFa = NON_DIAGNOSTIC_DISCLAIMER_FA,
        )
    }
  }

  fun buildBriefFa(
    result: PediatricLabReviewResult,
    context: PediatricLabBriefContext = PediatricLabBriefContext(),
  ): String {
    val lines = mutableListOf<String>()
    lines.add("خلاصه ساختاریافته آزمایش کودک — ${result.panel.titleFa}")
    val childParts = buildList {
      if (context.childAliasFa.isNotBlank()) add("کودک: ${context.childAliasFa.trim()}")
      if (context.childAgeLabelFa.isNotBlank()) add("سن: ${context.childAgeLabelFa.trim()}")
      if (context.childWeightKgText.isNotBlank()) add("وزن: ${context.childWeightKgText.trim()} کیلوگرم")
    }
    if (childParts.isNotEmpty()) lines.add(childParts.joinToString(" · "))
    if (context.labDateFa.isNotBlank()) lines.add("تاریخ آزمایش: ${context.labDateFa.trim()}")
    lines.add("وضعیت بررسی: ${result.headlineFa}")

    val entered = result.evaluations.filter { it.comparison != LabRangeComparison.INCOMPLETE }
    if (entered.isNotEmpty()) {
      lines.add("مقادیر ثبت‌شده از روی برگه آزمایشگاه:")
      entered.forEach { item ->
        val rangeStr =
          when {
            item.refMin != null && item.refMax != null -> "${item.refMin} تا ${item.refMax}"
            item.refMin != null -> "حداقل ${item.refMin}"
            item.refMax != null -> "حداکثر ${item.refMax}"
            else -> "ثبت‌نشده"
          }
        lines.add("- ${item.labelFa}: ${item.measuredValue} ${item.unit} | بازه مرجع آزمایشگاه: $rangeStr | وضعیت: ${item.statusLabelFa}")
      }
    } else {
      lines.add("هنوز مقدار عددی از برگه ثبت نشده است.")
    }

    if (result.activeRedFlags.isNotEmpty()) {
      lines.add("علائم هشدار انتخاب‌شده (نیازمند ارزیابی فوری):")
      result.activeRedFlags.forEach { rf -> lines.add("! ${rf.labelFa}") }
    }

    if (context.samplingOrNotesFa.isNotBlank()) {
      lines.add("یادداشت والد / روش نمونه‌گیری / داروهای اخیر: ${context.samplingOrNotesFa.trim()}")
    }

    lines.add("توضیح ایمنی: ${result.nonDiagnosticDisclaimerFa}")
    return lines.joinToString("\n")
  }
}
