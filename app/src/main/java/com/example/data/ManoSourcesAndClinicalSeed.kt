package com.example.data

import com.example.R
import com.example.domain.model.AgeBand
import com.example.domain.model.Article
import com.example.domain.model.ClinicalReviewMeta
import com.example.domain.model.DeviceGuide
import com.example.domain.model.DoseRule
import com.example.domain.model.FaqItem
import com.example.domain.model.MedicationMonograph
import com.example.domain.model.MedicationSafetyCategory
import com.example.domain.model.MilestoneItem
import com.example.domain.model.RedFlagOption
import com.example.domain.model.ReviewStatus
import com.example.domain.model.SourceReference
import com.example.domain.model.SymptomFlow
import com.example.domain.model.TopicCategory

object ManoSourcesAndClinicalSeed {
  const val RULE_SPEC_VERSION = "v5.0.0"

  const val CLINICAL_REVIEWER_IDENTITY_FA =
    "تحریریه داروسازی و طب کودکان مانوکید (نیازمند تأیید داروساز مسئول پیش از استفاده درمانی فردی)"

  val approvedReviewMeta =
    ClinicalReviewMeta(
      status = ReviewStatus.APPROVED,
      lastReviewedDate = "۱۴۰۳/۱۱/۱۰",
      nextReviewDate = "۱۴۰۴/۱۱/۱۰",
      reviewerIdentity = CLINICAL_REVIEWER_IDENTITY_FA,
      notes =
        "تدوین‌شده بر اساس راهنماهای معتبر اطفال (AAP / NICE NG143 / WHO / CDC). صرفاً آموزشی است و جایگزین معاینه پزشک یا نسخه داروساز نیست.",
    )

  val reviewPendingMeta =
    ClinicalReviewMeta(
      status = ReviewStatus.NEEDS_CLINICAL_REVIEW,
      lastReviewedDate = "۱۴۰۳/۱۱/۱۰",
      nextReviewDate = "۱۴۰۴/۰۵/۱۰",
      reviewerIdentity = null,
      notes = "نیازمند بازبینی داروساز بالینی و انطباق با وزن و شرح‌حال کودک.",
    )

  val srcAapMedication =
    SourceReference(
      id = "aap_fever",
      title = "AAP Fever and Antipyretic Use in Children",
      publisher = "American Academy of Pediatrics",
      url = "https://publications.aap.org/pediatrics/article/127/3/580/65016",
      publishedOrUpdated = "2024",
    )

  val srcNiceFever =
    SourceReference(
      id = "nice_ng143",
      title = "NICE NG143: Fever in under 5s — assessment and initial management",
      publisher = "National Institute for Health and Care Excellence",
      url = "https://www.nice.org.uk/guidance/ng143",
      publishedOrUpdated = "2023",
    )

  val srcWhoOrs =
    SourceReference(
      id = "who_ors",
      title = "WHO Pocket Book of Hospital Care for Children & ORS Guidelines",
      publisher = "World Health Organization",
      url = "https://www.who.int/publications/i/item/9789241548373",
      publishedOrUpdated = "2024",
    )

  val srcCdcMilestones =
    SourceReference(
      id = "cdc_milestones",
      title = "CDC Developmental Milestones & Immunization Schedule",
      publisher = "Centers for Disease Control and Prevention",
      url = "https://www.cdc.gov/ncbddd/actearly/milestones/index.html",
      publishedOrUpdated = "2024",
    )

  val srcIranHealth =
    SourceReference(
      id = "iran_moh_epi",
      title = "برنامه کشوری ایمن‌سازی و مراقبت‌های ادغام‌یافته کودک سالم",
      publisher = "وزارت بهداشت، درمان و آموزش پزشکی",
      url = "https://behdasht.gov.ir",
      publishedOrUpdated = "1403",
    )

  val sources: List<SourceReference> =
    listOf(srcAapMedication, srcNiceFever, srcWhoOrs, srcCdcMilestones, srcIranHealth)

  val articles: List<Article> =
    listOf(
      Article(
        slug = "when-to-see-doctor",
        titleFa = "علائم هشدار فوری: چه زمانی بدون تأخیر به اورژانس مراجعه کنیم؟",
        category = TopicCategory.SYMPTOMS,
        ageBands = AgeBand.entries.toList(),
        shortAnswerFa =
          "در نوزاد زیر ۳ ماه با تب ۳۸ درجه و بالاتر، تنگی نفس، خواب‌آلودگی غیرعادی، تشنج یا بی‌حالی شدید بلافاصله به اورژانس یا ۱۱۵ مراجعه کنید.",
        ageRelevanceFa = "مهم برای تمام سنین به‌ویژه نوزادان زیر ۳ ماه",
        selfCarePointsFa = listOf(
          "دمای دقیق، ساعت اندازه‌گیری و آخرین نوبت مصرف دارو را یادداشت کنید تا به پزشک نشان دهید.",
          "در صورت بروز علائم خطر، به هیچ وجه منتظر اثر تب‌بر یا نوبت بعدی نمانید.",
        ),
        redFlagsFa = listOf(
          "تب ۳۸ درجه سانتی‌گراد یا بیشتر در نوزاد زیر ۳ ماه",
          "تنفس سریع، فرورفتگی قفسه سینه، ناله یا کبودی لب‌ها",
          "تشنج، سفتی گردن، خونریزی زیرپوستی (لکه‌های بنفش با تست لیوان) یا بیدارنشدن",
          "گریه بی‌وقفه و آرام‌نشدنی یا بی‌حالی شدید و کاهش ادرار",
        ),
        caregiverMistakesFa = listOf(
          "دادن تب‌بر به نوزاد زیر ۳ ماه پیش از ارزیابی فوری پزشک",
          "استفاده از الکل یا حمام آب سرد برای پایین آوردن تب",
        ),
        nextStepCtaLabelFa = "شروع بررسی گام‌به‌گام علائم",
        nextStepRouteKey = "symptoms:fever",
        relatedSlugs = listOf("infant-fever-under-3-months", "hydration-ors-signs"),
        sources = listOf(srcNiceFever, srcAapMedication),
        review = approvedReviewMeta,
        isHighRisk = true,
      ),
      Article(
        slug = "infant-fever-under-3-months",
        titleFa = "تب در نوزاد زیر ۳ ماه: چرا ارزیابی فوری اورژانس الزامی است؟",
        category = TopicCategory.SYMPTOMS,
        ageBands = listOf(AgeBand.NEWBORN),
        shortAnswerFa =
          "سیستم ایمنی نوزاد زیر ۳ ماه هنوز بالغ نشده است؛ هر تب ۳۸ درجه سانتی‌گراد یا بالاتر حتی اگر حال عمومی نوزاد خوب به نظر برسد نیاز به معاینه فوری بیمارستانی دارد.",
        ageRelevanceFa = "نوزادان ۰ تا ۳ ماه",
        selfCarePointsFa = listOf(
          "دمای رکتال یا زیربغلی دقیق و ساعت آخرین شیردهی و پوشک خیس را ثبت کنید.",
          "لباس نوزاد را سبک نگه دارید و بدون دستور پزشک استامینوفن ندهید.",
        ),
        redFlagsFa = listOf(
          "دمای ۳۸ درجه سانتی‌گراد یا بالاتر در سن زیر ۱۲ هفته",
          "امتناع از شیر خوردن، زردی شدید، بی‌حالی یا تنفس نامنظم",
        ),
        caregiverMistakesFa = listOf(
          "پیچیدن نوزاد در پتوی ضخیم هنگام تب",
          "تاخیر تا صبح به امید پایین آمدن تب با داروی خانگی",
        ),
        nextStepCtaLabelFa = "بررسی علائم تب",
        nextStepRouteKey = "symptoms:fever",
        relatedSlugs = listOf("when-to-see-doctor"),
        sources = listOf(srcNiceFever, srcAapMedication),
        review = approvedReviewMeta,
        isHighRisk = true,
      ),
      Article(
        slug = "growth-and-development",
        titleFa = "پایش رشد قد و وزن و نقاط عطف تکامل کودک",
        category = TopicCategory.NUTRITION,
        ageBands = AgeBand.entries.toList(),
        shortAnswerFa =
          "روند منحنی رشد در چند اندازه‌گیری متوالی از یک عدد منفرد مهم‌تر است؛ هرگونه توقف یا افت صدک باید با پزشک بررسی شود.",
        ageRelevanceFa = "از بدو تولد تا ۶ سال و بالاتر",
        selfCarePointsFa = listOf(
          "وزن را ترجیحاً با ترازوی استاندارد و لباس سبک، در ساعات مشابه و با تاریخ دقیق ثبت کنید.",
          "تا ۶ ماهگی تغذیه انحصاری با شیر مادر یا شیرخشک استاندارد توصیه می‌شود و از ۶ ماهگی غذای کمکی متنوع آغاز می‌گردد.",
        ),
        redFlagsFa = listOf(
          "عدم وزن‌گیری یا افت وزن در دو پایش متوالی",
          "از دست دادن مهارت‌های حرکتی یا گفتاری که کودک قبلاً کسب کرده بود",
        ),
        caregiverMistakesFa = listOf(
          "مقایسه یک‌باره وزن کودک با همسالان بدون توجه به قد، ژنتیک و روند منحنی WHO",
          "افزودن نمک، شکر یا عسل به غذای کودک زیر یک سال",
        ),
        nextStepCtaLabelFa = "ثبت قد و وزن در بخش رشد",
        nextStepRouteKey = "growth",
        relatedSlugs = listOf("hydration-ors-signs"),
        sources = listOf(srcCdcMilestones, srcWhoOrs),
        review = approvedReviewMeta,
      ),
      Article(
        slug = "diaper-rash-care",
        titleFa = "مراقبت اصولی از پوست و پیشگیری از التهاب ناحیه پوشک",
        category = TopicCategory.SKIN,
        ageBands = listOf(AgeBand.NEWBORN, AgeBand.INFANT_3_12M, AgeBand.TODDLER_1_3Y),
        shortAnswerFa =
          "تعویض منظم پوشک، شست‌وشو با آب ولرم بدون صابون تند، خشک‌کردن ملایم با هوا و لایه محافظ زینک اکساید پایه مراقبت ایمن است.",
        ageRelevanceFa = "نوزادان و کودکان پوشکی",
        selfCarePointsFa = listOf(
          "هر ۲ تا ۳ ساعت پوشک را چک کرده و پس از هر دفع بلافاصله عوض کنید.",
          "در هر نوبت ۱۰ دقیقه اجازه هواخوردن پوست را بدهید و لایه نازک کرم زینک اکساید بدون عطر بزنید.",
        ),
        redFlagsFa = listOf(
          "تاول، چرک، زخم باز، خونریزی یا ضایعات اقماری قرمز روشن (احتمال عفونت قارچی/باکتریایی)",
          "تب یا بی‌قراری شدید هم‌زمان با التهاب پوشک",
        ),
        caregiverMistakesFa = listOf(
          "استفاده خودسرانه از پمادهای ترکیبی حاوی کورتون قوی در ناحیه پوشک",
          "پاک‌کردن پوست ملتهب با دستمال مرطوب معطر یا الکلی",
        ),
        nextStepCtaLabelFa = "ارزیابی التهاب پوشک",
        nextStepRouteKey = "symptoms:diaper_rash",
        relatedSlugs = listOf("when-to-see-doctor"),
        sources = listOf(srcAapMedication),
        review = approvedReviewMeta,
      ),
      Article(
        slug = "hydration-ors-signs",
        titleFa = "پیشگیری از کم‌آبی در اسهال و استفراغ و استفاده صحیح از ORS",
        category = TopicCategory.MEDICINES,
        ageBands = AgeBand.entries.toList(),
        shortAnswerFa =
          "اصلی‌ترین خطر اسهال و استفراغ کم‌آبی است؛ محلول استاندارد ORS را در جرعه‌های کوچک و مکرر بدهید و از آب‌میوه صنعتی یا نوشابه پرهیز کنید.",
        ageRelevanceFa = "تمام سنین به‌ویژه زیر ۳ سال",
        selfCarePointsFa = listOf(
          "پس از استفراغ، ۱۰ تا ۱۵ دقیقه صبر کنید و سپس هر ۵ دقیقه با قاشق یا سرنگ مقدار اندکی ORS یا شیر مادر بدهید.",
          "تغذیه عادی کودک را ادامه دهید و شیر مادر را قطع نکنید.",
        ),
        redFlagsFa = listOf(
          "خشکی دهان و زبان، گریه بدون اشک، گودی چشم یا ملاج",
          "نداشتن ادرار بیش از ۶ تا ۸ ساعت، مدفوع خونی یا استفراغ مکرر صفراوی",
        ),
        caregiverMistakesFa = listOf(
          "حل کردن پودر ORS با مقدار آب کمتر از دستور پاکت (خطر غلظت بالای سدیم)",
          "دادن نوشیدنی‌های پرشکر یا ضداسهال بزرگسالان به کودک",
        ),
        nextStepCtaLabelFa = "بررسی علائم اسهال و کم‌آبی",
        nextStepRouteKey = "symptoms:diarrhea",
        relatedSlugs = listOf("when-to-see-doctor"),
        sources = listOf(srcWhoOrs),
        review = approvedReviewMeta,
        isHighRisk = true,
      ),
      Article(
        slug = "safe-sleep-and-routine",
        titleFa = "راهنمای جامع خواب ایمن نوزاد و روتین خواب کودک (۰ تا ۵ سال)",
        category = TopicCategory.NUTRITION,
        ageBands = listOf(AgeBand.NEWBORN, AgeBand.INFANT_3_12M, AgeBand.TODDLER_1_3Y, AgeBand.PRESCHOOL_3_6Y),
        shortAnswerFa =
          "قانون طلایی خواب ایمن نوزاد (AAP ABC): تنها روی تخت استاندارد در اتاق والدین، به پشت، و روی تشک صاف و سفت بدون بالش یا پتوی شل. از آنتی‌هیستامین یا شربت سرفه برای خواباندن کودک هرگز استفاده نکنید.",
        ageRelevanceFa = "نوزادان ۰ تا ۱۲ ماه و کودکان ۱ تا ۵ سال",
        selfCarePointsFa = listOf(
          "نوزاد را همیشه به پشت و روی سطح سفت بدون بالش، عروسک و محافظ پارچه‌ای لبه تخت بخوابانید (اشتراک اتاق والدین با تخت مجزا).",
          "ساعات خواب مرجع در شبانه‌روز: ۰–۳ ماه (۱۴–۱۷ ساعت)، ۴–۱۲ ماه (۱۲–۱۶ ساعت)، ۱–۲ سال (۱۱–۱۴ ساعت) و ۳–۵ سال (۱۰–۱۳ ساعت).",
          "روتین ثابت ۲۰ تا ۳۰ دقیقه‌ای قبل خواب: قطع موبایل و تلویزیون از یک ساعت قبل، حمام ولرم کوتاه، مسواک و قصه آرام در نور ملایم.",
        ),
        redFlagsFa = listOf(
          "توقف تنفس، کبودی لب‌ها یا تغییر رنگ پوست نوزاد در خواب (اورژانس ۱۱۵)",
          "خروپف بلند مداوم همراه مکث تنفسی یا تنگی نفس شبانه",
          "خواب‌آلودگی شدید ناشی از مصرف خودسرانه شربت آنتی‌هیستامین یا سرماخوردگی",
        ),
        caregiverMistakesFa = listOf(
          "خواباندن نوزاد روی شکم یا پهلو، یا خوابیدن مشترک روی مبل و تخت پر از بالش",
          "دادن دیفن‌هیدرامین، ستیریزین، کتوتیفن یا شربت سرفه به قصد خواباندن کودک",
        ),
        nextStepCtaLabelFa = "بازگشت به رشد و پایش کودک",
        nextStepRouteKey = "growth",
        relatedSlugs = listOf("growth-and-development", "when-to-see-doctor"),
        sources = listOf(srcAapMedication, srcCdcMilestones),
        review = approvedReviewMeta,
        isHighRisk = true,
      ),
    )

  val medications: List<MedicationMonograph> =
    listOf(
      MedicationMonograph(
        slug = "acetaminophen-pediatric",
        nameFa = "استامینوفن کودکان (قطره و شربت)",
        genericNameEn = "Acetaminophen / Paracetamol",
        treatsFa = "کاهش تب و تسکین درد خفیف تا متوسط در کودکان",
        labeledMinimumAgeFa = "تجویز در نوزاد زیر ۲ تا ۳ ماه فقط با دستور مستقیم پزشک",
        dosageFormAlertFa =
          "هشدار غلظت! قطره خوراکی معمولاً ۱۰۰mg/1mL است اما شربت‌ها ۱۲۰mg/5mL یا ۱۶۰mg/5mL هستند؛ پیش از مصرف برچسب بطری را با دقت تطبیق دهید.",
        timingAndPrecautionsFa = listOf(
          "حداقل فاصله بین دو نوبت ۴ تا ۶ ساعت و حداکثر ۵ نوبت در ۲۴ ساعت است (سقف روزانه ۷۵ mg/kg و عدم تجاوز از ۴ گرم بزرگسالان).",
          "قبل از مصرف شیشه شربت را تکان دهید و فقط از سرنگ خوراکی مدرج به جای قاشق خانگی استفاده کنید.",
        ),
        commonSideEffectsFa = listOf(
          "در دوز مجاز معمولاً خوش‌تحمل است؛ تهوع خفیف در برخی کودکان.",
        ),
        interactionCautionsFa = listOf(
          "هرگز هم‌زمان با شربت سرماخوردگی یا مسکن دیگری که حاوی استامینوفن/پاراستامول است مصرف نشود.",
          "در بیماری کبدی یا کم‌آبی شدید فقط با نظر پزشک مصرف گردد.",
        ),
        whatNotToGiveFa = listOf(
          "در نوزاد زیر ۳ ماه با تب ۳۸ درجه بدون ویزیت اورژانس مصرف نشود.",
          "بیش از دوز وزنی مجاز یا با فاصله کمتر از ۴ ساعت داده نشود (خطر سمیت کبدی).",
        ),
        refusalTipsFa = listOf(
          "دارو را با سرنگ به آرامی به سمت داخل گونه کودک بریزید تا ریسک پریدن در گلو کمتر شود.",
        ),
        whenToSeekAdviceFa = listOf(
          "اگر تب بیش از ۴۸ تا ۷۲ ساعت ادامه یافت یا همراه با علائم هشدار بود به پزشک مراجعه کنید.",
        ),
        lockedDoseRule =
          DoseRule(
            id = "dose_acetaminophen",
            medicationSlug = "acetaminophen-pediatric",
            isEnabled = true,
            requiredInputsFa = listOf("وزن دقیق کودک (کیلوگرم)", "تأیید غلظت روی بطری (mg/mL)"),
            blockingReasonsFa = listOf("در نوزاد زیر ۳ ماه نیازمند ارزیابی فوری پزشک است."),
            reviewStatus = ReviewStatus.APPROVED,
          ),
        sources = listOf(srcAapMedication, srcNiceFever),
        review = approvedReviewMeta,
        category = MedicationSafetyCategory.FEVER_PAIN,
        aliasesSearchTermsFa = listOf("پاراستامول", "قطره تب بر", "استامینوفن", "شربت تب"),
        keySafetySummaryFa = "مراقب تفاوت غلظت قطره (۱۰۰mg/mL) و شربت (۱۲۰ یا ۱۶۰mg/5mL) و تداخل با شربت‌های سرماخوردگی باشید.",
        storageAndShelfLifeFa = "در دمای اتاق زیر ۲۵ درجه، دور از نور و دسترس کودکان نگهداری شود؛ تاریخ انقضا پس از باز شدن را روی بطری بنویسید.",
        isHighRiskWarning = true,
        photoResId = R.drawable.img_med_acetaminophen_ir,
        isPrescriptionOnly = false,
        parentPracticalTipFa = "پیش از کشیدن دارو، روی بطری بخوانید «قطره» است یا «شربت» و فقط با سرنگ مدرج اندازه بگیرید تا دوز دو برابر نشود.",
      ),
      MedicationMonograph(
        slug = "ibuprofen-pediatric",
        nameFa = "ایبوپروفن کودکان (شربت ۱۰۰mg/5mL)",
        genericNameEn = "Ibuprofen",
        treatsFa = "کاهش تب، درد و التهاب در کودکان ۶ ماه به بالا",
        labeledMinimumAgeFa = "در کودکان زیر ۶ ماه ممنوع است",
        dosageFormAlertFa =
          "معمولاً به‌صورت شربت ۱۰۰ میلی‌گرم در ۵ میلی‌لیتر عرضه می‌شود؛ قبل از کشیدن با سرنگ به خوبی تکان دهید.",
        timingAndPrecautionsFa = listOf(
          "فاصله نوبت‌ها معمولاً ۶ تا ۸ ساعت است و حداکثر ۳ تا ۴ نوبت در ۲۴ ساعت مصرف می‌شود.",
          "ترجیحاً همراه با کمی غذا یا شیر داده شود تا تحریک معده کاهش یابد.",
        ),
        commonSideEffectsFa = listOf("ناراحتی یا دل‌درد خفیف معده."),
        interactionCautionsFa = listOf(
          "در صورت کم‌آبی، اسهال و استفراغ شدید یا مصرف داروهای ضدالتهاب دیگر استفاده نشود.",
          "در آبله‌مرغان از ایبوپروفن پرهیز شود.",
        ),
        whatNotToGiveFa = listOf(
          "کودکان زیر ۶ ماه، بیماران کلیوی یا کودکانی که مایعات نمی‌نوشند.",
        ),
        refusalTipsFa = listOf("پس از خوراندن دارو کمی آب یا شیر بدهید."),
        whenToSeekAdviceFa = listOf("درد شدید شکم، استفراغ مداوم یا تداوم تب بیش از ۲ روز."),
        lockedDoseRule =
          DoseRule(
            id = "dose_ibuprofen",
            medicationSlug = "ibuprofen-pediatric",
            isEnabled = true,
            requiredInputsFa = listOf("وزن کودک", "سن حداقل ۶ ماه", "وضعیت کافی‌بودن آب بدن"),
            blockingReasonsFa = listOf("در زیر ۶ ماه یا کم‌آبی بدن مجاز نیست."),
            reviewStatus = ReviewStatus.APPROVED,
          ),
        sources = listOf(srcAapMedication, srcNiceFever),
        review = approvedReviewMeta,
        category = MedicationSafetyCategory.FEVER_PAIN,
        aliasesSearchTermsFa = listOf("بروفن", "ایبوپروفن", "شربت تب بر"),
        keySafetySummaryFa = "در زیر ۶ ماه و در کودک کم‌آب مصرف نشود؛ فاصله مصرف ۶ تا ۸ ساعت است.",
        storageAndShelfLifeFa = "در دمای اتاق و دور از یخ‌زدگی نگهداری شود.",
        photoResId = R.drawable.img_med_ibuprofen_ir,
        isPrescriptionOnly = false,
        parentPracticalTipFa = "شیشه را ۲۰ ثانیه کامل تکان دهید، همراه کمی شیر یا غذا بدهید و اگر کودک کم‌آب یا زیر ۶ ماه است خودسرانه ندهید.",
      ),
      MedicationMonograph(
        slug = "ors-pediatric",
        nameFa = "محلول خوراکی اوآراس (ORS)",
        genericNameEn = "Oral Rehydration Salts",
        treatsFa = "جبران آب و املاح در اسهال و استفراغ کودک",
        labeledMinimumAgeFa = "قابل استفاده در کودکان طبق حجم دستور پزشک/پروتکل",
        dosageFormAlertFa = "هر ساشه استاندارد باید دقیقاً در حجم آب جوشیده خنک‌شده نوشته‌شده روی پاکت حل شود.",
        timingAndPrecautionsFa = listOf(
          "در جرعه‌های کوچک هر ۳ تا ۵ دقیقه با قاشق یا سرنگ داده شود.",
          "محلول آماده‌شده حداکثر تا ۲۴ ساعت در ظرف دربسته (ترجیحاً در یخچال) نگهداری و پس از آن دور ریخته شود.",
        ),
        commonSideEffectsFa = listOf("ندارد؛ ممکن است مزه کمی شور داشته باشد."),
        interactionCautionsFa = listOf("به محلول آب‌میوه، نوشابه یا شکر اضافه نکنید."),
        whatNotToGiveFa = listOf("در کودک بی‌هوش یا با استفراغ غیرقابل‌کنترل نیازمند سرم درمانی است."),
        refusalTipsFa = listOf("خنک‌کردن ملایم محلول و دادن با سرنگ پذیرش را بهتر می‌کند."),
        whenToSeekAdviceFa = listOf("کاهش ادرار، خشکی شدید لب‌ها، خواب‌آلودگی یا مدفوع خونی."),
        lockedDoseRule =
          DoseRule(
            id = "dose_ors",
            medicationSlug = "ors-pediatric",
            isEnabled = false,
            requiredInputsFa = listOf("وزن کودک و شدت کم‌آبی"),
            blockingReasonsFa = listOf("تعیین حجم درمانی کم‌آبی متوسط/شدید نیازمند معاینه پزشک است."),
            reviewStatus = ReviewStatus.NEEDS_CLINICAL_REVIEW,
          ),
        sources = listOf(srcWhoOrs),
        review = approvedReviewMeta,
        category = MedicationSafetyCategory.HYDRATION_GI,
        aliasesSearchTermsFa = listOf("اسهال", "کم آبی", "پودر او آر اس"),
        keySafetySummaryFa = "با حجم آب دقیق روی بسته حل شود و با قاشق/سرنگ به تدریج خورانده شود.",
        storageAndShelfLifeFa = "پودر در جای خشک؛ محلول آماده تا ۲۴ ساعت در یخچال.",
        photoResId = R.drawable.img_med_ors_sachet_ir,
        isPrescriptionOnly = false,
        parentPracticalTipFa = "ساشه را دقیقاً در آب جوشیده سردشده حل کنید و هر ۵ دقیقه یک یا دو قاشق کوچک (۵ تا ۱۰ میلی‌لیتر) بدهید تا معده پس نزند.",
      ),
      MedicationMonograph(
        slug = "cetirizine-pediatric",
        nameFa = "شربت ستیریزین کودکان (۵mg/5mL)",
        genericNameEn = "Cetirizine",
        treatsFa = "علائم حساسیت فصلی، کهیر و آبریزش بینی آلرژیک",
        labeledMinimumAgeFa = "زیر ۲ سال فقط با تجویز پزشک",
        dosageFormAlertFa =
          "هشدار غلظت ایران: قطره ستیریزین در ایران معمولاً ۱۰ mg/mL است که ۱۰ برابر غلیظ‌تر از شربت (۵ mg/5 mL = ۱ mg/mL) است! هرگز حجم شربت و قطره را جابه‌جا نکنید. بازه مرجع Medscape: ۶–۱۱ ماه (۲٫۵ mg روزی یک‌بار فقط با نسخه)، ۱۲–۲۳ ماه (۲٫۵ mg روزی ۱–۲ بار فقط با نسخه)، ۲–۵ سال (۲٫۵–۵ mg/روز) و ۶ سال به بالا (۵–۱۰ mg/روز).",
        timingAndPrecautionsFa = listOf(
          "تجویز زیر ۲ سال صرفاً با دستور پزشک انجام شود؛ با سرنگ مدرج mL یا قطره‌چکان اختصاصی خود بطری اندازه بگیرید.",
          "با وجود نسل دوم بودن ممکن است خواب‌آلودگی خفیف یا بی‌قراری ایجاد کند.",
        ),
        commonSideEffectsFa = listOf("خواب‌آلودگی خفیف یا خشکی دهان."),
        interactionCautionsFa = listOf("با شربت‌های سرماخوردگی حاوی آنتی‌هیستامین تجمیع نشود."),
        whatNotToGiveFa = listOf("برای خواباندن کودک یا رفع سرفه ویروسی زیر ۲ سال استفاده نشود."),
        refusalTipsFa = listOf("با سرنگ مدرج اندازه‌گیری شود."),
        whenToSeekAdviceFa = listOf("تورم لب و زبان، خس‌خس سینه یا تنگی نفس (فوراً اورژانس ۱۱۵)."),
        lockedDoseRule =
          DoseRule(
            id = "dose_cetirizine",
            medicationSlug = "cetirizine-pediatric",
            isEnabled = false,
            requiredInputsFa = listOf("سن کودک و تأیید اندیکاسیون پزشک/داروساز"),
            blockingReasonsFa = listOf("در زیر ۲ سال تجویز پزشک الزامی است."),
            reviewStatus = ReviewStatus.NEEDS_CLINICAL_REVIEW,
          ),
        sources = listOf(srcAapMedication),
        review = approvedReviewMeta,
        category = MedicationSafetyCategory.RESPIRATORY_ALLERGY,
        aliasesSearchTermsFa = listOf("حساسیت", "آنتی هیستامین", "کهیر", "ستیریزین"),
        keySafetySummaryFa = "در زیر ۲ سال بدون تجویز پزشک استفاده نشود و با شربت سرماخوردگی هم‌زمان ندهید.",
        storageAndShelfLifeFa = "دمای اتاق دور از نور مستقیم.",
        photoResId = R.drawable.img_med_cetirizine_ir,
        isPrescriptionOnly = true,
        parentPracticalTipFa = "اگر کودک زیر ۲ سال است فقط با نسخه پزشک بدهید؛ قطره ایران ۱۰ برابر شربت غلیظ‌تر است و برای خواباندن کودک مجاز نیست.",
      ),
      MedicationMonograph(
        slug = "amoxicillin-suspension",
        nameFa = "سوسپانسیون آموکسی‌سیلین (نیازمند نسخه پزشک)",
        genericNameEn = "Amoxicillin Suspension",
        treatsFa = "عفونت‌های باکتریایی منتخب بر اساس تشخیص و نسخه پزشک",
        labeledMinimumAgeFa = "فقط با نسخه پزشک و مطابق وزن کودک",
        dosageFormAlertFa = "پس از افزودن آب جوشیده خنک‌شده تا خط نشانه، شیشه را کاملاً تکان دهید؛ هر بار پیش از مصرف ۲۰ ثانیه تکان دهید.",
        timingAndPrecautionsFa = listOf(
          "دوره کامل تجویزشده را حتی پس از بهبود تب و علائم تا پایان ادامه دهید.",
          "غلظت سوسپانسیون (۱۲۵ یا ۲۵۰ میلی‌گرم در ۵ میلی‌لیتر) را با نسخه داروخانه تطبیق دهید.",
        ),
        commonSideEffectsFa = listOf("اسهال خفیف، تهوع یا بثورات خفیف."),
        interactionCautionsFa = listOf("در سابقه حساسیت به پنی‌سیلین مطلقاً مصرف نشود."),
        whatNotToGiveFa = listOf("هرگز از آنتی‌بیوتیک باقی‌مانده از دوره قبلی یا برای سرماخوردگی ویروسی استفاده نشود."),
        refusalTipsFa = listOf("خنک نگهداری شدن در یخچال طبق بروشور طعم دارو را قابل‌تحمل‌تر می‌کند."),
        whenToSeekAdviceFa = listOf("کهیر، تورم صورت، خس‌خس سینه یا اسهال شدید پس از مصرف."),
        lockedDoseRule =
          DoseRule(
            id = "dose_amoxicillin",
            medicationSlug = "amoxicillin-suspension",
            isEnabled = false,
            requiredInputsFa = listOf("نسخه پزشک، وزن کودک و غلظت دقیق سوسپانسیون"),
            blockingReasonsFa = listOf("محاسبه خودکار دوز آنتی‌بیوتیک در اپلیکیشن قفل است و فقط طبق نسخه انجام می‌شود."),
            reviewStatus = ReviewStatus.APPROVED,
          ),
        sources = listOf(srcAapMedication),
        review = approvedReviewMeta,
        category = MedicationSafetyCategory.ANTIBIOTICS,
        aliasesSearchTermsFa = listOf("آنتی بیوتیک", "چرک خشک کن", "آموکسی سیلین"),
        keySafetySummaryFa = "آنتی‌بیوتیک نسخه‌ای است؛ سوسپانسیون آماده‌شده معمولاً بین ۷ تا ۱۴ روز در یخچال پایدار می‌ماند.",
        storageAndShelfLifeFa = "پس از رقیق‌سازی با آب، مطابق برچسب کارخانه در یخچال نگه دارید و باقی‌مانده پس از ۱۰ تا ۱۴ روز را دور بریزید.",
        isHighRiskWarning = true,
        photoResId = R.drawable.img_med_antibiotic_susp_ir,
        isPrescriptionOnly = true,
        parentPracticalTipFa = "تاریخ درست‌کردن شربت را روی شیشه بنویسید، پیش از هر نوبت تکان دهید و حتی با افتادن تب، دوره نسخه پزشک را کامل کنید.",
      ),
      MedicationMonograph(
        slug = "iron-vitamin-d-drops",
        nameFa = "قطره آهن و ویتامین D3 کودک",
        genericNameEn = "Ferrous / Cholecalciferol Drops",
        treatsFa = "پیشگیری از کم‌خونی فقر آهن و کمبود ویتامین D مطابق برنامه پایش رشد",
        labeledMinimumAgeFa = "ویتامین D از روزهای اول؛ آهن از ۶ ماهگی یا پایان ۴ ماهگی طبق توصیه مرکز بهداشت",
        dosageFormAlertFa = "غلظت قطره‌های آهن ایرانی و خارجی متفاوت است؛ تعداد قطره یا میلی‌لیتر را با داروساز چک کنید.",
        timingAndPrecautionsFa = listOf(
          "قطره آهن با لبنیات و چای هم‌زمان داده نشود؛ می‌توان با فاصله از شیر و با چند قطره آب پرتقال داد.",
          "قطره آهن را به قسمت عقب زبان بچکانید و سپس دندان‌ها را با آب یا گاز مرطوب پاک کنید تا تغییر رنگ دندان رخ ندهد.",
        ),
        commonSideEffectsFa = listOf("تیره شدن رنگ مدفوع طبیعی است؛ یبوست خفیف."),
        interactionCautionsFa = listOf("با برخی آنتی‌بیوتیک‌ها ۲ ساعت فاصله مصرف لازم است."),
        whatNotToGiveFa = listOf("مکمل‌ها را دور از دسترس کودک نگه دارید؛ مسمومیت با قرص/قطره آهن خطرناک است."),
        refusalTipsFa = listOf("چکاندن در کنار گونه و پاک‌کردن سریع دندان."),
        whenToSeekAdviceFa = listOf("یبوست شدید، استفراغ مکرر یا بلع تصادفی بیش از دوز روزانه (فوراً اورژانس)."),
        lockedDoseRule =
          DoseRule(
            id = "dose_iron_vitd",
            medicationSlug = "iron-vitamin-d-drops",
            isEnabled = false,
            requiredInputsFa = listOf("سن کودک و غلظت قطره"),
            blockingReasonsFa = listOf("تعیین دوز درمانی کم‌خونی نیازمند آزمایش و نظر پزشک است."),
            reviewStatus = ReviewStatus.APPROVED,
          ),
        sources = listOf(srcIranHealth),
        review = approvedReviewMeta,
        category = MedicationSafetyCategory.VITAMINS_SUPPLEMENTS,
        aliasesSearchTermsFa = listOf("قطره آهن", "ویتامین دی", "مولتی ویتامین", "مکمل"),
        keySafetySummaryFa = "مکمل‌های آهن در صورت بلع بیش‌ازحد سمی‌اند؛ با فاصله از لبنیات داده شوند و دندان‌ها پس از مصرف تمیز شوند.",
        storageAndShelfLifeFa = "در جای خشک و خنک با درپوش ایمن کودک.",
        photoResId = R.drawable.img_prod_iron_liposomal,
        isPrescriptionOnly = false,
        parentPracticalTipFa = "درپوش بطری را دور از دسترس کودک ببندید؛ قطره آهن را ته دهان بچکانید و بلافاصله کمی آب یا دستمال مرطوب به دندان بزنید.",
      ),
      MedicationMonograph(
        slug = "saline-nasal-drops-spray",
        nameFa = "قطره و اسپری بینی سدیم کلراید ۰٫۹٪ (سرم شست‌وشو)",
        genericNameEn = "Isotonic Sodium Chloride 0.9% Nasal Drops/Spray",
        treatsFa = "مرطوب‌سازی مجرای بینی و کمک به باز شدن گرفتگی بینی در سرماخوردگی شیرخواران و کودکان",
        labeledMinimumAgeFa = "قابل استفاده از بدو تولد (ایزوتونیک ۰٫۹٪ بدون داروی ضداحتقان)",
        dosageFormAlertFa =
          "مطمئن شوید محصول صرفاً سدیم کلراید ۰٫۹٪ ساده است و حاوی ضداحتقان‌های بینی مانند فنیل‌افرین یا اکسی‌متازولین نیست.",
        timingAndPrecautionsFa = listOf(
          "۱ تا ۲ قطره در هر سوراخ بینی ۱۰ تا ۱۵ دقیقه پیش از شیردهی یا خواب کودک.",
          "پس از چند ثانیه می‌توان ترشحات شل‌شده را به آرامی با پوآر یا آسپیراتور تمیز خارج کرد.",
        ),
        commonSideEffectsFa = listOf("عطسه خفیف گذرا که به خروج ترشحات کمک می‌کند."),
        interactionCautionsFa = listOf("از اسپری‌های ضداحتقان بزرگسالان مطلقاً برای کودک استفاده نشود."),
        whatNotToGiveFa = listOf("قطره چشمی یا محلول غیرایزوتونیک به جای سرم بینی استاندارد استفاده نشود."),
        refusalTipsFa = listOf("سر کودک را کمی به پهلو متمایل کرده و نوک قطره را تمیز نگه دارید."),
        whenToSeekAdviceFa = listOf("تنفس سریع، فرورفتگی قفسه سینه، کبودی لب‌ها یا ناتوانی در شیر خوردن."),
        lockedDoseRule =
          DoseRule(
            id = "dose_saline_nasal",
            medicationSlug = "saline-nasal-drops-spray",
            isEnabled = false,
            requiredInputsFa = listOf("تأیید ایزوتونیک ۰٫۹٪ ساده بدون داروی ضداحتقان"),
            blockingReasonsFa = listOf("فرآورده حمایتی بدون نیاز به محاسبه وزنی است."),
            reviewStatus = ReviewStatus.APPROVED,
          ),
        sources = listOf(srcAapMedication),
        review = approvedReviewMeta,
        category = MedicationSafetyCategory.RESPIRATORY_ALLERGY,
        aliasesSearchTermsFa = listOf("قطره بینی", "سرم شستشو", "گرفتگی بینی", "کلرید سدیم"),
        keySafetySummaryFa = "گزینه اول و ایمن برای گرفتگی بینی نوزاد؛ از اسپری ضداحتقان بزرگسالان پرهیز شود.",
        storageAndShelfLifeFa = "در دمای اتاق؛ نوک قطره/اسپری پس از هر بار مصرف با دستمال تمیز پاک شود.",
        photoResId = R.drawable.img_med_saline_nasal_ir,
        isPrescriptionOnly = false,
        parentPracticalTipFa = "پیش از شیرخوردن یا خواب ۱ تا ۲ قطره سرم ساده ۰٫۹٪ بریزید؛ هرگز از اسپری بازکننده بینی بزرگسالان برای کودک استفاده نکنید.",
      ),
      MedicationMonograph(
        slug = "simethicone-dimethicone-drops",
        nameFa = "قطره سایمتیکون / دایمتیکون (کولیک و نفخ)",
        genericNameEn = "Simethicone / Dimethicone Pediatric Drops",
        treatsFa = "کمک به تجمع حباب‌های گاز در نفخ خفیف و کولیک شیرخواران (اثر در کولیک محدود و حمایتی است)",
        labeledMinimumAgeFa = "قابل استفاده در شیرخواران طبق دستور پزشک یا داروساز",
        dosageFormAlertFa =
          "قبل از مصرف شیشه را به خوبی تکان دهید و از قطره‌چکان اختصاصی داخل جعبه استفاده کنید؛ در دل‌درد شدید یا استفراغ صفراوی کاربردی ندارد.",
        timingAndPrecautionsFa = listOf(
          "پیش از تکیه بر قطره، آروغ‌گیری منظم، وضعیت صحیح شیردهی و ماساژ ملایم شکم را انجام دهید.",
          "طبق مرجع Medscape سقف مجاز در شیرخواران و کودکان زیر ۲ سال حداکثر ۲۴۰ mg در ۲۴ ساعت است (دوز رایج حدود ۲۰ mg در هر نوبت تا ۴ بار در روز)؛ غلظت ۴۰ mg/mL روی بطری را با داروساز چک کنید.",
        ),
        commonSideEffectsFa = listOf("جذب گوارشی ندارد و معمولاً عارضه سیستمیک ایجاد نمی‌کند."),
        interactionCautionsFa = listOf(
          "در نوزادان مبتلا به کم‌کاری تیروئید، مصرف هم‌زمان با لووتیروکسین جذب آن را کم می‌کند؛ حتماً حداقل ۴ ساعت بین دو دارو فاصله بگذارید.",
          "از گریپ‌میکسچرهای گیاهی نامعتبر، الکل‌دار یا حاوی جوش‌شیرین پرهیز شود.",
        ),
        whatNotToGiveFa = listOf("در درد شکمی شدید، مدفوع خونی، استفراغ سبز/صفراوی یا تب بالا نباید به جای ویزیت استفاده شود."),
        refusalTipsFa = listOf("می‌توان قطره را به آرامی کنار گونه شیرخوار چکاند."),
        whenToSeekAdviceFa = listOf("گریه ناگهانی و شدید همراه جمع‌کردن پاها، استفراغ مکرر، تب یا خون در مدفوع."),
        lockedDoseRule =
          DoseRule(
            id = "dose_simethicone",
            medicationSlug = "simethicone-dimethicone-drops",
            isEnabled = false,
            requiredInputsFa = listOf("سن شیرخوار و رد علائم هشدار شکمی"),
            blockingReasonsFa = listOf("تایید علت بی‌قراری شیرخوار نیازمند بررسی پزشک است."),
            reviewStatus = ReviewStatus.APPROVED,
          ),
        sources = listOf(srcAapMedication),
        review = approvedReviewMeta,
        category = MedicationSafetyCategory.HYDRATION_GI,
        aliasesSearchTermsFa = listOf("سایمتیکون", "دایمتیکون", "قطره نفخ", "کولیک", "دل درد نوزاد"),
        keySafetySummaryFa = "کمکی برای نفخ خفیف؛ جایگزین بررسی علائم هشدار دل‌درد و انواژیناسیون نیست.",
        storageAndShelfLifeFa = "در دمای اتاق زیر ۲۵ درجه و دور از یخ‌زدگی نگهداری شود.",
        photoResId = R.drawable.img_med_simethicone_ir,
        isPrescriptionOnly = false,
        parentPracticalTipFa = "آروغ‌گیری و ماساژ آرام شکم اصل اول است؛ اگر کودک قرص تیروئید می‌خورد دست‌کم ۴ ساعت بین آن و قطره نفخ فاصله بدهید.",
      ),
      MedicationMonograph(
        slug = "topical-zinc-vs-steroid-cream",
        nameFa = "کرم محافظ زینک اکساید در برابر پمادهای کورتونی",
        genericNameEn = "Zinc Oxide Barrier Cream (vs Topical Corticosteroids)",
        treatsFa = "ایجاد سد فیزیکی محافظت‌کننده از پوست در سوختگی پوشک و التهاب تماسی خفیف",
        labeledMinimumAgeFa = "کرم زینک اکساید بدون عطر از بدو تولد ایمن است؛ کورتون موضعی فقط با تجویز پزشک",
        dosageFormAlertFa =
          "پوست مرطوب زیر پوشک جذب کورتون موضعی (مثل بتامتازون، کلوبتازول یا تریامسینولون N.N) را چند برابر می‌کند؛ هرگز خودسرانه مصرف نشود.",
        timingAndPrecautionsFa = listOf(
          "لایه نسبتاً ضخیم زینک اکساید بدون اسانس روی پوست تمیز و خشک‌شده در هر تعویض پوشک.",
          "در صورت عدم بهبود طی ۷۲ ساعت یا قرمزی داخل چین‌ها (احتمال کاندیدا) پزشک باید معاینه کند.",
        ),
        commonSideEffectsFa = listOf("در زینک اکساید ساده معمولاً عارضه‌ای وجود ندارد."),
        interactionCautionsFa = listOf("همزمان با پودر تالک (خطر استنشاق ریوی در نوزاد) استفاده نشود."),
        whatNotToGiveFa = listOf("پمادهای کورتونی قوی یا ترکیبی بدون نسخه در ناحیه پوشک و صورت کودک."),
        refusalTipsFa = listOf("با تماس ملایم انگشت روی پوست خشک پخش شود و از مالش خشن پرهیز گردد."),
        whenToSeekAdviceFa = listOf("تاول، ترشح چرکی، پوسته زرد عسلی، تب هم‌زمان یا گسترش ضایعه."),
        lockedDoseRule =
          DoseRule(
            id = "dose_zinc_barrier",
            medicationSlug = "topical-zinc-vs-steroid-cream",
            isEnabled = false,
            requiredInputsFa = listOf("تایید نبود عفونت قارچی یا باکتریایی پوست"),
            blockingReasonsFa = listOf("فرآورده موضعی است و دوز وزنی ندارد."),
            reviewStatus = ReviewStatus.APPROVED,
          ),
        sources = listOf(srcAapMedication),
        review = approvedReviewMeta,
        category = MedicationSafetyCategory.TOPICAL_SKIN,
        aliasesSearchTermsFa = listOf("زینک اکساید", "پماد سوختگی", "کورتون", "پوشک", "اگزما"),
        keySafetySummaryFa = "زینک اکساید ساده خط اول ایمن سوختگی پوشک است؛ از کورتون خودسرانه زیر پوشک پرهیز کنید.",
        storageAndShelfLifeFa = "در جای خنک با درپوش بسته نگهداری شود.",
        isHighRiskWarning = true,
        photoResId = R.drawable.img_hyg_diaper_cream,
        isPrescriptionOnly = false,
        parentPracticalTipFa = "پس از شست‌وشو با آب ولرم و هواخوری پوست، فقط زینک اکساید ساده بزنید و از پمادهای کورتون‌دار زیر پوشک پرهیز کنید.",
      ),
      MedicationMonograph(
        slug = "otc-cough-cold-caution",
        nameFa = "شربت‌های ترکیبی سرماخوردگی و سرفه (هشدار ایمنی)",
        genericNameEn = "OTC Multi-Symptom Cough & Cold Syrups (Pediatric Caution)",
        treatsFa = "راهنمای پیشگیری از خطای دارویی و مسمومیت با شربت‌های ترکیبی سرفه و سرماخوردگی کودکان",
        labeledMinimumAgeFa = "در کودکان زیر ۴ تا ۶ سال مصرف خودسرانه شربت‌های ترکیبی سرماخوردگی/ضدسرفه توصیه نمی‌شود",
        dosageFormAlertFa =
          "بسیاری از شربت‌های سرماخوردگی کودک ترکیبی از استامینوفن + آنتی‌هیستامین + ضداحتقان هستند؛ مصرف هم‌زمان با استامینوفن جداگانه خطر سمیت کبدی دارد!",
        timingAndPrecautionsFa = listOf(
          "پیش از دادن هر شربت سرماخوردگی، لیست کامل مواد مؤثره روی جعبه را با داروساز بررسی کنید.",
          "برای سرماخوردگی ساده، سرم نمکی بینی، مایعات کافی و هوای مرطوب ایمن‌ترین خط اول هستند.",
        ),
        commonSideEffectsFa = listOf("خواب‌آلودگی شدید، بی‌قراری، تپش قلب یا در مصرف تکراری سمیت دارویی."),
        interactionCautionsFa = listOf("تداخل و هم‌پوشانی خطرناک با استامینوفن، ستیریزین و سایر آنتی‌هیستامین‌ها."),
        whatNotToGiveFa = listOf("هرگز به کودک زیر ۲ تا ۶ سال شربت ضدسرفه یا سرماخوردگی ترکیبی بدون دستور پزشک ندهید."),
        refusalTipsFa = listOf("در کودک بالای ۱ سال می‌توان از عسل طبیعی (ممنوع زیر ۱ سال!) و مایعات ولرم استفاده کرد."),
        whenToSeekAdviceFa = listOf("خواب‌آلودگی غیرعادی، تنفس تند، تپش قلب یا مصرف تصادفی دوز مضاعف."),
        lockedDoseRule =
          DoseRule(
            id = "dose_cough_caution",
            medicationSlug = "otc-cough-cold-caution",
            isEnabled = false,
            requiredInputsFa = listOf("بررسی تک‌تک مواد مؤثره توسط پزشک یا داروساز"),
            blockingReasonsFa = listOf("مصرف خودسرانه در کودکان خردسال ممنوع است و دوزبندی خودکار ندارد."),
            reviewStatus = ReviewStatus.APPROVED,
          ),
        sources = listOf(srcAapMedication),
        review = approvedReviewMeta,
        category = MedicationSafetyCategory.RESPIRATORY_ALLERGY,
        aliasesSearchTermsFa = listOf("شربت سرماخوردگی", "ضدسرفه", "کلداستاپ", "سرفه", "اکسپکتورانت"),
        keySafetySummaryFa = "در زیر ۶ سال خودسرانه ندهید؛ مراقب وجود استامینوفن و آنتی‌هیستامین پنهان در شربت‌های ترکیبی باشید.",
        storageAndShelfLifeFa = "دور از دسترس کودکان نگهداری شود.",
        isHighRiskWarning = true,
        photoResId = R.drawable.img_med_cough_caution_ir,
        isPrescriptionOnly = true,
        parentPracticalTipFa = "در خردسالان به‌جای شربت‌های چندکاره سرماخوردگی، با داروساز مشورت کنید؛ این شربت‌ها اغلب استامینوفن یا خواب‌آور پنهان دارند.",
      ),
    )

  val symptomFlows: List<SymptomFlow> =
    listOf(
      SymptomFlow(
        id = "fever",
        titleFa = "تب کودک",
        subtitleFa = "بررسی سن، درجه حرارت و علائم هشدار پیش از هر توصیه مراقبتی",
        relatedArticleSlug = "when-to-see-doctor",
        asksTemperature = true,
        redFlags = listOf(
          RedFlagOption("fever_under_3m", "نوزاد زیر ۳ ماه با دمای ۳۸ درجه یا بالاتر", true),
          RedFlagOption("fever_lethargy", "خواب‌آلودگی غیرمعمول، بیدارنشدن یا بی‌حالی شدید", true),
          RedFlagOption("fever_breathing", "تنفس سریع، فرورفتگی قفسه سینه یا ناله هنگام تنفس", true),
          RedFlagOption("fever_seizure", "تشنج، سفتی گردن یا لکه‌های بنفش زیر پوست", true),
          RedFlagOption("fever_dehydration", "ننوشیدن مایعات یا نداشتن ادرار بیش از ۸ ساعت", true),
        ),
        educationalStepsFa = listOf(
          "دمای دقیق را با دماسنج دیجیتال زیربغلی یا مقعدی (در نوزاد) اندازه بگیرید و ثبت کنید.",
          "لباس کودک را سبک نگه دارید و محیط اتاق را معتدل (۲۲ تا ۲۴ درجه) تنظیم کنید.",
          "مایعات مناسب سن (شیر مادر، آب یا محلول ORS در صورت نیاز) را مرتب پیشنهاد دهید.",
          "در صورت مصرف تب‌بر مجاز، زمان و حجم دقیق را در خط زمانی دارو ثبت کنید تا دوز تکراری ندهید.",
        ),
        escalationCriteriaFa = listOf(
          "تب بالای ۴۰ درجه یا تب پایدار بیش از ۴۸ تا ۷۲ ساعت",
          "تشدید بی‌قراری، افت اشتها به مایعات یا ظاهر شدن هر نشانه جدید خطر",
        ),
        review = approvedReviewMeta,
        sources = listOf(srcNiceFever, srcAapMedication),
      ),
      SymptomFlow(
        id = "cough",
        titleFa = "سرفه و تنفس",
        subtitleFa = "ارزیابی تنگی نفس، خس‌خس و سن کودک پیش از توصیه‌های خانگی",
        relatedArticleSlug = "when-to-see-doctor",
        asksTemperature = true,
        redFlags = listOf(
          RedFlagOption("cough_retractions", "فرورفتگی بین دنده‌ها یا بالای جناغ هنگام نفس‌کشیدن", true),
          RedFlagOption("cough_cyanosis", "کبودی لب‌ها، زبان یا اطراف دهان", true),
          RedFlagOption("cough_stridor", "صدای خشن/خروسکی در حالت استراحت یا ناتوانی در قورت‌دادن آب دهان", true),
          RedFlagOption("cough_under_3m", "سرفه یا گرفتگی تنفسی در نوزاد زیر ۳ ماه", true),
        ),
        educationalStepsFa = listOf(
          "بینی گرفته کودک را با سرم نمکی ایزوتونیک و پوآر ملایم تمیز کنید تا تنفس آسان‌تر شود.",
          "هوای اتاق را مرطوب و کاملاً عاری از دود سیگار و اسپری‌های معطر نگه دارید.",
          "در کودکان بالای ۱ سال می‌توان برای تسکین سرفه شبانه کمی آب ولرم یا عسل (فقط بالای ۱ سال) طبق توصیه استفاده کرد؛ زیر ۶ سال شربت ضدسرفه خودسرانه ندهید.",
        ),
        escalationCriteriaFa = listOf(
          "تعداد تنفس سریع، خس‌خس مداوم یا بیدار شدن مکرر از تنگی نفس",
          "تب هم‌زمان بیش از ۲ روز یا امتناع از شیر خوردن",
        ),
        review = approvedReviewMeta,
        sources = listOf(srcAapMedication, srcNiceFever),
      ),
      SymptomFlow(
        id = "diarrhea",
        titleFa = "اسهال و استفراغ",
        subtitleFa = "غربالگری نشانه‌های کم‌آبی و راهنمای ایمن جبران مایعات",
        relatedArticleSlug = "hydration-ors-signs",
        asksTemperature = false,
        redFlags = listOf(
          RedFlagOption("gi_dehydration", "گریه بدون اشک، گودی چشم یا نداشتن ادرار ۶ تا ۸ ساعت", true),
          RedFlagOption("gi_blood", "وجود خون در مدفوع یا استفراغ مکرر سبز/زرد پررنگ", true),
          RedFlagOption("gi_lethargic", "ناتوانی در نگه‌داشتن مایعات یا خواب‌آلودگی شدید", true),
          RedFlagOption("gi_under_3m", "اسهال یا استفراغ مکرر در نوزاد زیر ۳ ماه", true),
        ),
        educationalStepsFa = listOf(
          "پس از هر بار استفراغ ۱۰ تا ۱۵ دقیقه معده را استراحت دهید و سپس با قاشق کوچک جرعه‌های ۵ میلی‌لیتری ORS یا شیر مادر بدهید.",
          "شیر مادر و تغذیه سبک مناسب سن را قطع نکنید.",
          "تعداد پوشک‌های خیس را به‌عنوان شاخص اصلی هیدراتاسیون پیگیری کنید.",
        ),
        escalationCriteriaFa = listOf(
          "تداوم استفراغ بیش از ۶ تا ۸ ساعت یا تداوم اسهال آبکی بیش از ۴۸ ساعت",
          "بروز تب بالا یا درد شدید شکم",
        ),
        review = approvedReviewMeta,
        sources = listOf(srcWhoOrs),
      ),
      SymptomFlow(
        id = "diaper_rash",
        titleFa = "التهاب و قرمزی ناحیه پوشک",
        subtitleFa = "جداسازی التهاب تماسی ساده از علائم عفونت نیازمند پزشک",
        relatedArticleSlug = "diaper-rash-care",
        asksTemperature = false,
        redFlags = listOf(
          RedFlagOption("diaper_pus", "تاول، چرک، زخم باز یا خونریزی در ناحیه پوشک", true),
          RedFlagOption("diaper_fever", "تب هم‌زمان، لرز یا بی‌حالی کودک", true),
          RedFlagOption("diaper_satellite", "نقاط قرمز پراکنده اطراف ضایعه اصلی (نیازمند بررسی عفونت قارچی)", false),
        ),
        educationalStepsFa = listOf(
          "شست‌وشو فقط با آب ولرم و خشک‌کردن با تماس آرام حوله نخی (بدون مالش).",
          "در هر بار تعویض، ۱۰ دقیقه هواخوردن پوست و زدن لایه محافظ زینک اکساید بدون عطر.",
          "از دستمال مرطوب الکلی یا پمادهای کورتون‌دار بدون تجویز پزشک استفاده نکنید.",
        ),
        escalationCriteriaFa = listOf(
          "عدم بهبود ظرف ۷۲ ساعت یا گسترش التهاب به خارج از محدوده پوشک",
        ),
        review = approvedReviewMeta,
        sources = listOf(srcAapMedication),
      ),
      SymptomFlow(
        id = "earache",
        titleFa = "گوش‌درد یا کشیدن گوش",
        subtitleFa = "ارزیابی علائم گوش، تب و تصمیم برای معاینه تخصصی",
        relatedArticleSlug = "when-to-see-doctor",
        asksTemperature = true,
        redFlags = listOf(
          RedFlagOption("ear_discharge", "خروج چرک یا خون از مجرای گوش یا تورم و قرمزی پشت لاله گوش", true),
          RedFlagOption("ear_high_fever", "تب بالا، سفتی گردن یا بی‌حالی شدید", true),
          RedFlagOption("ear_infant", "سن زیر ۶ ماه با گریه مداوم و گوش‌درد مشکوک", true),
        ),
        educationalStepsFa = listOf(
          "هرگز گوش‌پاک‌کن، روغن یا قطره خانگی بدون معاینه پرده گوش داخل مجرای گوش نریزید.",
          "در صورت تأیید پزشک یا داروساز برای سن و وزن کودک، تسکین درد با دوز ایمن مسکن مجاز انجام شود.",
        ),
        escalationCriteriaFa = listOf(
          "گوش‌دردی که طی ۲۴ تا ۴۸ ساعت بهتر نشود نیازمند معاینه اتوسکوپی پزشک است.",
        ),
        review = approvedReviewMeta,
        sources = listOf(srcAapMedication, srcNiceFever),
      ),
      SymptomFlow(
        id = "abdominal_pain",
        titleFa = "دل‌درد کودکان",
        subtitleFa = "غربالگری نشانه‌های جراحی و اورژانسی شکم پیش از هر مراقبت خانگی",
        relatedArticleSlug = "when-to-see-doctor",
        asksTemperature = true,
        redFlags = listOf(
          RedFlagOption("abd_rlq_severe", "درد شدید و مداوم به‌ویژه در سمت راست پایین شکم یا بدترشدن با حرکت و پریدن", true),
          RedFlagOption("abd_bilious_blood", "استفراغ سبز یا زرد پررنگ (صفراوی) یا وجود خون در مدفوع/استفراغ", true),
          RedFlagOption("abd_rigid_swollen", "شکم سفت و تخته‌ای، بسیار متورم یا لمس بسیار دردناک", true),
          RedFlagOption("abd_intussusception", "حملات ناگهانی گریه شدید همراه جمع‌کردن پاها به شکم و بی‌حالی بین حملات", true),
          RedFlagOption("abd_groin_scrotum", "تورم یا درد ناحیه کشاله ران یا کیسه بیضه", true),
          RedFlagOption("abd_urinary_or_24h", "سوزش ادرار، تب هم‌زمان یا تداوم دل‌درد بیش از ۲۴ ساعت", false),
        ),
        educationalStepsFa = listOf(
          "تا پیش از رد علائم هشدار توسط پزشک، هیچ مسکن قوی یا داروی ضداسپاسم خودسرانه ندهید تا علائم بالینی پنهان نشود.",
          "کودک را به استراحت آرام تشویق کنید و جرعه‌های کوچک آب ولرم یا ORS (در صورت تهوع) پیشنهاد دهید.",
          "از غذای چرب، ادویه‌دار و نوشیدنی گازدار پرهیز کرده و آخرین زمان اجابت مزاج و ادرار کودک را یادداشت کنید.",
        ),
        escalationCriteriaFa = listOf(
          "تداوم دل‌درد بیش از ۲۴ ساعت یا بیدار شدن کودک از خواب به علت درد شکم",
          "بروز تب، استفراغ مکرر، کاهش ادرار یا تغییر محل درد به سمت راست پایین شکم",
        ),
        review = approvedReviewMeta,
        sources = listOf(srcAapMedication, srcNiceFever),
        guideImageResId = R.drawable.img_guide_abdominal_pain,
        guideImageCaptionFa = "تصویر راهنمای نواحی شکم کودک: درد مداوم سمت راست پایین شکم، شکم سفت و متورم یا استفراغ سبز نیازمند ارزیابی فوری اورژانس است.",
      ),
      SymptomFlow(
        id = "skin_rash",
        titleFa = "مشکلات و بثورات پوستی رایج",
        subtitleFa = "آزمون لیوان شیشه‌ای، تفکیک کهیر و اگزما و شناسایی علائم فوری پوستی",
        relatedArticleSlug = "diaper-rash-care",
        asksTemperature = true,
        redFlags = listOf(
          RedFlagOption("rash_glass_nonblanch", "لکه‌های بنفش یا قرمز تیره که با فشار لیوان شیشه‌ای شفاف محو نمی‌شوند", true),
          RedFlagOption("rash_anaphylaxis", "کهیر همراه تورم لب، پلک یا زبان، خس‌خس سینه، تنگی نفس یا استفراغ", true),
          RedFlagOption("rash_toxic_fever", "بثورات همراه تب بالا، بی‌حالی شدید، سفتی گردن یا درد شدید پوست", true),
          RedFlagOption("rash_eye_mouth", "تاول‌های گسترده، درگیری داخل دهان یا اطراف چشم و پلک", false),
          RedFlagOption("rash_infected_cellulitis", "پوسته زرد عسلی، ترشح چرکی یا قرمزی گرم و پیشرونده پوست", false),
        ),
        educationalStepsFa = listOf(
          "در بثورات همراه تب، آزمون لیوان شیشه‌ای را انجام دهید: اگر لکه‌ها زیر فشار لیوان شفاف محو نشدند فوراً به اورژانس بروید.",
          "در خشکی یا اگزمای خفیف، حمام کوتاه ولرم (۵ تا ۱۰ دقیقه) و مرطوب‌سازی با کرم ساده بدون عطر ظرف ۳ دقیقه پس از حمام انجام شود.",
          "در عرق‌سوز، لباس نخی سبک بپوشانید و محیط را خنک نگه دارید؛ از پماد کورتونی خودسرانه روی صورت یا زیر پوشک پرهیز کنید.",
        ),
        escalationCriteriaFa = listOf(
          "پوسته زرد عسلی، تاول، ترشح چرکی یا گسترش سریع قرمزی در ۲۴ ساعت",
          "بثورات در نوزاد زیر ۳ ماه یا عدم بهبود پس از ۳ روز مراقبت ملایم",
        ),
        review = approvedReviewMeta,
        sources = listOf(srcAapMedication, srcNiceFever),
        guideImageResId = R.drawable.img_guide_skin_glass_test,
        guideImageCaptionFa = "راهنمای آزمون لیوان شیشه‌ای: لیوان شفاف را به آرامی روی لکه فشار دهید؛ لکه‌ای که کم‌رنگ نشود نشانه خطر فوری است.",
      ),
    )

  val faqs: List<FaqItem> =
    listOf(
      FaqItem(
        id = "faq_acetaminophen_diff",
        questionFa = "تفاوت قطره و شربت استامینوفن چیست؟",
        category = TopicCategory.MEDICINES,
        ageBands = listOf(AgeBand.NEWBORN, AgeBand.INFANT_3_12M, AgeBand.TODDLER_1_3Y),
        tags = listOf("استامینوفن", "قطره", "شربت", "غلظت", "تب"),
        summaryFa =
          "قطره استامینوفن غلظت بالاتری دارد (۱۰۰mg/1mL)، در حالی که شربت معمولاً ۱۲۰ یا ۱۶۰mg در ۵mL است. جایگزینی حجم قطره و شربت بدون محاسبه غلظت خطر مسمومیت کبدی یا کم‌اثری دارد.",
        whatToDoFa = listOf(
          "همیشه روی جعبه عبارت mg در mL را بخوانید و دقیقاً با سرنگ خوراکی مدرج اندازه‌گیری کنید.",
          "هرگز از قاشق چای‌خوری یا غذاخوری خانگی برای داروی مایع کودک استفاده نکنید.",
        ),
        whenToSeeDoctorFa = listOf(
          "اگر تصادفاً غلظت یا مقدار اشتباه به کودک داده شد بلافاصله با اورژانس یا داروساز تماس بگیرید.",
        ),
        source = srcAapMedication,
        review = approvedReviewMeta,
        isHighRisk = true,
      ),
      FaqItem(
        id = "faq_high_fever_urgent",
        questionFa = "چه زمانی تب کودک نیاز به مراجعه فوری دارد؟",
        category = TopicCategory.SYMPTOMS,
        ageBands = AgeBand.entries.toList(),
        tags = listOf("تب", "اورژانس", "نوزاد", "تشنج"),
        summaryFa =
          "در نوزاد زیر ۳ ماه هر تب ۳۸ درجه به بالا فوری است. در سنین بالاتر وجود تنگی نفس، خواب‌آلودگی شدید، تشنج، جوش‌های زیرپوستی یا کم‌آبی نشانه مراجعه فوری به اورژانس است.",
        whatToDoFa = listOf(
          "در صورت وجود هر نشانه هشدار، فوراً با ۱۱۵ تماس بگیرید یا به نزدیک‌ترین اورژانس بروید.",
          "عدد دما، ساعت اندازه‌گیری و داروی مصرفی را همراه داشته باشید.",
        ),
        whenToSeeDoctorFa = listOf(
          "تب نوزاد زیر ۳ ماه، تب بالای ۴۰ درجه یا تداوم تب بیش از ۴۸ ساعت.",
        ),
        source = srcNiceFever,
        review = approvedReviewMeta,
        isHighRisk = true,
      ),
      FaqItem(
        id = "faq_syringe_measure",
        questionFa = "چگونه با سرنگ خوراکی mL به کودک دارو بدهیم؟",
        category = TopicCategory.SKILLS_DEVICES,
        ageBands = listOf(AgeBand.INFANT_3_12M, AgeBand.TODDLER_1_3Y, AgeBand.PRESCHOOL_3_6Y),
        tags = listOf("سرنگ", "اندازه‌گیری", "دارو", "mL"),
        summaryFa =
          "سرنگ خوراکی دقیق‌ترین ابزار است. لبه بالایی پیستون را روی خط دقیق میلی‌لیتر تنظیم کنید و دارو را آهسته به سمت دیواره داخلی گونه بریزید نه مستقیم به ته حلق.",
        whatToDoFa = listOf(
          "از سرنگ بدون سوزن مخصوص داروی خوراکی استفاده کنید.",
          "کودک را در حالت نیمه‌نشسته یا ایستاده نگه دارید تا احتمال پریدن دارو به گلو کم شود.",
        ),
        whenToSeeDoctorFa = listOf(
          "در صورت سرفه شدید یا تغییر رنگ لب‌ها هنگام خوردن دارو.",
        ),
        source = srcAapMedication,
        review = approvedReviewMeta,
      ),
      FaqItem(
        id = "faq_dehydration_ors",
        questionFa = "علائم کم‌آبی در اسهال کودک چیست و چه کار کنیم؟",
        category = TopicCategory.SYMPTOMS,
        ageBands = AgeBand.entries.toList(),
        tags = listOf("اسهال", "کم‌آبی", "ORS", "استفراغ"),
        summaryFa =
          "کاهش تعداد پوشک خیس (کمتر از ۱ بار در ۶-۸ ساعت)، خشکی دهان، گریه بدون اشک و بی‌حالی علائم کم‌آبی هستند. بهترین اقدام جبران تدریجی با محلول ORS استاندارد است.",
        whatToDoFa = listOf(
          "هر ۵ دقیقه یک قاشق یا چند میلی‌لیتر محلول ORS بدهید.",
          "شیر مادر و غذای سبک کودک را ادامه دهید.",
        ),
        whenToSeeDoctorFa = listOf(
          "ادرارنکردن طولانی، خون در مدفوع، خواب‌آلودگی یا تداوم استفراغ صفراوی.",
        ),
        source = srcWhoOrs,
        review = approvedReviewMeta,
        isHighRisk = true,
      ),
      FaqItem(
        id = "faq_antibiotic_storage",
        questionFa = "شربت آنتی‌بیوتیک پس از رقیق‌شدن چطور و تا کی نگهداری می‌شود؟",
        category = TopicCategory.MEDICINES,
        ageBands = AgeBand.entries.toList(),
        tags = listOf("آنتی‌بیوتیک", "یخچال", "نگهداری", "آموکسی‌سیلین"),
        summaryFa =
          "بیشتر سوسپانسیون‌های آماده آنتی‌بیوتیک پس از افزودن آب فقط ۷ تا ۱۴ روز در یخچال (۲ تا ۸ درجه، دور از یخ‌زدگی) یا مطابق برچسب همان برند پایدار هستند.",
        whatToDoFa = listOf(
          "تاریخ دقیق افزودن آب را روی برچسب بطری بنویسید و پیش از هر نوبت شیشه را تکان دهید.",
          "باقی‌مانده دارو پس از پایان دوره درمان را دور بریزید و هرگز دوباره مصرف نکنید.",
        ),
        whenToSeeDoctorFa = listOf(
          "اگر دوره کامل شد ولی علائم باقی ماند یا کودک به دارو حساسیت نشان داد.",
        ),
        source = srcAapMedication,
        review = approvedReviewMeta,
      ),
    )

  val milestones: List<MilestoneItem> =
    listOf(
      MilestoneItem(
        id = "ms_newborn_social_smile",
        ageBand = AgeBand.NEWBORN,
        domainFa = "اجتماعی",
        descriptionFa = "نگاه کردن به چهره والدین و شروع لبخند اجتماعی تا پایان ۲ تا ۳ ماهگی",
        watchOutFa = "اگر نوزاد تا ۳ ماهگی به صداهای بلند یا صورت نزدیک واکنش نشان نمی‌دهد با پزشک مشورت کنید.",
        source = srcCdcMilestones,
      ),
      MilestoneItem(
        id = "ms_newborn_head_lift",
        ageBand = AgeBand.NEWBORN,
        domainFa = "حرکتی",
        descriptionFa = "بالا آوردن کوتاه سر هنگام قرار گرفتن روی شکم (Tummy Time با نظارت)",
        watchOutFa = "ضعف یا سفتی بیش‌ازحد عضلات بدن نیازمند ارزیابی است.",
        source = srcCdcMilestones,
      ),
      MilestoneItem(
        id = "ms_infant_sit_roll",
        ageBand = AgeBand.INFANT_3_12M,
        domainFa = "حرکتی",
        descriptionFa = "غلت‌زدن تا ۶ ماهگی و نشستن مستقل حدود ۷ تا ۹ ماهگی",
        watchOutFa = "عدم کنترل سر پس از ۴ ماهگی یا ناتوانی در نشستن با کمک تا ۹ ماهگی.",
        source = srcCdcMilestones,
      ),
      MilestoneItem(
        id = "ms_infant_babble",
        ageBand = AgeBand.INFANT_3_12M,
        domainFa = "گفتاری",
        descriptionFa = "آواسازی و غان و غون (بابا، ماما نامشخص) و برگشتن به سمت صدا",
        watchOutFa = "واکنش‌ندادن به نام یا صداهای محیطی تا ۹ ماهگی.",
        source = srcCdcMilestones,
      ),
      MilestoneItem(
        id = "ms_toddler_walk_words",
        ageBand = AgeBand.TODDLER_1_3Y,
        domainFa = "حرکتی و گفتاری",
        descriptionFa = "راه‌رفتن مستقل تا ۱۵-۱۸ ماهگی و گفتن جملات ۲ کلمه‌ای تا ۲ سالگی",
        watchOutFa = "نداشتن کلمه معنادار تا ۱۸ ماهگی یا از دست دادن مهارت‌های قبلی.",
        source = srcCdcMilestones,
      ),
      MilestoneItem(
        id = "ms_preschool_play_speech",
        ageBand = AgeBand.PRESCHOOL_3_6Y,
        domainFa = "شناختی و گفتاری",
        descriptionFa = "پاسخ به پرسش‌های ساده، بازی گروهی و صحبت واضح قابل‌فهم برای دیگران",
        watchOutFa = "تکلم نامفهوم شدید در ۴ سالگی یا مشکل ارتباط چشمی مداوم.",
        source = srcCdcMilestones,
      ),
      MilestoneItem(
        id = "ms_school_focus_selfcare",
        ageBand = AgeBand.SCHOOL_6_PLUS,
        domainFa = "اجتماعی و شناختی",
        descriptionFa = "همکاری در مراقبت بهداشتی، بیان دقیق محل درد و پیروی از دستور چندمرحله‌ای",
        watchOutFa = "اختلال مداوم در خواب، تمرکز یا دید و شنوایی هنگام آموزش.",
        source = srcCdcMilestones,
      ),
    )

  val deviceGuides: List<DeviceGuide> =
    listOf(
      DeviceGuide(
        id = "device_thermometer",
        titleFa = "دماسنج دیجیتال کودک",
        subtitleFa = "روش صحیح اندازه‌گیری دما در زیربغل و پیشانی بدون خطا",
        distinctionNoteFa = "دماسنج جیوه‌ای به دلیل خطر شکستگی و سمیت توصیه نمی‌شود؛ مدل دیجیتال استاندارد امن‌تر است.",
        stepsFa = listOf(
          "پوست زیربغل را خشک کنید و نوک فلزی دماسنج را دقیقاً در گودی زیربغل قرار دهید.",
          "بازوی کودک را به بدن بچسبانید و تا شنیدن بوق پایان صبر کنید.",
          "عدد، محل اندازه‌گیری و ساعت را در خط زمانی تب مانو ثبت کنید.",
        ),
        cautionNotesFa = listOf(
          "اندازه‌گیری بلافاصله پس از حمام گرم یا زیر پتو ممکن است عدد کاذب بالاتر نشان دهد.",
          "در نوزاد زیر ۳ ماه عدد ۳۸ درجه یا بالاتر نیازمند مراجعه فوری است.",
        ),
        review = approvedReviewMeta,
        sources = listOf(srcNiceFever),
      ),
      DeviceGuide(
        id = "device_oral_syringe",
        titleFa = "سرنگ خوراکی مدرج و قطره‌چکان",
        subtitleFa = "پیشگیری از خطای ۲ تا ۳ برابری دوز ناشی از قاشق خانگی",
        distinctionNoteFa = "قاشق چای‌خوری خانگی حجم استاندارد ندارد و می‌تواند از ۲.۵ تا ۷ میلی‌لیتر متغیر باشد.",
        stepsFa = listOf(
          "بطری را پیش از کشیدن شربت به خوبی تکان دهید تا غلظت یکنواخت شود.",
          "حباب هوای داخل سرنگ را خارج کرده و لبه پیستون را روی خط میلی‌لیتر دقیق تنظیم کنید.",
          "بعد از مصرف، سرنگ را با آب ولرم بشویید و خشک نگه دارید.",
        ),
        cautionNotesFa = listOf(
          "هرگز خط‌کش میلی‌لیتر را با قاشق یا میلی‌گرم اشتباه نگیرید.",
        ),
        review = approvedReviewMeta,
        sources = listOf(srcAapMedication),
      ),
      DeviceGuide(
        id = "device_nebulizer_humidifier",
        titleFa = "نبولایزر و بخور سرد",
        subtitleFa = "نگهداری بهداشتی محفظه دارو و تفاوت کاربرد بخور سرد با نبولایزر",
        distinctionNoteFa = "دستگاه بخور سرد فقط هوای اتاق را مرطوب می‌کند؛ داروهای استنشاقی تجویزی صرفاً با نبولایزر و طبق نسخه پزشک مصرف می‌شوند.",
        stepsFa = listOf(
          "در نبولایزر فقط داروی تجویزشده یا سرم نرمال سالین استریل بریزید.",
          "ماسک و کاپ دارو را پس از هر بار استفاده شسته و در هوای تمیز خشک کنید تا قارچ رشد نکند.",
          "آب مخزن بخور سرد را هر روز تعویض و مخزن را خشک کنید.",
        ),
        cautionNotesFa = listOf(
          "بخور گرم به دلیل خطر سوختگی در اتاق کودک توصیه نمی‌شود و به مخزن بخور سرد اسانس گیاهی اضافه نکنید.",
        ),
        review = approvedReviewMeta,
        sources = listOf(srcAapMedication),
      ),
      DeviceGuide(
        id = "device_nasal_oral_inhaler_spacer",
        titleFa = "اسپری بینی و اسپری دهانی با آسم‌یار (Spacer)",
        subtitleFa = "زاویه علمی اسپری بینی و تکنیک ۱ پاف در آسم‌یار همراه ماسک",
        distinctionNoteFa = "اسپری دهانی کودک بدون آسم‌یار به حلق می‌چسبد و به ریه نمی‌رسد؛ در اسپری بینی نیز سر نباید زیاد به عقب خم شود.",
        stepsFa = listOf(
          "اسپری بینی: سر کودک کمی رو به جلو باشد و نوک افشانه را به سمت گوشه خارجی چشم همان طرف (دور از تیغه وسط بینی) بگیرید.",
          "اسپری دهانی + آسم‌یار: کپسول را تکان دهید، فقط ۱ پاف داخل آسم‌یار بزنید، ماسک را کیپ روی بینی و دهان بگذارید و اجازه دهید ۵ تا ۶ نفس آرام بکشد.",
          "بین دو پاف تجویزی ۳۰ تا ۶۰ ثانیه فاصله بگذارید؛ پس از اسپری کورتونی دهان و پوست زیر ماسک را بشویید.",
        ),
        cautionNotesFa = listOf(
          "آسم‌یار را با اسکاج نسایید؛ پس از شست‌وشو با مایع رقیق در هوای اتاق خشک کنید. هرگز اسپری بازکننده بینی بزرگسالان برای خردسال استفاده نکنید.",
        ),
        review = approvedReviewMeta,
        sources = listOf(srcAapMedication, srcNiceFever),
      ),
      DeviceGuide(
        id = "device_dropper_iron_dental_care",
        titleFa = "تکنیک قطره‌چکان و پیشگیری از تیرگی دندان با قطره آهن",
        subtitleFa = "چکاندن ایمن در شیرخوار و مراقبت از مینای دندان شیری",
        distinctionNoteFa = "قطره‌چکان هر بطری مخصوص همان برند است؛ جابه‌جایی قطره‌چکان بین شیشه‌ها به دلیل تفاوت غلظت باعث خطای دوز می‌شود.",
        stepsFa = listOf(
          "کودک را نیمه‌نشسته نگه دارید و قطره را آرام به سمت داخل گونه یا بخش عقب زبان بچکانید.",
          "برای کاهش سیاه‌شدن سطحی دندان با قطره آهن معمولی، بلافاصله کمی آب بدهید و دندان/لثه را با گاز یا مسواک نرم مرطوب تمیز کنید.",
          "در صورت تمایل به استفاده از انواع لیپوزومال کم‌لکه، دوز آهن المنتال (mg/mL) را پیش از تغییر با داروساز تطبیق دهید.",
        ),
        cautionNotesFa = listOf(
          "قطره‌چکان شیشه‌ای را داخل دهان نوزاد نگذارید و به خاطر تغییر رنگ سطحی دندان یا مدفوع تیره، قطره آهن تجویزی را خودسرانه قطع نکنید.",
        ),
        review = approvedReviewMeta,
        sources = listOf(srcAapMedication),
      ),
    )
}
