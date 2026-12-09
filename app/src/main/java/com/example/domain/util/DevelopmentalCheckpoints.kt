package com.example.domain.util

import kotlinx.serialization.Serializable

@Serializable
enum class CheckpointObservationStatus(val labelFa: String) {
  OBSERVED("مشاهده شده"),
  NOT_YET("هنوز ندیده‌ام"),
  DISCUSS_WITH_DOCTOR("طرح در ویزیت پزشک"),
}

@Serializable
enum class DevelopmentalDomainId(val labelFa: String) {
  SOCIAL_EMOTIONAL("اجتماعی و هیجانی"),
  LANGUAGE_COMM("گفتار و ارتباط"),
  COGNITIVE("شناختی و یادگیری"),
  MOTOR("حرکتی درشت و ظریف"),
}

data class DevelopmentalCheckpointItem(
  val id: String,
  val domain: DevelopmentalDomainId,
  val promptFa: String,
  val watchHintFa: String,
)

data class DevelopmentalAgeWindow(
  val id: String,
  val months: Int,
  val labelFa: String,
  val iranWellChildNoteFa: String,
  val items: List<DevelopmentalCheckpointItem>,
)

@Serializable
data class DevelopmentalPreVisitState(
  val statuses: Map<String, CheckpointObservationStatus> = emptyMap(),
  val regressionConcern: Boolean = false,
  val parentNotesFa: String = "",
  val updatedAtLabelFa: String = "",
)

data class DevelopmentalWindowSummary(
  val window: DevelopmentalAgeWindow,
  val totalCount: Int,
  val observedCount: Int,
  val notYetCount: Int,
  val discussCount: Int,
  val regressionConcern: Boolean,
  val nonDiagnosticDisclaimerFa: String,
  val digestTitleFa: String,
  val summaryLinesFa: List<String>,
)

object DevelopmentalCheckpoints {
  const val NON_DIAGNOSTIC_DISCLAIMER_FA =
    "این چک‌لیست یک ابزار مشاهده والدین پیش از ویزیت پزشک اطفال است (CDC/AAP و مراقبت‌های کودک سالم ایران)؛ به‌تنهایی تشخیص یا نمره‌دهی پزشکی محسوب نمی‌شود."

  val WINDOWS: List<DevelopmentalAgeWindow> =
    listOf(
      DevelopmentalAgeWindow(
        id = "cp_2m",
        months = 2,
        labelFa = "۲ ماهگی",
        iranWellChildNoteFa = "در معاینه ۲ ماهگی مرکز بهداشت، تماس چشمی، لبخند و رفلکس شنوایی نیز بررسی می‌شود.",
        items =
          listOf(
            DevelopmentalCheckpointItem("cp_2m_soc_1", DevelopmentalDomainId.SOCIAL_EMOTIONAL, "با دیدن چهره والد یا شنیدن صدا، لبخند اجتماعی می‌زند", "هنگام صحبت آرام و لبخند از فاصله نزدیک (۲۰–۳۰ سانتی‌متری) نگاه کنید."),
            DevelopmentalCheckpointItem("cp_2m_lang_1", DevelopmentalDomainId.LANGUAGE_COMM, "صداهای ملایم (غان‌وغن/آوا) درمی‌آورد و به صدا واکنش نشان می‌دهد", "در سکوت و بیداری آرام به برگشت سر یا مکث کودک در پاسخ به صدا دقت کنید."),
            DevelopmentalCheckpointItem("cp_2m_cog_1", DevelopmentalDomainId.COGNITIVE, "چهره یا اسباب‌بازی نزدیک را با چشم دنبال می‌کند", "حرکت آرام اسباب‌بازی ساده از یک سمت به خط وسط."),
            DevelopmentalCheckpointItem("cp_2m_mot_1", DevelopmentalDomainId.MOTOR, "هنگام دمر (Tummy time تحت نظارت) سر را کوتاه بالا نگه می‌دارد", "روزانه چند نوبت کوتاه در بیداری و حضور والد انجام شود."),
          ),
      ),
      DevelopmentalAgeWindow(
        id = "cp_4m",
        months = 4,
        labelFa = "۴ ماهگی",
        iranWellChildNoteFa = "مقارن بودن حرکت دست‌وپا و کنترل گردن در معاینه ۴ ماهگی اهمیت دارد.",
        items =
          listOf(
            DevelopmentalCheckpointItem("cp_4m_soc_1", DevelopmentalDomainId.SOCIAL_EMOTIONAL, "خودبه‌خود برای جلب توجه لبخند می‌زند و با دیدن شما ذوق می‌کند", "واکنش به بازی و چهره والدین یا پرستار اصلی."),
            DevelopmentalCheckpointItem("cp_4m_lang_1", DevelopmentalDomainId.LANGUAGE_COMM, "با شنیدن صداها می‌خندد یا آواهای مختلف در جواب شما تکرار می‌کند", "گفت‌وگوی نوبتی (آواسازی متقابل با والد)."),
            DevelopmentalCheckpointItem("cp_4m_cog_1", DevelopmentalDomainId.COGNITIVE, "اگر گرسنه باشد با دیدن شیر یا آماده شدن برای تغذیه هیجان نشان می‌دهد", "شناخت نشانه‌های روزمره تغذیه."),
            DevelopmentalCheckpointItem("cp_4m_mot_1", DevelopmentalDomainId.MOTOR, "سر را در آغوش بدون حمایت ثابت نگه می‌دارد و دست را به سمت اسباب‌بازی می‌برد", "تقارن حرکت هر دو دست و باز کردن پنجه‌ها."),
          ),
      ),
      DevelopmentalAgeWindow(
        id = "cp_6m",
        months = 6,
        labelFa = "۶ ماهگی",
        iranWellChildNoteFa = "در ۶ ماهگی هم‌زمان با شروع غذای کمکی و قطره آهن، نشستن با تکیه و ارتباط چشمی چک می‌شود.",
        items =
          listOf(
            DevelopmentalCheckpointItem("cp_6m_soc_1", DevelopmentalDomainId.SOCIAL_EMOTIONAL, "چهره‌های آشنا را تشخیص می‌دهد و با نگاه در آینه لبخند می‌زند", "تفاوت واکنش به والدین در برابر چهره ناآشنا."),
            DevelopmentalCheckpointItem("cp_6m_lang_1", DevelopmentalDomainId.LANGUAGE_COMM, "نوبتی آواسازی می‌کند و صدای غلغل یا جیغ‌های شادی‌آمیز دارد", "پاسخ صوتی به نام خود یا صدای والد."),
            DevelopmentalCheckpointItem("cp_6m_cog_1", DevelopmentalDomainId.COGNITIVE, "اشیا را به دهان می‌برد تا بشناسد و با دست به سوی اسباب‌بازی دورتر می‌کشد", "اشیای کوچکِ قابل بلع همیشه دور نگه داشته شوند."),
            DevelopmentalCheckpointItem("cp_6m_mot_1", DevelopmentalDomainId.MOTOR, "از پشت به رو (یا برعکس) غلت می‌زند و با کمک یا تکیه دست‌ها می‌نشیند", "روی تشک ایمن کف زمین مشاهده کنید."),
          ),
      ),
      DevelopmentalAgeWindow(
        id = "cp_9m",
        months = 9,
        labelFa = "۹ ماهگی",
        iranWellChildNoteFa = "معاینه ۹ ماهگی به غربالگری بینایی، شنوایی، قلاب گرفتن انگشت‌ها و اضطراب غریبه می‌پردازد.",
        items =
          listOf(
            DevelopmentalCheckpointItem("cp_9m_soc_1", DevelopmentalDomainId.SOCIAL_EMOTIONAL, "نسبت به غریبه‌ها خجالت یا احتیاط نشان می‌دهد و با دالی‌موشه لبخند می‌زند", "بازی‌های تعاملی ساده با والد."),
            DevelopmentalCheckpointItem("cp_9m_lang_1", DevelopmentalDomainId.LANGUAGE_COMM, "هجاهای تکراری مثل «ماما/بابا/دادا» را نامفهوم تکرار می‌کند و به نامش برمی‌گردد", "وقتی آرام نامش را صدا می‌زنید به منبع صدا برگردد."),
            DevelopmentalCheckpointItem("cp_9m_cog_1", DevelopmentalDomainId.COGNITIVE, "اسباب‌بازی که جلوی چشمش زیر پارچه پنهان شده را پیدا می‌کند", "درک ماندگاری اشیا و ضربه زدن دو جسم به هم."),
            DevelopmentalCheckpointItem("cp_9m_mot_1", DevelopmentalDomainId.MOTOR, "بدون تکیه می‌نشیند و با نوک شست و سبابه لقمه نرم را برمی‌دارد", "نشستن پایدار و انتقال وسیله از یک دست به دست دیگر."),
          ),
      ),
      DevelopmentalAgeWindow(
        id = "cp_12m",
        months = 12,
        labelFa = "۱۲ ماهگی",
        iranWellChildNoteFa = "در ۱ سالگی علاوه بر واکسن و رشد، اشاره با انگشت، بای‌بای و کلمه معنادار اولیه مهم است.",
        items =
          listOf(
            DevelopmentalCheckpointItem("cp_12m_soc_1", DevelopmentalDomainId.SOCIAL_EMOTIONAL, "بازی‌هایی مثل دالی‌موشه یا بای‌بای با دست را با شما انجام می‌دهد", "تقلید حرکات اجتماعی ساده."),
            DevelopmentalCheckpointItem("cp_12m_lang_1", DevelopmentalDomainId.LANGUAGE_COMM, "برای بای‌بای دست تکان می‌دهد و «ماما/بابا» یا ۱ کلمه با منظور می‌گوید", "درک درخواست ساده مثل «بیا» یا «بده» همراه اشاره."),
            DevelopmentalCheckpointItem("cp_12m_cog_1", DevelopmentalDomainId.COGNITIVE, "از وسایل ساده درست استفاده می‌کند (فنجان را سمت دهان می‌برد) و شیء پنهان‌شده را می‌جوید", "تقلید کارهای روزمره بزرگترها."),
            DevelopmentalCheckpointItem("cp_12m_mot_1", DevelopmentalDomainId.MOTOR, "با گرفتن لبه مبل می‌ایستد یا کنار وسایل قدم برمی‌دارد", "برخی کودکان حوالی ۱۲–۱۵ ماه راه رفتن مستقل را آغاز می‌کنند."),
          ),
      ),
      DevelopmentalAgeWindow(
        id = "cp_15m",
        months = 15,
        labelFa = "۱۵ ماهگی",
        iranWellChildNoteFa = "در ۱۵ ماهگی استفاده از اشاره برای خواستن یا نشان دادن چیز جالب، نشانه کلیدی ارتباط است.",
        items =
          listOf(
            DevelopmentalCheckpointItem("cp_15m_soc_1", DevelopmentalDomainId.SOCIAL_EMOTIONAL, "اسباب‌بازی یا کتاب را می‌آورد و با اشاره به شما نشان می‌دهد تا شریک شوید", "توجه مشترک (نگاه به شیء و سپس به چهره والد)."),
            DevelopmentalCheckpointItem("cp_15m_lang_1", DevelopmentalDomainId.LANGUAGE_COMM, "علاوه بر ماما/بابا ۱ تا ۲ کلمه معنادار دیگر می‌گوید و با اشاره درخواست می‌کند", "تقلید کلمات یا صداهای روزمره."),
            DevelopmentalCheckpointItem("cp_15m_cog_1", DevelopmentalDomainId.COGNITIVE, "چند لگو را روی هم می‌گذارد یا شیء کوچک را داخل ظرف می‌اندازد", "حل مسئله ساده با دست‌ها."),
            DevelopmentalCheckpointItem("cp_15m_mot_1", DevelopmentalDomainId.MOTOR, "چند قدم مستقل راه می‌رود و غذا را با انگشتان می‌خورد", "راه رفتن ممکن است هنوز کمی نامطمئن باشد."),
          ),
      ),
      DevelopmentalAgeWindow(
        id = "cp_18m",
        months = 18,
        labelFa = "۱۸ ماهگی",
        iranWellChildNoteFa = "در ویزیت ۱۸ ماهگی، بررسی تکامل و غربالگری ارتباط اجتماعی (مانند M-CHAT در مطب پزشک) انجام می‌شود.",
        items =
          listOf(
            DevelopmentalCheckpointItem("cp_18m_soc_1", DevelopmentalDomainId.SOCIAL_EMOTIONAL, "با انگشت به چیز جالب اشاره می‌کند تا شما هم نگاه کنید و از حضور والد مطمئن می‌شود", "علاقه به تعامل و تقلید کارهای خانه."),
            DevelopmentalCheckpointItem("cp_18m_lang_1", DevelopmentalDomainId.LANGUAGE_COMM, "حداقل ۳ کلمه علاوه بر ماما/بابا می‌گوید و دستور ساده بدون اشاره را می‌فهمد", "مثلاً «توپ را بده» بدون اشاره دست والد."),
            DevelopmentalCheckpointItem("cp_18m_cog_1", DevelopmentalDomainId.COGNITIVE, "کارهای روزمره مثل شانه زدن یا غذا دادن به عروسک را تقلید می‌کند", "شروع بازی نمادین ساده."),
            DevelopmentalCheckpointItem("cp_18m_mot_1", DevelopmentalDomainId.MOTOR, "بدون کمک راه می‌رود، خط‌خطی می‌کشد و سعی می‌کند از قاشق استفاده کند", "مدادشمعی غیرسمی و نظارت همیشه لازم است."),
          ),
      ),
      DevelopmentalAgeWindow(
        id = "cp_24m",
        months = 24,
        labelFa = "۲۴ ماهگی (۲ سال)",
        iranWellChildNoteFa = "در ۲ سالگی جمله ۲ کلمه‌ای خودجوش و پیگیری غربالگری ارتباط در ویزیت پزشک مرور می‌شود.",
        items =
          listOf(
            DevelopmentalCheckpointItem("cp_24m_soc_1", DevelopmentalDomainId.SOCIAL_EMOTIONAL, "متوجه ناراحتی دیگران می‌شود و هنگام انجام کار جدید به واکنش شما نگاه می‌کند", "همدلی اولیه و بازی در کنار همسالان."),
            DevelopmentalCheckpointItem("cp_24m_lang_1", DevelopmentalDomainId.LANGUAGE_COMM, "حداقل دو کلمه را کنار هم می‌آورد (مثلاً «آب بده» یا «مامان بیا») و تصویر را با اشاره نشان می‌دهد", "ترکیب خودجوش کلمات (غیرتکراری)."),
            DevelopmentalCheckpointItem("cp_24m_cog_1", DevelopmentalDomainId.COGNITIVE, "با یک دست ظرف را می‌گیرد و با دست دیگر درش را باز می‌کند یا هم‌زمان با دو اسباب‌بازی بازی می‌کند", "هماهنگی دو دست در بازی."),
            DevelopmentalCheckpointItem("cp_24m_mot_1", DevelopmentalDomainId.MOTOR, "به توپ شوت می‌زند، می‌دود و بدون کمک از پله (با تکیه نرده) بالا می‌رود", "خوردن با قاشق با حداقل ریزش."),
          ),
      ),
      DevelopmentalAgeWindow(
        id = "cp_30m",
        months = 30,
        labelFa = "۳۰ ماهگی (۲٫۵ سال)",
        iranWellChildNoteFa = "گسترش دایره واژگان، بازی تخیلی و پرش جفت‌پا در ۲٫۵ سالگی چک می‌شود.",
        items =
          listOf(
            DevelopmentalCheckpointItem("cp_30m_soc_1", DevelopmentalDomainId.SOCIAL_EMOTIONAL, "برای تماشا یا همراهی در بازی کنار کودکان دیگر قرار می‌گیرد و دستورهای ساده را انجام می‌دهد", "بازی موازی یا تعامل کوتاه با همسالان."),
            DevelopmentalCheckpointItem("cp_30m_lang_1", DevelopmentalDomainId.LANGUAGE_COMM, "حدود ۵۰ کلمه می‌گوید، از ضمایر ساده (من/تو) استفاده می‌کند و تصویرهای کتاب را نام می‌برد", "افزایش سریع عبارات روزمره."),
            DevelopmentalCheckpointItem("cp_30m_cog_1", DevelopmentalDomainId.COGNITIVE, "از وسایل بازی نقش تخیلی می‌سازد (مثلاً بلوک را قایق یا تلفن فرض می‌کند)", "بازی وانمودسازی خلاق."),
            DevelopmentalCheckpointItem("cp_30m_mot_1", DevelopmentalDomainId.MOTOR, "با هر دو پا از زمین می‌پرد و با انگشتان دست صفحات کتاب را ورق می‌زند", "پیچاندن در شیشه/دستگیره."),
          ),
      ),
      DevelopmentalAgeWindow(
        id = "cp_36m",
        months = 36,
        labelFa = "۳۶ ماهگی (۳ سال)",
        iranWellChildNoteFa = "در ۳ سالگی وضوح گفتار برای خانواده، بازی مشارکتی و بینایی/شنوایی بررسی می‌شود.",
        items =
          listOf(
            DevelopmentalCheckpointItem("cp_36m_soc_1", DevelopmentalDomainId.SOCIAL_EMOTIONAL, "ظرف ۱۰ دقیقه بعد از خداحافظی آرام می‌گیرد و به بازی با کودکان دیگر می‌پیوندد", "آمادگی تدریجی برای مهد و بازی گروهی."),
            DevelopmentalCheckpointItem("cp_36m_lang_1", DevelopmentalDomainId.LANGUAGE_COMM, "با جمله‌های کوتاه گفتگو می‌کند (۲–۳ نوبت پرسش و پاسخ) و نام/سن خود را می‌گوید", "سوالات «چرا/کجا/کی» می‌پرسد."),
            DevelopmentalCheckpointItem("cp_36m_cog_1", DevelopmentalDomainId.COGNITIVE, "دایره را پس از دیدن رسم می‌کند و از دست زدن به اجسام داغ/خطرناک طبق هشدار پرهیز می‌کند", "رعایت قانون ایمنی ساده."),
            DevelopmentalCheckpointItem("cp_36m_mot_1", DevelopmentalDomainId.MOTOR, "بعضی لباس‌های گشاد را خودش می‌پوشد و از قاشق و چنگال راحت استفاده می‌کند", "رد کردن مهره درشت از نخ."),
          ),
      ),
      DevelopmentalAgeWindow(
        id = "cp_48m",
        months = 48,
        labelFa = "۴۸ ماهگی (۴ سال)",
        iranWellChildNoteFa = "معاینات بینایی (آمبلیوپی/تنبلی چشم)، وضوح گفتار برای افراد غریبه و بازی تخیلی در ۴ سالگی مهم است.",
        items =
          listOf(
            DevelopmentalCheckpointItem("cp_48m_soc_1", DevelopmentalDomainId.SOCIAL_EMOTIONAL, "بازی تخیلی نقش‌محور (دکتر، معلم، ابرقهرمان) را با دیگران انجام می‌دهد و به احساس دوستش توجه می‌کند", "رعایت نوبت در بازی گروهی."),
            DevelopmentalCheckpointItem("cp_48m_lang_1", DevelopmentalDomainId.LANGUAGE_COMM, "جمله‌های ۴ کلمه‌ای به بالا می‌گوید و بخش زیادی از صحبت‌هایش برای دیگران قابل فهم است", "تعریف کردن اتفاق کوتاه روزانه."),
            DevelopmentalCheckpointItem("cp_48m_cog_1", DevelopmentalDomainId.COGNITIVE, "چند رنگ را نام می‌برد و پیش‌بینی می‌کند در داستان چه اتفاقی می‌افتد", "درک مفهوم شمارش پایه و مقایسه."),
            DevelopmentalCheckpointItem("cp_48m_mot_1", DevelopmentalDomainId.MOTOR, "توپ بزرگ را با دو دست می‌گیرد و با مداد/مدادشمعی شکل‌های ساده یا آدمک رسم می‌کند", "دکمه‌بندی یا استفاده از قیچی ایمن کودک با نظارت."),
          ),
      ),
      DevelopmentalAgeWindow(
        id = "cp_60m",
        months = 60,
        labelFa = "۶۰ ماهگی (۵ سال)",
        iranWellChildNoteFa = "ارزیابی آمادگی پیش‌دبستانی و سنجش سلامت ۵–۶ سال (بینایی، شنوایی، گفتار و مهارت‌های حرکتی) در پیش از مدرسه انجام می‌شود.",
        items =
          listOf(
            DevelopmentalCheckpointItem("cp_60m_soc_1", DevelopmentalDomainId.SOCIAL_EMOTIONAL, "قوانین بازی گروهی را رعایت می‌کند و در خانه یا مهد کارهای ساده مشارکتی انجام می‌دهد", "همدلی، نوبت‌گیری و انجام وظیفه کوچک."),
            DevelopmentalCheckpointItem("cp_60m_lang_1", DevelopmentalDomainId.LANGUAGE_COMM, "داستان کوتاه را با حداقل دو رخداد تعریف می‌کند و قافیه‌های ساده را تشخیص می‌دهد", "گفتار روان و پاسخ به پرسش درباره داستان."),
            DevelopmentalCheckpointItem("cp_60m_cog_1", DevelopmentalDomainId.COGNITIVE, "تا ۱۰ می‌شمارد، حروف یا اسم خود را می‌شناسد و مفهوم زمان روزمره (صبح/شب) را درک می‌کند", "توجه به فعالیت ۱۰–۱۵ دقیقه‌ای."),
            DevelopmentalCheckpointItem("cp_60m_mot_1", DevelopmentalDomainId.MOTOR, "روی یک پا می‌پرد، دکمه‌ها را می‌بندد و شکل آدمک با چند جزء می‌کشد", "هماهنگی ریز انگشتان برای آمادگی نوشتن."),
          ),
      ),
    )

  fun recommendWindow(ageMonths: Double?): DevelopmentalAgeWindow {
    if (ageMonths == null || !ageMonths.isFinite() || ageMonths < 0.0) {
      return WINDOWS.firstOrNull { it.months == 12 } ?: WINDOWS.first()
    }
    return when {
      ageMonths < 3.0 -> WINDOWS[0]
      ageMonths < 5.0 -> WINDOWS[1]
      ageMonths < 7.5 -> WINDOWS[2]
      ageMonths < 10.5 -> WINDOWS[3]
      ageMonths < 13.5 -> WINDOWS[4]
      ageMonths < 16.5 -> WINDOWS[5]
      ageMonths < 21.0 -> WINDOWS[6]
      ageMonths < 27.0 -> WINDOWS[7]
      ageMonths < 33.0 -> WINDOWS[8]
      ageMonths < 42.0 -> WINDOWS[9]
      ageMonths < 54.0 -> WINDOWS[10]
      else -> WINDOWS[11]
    }
  }

  fun windowById(windowId: String): DevelopmentalAgeWindow =
    WINDOWS.firstOrNull { it.id == windowId } ?: WINDOWS[4]

  fun summarize(
    window: DevelopmentalAgeWindow,
    state: DevelopmentalPreVisitState,
  ): DevelopmentalWindowSummary {
    var observedCount = 0
    var notYetCount = 0
    var discussCount = 0
    val discussPrompts = mutableListOf<String>()
    val notYetPrompts = mutableListOf<String>()

    for (item in window.items) {
      when (state.statuses[item.id]) {
        CheckpointObservationStatus.OBSERVED -> observedCount += 1
        CheckpointObservationStatus.NOT_YET -> {
          notYetCount += 1
          notYetPrompts += "${item.domain.labelFa}: ${item.promptFa}"
        }
        CheckpointObservationStatus.DISCUSS_WITH_DOCTOR -> {
          discussCount += 1
          discussPrompts += "${item.domain.labelFa}: ${item.promptFa}"
        }
        null -> Unit
      }
    }

    val lines = mutableListOf<String>()
    lines += "پنجره سنی چک‌لیست تکامل پیش از ویزیت: ${window.labelFa} ($observedCount از ${window.items.size} مورد مشاهده‌شده)"
    if (state.regressionConcern) {
      lines += "اولویت گفتگو با پزشک: والد نگرانی از افت یا از دست رفتن مهارت قبلی ثبت کرده است (نیازمند ارزیابی دقیق در ویزیت)."
    }
    if (discussPrompts.isNotEmpty()) {
      lines += "موارد انتخاب‌شده برای طرح در ویزیت پزشک: ${discussPrompts.joinToString(" | ")}"
    }
    if (notYetPrompts.isNotEmpty()) {
      lines += "مواردی که هنوز دیده نشده‌اند: ${notYetPrompts.joinToString(" | ")}"
    }
    val note = state.parentNotesFa.trim()
    if (note.isNotEmpty()) {
      lines += "یادداشت مشاهده والد: $note"
    }
    lines += NON_DIAGNOSTIC_DISCLAIMER_FA

    return DevelopmentalWindowSummary(
      window = window,
      totalCount = window.items.size,
      observedCount = observedCount,
      notYetCount = notYetCount,
      discussCount = discussCount,
      regressionConcern = state.regressionConcern,
      nonDiagnosticDisclaimerFa = NON_DIAGNOSTIC_DISCLAIMER_FA,
      digestTitleFa = "چک‌لیست تکامل پیش از ویزیت (${window.labelFa})",
      summaryLinesFa = lines,
    )
  }
}
