package com.example.domain.util

enum class RecoveryScenarioId {
  ANTIBIOTIC_COURSE,
  POST_VIRAL_COUGH,
  ACUTE_GASTROENTERITIS_ORS,
  ANTIPYRETIC_EXPECTATION,
  IRON_SUPPLEMENT_EXPECTATION,
}

data class RecoveryTrajectoryGuide(
  val id: RecoveryScenarioId,
  val shortTitleFa: String,
  val titleFa: String,
  val typicalTimelineFa: String,
  val expectedCourseFa: List<String>,
  val courseCompletionRuleFa: String,
  val mildExpectedFa: String,
  val redFlagEscalationFa: String,
  val doNotDoFa: String,
)

object ExpectedRecovery {
  val GUIDES: List<RecoveryTrajectoryGuide> =
    listOf(
      RecoveryTrajectoryGuide(
        id = RecoveryScenarioId.ANTIBIOTIC_COURSE,
        shortTitleFa = "دوره آنتی‌بیوتیک",
        titleFa = "مسیر بهبودی در مصرف آنتی‌بیوتیک تجویزی کودک",
        typicalTimelineFa = "۴۸ تا ۷۲ ساعت افت تب • ۷ تا ۱۰ روز دوره کامل",
        expectedCourseFa = listOf(
          "تب و بی‌حالی در عفونت‌های باکتریایی پاسخ‌گو معمولاً طی ۴۸ تا ۷۲ ساعت پس از شروع منظم دارو کاهش می‌یابد.",
          "بهبود اشتها و انرژی کودک ممکن است ۲ تا ۳ روز پس از کاهش تب به تدریج برگردد.",
          "شل‌شدن خفیف مدفوع بدون خون یا تب در طول مصرف آنتی‌بیوتیک گاهی رخ می‌دهد.",
        ),
        courseCompletionRuleFa =
          "با افتادن تب و سرحال‌شدن کودک، دوره آنتی‌بیوتیک را زودتر قطع نکنید؛ مگر آنکه پزشک یا بروز حساسیت دارویی قطع آن را لازم بداند.",
        mildExpectedFa = "افت تدریجی تب طی ۲ تا ۳ روز و کاهش درد گلو یا گوش به شکل پله‌ای.",
        redFlagEscalationFa =
          "تداوم تب بالا پس از ۷۲ ساعت مصرف منظم، بروز کهیر یا تورم لب/پلک، یا اسهال شدید آبکی و خونی.",
        doNotDoFa =
          "باقی‌مانده شربت آماده‌شده پس از پایان دوره یا گذشت ۷ تا ۱۴ روز در یخچال (طبق برچسب برند) را نگهداری نکنید.",
      ),
      RecoveryTrajectoryGuide(
        id = RecoveryScenarioId.POST_VIRAL_COUGH,
        shortTitleFa = "سرفه پس از سرماخوردگی",
        titleFa = "مسیر بهبودی سرفه و گرفتگی بینی پس از عفونت ویروسی",
        typicalTimelineFa = "۳ تا ۵ روز اوج علائم • ۷ تا ۱۴ روز کاهش سرفه",
        expectedCourseFa = listOf(
          "تب و گرفتگی بینی معمولاً ظرف ۳ تا ۵ روز آرام‌تر می‌شوند، اما حساسیت راه‌های هوایی و سرفه سبک می‌تواند تا ۲ هفته ادامه داشته باشد.",
          "در کودک بالای ۱ سال، مایعات ولرم، بخور سرد و سرم نمکی بینی از ایمن‌ترین اقدامات حمایتی هستند.",
        ),
        courseCompletionRuleFa =
          "در سرماخوردگی ویروسی ساده معیار درست‌بودن مسیر این است که سرفه شب‌به‌شب بدتر و نفس کودک تندتر نشود.",
        mildExpectedFa = "تک‌سرفه‌های خفیف با فاصله بیشتر در روزهای بعد و تغذیه و هوشیاری مناسب کودک.",
        redFlagEscalationFa =
          "تنفس سریع، فرورفتگی زیر دنده یا گودی گلو، خس‌خس مداوم، کبودی لب‌ها، تب مجدد یا سرفه بیش از ۲ هفته.",
        doNotDoFa =
          "در کودکان خردسال بدون نسخه پزشک شربت ضدسرفه یا سرماخوردگی ترکیبی مصرف نکنید.",
      ),
      RecoveryTrajectoryGuide(
        id = RecoveryScenarioId.ACUTE_GASTROENTERITIS_ORS,
        shortTitleFa = "اسهال و ORS",
        titleFa = "مسیر بهبودی اسهال، استفراغ و جبران مایعات با ORS",
        typicalTimelineFa = "۲۴ ساعت کاهش استفراغ • ۳ تا ۵ روز برگشت قوام مدفوع",
        expectedCourseFa = listOf(
          "هدف اصلی محلول ORS پیشگیری از کم‌آبی بدن است، نه قطع فوری دفعات مدفوع.",
          "با جرعه‌های مکرر ۵ تا ۱۰ میلی‌لیتری ORS و ادامه شیر مادر یا غذای سبک، استفراغ معمولاً طی ۲۴ تا ۴۸ ساعت کمتر می‌شود.",
        ),
        courseCompletionRuleFa =
          "محلول ORS آماده را حداکثر تا ۲۴ ساعت در ظرف دربسته در یخچال نگه دارید و تا برگشت ادرار منظم جبران مایعات را ادامه دهید.",
        mildExpectedFa = "کودک هوشیار است، مایعات جرعه‌جرعه را نگه می‌دارد و هر ۶ تا ۸ ساعت ادرار روشن دارد.",
        redFlagEscalationFa =
          "نداشتن ادرار بیش از ۶ تا ۸ ساعت، گریه بدون اشک، گودی چشم یا ملاج، خواب‌آلودگی، خون در مدفوع یا استفراغ مکرر سبز.",
        doNotDoFa =
          "هرگز از داروهای ضداسهال بزرگسالان، نوشابه یا آب‌میوه پرشکر استفاده نکنید.",
      ),
      RecoveryTrajectoryGuide(
        id = RecoveryScenarioId.ANTIPYRETIC_EXPECTATION,
        shortTitleFa = "تب و تب‌بر",
        titleFa = "انتظار علمی از استامینوفن یا ایبوپروفن هنگام تب",
        typicalTimelineFa = "۳۰ تا ۶۰ دقیقه شروع اثر • کاهش ۱ تا ۱٫۵ درجه",
        expectedCourseFa = listOf(
          "تب یک واکنش دفاعی است؛ داروی تب‌بر برای کاهش ۱ تا ۱٫۵ درجه دما و راحتی کودک است نه ریشه‌کنی عفونت.",
          "برگشت مجدد تب طی ۲۴ تا ۴۸ ساعت اول بیماری ویروسی رایج است؛ هوشیاری و سرحال‌بودن کودک هنگام افت دما اهمیت بیشتری دارد.",
        ),
        courseCompletionRuleFa =
          "فاصله ۴ تا ۶ ساعت (حداکثر ۵ نوبت در ۲۴ ساعت) برای استامینوفن یا ۶ تا ۸ ساعت برای ایبوپروفن بالای ۶ ماه را فقط با سرنگ mL رعایت کنید.",
        mildExpectedFa = "کودک ۳۰ تا ۶۰ دقیقه پس از تب‌بر آرام‌تر می‌شود، تماس چشمی دارد و مایعات می‌پذیرد.",
        redFlagEscalationFa =
          "هر تب ۳۸ درجه یا بالاتر در نوزاد زیر ۳ ماه، تداوم تب بیش از ۷۲ ساعت، تشنج، لکه‌های بنفش پوستی یا بی‌حالی هنگام افت دما.",
        doNotDoFa =
          "برای پایین آوردن تب از الکل، حمام آب سرد یا اضافه‌کردن شربت سرماخوردگی روی تب‌بر استفاده نکنید.",
      ),
      RecoveryTrajectoryGuide(
        id = RecoveryScenarioId.IRON_SUPPLEMENT_EXPECTATION,
        shortTitleFa = "قطره آهن و مکمل",
        titleFa = "علائم قابل انتظار هنگام شروع قطره آهن یا مولتی‌ویتامین",
        typicalTimelineFa = "۷ تا ۱۴ روز تطبیق گوارشی • مصرف منظم روزانه",
        expectedCourseFa = listOf(
          "تیره یا سبز تیره شدن رنگ مدفوع پس از شروع قطره آهن طبیعی است و نشانه خطر نیست.",
          "ناراحتی خفیف گوارشی یا امتناع طعم فلزی در روزهای اول معمولاً با آب کافی و تکنیک چکاندن عقب زبان کمتر می‌شود.",
        ),
        courseCompletionRuleFa =
          "برنامه روزانه مکمل کودک را طبق دستور پزشک ادامه دهید و به علت تغییر رنگ مدفوع خودسرانه قطع نکنید.",
        mildExpectedFa = "مدفوع سبز تیره بدون درد شکم همراه با تغذیه و وزن‌گیری طبیعی.",
        redFlagEscalationFa =
          "بلع تصادفی بیش از دوز روزانه (تماس فوری با ۱۱۵)، استفراغ مکرر یا یبوست شدید و دردناک.",
        doNotDoFa =
          "قطره آهن را با شیر و لبنیات فراوان ندهید و بطری را در کمد قفل‌دار دور از دسترس کودک نگه دارید.",
      ),
    )

  fun suggestScenarioIds(hintText: String?): List<RecoveryScenarioId> {
    val norm = (hintText ?: "").lowercase()
    val picks = mutableListOf<RecoveryScenarioId>()
    if (
      norm.contains("آموکسی") ||
        norm.contains("آنتی") ||
        norm.contains("سفیکسیم") ||
        norm.contains("آزیترو") ||
        norm.contains("amox") ||
        norm.contains("earache")
    ) {
      picks += RecoveryScenarioId.ANTIBIOTIC_COURSE
    }
    if (
      norm.contains("سرفه") ||
        norm.contains("cough") ||
        norm.contains("اسپری") ||
        norm.contains("آسم") ||
        norm.contains("بینی")
    ) {
      picks += RecoveryScenarioId.POST_VIRAL_COUGH
    }
    if (
      norm.contains("ors") ||
        norm.contains("اسهال") ||
        norm.contains("استفراغ") ||
        norm.contains("diarrhea")
    ) {
      picks += RecoveryScenarioId.ACUTE_GASTROENTERITIS_ORS
    }
    if (
      norm.contains("تب") ||
        norm.contains("استامینوفن") ||
        norm.contains("ایبوپروفن") ||
        norm.contains("fever") ||
        norm.contains("acetaminophen")
    ) {
      picks += RecoveryScenarioId.ANTIPYRETIC_EXPECTATION
    }
    if (norm.contains("آهن") || norm.contains("ویتامین") || norm.contains("iron")) {
      picks += RecoveryScenarioId.IRON_SUPPLEMENT_EXPECTATION
    }
    if (picks.isEmpty()) {
      return listOf(RecoveryScenarioId.ANTIBIOTIC_COURSE, RecoveryScenarioId.ANTIPYRETIC_EXPECTATION)
    }
    return picks
  }
}
