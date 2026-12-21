package com.example.domain.util

import java.util.Calendar
import java.util.TimeZone
import kotlin.math.max
import kotlinx.serialization.builtins.ListSerializer
import kotlinx.serialization.builtins.serializer
import kotlinx.serialization.json.Json

enum class MedicationAcademyGroup(val id: String, val labelFa: String) {
  ALL("all", "همه راهنماها"),
  SPRAYS("sprays", "اسپری تنفسی و بینی"),
  SUSPENSIONS("suspensions", "سوسپانسیون آنتی‌بیوتیک"),
  EYE_EAR("eye_ear", "قطره چشمی و گوشی"),
  VITAMINS("vitamins", "مولتی‌ویتامین و ویتامین‌ها"),
  MEASURING("measuring", "سرنگ و قطره‌چکان"),
}

enum class MedicationAcademyAccent {
  TEAL,
  INFO,
  GOLD,
  DANGER,
  LAVENDER,
}

enum class AcademyTrackerMode {
  NONE,
  SUSPENSION,
  OPENED_BOTTLE,
}

enum class OpenedBottleCategory(val wireValue: String) {
  EYE_DROPS("eye_drops"),
  EAR_DROPS("ear_drops"),
  NASAL_SPRAY("nasal_spray"),
}

data class MedicationTimerPreset(
  val id: String,
  val labelFa: String,
  val descriptionFa: String,
  val seconds: Int,
)

data class MedicationAcademyGuide(
  val id: String,
  val group: MedicationAcademyGroup,
  val titleFa: String,
  val shortTitleFa: String,
  val subtitleFa: String,
  val badgeFa: String,
  val routeHintFa: String,
  val accent: MedicationAcademyAccent,
  val leafletNoteFa: String,
  val checklistStepsFa: List<String>,
  val timers: List<MedicationTimerPreset>,
  val cautionsFa: List<String>,
  val storageSummaryFa: String,
  val trackerMode: AcademyTrackerMode = AcademyTrackerMode.NONE,
  val openedBottleCategory: OpenedBottleCategory? = null,
)

data class OpenedBottleRecord(
  val id: String,
  val category: OpenedBottleCategory,
  val nameFa: String,
  val openedAtEpochMs: Long,
  val shelfLifeDays: Int,
  val leafletConfirmed: Boolean,
)

enum class OpenedBottleStatus {
  ACTIVE,
  EXPIRING_SOON,
  EXPIRED,
}

data class OpenedBottleEvaluation(
  val record: OpenedBottleRecord,
  val remainingDays: Int,
  val progressFraction: Float,
  val status: OpenedBottleStatus,
  val statusLabelFa: String,
)

object MedicationUseAcademyCatalog {
  val OPENED_BOTTLE_SHELF_LIFE_DAYS = listOf(7, 14, 28, 30)

  val OPENED_BOTTLE_DAY_OFFSETS = listOf(
    0 to "امروز",
    1 to "دیروز",
    3 to "۳ روز پیش",
    7 to "۷ روز پیش",
  )

  val OPENED_BOTTLE_PRESETS: Map<OpenedBottleCategory, List<String>> = mapOf(
    OpenedBottleCategory.EYE_DROPS to listOf(
      "قطره چشمی استریل (مطابق بروشور)",
      "قطره اشک مصنوعی تک‌دوز / چنددوز",
      "پماد چشمی کودک",
    ),
    OpenedBottleCategory.EAR_DROPS to listOf(
      "قطره گوشی تجویزی کودک",
      "محلول نرم‌کننده موم گوش",
    ),
    OpenedBottleCategory.NASAL_SPRAY to listOf(
      "اسپری نرمال سالین / آب دریای بینی",
      "اسپری بینی تجویزی کودک",
    ),
  )

  val GUIDES: List<MedicationAcademyGuide> = listOf(
    MedicationAcademyGuide(
      id = "inhaler_spacer",
      group = MedicationAcademyGroup.SPRAYS,
      titleFa = "اسپری تنفسی دهانی با آسم‌یار (MDI + Spacer)",
      shortTitleFa = "اسپری تنفسی و دمیار",
      subtitleFa = "چک‌لیست مرحله‌به‌مرحله، زمان‌سنج تکان دادن، مکث بین پاف‌ها و شست‌وشوی آسم‌یار",
      badgeFa = "تنفسی",
      routeHintFa = "استنشاقی با دمیار و ماسک مناسب سن",
      accent = MedicationAcademyAccent.INFO,
      leafletNoteFa = "تعداد پاف و فاصله بین نوبت‌ها فقط از نسخه پزشک و برچسب داروساز است.",
      checklistStepsFa = listOf(
        "درپوش اسپری را بردارید و وجود جسم خارجی داخل دهانه و آسم‌یار را بررسی کنید.",
        "کپسول اسپری را پیش از پاف به صورت عمودی به‌خوبی تکان دهید (تایمر ۵ ثانیه).",
        "فقط ۱ پاف داخل محفظه آسم‌یار بزنید؛ چند پاف را هم‌زمان داخل محفظه نزنید.",
        "ماسک را آرام و بدون نشت هوا روی بینی و دهان کودک بگذارید تا ۵ تا ۶ نفس آرام بکشد.",
        "اگر بیش از یک پاف تجویز شده است، بین پاف‌ها صبر کنید (تایمر ۳۰ یا ۶۰ ثانیه) و مراحل را تکرار کنید.",
        "پس از اسپری‌های کورتونی، دهان را بشویید یا در شیرخوار لب و پوست زیر ماسک را با دستمال مرطوب پاک کنید.",
      ),
      timers = listOf(
        MedicationTimerPreset("mdi_shake", "تکان دادن اسپری", "پیش از هر پاف در آسم‌یار", 5),
        MedicationTimerPreset("mdi_breath_hold", "نگه‌داشتن آرام نفس", "برای کودک بزرگ‌تر یا ۵ تا ۶ نفس آرام", 10),
        MedicationTimerPreset("mdi_between_30", "فاصله تا پاف دوم (۳۰ ثانیه)", "مکث استاندارد پیش از پاف بعدی", 30),
        MedicationTimerPreset("mdi_between_60", "فاصله تا پاف دوم (۶۰ ثانیه)", "در صورت توصیه پزشک یا بروشور", 60),
      ),
      cautionsFa = listOf(
        "زدن پاف مستقیم بدون آسم‌یار در کودکان باعث رسوب دارو در حلق و کاهش اثر در ریه می‌شود.",
        "در تنفس دشوار، کبودی لب‌ها یا ناتوانی در صحبت، منتظر این راهنما نمانید و ارزیابی فوری پزشکی بگیرید.",
        "آسم‌یار را با دستمال یا اسکاج خشک نکنید؛ در هوای اتاق خشک کنید تا الکتریسیته ساکن ایجاد نشود.",
      ),
      storageSummaryFa = "اسپری را دور از گرمای مستقیم نگه دارید و آسم‌یار را هفته‌ای یک‌بار طبق بروشور شسته و هواخشک کنید.",
    ),
    MedicationAcademyGuide(
      id = "nasal_spray",
      group = MedicationAcademyGroup.SPRAYS,
      titleFa = "اسپری بینی کودک (شست‌وشو و دارویی)",
      shortTitleFa = "اسپری بینی",
      subtitleFa = "زاویه صحیح رو به دیواره خارجی بینی، بهداشت سری افشانه و پیگیری تاریخ باز شدن درپوش",
      badgeFa = "بینی",
      routeHintFa = "موضعی داخل حفره بینی",
      accent = MedicationAcademyAccent.TEAL,
      leafletNoteFa = "مدت اعتبار پس از باز شدن بسته به برند متفاوت است؛ عدد بروشور همین بسته را وارد کنید.",
      checklistStepsFa = listOf(
        "دست‌ها را بشویید و در صورت وجود ترشح نرم، بینی را خیلی ملایم تمیز کنید.",
        "اگر افشانه تازه یا مدتی بدون استفاده بوده، طبق بروشور در هوای آزاد آماده (Prime) کنید.",
        "کودک بنشیند و سر کمی رو به جلو باشد؛ سر را شدید به عقب خم نکنید.",
        "نوک افشانه را به سمت دیواره خارجی بینی (گوشه خارجی چشم همان طرف) زاویه دهید، نه تیغه وسط بینی.",
        "نوک افشانه را پاک کرده، درپوش را ببندید و از استفاده مشترک خودداری کنید.",
      ),
      timers = listOf(
        MedicationTimerPreset("nasal_pause", "مکث آرام پس از اسپری", "پیش از پاک‌کردن ملایم یا نوبت بعدی", 30),
      ),
      cautionsFa = listOf(
        "اسپری‌های منقبض‌کننده عروق بزرگسالان (نفازولین/اکسی‌متازولین) نباید خودسرانه در خردسالان مصرف شوند.",
        "پاشش مکرر به تیغه وسط بینی ممکن است باعث سوزش یا خونریزی بینی شود.",
      ),
      storageSummaryFa = "هر بطری اختصاصی یک کودک است؛ تاریخ باز شدن و مهلت درج‌شده در بروشور را ثبت کنید.",
      trackerMode = AcademyTrackerMode.OPENED_BOTTLE,
      openedBottleCategory = OpenedBottleCategory.NASAL_SPRAY,
    ),
    MedicationAcademyGuide(
      id = "antibiotic_suspension",
      group = MedicationAcademyGroup.SUSPENSIONS,
      titleFa = "آماده‌سازی و نگهداری سوسپانسیون آنتی‌بیوتیک",
      shortTitleFa = "سوسپانسیون آنتی‌بیوتیک",
      subtitleFa = "چک‌لیست رقیق‌سازی دوفاز، زمان‌سنج تکان دادن و محاسبه‌گر تاریخ شمسی دورریزی",
      badgeFa = "سوسپانسیون",
      routeHintFa = "خوراکی — نیازمند بررسی غلظت و سرنگ mL",
      accent = MedicationAcademyAccent.GOLD,
      leafletNoteFa = "دمای نگهداری (یخچال یا دمای اتاق) و مدت پایداری فقط از بروشور همان برند تعیین می‌شود.",
      checklistStepsFa = listOf(
        "نام دقیق دارو، غلظت (mg/5mL) و دستور آب‌افزایی روی جعبه را با برچسب داروساز تطبیق دهید.",
        "پیش از افزودن آب، بطری درپوش‌دار را آرام تکان دهید تا پودر کلوخه‌شده باز شود.",
        "مطمئن شوید سوسپانسیون از قبل آماده نشده است (به شیشه آماده دوباره آب اضافه نکنید).",
        "آب جوشیده خنک‌شده را طبق بروشور در دو مرحله اضافه کنید: تا خط پایین، تکان دهید، سپس دقیقاً تا خط نشان پر کنید.",
        "پیش از هر نوبت مصرف، بطری را به‌خوبی تکان دهید (تایمر ۱۵ ثانیه) و فقط با سرنگ مدرج mL بردارید.",
        "تاریخ تهیه و مهلت دورریزی را روی بطری و در ثبت‌کننده پایین ثبت کنید.",
      ),
      timers = listOf(
        MedicationTimerPreset("susp_shake", "تکان دادن برای یکنواختی", "پیش از هر نوبت مصرف سوسپانسیون", 15),
        MedicationTimerPreset("susp_settle", "مکث برای نشست کف و حباب", "پیش از تنظیم خط نهایی آب", 60),
      ),
      cautionsFa = listOf(
        "اگر رنگ، بو، قوام یا درب بطری تغییر کرده یا مهلت دورریزی گذشته است، باقی‌مانده را مصرف نکنید.",
        "هرگز باقیمانده آنتی‌بیوتیک دوره قبل را برای بیماری جدید کودک استفاده نکنید.",
      ),
      storageSummaryFa = "به‌محض اتمام مهلت پایداری درج‌شده روی بروشور (مثلاً ۵، ۷، ۱۰ یا ۱۴ روز بسته به دارو)، بطری را دور بریزید.",
      trackerMode = AcademyTrackerMode.SUSPENSION,
    ),
    MedicationAcademyGuide(
      id = "eye_drops",
      group = MedicationAcademyGroup.EYE_EAR,
      titleFa = "قطره چشمی کودک و مهلت دورریزی پس از باز شدن",
      shortTitleFa = "قطره چشمی",
      subtitleFa = "پیشگیری از آلودگی نوک قطره، تایمر فشار گوشه داخلی چشم و فاصله ۵ دقیقه‌ای بین دو قطره",
      badgeFa = "چشمی (استریل)",
      routeHintFa = "داخل پلک پایین — تماس مستقیم ممنوع",
      accent = MedicationAcademyAccent.INFO,
      leafletNoteFa = "بسیاری از قطره‌های چشمی چنددوز پس از باز شدن مهلت محدود (اغلب ۲۸ روز یا کمتر) دارند؛ بروشور همین بسته را چک کنید.",
      checklistStepsFa = listOf(
        "دست‌ها را با آب و صابون بشویید و استریل چشمی بودن دارو را دوباره بررسی کنید.",
        "در صورت داشتن ترشح، پلک‌ها را با گاز استریل مرطوب از گوشه داخلی به بیرون پاک کنید.",
        "سر کودک را کمی عقب ببرید و پلک پایین را آرام پایین بکشید تا جیب کوچکی ایجاد شود.",
        "نوک قطره‌چکان را با چشم، مژه یا پوست تماس ندهید و داخل جیب پلک پایین بچکانید.",
        "چشم را ببندید و گوشه داخلی چشم (کنار بینی) را به‌مدت ۶۰ ثانیه ملایم فشار دهید.",
        "اگر دو قطره چشمی تجویز شده است، بین آن‌ها ۵ دقیقه صبر کنید.",
      ),
      timers = listOf(
        MedicationTimerPreset("eye_occlusion", "فشار ملایم گوشه داخلی چشم", "کاهش خروج دارو به مجرای اشکی", 60),
        MedicationTimerPreset("eye_wait_second", "فاصله تا قطره دوم (۵ دقیقه)", "جلوگیری از شسته شدن قطره اول", 300),
      ),
      cautionsFa = listOf(
        "قطره گوشی و چشمی را هرگز جابه‌جا نکنید؛ این دو کاملاً متفاوت هستند.",
        "درد شدید چشم، ترس از نور، کاهش دید یا تورم پلک نیازمند بررسی فوری پزشک است.",
      ),
      storageSummaryFa = "تاریخ باز شدن درپوش را روی بطری بنویسید و در ثبت‌کننده پایین ذخیره کنید.",
      trackerMode = AcademyTrackerMode.OPENED_BOTTLE,
      openedBottleCategory = OpenedBottleCategory.EYE_DROPS,
    ),
    MedicationAcademyGuide(
      id = "ear_drops",
      group = MedicationAcademyGroup.EYE_EAR,
      titleFa = "قطره گوشی کودک (گرمایش ملایم و موقعیت سر)",
      shortTitleFa = "قطره گوشی",
      subtitleFa = "چک‌لیست ایمن چکاندن قطره در مجرای گوش و هشدارهای پرده گوش",
      badgeFa = "گوشی",
      routeHintFa = "موضعی در مجرای گوش خارجی",
      accent = MedicationAcademyAccent.LAVENDER,
      leafletNoteFa = "مناسب بودن قطره برای پرده گوش آسیب‌دیده و مهلت پس از باز شدن فقط از پزشک و بروشور است.",
      checklistStepsFa = listOf(
        "از سالم بودن پرده گوش و نبود ترشح/خونریزی یا لوله تهویه (در صورت منع بروشور) مطمئن شوید.",
        "بطری را ۱ تا ۲ دقیقه در کف دست نگه دارید تا هم‌دمای بدن شود؛ قطره سرد باعث سرگیجه می‌شود.",
        "کودک را به پهلو بخوابانید طوری که گوش مورد نظر رو به بالا باشد.",
        "در کودکان زیر ۳ سال لاله گوش را آرام به پایین و عقب (و در بزرگ‌ترها به بالا و عقب) بکشید.",
        "نوک قطره‌چکان را داخل مجرای گوش فرو نکنید و کودک را ۶۰ تا ۱۲۰ ثانیه به پهلو نگه دارید.",
      ),
      timers = listOf(
        MedicationTimerPreset("ear_warm", "گرم‌کردن بطری در کف دست", "پیشگیری از سرگیجه ناشی از قطره سرد", 60),
        MedicationTimerPreset("ear_stay_side", "ماندن به پهلو پس از قطره", "کمک به نفوذ آرام دارو", 120),
      ),
      cautionsFa = listOf(
        "هرگز بطری قطره گوشی را با آب جوش یا مایکروویو گرم نکنید.",
        "در ترشح چرکی/خونی از گوش، تب بالا یا سابقه پارگی پرده گوش، پیش از مصرف با پزشک مشورت کنید.",
      ),
      storageSummaryFa = "تاریخ باز شدن بطری را ثبت کنید و دور از رطوبت حمام نگه دارید.",
      trackerMode = AcademyTrackerMode.OPENED_BOTTLE,
      openedBottleCategory = OpenedBottleCategory.EAR_DROPS,
    ),
    MedicationAcademyGuide(
      id = "multivitamin_drops",
      group = MedicationAcademyGroup.VITAMINS,
      titleFa = "قطره و شربت مولتی‌ویتامین کودک (مجزا از زینک)",
      shortTitleFa = "مولتی‌ویتامین کودک",
      subtitleFa = "بررسی هم‌پوشانی ویتامین A و D با سایر مکمل‌ها و تفاوت آن با شربت زینک ساده",
      badgeFa = "مولتی‌ویتامین",
      routeHintFa = "خوراکی — معمولاً همراه غذا یا شیر",
      accent = MedicationAcademyAccent.GOLD,
      leafletNoteFa = "ترکیب مولتی‌ویتامین‌های ایرانی متفاوت است؛ جدول ترکیبات روی جعبه را برای وجود آهن یا زینک چک کنید.",
      checklistStepsFa = listOf(
        "برچسب ترکیبات را بخوانید تا وجود ویتامین A/D، آهن یا زینک را بررسی کنید.",
        "مجموع ویتامین A و D دریافتی از شیرخشک، قطره A+D/D3 و مولتی‌ویتامین را با داروساز تطبیق دهید.",
        "مقدار را فقط با قطره‌چکان یا پیمانه مدرج داخل همان جعبه اندازه بگیرید.",
        "اگر مکمل حاوی زینک باشد، با قطره آهن هم‌زمان ندهید (فاصله زمانی طبق برچسب رعایت شود).",
      ),
      timers = listOf(
        MedicationTimerPreset("multi_shake", "تکان دادن شربت یا قطره", "در صورت نیاز درج‌شده در بروشور", 10),
      ),
      cautionsFa = listOf(
        "مصرف هم‌زمان چند مکمل ترکیبی می‌تواند باعث دریافت بیش‌ازحد ویتامین‌های محلول در چربی شود.",
        "مکمل‌های خوش‌طعم را حتماً دور از دسترس کودک نگه دارید.",
      ),
      storageSummaryFa = "در جای خشک و خنک، دور از نور مستقیم و با درپوش کاملاً بسته نگهداری شود.",
    ),
    MedicationAcademyGuide(
      id = "vitamin_ad_d3",
      group = MedicationAcademyGroup.VITAMINS,
      titleFa = "قطره ویتامین A+D و D3 نوزاد و کودک",
      shortTitleFa = "ویتامین A+D و D3",
      subtitleFa = "تطبیق واحد IU با تعداد قطره روی قطره‌چکان همان برند و جلوگیری از مصرف مضاعف",
      badgeFa = "ویتامین پایه",
      routeHintFa = "خوراکی — محلول در چربی",
      accent = MedicationAcademyAccent.GOLD,
      leafletNoteFa = "غلظت واحد IU در هر قطره یا میلی‌لیتر بین برندهای ایرانی یکسان نیست.",
      checklistStepsFa = listOf(
        "روی جعبه بررسی کنید محصول «ویتامین D3 ساده» است یا «A+D».",
        "واحد IU در هر قطره یا هر میلی‌لیتر را روی برچسب بخوانید و با دستور پزشک تطبیق دهید.",
        "در شیرخواران نیمه‌نشسته قطره را آرام داخل گونه بچکانید و همراه وعده شیر یا غذا بدهید.",
      ),
      timers = emptyList(),
      cautionsFa = listOf(
        "ویتامین‌های A و D محلول در چربی هستند و دریافت مضاعف آن‌ها می‌تواند در بدن تجمع یابد.",
      ),
      storageSummaryFa = "دور از گرما و نور مستقیم آفتاب نگهداری شود و تاریخ انقضا بررسی شود.",
    ),
    MedicationAcademyGuide(
      id = "oral_syringe_dropper",
      group = MedicationAcademyGroup.MEASURING,
      titleFa = "سرنگ مدرج خوراکی (mL) و قطره‌چکان",
      shortTitleFa = "سرنگ و قطره‌چکان",
      subtitleFa = "پیشگیری از خطای قاشق خانگی و تکنیک کاهش تیرگی سطحی دندان با قطره آهن",
      badgeFa = "ابزار اندازه‌گیری",
      routeHintFa = "خوراکی — خط‌کش mL در سطح چشم",
      accent = MedicationAcademyAccent.TEAL,
      leafletNoteFa = "هرگز قاشق چای‌خوری خانگی یا میلی‌گرم (mg) را با میلی‌لیتر (mL) یکی ندانید.",
      checklistStepsFa = listOf(
        "نام دارو و غلظت (mg/mL یا mg/5mL) را در نور کافی بررسی کنید.",
        "بطری را در صورت نیاز تکان دهید و سرنگ را در سطح چشم نگه دارید.",
        "در شیرخوار نیمه‌نشسته، مایع را آهسته سمت داخل گونه (نه وسط حلق) بریزید.",
        "در قطره آهن مرسوم، پس از مصرف متناسب با سن مراقبت ملایم دهان/دندان انجام دهید.",
        "پس از هر بار مصرف، پیستون سرنگ را جدا کرده، بشویید و کامل خشک کنید.",
      ),
      timers = listOf(
        MedicationTimerPreset("syringe_shake", "تکان دادن بطری", "برای یکنواخت شدن شربت یا قطره", 10),
      ),
      cautionsFa = listOf(
        "از سرنگ تزریقی بدون سوزن با درپوش کوچک جداشدنی استفاده نکنید (خطر بلع).",
        "قطره‌چکان یک بطری را هرگز روی بطری برند دیگر نگذارید.",
      ),
      storageSummaryFa = "اگر خطوط درجه‌بندی سرنگ پاک شده است آن را تعویض کنید.",
    ),
  )

  fun formatCountdownMmSsFa(seconds: Int): String {
    val safe = max(0, seconds)
    val mins = safe / 60
    val secs = safe % 60
    val raw = "${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}"
    return PersianNormalizer.toPersianDigits(raw)
  }

  fun createOpenedBottleRecord(
    category: OpenedBottleCategory,
    nameFa: String,
    daysAgo: Int,
    shelfLifeDays: Int,
    leafletConfirmed: Boolean,
    nowMs: Long = System.currentTimeMillis(),
    id: String? = null,
  ): OpenedBottleRecord? {
    val trimmed = nameFa.trim().take(80)
    if (trimmed.isEmpty() || !leafletConfirmed) return null
    if (shelfLifeDays !in 1..90) return null
    if (daysAgo !in 0..90) return null
    val cal = Calendar.getInstance().apply {
      timeInMillis = nowMs
      set(Calendar.HOUR_OF_DAY, 12)
      set(Calendar.MINUTE, 0)
      set(Calendar.SECOND, 0)
      set(Calendar.MILLISECOND, 0)
      add(Calendar.DAY_OF_MONTH, -daysAgo)
    }
    val resolvedId = id?.trim().takeUnless { it.isNullOrEmpty() }
      ?: "open_${nowMs}_${(1000..9999).random()}"
    return OpenedBottleRecord(
      id = resolvedId,
      category = category,
      nameFa = trimmed,
      openedAtEpochMs = cal.timeInMillis,
      shelfLifeDays = shelfLifeDays,
      leafletConfirmed = true,
    )
  }

  fun evaluateOpenedBottle(
    record: OpenedBottleRecord,
    nowMs: Long = System.currentTimeMillis(),
  ): OpenedBottleEvaluation {
    val dayMs = 86_400_000L
    fun dayNum(ms: Long): Long {
      val local = Calendar.getInstance().apply { timeInMillis = ms }
      val utc = Calendar.getInstance(TimeZone.getTimeZone("UTC")).apply {
        clear()
        set(local.get(Calendar.YEAR), local.get(Calendar.MONTH), local.get(Calendar.DAY_OF_MONTH))
      }
      return utc.timeInMillis / dayMs
    }
    val elapsedDays = max(0L, dayNum(nowMs) - dayNum(record.openedAtEpochMs)).toInt()
    val remainingDays = record.shelfLifeDays - elapsedDays
    val progress = (elapsedDays.toFloat() / max(1, record.shelfLifeDays).toFloat()).coerceIn(0f, 1f)
    val (status, label) = when {
      remainingDays == 0 -> OpenedBottleStatus.EXPIRED to "آخرین روز مهلت — امروز دور ریخته شود"
      remainingDays < 0 -> OpenedBottleStatus.EXPIRED to "منقضی شده — مصرف نشود"
      remainingDays <= 3 ->
        OpenedBottleStatus.EXPIRING_SOON to "${PersianNormalizer.toPersianDigits(remainingDays.toString())} روز تا تاریخ دورریزی"
      else ->
        OpenedBottleStatus.ACTIVE to "${PersianNormalizer.toPersianDigits(remainingDays.toString())} روز باقی‌مانده"
    }
    return OpenedBottleEvaluation(
      record = record,
      remainingDays = remainingDays,
      progressFraction = progress,
      status = status,
      statusLabelFa = label,
    )
  }

  fun guidesForGroup(group: MedicationAcademyGroup): List<MedicationAcademyGuide> {
    return if (group == MedicationAcademyGroup.ALL) GUIDES else GUIDES.filter { it.group == group }
  }

  private val validChecklistKeys: Set<String> by lazy {
    buildSet {
      GUIDES.forEach { guide ->
        guide.checklistStepsFa.indices.forEach { idx ->
          add("${guide.id}_$idx")
        }
      }
    }
  }

  fun serializeCheckedKeys(checkedKeys: Set<String>): String {
    val sanitized = checkedKeys.filter { it in validChecklistKeys }.sorted()
    return Json.encodeToString(ListSerializer(String.serializer()), sanitized)
  }

  fun deserializeCheckedKeys(rawJson: String?): Set<String> {
    if (rawJson.isNullOrBlank()) return emptySet()
    val parsed = runCatching {
      Json.decodeFromString(ListSerializer(String.serializer()), rawJson)
    }.getOrNull() ?: return emptySet()
    return parsed.filter { it in validChecklistKeys }.toSet()
  }

  fun clearGuideChecklistKeys(checkedKeys: Set<String>, guideId: String): Set<String> {
    val prefix = "${guideId}_"
    return checkedKeys.filterNot { it.startsWith(prefix) }.toSet()
  }
}
