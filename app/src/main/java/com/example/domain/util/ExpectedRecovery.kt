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
        typicalTimelineFa = "زمان پاسخ و طول دوره بر اساس تشخیص و نسخه متفاوت است",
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
          "شرایط و مدت نگهداری سوسپانسیون آماده‌شده را از برچسب همان فرآورده بررسی کنید؛ باقی‌مانده را برای بیماری بعدی نگه ندارید.",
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
          "نداشتن ادرار بیش از ۶ تا ۸ ساعت، گریه بدون اشک، گودی چشم یا ملاج، خواب‌آلودگی، خون در مدفوع یا استفراغ سبز (حتی یک بار؛ ارزیابی فوری).",
        doNotDoFa =
          "هرگز از داروهای ضداسهال بزرگسالان، نوشابه یا آب‌میوه پرشکر استفاده نکنید.",
      ),
      RecoveryTrajectoryGuide(
        id = RecoveryScenarioId.ANTIPYRETIC_EXPECTATION,
        shortTitleFa = "تب و تب‌بر",
        titleFa = "انتظار علمی از استامینوفن یا ایبوپروفن هنگام تب",
        typicalTimelineFa = "شروع اثر متغیر است؛ هدف کاهش ناراحتی کودک است",
        expectedCourseFa = listOf(
          "هدف تب‌بر کاهش ناراحتی کودک است، نه رسیدن به دمای مشخص. کاهش یا عدم کاهش تب، بیماری جدی را رد یا تأیید نمی‌کند.",
          "برگشت مجدد تب طی ۲۴ تا ۴۸ ساعت اول بیماری ویروسی رایج است؛ هوشیاری و سرحال‌بودن کودک هنگام افت دما اهمیت بیشتری دارد.",
        ),
        courseCompletionRuleFa =
          "دوز، فاصله و سقف روزانه را با وزن، سن، غلظت و برچسب همان فرآورده یا دستور پزشک/داروساز تطبیق دهید.",
        mildExpectedFa = "کودک ۳۰ تا ۶۰ دقیقه پس از تب‌بر آرام‌تر می‌شود، تماس چشمی دارد و مایعات می‌پذیرد.",
        redFlagEscalationFa =
          "هر تب ۳۸ درجه یا بالاتر در نوزاد زیر ۳ ماه، تداوم تب بیش از ۷۲ ساعت، تشنج، لکه‌های بنفش پوستی یا بی‌حالی هنگام افت دما.",
        doNotDoFa =
          "برای پایین آوردن تب از الکل، حمام آب سرد یا اضافه‌کردن شربت سرماخوردگی روی تب‌بر استفاده نکنید.",
      ),
      RecoveryTrajectoryGuide(
        id = RecoveryScenarioId.IRON_SUPPLEMENT_EXPECTATION,
        shortTitleFa = "آهن",
        titleFa = "علائم قابل انتظار هنگام شروع آهن",
        typicalTimelineFa = "۷ تا ۱۴ روز تطبیق گوارشی • مصرف منظم روزانه",
        expectedCourseFa = listOf(
          "تیره شدن مدفوع ممکن است ناشی از آهن باشد، اما مدفوع سیاه قیری یا خونی یا همراه با درد و بی‌حالی نیازمند ارزیابی فوری است.",
          "طعم فلزی یا یبوست خفیف ممکن است رخ دهد. کودک را نیمه‌نشسته نگه دارید و دارو را آرام به سمت داخل گونه بدهید؛ آب یا خوراکی فقط در صورت تناسب با سن و دستور فرآورده.",
        ),
        courseCompletionRuleFa =
          "برنامه آهن را طبق دستور پزشک یا داروساز ادامه دهید؛ در صورت علائم هشدار فوراً ارزیابی شوید.",
        mildExpectedFa = "مدفوع سبز تیره بدون درد شکم همراه با تغذیه و وزن‌گیری طبیعی.",
        redFlagEscalationFa =
          "بلع احتمالی بیش از مقدار تجویز‌شده یا مقدار نامعلوم آهن: مراجعه فوری به نزدیک‌ترین مرکز اورژانس یا مرکز مسمومیت؛ مدفوع قیری یا خونی، استفراغ مکرر یا درد شدید: ارزیابی فوری.",
        doNotDoFa =
          "قطره آهن را با شیر و لبنیات فراوان ندهید و بطری را در کمد قفل‌دار دور از دسترس کودک نگه دارید.",
      ),
    )

  // Topic matching only: no diagnosis or inference from unmatched free text.
  fun suggestScenarioIds(hintText: String?): List<RecoveryScenarioId> {
    val norm = java.text.Normalizer.normalize(hintText.orEmpty(), java.text.Normalizer.Form.NFKC)
.lowercase(java.util.Locale.ROOT).replace('ي','ی').replace('ى','ی').replace('ك','ک')
.replace(Regex("[\\u0640\\u200c\\u200d\\u064b-\\u065f]"), "")
    val tokens = norm.split(Regex("[^\\p{L}\\p{N}]+")).filter { it.isNotBlank() }.toSet()
    val rules = listOf(
      RecoveryScenarioId.ANTIBIOTIC_COURSE to listOf("آموکسیسیلین", "آموکسی", "آنتیبیوتیک", "سفیکسیم", "آزیترومایسین", "آزیترو", "amox", "amoxicillin", "cefixime", "azithromycin", "antibiotic"),
      RecoveryScenarioId.POST_VIRAL_COUGH to listOf("سرفه", "cough"),
      RecoveryScenarioId.ACUTE_GASTROENTERITIS_ORS to listOf("ors", "اسهال", "استفراغ", "diarrhea", "diarrhoea"),
      RecoveryScenarioId.ANTIPYRETIC_EXPECTATION to listOf("تب", "استامینوفن", "ایبوپروفن", "fever", "acetaminophen", "paracetamol", "ibuprofen"),
      RecoveryScenarioId.IRON_SUPPLEMENT_EXPECTATION to listOf("آهن", "iron"),
    )
    return rules.filter { (_,words) -> words.any { it in tokens } }.map { it.first }
  }
}
