package com.example.ui.components

import androidx.annotation.DrawableRes
import com.example.R

/**
 * Scientific education banner specification for every pediatric supplement, complementary food
 * (Cerelac / Gain Up / PediaSure), and infant formula category.
 *
 * Strictly deterministic and educational — never prescribes doses or overrides clinician judgement.
 */
data class CategoryScienceBannerSpec(
  val categoryId: String,
  val titleFa: String,
  val characterNameFa: String,
  val characterTaglineFa: String,
  @DrawableRes val characterResId: Int,
  val whatIsItGoodForTitleFa: String,
  val whatIsItGoodForFa: String,
  val mechanismFa: String,
  val ageAndDailyNeedFa: String,
  val safetyCeilingFa: String,
  val keyInteractionsFa: String,
  val evidenceSourceFa: String,
  val compareCategoryId: String,
  val accentRole: TopicAccentRole,
)

object PediatricCategoryScienceAndFoodCatalog {

  @DrawableRes
  fun characterResForCategory(categoryId: String): Int? =
    when (categoryId) {
      "supp_vit_ad_d3", "rec_vit_d3", "cmp_vit_ad" -> R.drawable.img_supp_3d_vit_d3
      "supp_iron", "rec_iron_drops", "cmp_iron" -> R.drawable.img_supp_3d_iron
      "supp_zinc_multi", "rec_zinc_multi", "cmp_multi" -> R.drawable.img_supp_3d_zinc_multi
      "supp_probiotic", "rec_probiotic", "cmp_probiotic" -> R.drawable.img_supp_3d_probiotic
      "supp_omega3", "rec_omega3", "cmp_omega3" -> R.drawable.img_supp_3d_omega3
      "supp_food_cereal", "rec_food_cereal", "cmp_food_cereal" -> R.drawable.img_supp_3d_food_cereal
      "supp_formula", "rec_formula", "cmp_formula" -> R.drawable.img_supp_3d_formula
      else -> null
    }

  val SCIENCE_BANNERS: List<CategoryScienceBannerSpec> =
    listOf(
      CategoryScienceBannerSpec(
        categoryId = "supp_vit_ad_d3",
        titleFa = "ویتامین A+D و ویتامین D3 کودک",
        characterNameFa = "آفتابک",
        characterTaglineFa = "نگهبان استخوان، دندان و ایمنی نوزاد",
        characterResId = R.drawable.img_supp_3d_vit_d3,
        whatIsItGoodForTitleFa = "این مکمل برای چه خوب است؟",
        whatIsItGoodForFa =
          "ویتامین D3 جذب کلسیم و فسفر را در روده ممکن می‌کند تا استخوان‌ها و دندان‌های کودک محکم رشد کنند و از نرمی استخوان (راشیتیسم) پیشگیری شود. ویتامین A نیز به سلامت شبکیه چشم و سد دفاعی مخاط کمک می‌کند.",
        mechanismFa =
          "فعال‌شدن گیرنده‌های ویتامین D در استخوان، روده و سلول‌های ایمنی؛ در صورت کمبود نور مستقیم خورشید یا تغذیه انحصاری با شیر مادر، دریافت روزانه از طریق قطره ضروری است.",
        ageAndDailyNeedFa =
          "از روزهای نخست (معمولاً ۱۵ روزگی طبق برنامه کشوری): نیاز پایه شیرخوار ۴۰۰ واحد بین‌المللی (IU) ویتامین D در روز؛ مقدار قطره صرفاً مطابق غلظت بطری تعیین می‌شود.",
        safetyCeilingFa =
          "سقف ایمنی روزانه ویتامین D: زیر ۶ ماه ۱۰۰۰ IU، ۶ تا ۱۲ ماه ۱۵۰۰ IU و ۱ تا ۳ سال ۲۵۰۰ IU. از هم‌پوشانی هم‌زمان با شیرخشک غنی‌شده و مولتی‌ویتامین پیشگیری کنید.",
        keyInteractionsFa =
          "همراه وعده شیر یا غذا بهتر جذب می‌شود؛ داروهای ضدتشنج و کورتون‌های طولانی‌مدت نیاز به ارزیابی پزشک دارند.",
        evidenceSourceFa = "AAP • CDC • دستورالعمل کشوری سلامت کودک",
        compareCategoryId = "cmp_vit_ad",
        accentRole = TopicAccentRole.GOLD,
      ),
      CategoryScienceBannerSpec(
        categoryId = "supp_iron",
        titleFa = "قطره و شربت آهن کودک",
        characterNameFa = "قهرمان آهن",
        characterTaglineFa = "حامی خون‌سازی، انرژی و تکامل مغز",
        characterResId = R.drawable.img_supp_3d_iron,
        whatIsItGoodForTitleFa = "این مکمل برای چه خوب است؟",
        whatIsItGoodForFa =
          "آهن هسته اصلی هموگلوبین برای اکسیژن‌رسانی به مغز و عضلات است و در ۶ تا ۲۴ ماهگی که ذخایر جنینی کاهش می‌یابد، از کم‌خونی فقر آهن، خستگی و افت تمرکز پیشگیری می‌کند.",
        mechanismFa =
          "فرم‌های سوکروزومیال/لیپوزومال و بیس‌گلیسینات معمولاً تحریک گوارشی و لک دندانی کمتری نسبت به سولفات فروس کلاسیک ایجاد می‌کنند، اما معیار مقایسه همیشه میلی‌گرم «آهن المنتال خالص» است.",
        ageAndDailyNeedFa =
          "معمولاً از پایان ۶ ماهگی تا ۲۴ ماهگی (در نوزاد نارس زودتر با نظر پزشک)؛ دوز پیشگیری یا درمان صرفاً با وزن، سن و نظر پزشک یا داروساز تعیین می‌شود.",
        safetyCeilingFa =
          "سقف ایمنی قابل تحمل: حداکثر ۴۰ mg آهن المنتال در روز از همه منابع؛ بطری آهن باید کاملاً دور از دسترس کودک نگهداری شود (خطر مسمومیت حاد در مصرف تصادفی).",
        keyInteractionsFa =
          "شیر، ماست، کلسیم، چای و مکمل زینک جذب آهن را کم می‌کنند (۱ تا ۲ ساعت فاصله بگذارید). ویتامین C جذب آهن را تقویت می‌کند.",
        evidenceSourceFa = "WHO • AAP Pediatric Nutrition",
        compareCategoryId = "cmp_iron",
        accentRole = TopicAccentRole.CORAL,
      ),
      CategoryScienceBannerSpec(
        categoryId = "supp_zinc_multi",
        titleFa = "مولتی‌ویتامین و زینک (روی) کودک",
        characterNameFa = "سپر ستاره‌ای",
        characterTaglineFa = "پشتیبان ایمنی، ترمیم مخاط و رشد",
        characterResId = R.drawable.img_supp_3d_zinc_multi,
        whatIsItGoodForTitleFa = "این مکمل برای چه خوب است؟",
        whatIsItGoodForFa =
          "زینک در بیش از ۳۰۰ آنزیم رشد، ترمیم بافت، سلامت پوست و پاسخ ایمنی نقش دارد و طبق WHO طول و شدت اسهال حاد کودک را کم می‌کند. مولتی‌ویتامین‌ها کمبودهای تغذیه‌ای تأییدشده را پوشش می‌دهند.",
        mechanismFa =
          "حمایت از تکثیر سلول‌های ایمنی، بازسازی پرزهای روده پس از اسهال و جبران ریزمغذی‌های گروه B و ویتامین‌های A، C و D در دوره‌های رشد سریع یا بدغذایی بررسی‌شده.",
        ageAndDailyNeedFa =
          "مصرف خودسرانه در کودک با تغذیه کامل ضروری نیست؛ در دوره اسهال حاد زیر نظر پزشک (۱۰ تا ۲۰ mg زینک المنتال به مدت ۱۰–۱۴ روز) و در کمبود تغذیه‌ای طبق برچسب سنی.",
        safetyCeilingFa =
          "سقف مصرف مزمن زینک: ۰–۶ ماه ۴ mg، ۷–۱۲ ماه ۵ mg، ۱–۳ سال ۷ mg و ۴–۸ سال ۱۲ mg در روز. هم‌زمانی دو شربت ویتامینی باعث تجمع ویتامین A و D می‌شود.",
        keyInteractionsFa =
          "زینک با قطره آهن و کلسیم بر سر جذب رقابت دارد (۱ تا ۲ ساعت فاصله)؛ همچنین ۲ تا ۴ ساعت از برخی آنتی‌بیوتیک‌ها فاصله بگذارید.",
        evidenceSourceFa = "WHO Diarrhoea Guideline • IOM DRI",
        compareCategoryId = "cmp_multi",
        accentRole = TopicAccentRole.TEAL,
      ),
      CategoryScienceBannerSpec(
        categoryId = "supp_probiotic",
        titleFa = "پروبیوتیک و سین‌بیوتیک کودک",
        characterNameFa = "دوست شکم",
        characterTaglineFa = "تعادل فلور روده، آرامش کولیک و گوارش",
        characterResId = R.drawable.img_supp_3d_probiotic,
        whatIsItGoodForTitleFa = "این مکمل برای چه خوب است؟",
        whatIsItGoodForFa =
          "پروبیوتیک‌ها میکروارگانیسم‌های مفید زنده هستند که تعادل میکروبیوم روده کودک را در اسهال حاد، اسهال ناشی از آنتی‌بیوتیک و برخی موارد کولیک نوزادی حمایت می‌کنند.",
        mechanismFa =
          "اثربخشی کاملاً وابسته به سویه (Strain-specific) است؛ برای مثال لاکتوباسیلوس روتری در کولیک نوزادی و بیفیدوباکتریوم/لاکتوباسیلوس رامنوسوس در بازسازی فلور روده پس از آنتی‌بیوتیک کاربرد علمی دارند.",
        ageAndDailyNeedFa =
          "قطره‌های پایه روغنی از هفته‌های اول (با تأیید پزشک) و ساشه‌های سین‌بیوتیک معمولاً از ۲ سال به بالا؛ همیشه سویه و تعداد باکتری زنده (CFU) روی جعبه بررسی شود.",
        safetyCeilingFa =
          "در نوزادان بسیار نارس، نقص ایمنی شدید یا کاتتر وریدی مرکزی بدون تأیید مستقیم فوق‌تخصص مصرف نشود. هرگز در شیر یا غذای داغ (>۳۷°C) مخلوط نکنید.",
        keyInteractionsFa =
          "حداقل ۲ تا ۳ ساعت با نوبت مصرف آنتی‌بیوتیک فاصله بگذارید تا باکتری‌های مفید غیرفعال نشوند.",
        evidenceSourceFa = "ESPGHAN • WGO Probiotics Guideline",
        compareCategoryId = "cmp_probiotic",
        accentRole = TopicAccentRole.SKY,
      ),
      CategoryScienceBannerSpec(
        categoryId = "supp_omega3",
        titleFa = "امگا-۳ و DHA کودک",
        characterNameFa = "ماهی باهوش",
        characterTaglineFa = "سوخت علمی مغز، تمرکز و شبکیه چشم",
        characterResId = R.drawable.img_supp_3d_omega3,
        whatIsItGoodForTitleFa = "این مکمل برای چه خوب است؟",
        whatIsItGoodForFa =
          "اسید چرب DHA بخش ساختاری کلیدی غشای نورون‌های مغز و شبکیه چشم است و در کنار EPA از رشد شناختی، یادگیری و تعدیل التهاب در کودکانی که ماهی کم مصرف می‌کنند حمایت می‌کند.",
        mechanismFa =
          "تأمین مستقیم DHA و EPA تصفیه‌شده (عاری از جیوه و فلزات سنگین)؛ معیار کیفیت شربت امگا-۳ مقدار خالص DHA+EPA در هر ۵ میلی‌لیتر است نه حجم کل روغن ماهی.",
        ageAndDailyNeedFa =
          "بیشتر شربت‌های امگا-۳ کودک برای ۲ سال به بالا طراحی شده‌اند (در زیر ۲ سال صرفاً با نظر پزشک)؛ نیاز پایه ۱ تا ۳ سال حدود ۷۰–۱۰۰ mg و ۴ تا ۸ سال حدود ۹۰–۱۲۰ mg DHA+EPA در روز.",
        safetyCeilingFa =
          "در حساسیت به ماهی یا غذاهای دریایی منع مصرف دارد؛ برخی برندها حاوی ویتامین A و D افزوده هستند که باید با قطره A+D یا مولتی‌ویتامین چک شود.",
        keyInteractionsFa =
          "همراه یا بلافاصله پس از وعده اصلی غذا (ناهار یا شام) مصرف شود؛ بطری پس از باز شدن حتماً در یخچال نگهداری شود تا اکسید نشود.",
        evidenceSourceFa = "EFSA • AAP Pediatric Nutrition",
        compareCategoryId = "cmp_omega3",
        accentRole = TopicAccentRole.PLUM,
      ),
      CategoryScienceBannerSpec(
        categoryId = "supp_food_cereal",
        titleFa = "مکمل غذایی کودک (سرلاک، گین‌آپ و پدیاشور)",
        characterNameFa = "کاسه قهرمان رشد",
        characterTaglineFa = "غلات کمکی غنی‌شده و پودرهای حمایت وزن‌گیری",
        characterResId = R.drawable.img_supp_3d_food_cereal,
        whatIsItGoodForTitleFa = "این دسته برای چه خوب است؟",
        whatIsItGoodForFa =
          "شامل دو گروه مجزا است: (۱) غلات کمکی غنی‌شده مانند سرلاک برنج و تروویتال که از پایان ۶ ماهگی بافت نرم و آهن جذب‌پذیر برای شروع غذای کمکی می‌دهند؛ (۲) پودرهای مکمل غذایی مانند گین‌آپ کودک و پدیاشور که در کودکان بالای ۱ تا ۲ سال با کم‌وزنی یا بدغذایی، انرژی و پروتئین متعادل اضافه می‌کنند.",
        mechanismFa =
          "غلات کمکی با هیدرولیز آنزیمی نشاسته، هضم آسان‌تر و انرژی متراکم‌تر همراه با آهن، روی و ویتامین‌ها ایجاد می‌کنند؛ پودرهای مکمل رشد (گین‌آپ/پدیاشور) ترکیب کنترل‌شده کربوهیدرات، پروتئین و ریزمغذی برای جبران شکاف کالری ارائه می‌دهند.",
        ageAndDailyNeedFa =
          "غلات ساده (برنج/حریره بادام): فقط از پایان ۶ ماهگی؛ گندم از ۷–۸ ماهگی؛ انواع حاوی عسل ممنوع زیر ۱۲ ماه. پودرهای گین‌آپ کودک و پدیاشور: فقط از ۱ تا ۲ سال به بالا (مطابق برچسب و ارزیابی رشد).",
        safetyCeilingFa =
          "قفل ایمنی زیر ۶ ماه: هیچ غله یا پودر مکملی زیر ۶ ماهگی مجاز نیست. هرگز به کودک زیر ۱۲ ماه سرلاک حاوی عسل ندهید. پودرهای وزن‌گیری جایگزین بررسی علت کم‌وزنی توسط پزشک نیستند.",
        keyInteractionsFa =
          "حساسیت به گلوتن (گندم)، پروتئین شیر گاو و مغزها (بادام) را قبل از انتخاب بررسی کنید؛ مصرف هم‌زمان با شیرخشک غنی‌شده یا مولتی‌ویتامین از نظر مجموع آهن و ویتامین A/D با داروساز چک شود.",
        evidenceSourceFa = "WHO Complementary Feeding • ESPGHAN • وزارت بهداشت",
        compareCategoryId = "cmp_food_cereal",
        accentRole = TopicAccentRole.GOLD,
      ),
      CategoryScienceBannerSpec(
        categoryId = "supp_formula",
        titleFa = "راهنمای علمی و مقایسه شیرخشک کودک",
        characterNameFa = "ابر شیری",
        characterTaglineFa = "تفکیک پایه‌های ۱ تا ۳ و شیرخشک‌های تخصصی پزشکی",
        characterResId = R.drawable.img_supp_3d_formula,
        whatIsItGoodForTitleFa = "این راهنما برای چه خوب است؟",
        whatIsItGoodForFa =
          "کمک به والدین برای درک تفاوت علمی بین شیرخشک‌های پایه (مرحله ۱، ۲ و ۳) و شیرخشک‌های تخصصی پزشکی (ضدرفلاکس AR، هیدرولیز جزئی HA، بدون لاکتوز LF و آلرژی) و مقایسه شفاف ترکیبات برندهای داروخانه‌ای.",
        mechanismFa =
          "شیرخشک‌های پایه نسبت پروتئین وی به کازئین، چربی‌های DHA/ARA، پری‌بیوتیک (GOS/FOS) و آهن را بر اساس سن تکامل کلیه و روده شیرخوار تنظیم می‌کنند؛ فرمول‌های تخصصی با تغییر ساختار پروتئین، حذف لاکتوز یا افزودن غلظت‌دهنده برای شرایط پزشکی مشخص طراحی می‌شوند.",
        ageAndDailyNeedFa =
          "پایه ۱: بدو تولد تا ۶ ماهگی • پایه ۲: ۶ تا ۱۲ ماهگی (همراه غذای کمکی) • پایه ۳: بالای ۱۲ ماه (در صورت نیاز تغذیه‌ای). حجم و تعداد وعده بر اساس وزن و الگوی رشد تنظیم می‌شود.",
        safetyCeilingFa =
          "شیرخشک‌های تخصصی (AR، HA، پپتی، LF، آمینواسیدی) هرگز معادل هم نیستند و فقط با تشخیص پزشک انتخاب می‌شوند. پیمانه هر قوطی اختصاصی همان برند است و نباید جایگزین شود.",
        keyInteractionsFa =
          "در صورت مصرف شیرخشک غنی‌شده، مقدار قطره ویتامین A+D و آهن را با پزشک یا داروساز جمع‌بندی کنید تا دریافت مضاعف ایجاد نشود.",
        evidenceSourceFa = "WHO • CDC Infant Formula Safety • AAP",
        compareCategoryId = "cmp_formula",
        accentRole = TopicAccentRole.SKY,
      ),
    )

  fun scienceBannerFor(categoryId: String): CategoryScienceBannerSpec? =
    SCIENCE_BANNERS.firstOrNull {
      it.categoryId == categoryId ||
        it.compareCategoryId == categoryId ||
        (categoryId == "rec_vit_d3" && it.categoryId == "supp_vit_ad_d3") ||
        (categoryId == "rec_iron_drops" && it.categoryId == "supp_iron") ||
        (categoryId == "rec_zinc_multi" && it.categoryId == "supp_zinc_multi") ||
        (categoryId == "rec_probiotic" && it.categoryId == "supp_probiotic") ||
        (categoryId == "rec_omega3" && it.categoryId == "supp_omega3") ||
        (categoryId == "rec_food_cereal" && it.categoryId == "supp_food_cereal") ||
        (categoryId == "rec_formula" && it.categoryId == "supp_formula")
    }

  val EXTRA_OMEGA3_VARIANTS: List<PediatricPharmacyProductVariant> =
    listOf(
      PediatricPharmacyProductVariant(
        id = "var_omega3_eurovital",
        nameFa = "شربت امگا-۳ کیدز یوروویتال (Eurho Vital Omega-3 Kids)",
        brandMakerFa = "یوروویتال • تحت لیسانس آلمان در ایران",
        dosageFormFa = "شربت خوراکی با طعم پرتقال",
        ageRangeFa = "۲ تا ۱۲ سال (طبق جدول سنی روی جعبه)",
        photoResId = 0,
        servingUnitFa = "در هر ۵ میلی‌لیتر (۱ پیمانه مرجع)",
        elementalPerMlFa = "۵۰ mg DHA + ۷۵ mg EPA در ۵ mL",
        openedShelfLifeFa = "پس از باز شدن: در یخچال حداکثر ۶۰ روز",
        ingredients =
          listOf(
            PediatricIngredientRow("DHA (دوکوزاهگزانوئیک اسید)", "حدود ۵۰ تا ۷۰ میلی‌گرم", "حمایت از تکامل مغز، حافظه و بینایی کودک"),
            PediatricIngredientRow("EPA (ایکوزاپنتانوئیک اسید)", "حدود ۷۵ تا ۱۰۰ میلی‌گرم", "تعدیل التهاب و حمایت عمومی رشد"),
            PediatricIngredientRow("ویتامین‌های A، D3، E و C (بسته به سری ساخت)", "مطابق جدول قوطی", "بررسی هم‌پوشانی با مولتی‌ویتامین روزانه ضروری است"),
          ),
        highlightsFa = listOf("طعم میوه‌ای ملایم", "روغن ماهی تصفیه‌شده", "بررسی هم‌پوشانی ویتامین A/D"),
        howToUseFa =
          "بطری را پیش از مصرف به‌آرامی تکان دهید و مقدار متناسب با سن روی برچسب را پس از ناهار یا شام با پیمانه مدرج بدهید.",
        timingFa = "بلافاصله پس از وعده اصلی غذا برای جذب حداکثری و جلوگیری از برگشت طعم ماهی.",
        storageOrSafetyNoteFa = "پس از باز شدن حتماً در یخچال نگهداری شود؛ در آلرژی به ماهی منع مصرف دارد.",
        overlapWarningFa = "بسیاری از شربت‌های امگا-۳ یوروویتال حاوی ویتامین A و D نیز هستند؛ در صورت مصرف هم‌زمان قطره A+D با داروساز تطبیق دهید.",
        searchAliases = "یوروویتال امگا ۳ امگا۳ کیدز Eurho Vital Omega3 DHA EPA شربت روغن ماهی",
      ),
      PediatricPharmacyProductVariant(
        id = "var_omega3_maris_pure",
        nameFa = "شربت امگا-۳ خالص کودک (ماریس / کیدز امگا بدون ویتامین A/D)",
        brandMakerFa = "داروخانه‌ای استاندارد • فرم خالص روغن ماهی",
        dosageFormFa = "شربت روغنی خالص با طعم لیمو",
        ageRangeFa = "۳ سال به بالا (۲ سال+ با نظر پزشک)",
        photoResId = 0,
        servingUnitFa = "در هر ۵ میلی‌لیتر (۱ پیمانه مرجع)",
        elementalPerMlFa = "۱۵۰ mg DHA + ۱۰۰ mg EPA در ۵ mL",
        openedShelfLifeFa = "پس از باز شدن: در یخچال تا ۴۵ روز",
        ingredients =
          listOf(
            PediatricIngredientRow("DHA خالص", "حدود ۱۵۰ میلی‌گرم", "دوز متمرکز DHA برای تمرکز و رشد شناختی"),
            PediatricIngredientRow("EPA خالص", "حدود ۱۰۰ میلی‌گرم", "حمایت از سیستم ایمنی و عروقی"),
            PediatricIngredientRow("فاقد ویتامین A و D افزوده", "بدون تداخل تجمعی با A+D", "مناسب کودکانی که جداگانه قطره D3 یا مولتی‌ویتامین می‌گیرند"),
          ),
        highlightsFa = listOf("DHA متمرکز و خالص", "بدون هم‌پوشانی A و D", "فاقد قند و رنگ مصنوعی"),
        howToUseFa =
          "دوز سنی روی جعبه را همراه وعده ناهار یا شام بدهید؛ به دلیل غلظت بالاتر DHA با پیمانه مدرج دقیق اندازه‌گیری شود.",
        timingFa = "همراه وعده اصلی غذا (ناهار یا شام).",
        storageOrSafetyNoteFa = "در یخچال نگهداری شود؛ در حساسیت به ماهی یا اختلالات انعقادی فقط با نظر پزشک.",
        overlapWarningFa = "غلظت DHA در این فرم از برخی شربت‌های ترکیبی بیشتر است — حجم میلی‌لیتر را بین برندها یکسان نگیرید.",
        searchAliases = "ماریس امگا۳ خالص کیدز امگا DHA خالص بدون ویتامین A D روغن ماهی کودک",
      ),
    )

  val FOOD_SUPPLEMENTS_CATALOG =
    PediatricSupplementUsageGuide(
      formsBadgeFa = "غلات کمکی (سرلاک، تروویتال) + پودر مکمل رشد (گین‌آپ کودک، پدیاشور)",
      timingHeadlineFa = "غلات کمکی از پایان ۶ ماهگی در وعده صبح/عصر • پودرهای گین‌آپ و پدیاشور ۱ تا ۲ سال+ بین وعده‌ها",
      timingDetailsFa =
        "غلات کمکی غنی‌شده برای شروع نرم و ایمن تغذیه تکمیلی از پایان ۶ ماهگی طراحی شده‌اند و جایگزین کامل شیر مادر/شیرخشک نیستند. پودرهای مکمل غذایی مانند گین‌آپ کودک و پدیاشور صرفاً برای کودکان بالای ۱–۲ سال با بدغذایی یا افت وزن‌گیری و بهتر است بین وعده‌های اصلی مصرف شوند تا اشتهای غذای سفره را کور نکنند.",
      variants =
        listOf(
          PediatricPharmacyProductVariant(
            id = "var_food_cerelac_rice",
            nameFa = "سرلاک فرنی برنج نستله (Cerelac Rice — بدون گلوتن)",
            brandMakerFa = "نستله ایران • غله کمکی مرحله ۱",
            dosageFormFa = "پودر غله کمکی آماده با آب جوشیده ولرم",
            ageRangeFa = "از پایان ۶ ماهگی (زیر ۶ ماه ممنوع)",
            photoResId = R.drawable.img_supp_3d_food_cereal,
            servingUnitFa = "در هر ۱ وعده آماده (۵۰ گرم پودر + ۱۵۰ mL آب)",
            elementalPerMlFa = "۲۰۷ kcal انرژی + ~۴٫۸ mg آهن در ۵۰ g پودر",
            openedShelfLifeFa = "پس از باز شدن قوطی: حداکثر تا ۴ هفته در جای خشک و خنک",
            ingredients =
              listOf(
                PediatricIngredientRow("انرژی (کالری)", "حدود ۲۰۷ kcal (۴۱۵ kcal در ۱۰۰g)", "تأمین انرژی پایه برای شروع غذای کمکی"),
                PediatricIngredientRow("آهن غنی‌شده + ویتامین C", "حدود ۴٫۸ تا ۵ mg در ۵۰g", "کمک به پیشگیری از کم‌خونی در کنار قطره آهن"),
                PediatricIngredientRow("پروتئین شیر و آرد برنج هیدرولیزشده", "حدود ۷٫۵ g در ۵۰g • فاقد گلوتن", "بافت بسیار نرم و کم‌حساسیت برای آغاز ۶ ماهگی"),
                PediatricIngredientRow("پروبیوتیک بیفیدوس BL + کلسیم و روی", "مطابق جدول تغذیه‌ای قوطی", "حمایت از هضم ملایم و رشد استخوانی"),
              ),
            highlightsFa = listOf("فاقد گلوتن (شروع ۶ ماه+)", "حاوی شیر (نیاز به آب ولرم)", "غنی‌شده با آهن و بیفیدوس"),
            howToUseFa =
              "طبق دستور قوطی، آب آشامیدنی را بجوشانید و پس از ولرم‌شدن (~۴۰–۴۵°C) پودر را به تدریج مخلوط کنید؛ با قاشق نرم به کودک بدهید (نه در شیشه‌شیر).",
            timingFa = "وعده میان‌وعده صبح یا عصر پس از تکمیل ۶ ماهگی؛ با قاشق و در وضعیت نشسته.",
            storageOrSafetyNoteFa =
              "حاوی شیر گاو است (در حساسیت به پروتئین شیر گاو CMPA مناسب نیست). باقی‌مانده کاسه پس از وعده دور ریخته شود.",
            overlapWarningFa = "زیر ۶ ماهگی ممنوع است؛ در صورت مصرف منظم روزانه، مجموع آهن و ویتامین‌ها را با پزشک هماهنگ کنید.",
            searchAliases = "سرلاک برنج فرنی برنج نستله Cerelac Rice غذای کمکی ۶ ماهگی بدون گلوتن",
          ),
          PediatricPharmacyProductVariant(
            id = "var_food_cerelac_almond",
            nameFa = "سرلاک حریره بادام نستله (Cerelac Almond)",
            brandMakerFa = "نستله ایران • غله کمکی ۶ ماه+",
            dosageFormFa = "پودر غله کمکی بر پایه برنج و بادام",
            ageRangeFa = "از پایان ۶ ماهگی (با پایش حساسیت به مغزها)",
            photoResId = R.drawable.img_supp_3d_food_cereal,
            servingUnitFa = "در هر ۱ وعده آماده (۵۰ گرم پودر + ۱۵۰ mL آب)",
            elementalPerMlFa = "۲۱۲ kcal انرژی + ~۴٫۸ mg آهن در ۵۰ g پودر",
            openedShelfLifeFa = "پس از باز شدن: حداکثر تا ۴ هفته با در بسته",
            ingredients =
              listOf(
                PediatricIngredientRow("انرژی (کالری)", "حدود ۲۱۲ kcal (۴۲۵ kcal در ۱۰۰g)", "انرژی کمی بالاتر به دلیل چربی مفید بادام"),
                PediatricIngredientRow("پروتئین و پودر بادام پوست‌گرفته", "حدود ۸ g در ۵۰g", "طعم آشنای حریره بادام ایرانی برای پذیرش بهتر"),
                PediatricIngredientRow("آهن، روی، کلسیم و ۱۲ ویتامین", "مطابق جدول قوطی", "حمایت از رشد و تکامل نیمه دوم سال اول"),
              ),
            highlightsFa = listOf("طعم حریره بادام", "بررسی برچسب برای گلوتن", "بررسی آلرژی بادام و شیر"),
            howToUseFa =
              "در نوبت‌های اول مقدار کمی بدهید و ۳ روز علائم حساسیت (کهیر، استفراغ یا خس‌خس) را پایش کنید؛ فقط با قاشق تغذیه شود.",
            timingFa = "صبح یا میان‌وعده ظهر (برای پایش راحت‌تر حساسیت غذایی در طول روز).",
            storageOrSafetyNoteFa =
              "حاوی شیر و بادام (مغز درختی) است — در سابقه آلرژی به مغزها یا CMPA بدون نظر پزشک مصرف نشود. برای گلوتن و سایر آلرژن‌ها، برچسب همین بسته را بررسی کنید.",
            overlapWarningFa = "به‌دلیل وجود بادام و شیر، در نوزادان دارای اگزمای شدید یا آلرژی غذایی ابتدا با پزشک مشورت شود.",
            searchAliases = "سرلاک حریره بادام بادام نستله Cerelac Almond غذای کمکی کودک",
          ),
          PediatricPharmacyProductVariant(
            id = "var_food_truevital_rice_milk",
            nameFa = "غذای کمکی برنج و شیر تروویتال (TrueVital Rice & Milk)",
            brandMakerFa = "تروویتال • تولید ایران با استاندارد داروخانه‌ای",
            dosageFormFa = "پودر غله کمکی غنی‌شده",
            ageRangeFa = "از پایان ۶ ماهگی",
            photoResId = R.drawable.img_supp_3d_food_cereal,
            servingUnitFa = "در هر ۱ وعده آماده (۵۰ گرم پودر + ۱۵۰ mL آب)",
            elementalPerMlFa = "۲۰۵ kcal انرژی + ~۴٫۵ mg آهن در ۵۰ g پودر",
            openedShelfLifeFa = "پس از باز شدن: تا ۳–۴ هفته در جای خشک و خنک",
            ingredients =
              listOf(
                PediatricIngredientRow("انرژی (کالری)", "حدود ۲۰۵ kcal (۴۱۰ kcal در ۱۰۰g)", "مناسب شروع تدریجی تغذیه تکمیلی"),
                PediatricIngredientRow("آرد برنج و شیر خشک بدون چربی", "فاقد گلوتن • ~۷ g پروتئین", "هضم ملایم برای دستگاه گوارش شیرخوار"),
                PediatricIngredientRow("آهن، کلسیم، روی و ویتامین‌های A، D3، C و گروه B", "مطابق جدول روی بسته", "کمک به تأمین ریزمغذی‌های پایه"),
              ),
            highlightsFa = listOf("تولید داروخانه‌ای ایران", "فاقد گلوتن", "بافت یکنواخت و اقتصادی"),
            howToUseFa =
              "آب جوشیده خنک‌شده تا حدود ۴۰ درجه را با پودر مخلوط کنید تا بافت نرم و بدون گلوله بسازد؛ با قاشق کودک سرو شود.",
            timingFa = "میان وعده صبح یا عصر پس از پایان ۶ ماهگی.",
            storageOrSafetyNoteFa = "حاوی شیر و لاکتوز است؛ پس از هر بار مصرف در قوطی یا بسته محکم بسته شود.",
            overlapWarningFa = "زیر ۶ ماهگی ممنوع است؛ قند افزوده یا عسل به آن اضافه نکنید.",
            searchAliases = "تروویتال برنج و شیر TrueVital سرلاک ایرانی غذای کمکی ۶ ماه",
          ),
          PediatricPharmacyProductVariant(
            id = "var_food_cerelac_wheat_honey",
            nameFa = "سرلاک گندم و عسل نستله (Cerelac Wheat & Honey — ۱۲ ماه+)",
            brandMakerFa = "نستله ایران • غله کمکی بالای ۱ سال",
            dosageFormFa = "پودر غله حاوی گلوتن و عسل",
            ageRangeFa = "فقط از پایان ۱۲ ماهگی به بالا (زیر ۱ سال ممنوع)",
            photoResId = R.drawable.img_supp_3d_food_cereal,
            servingUnitFa = "در هر ۱ وعده آماده (۵۰ گرم پودر + ۱۵۰ mL آب)",
            elementalPerMlFa = "۲۱۰ kcal انرژی + حاوی عسل و گلوتن (۱۲ ماه+)",
            openedShelfLifeFa = "پس از باز شدن: حداکثر تا ۴ هفته",
            ingredients =
              listOf(
                PediatricIngredientRow("انرژی (کالری)", "حدود ۲۱۰ kcal (۴۲۰ kcal در ۱۰۰g)", "مناسب کودکان نوپا بالای ۱ سال"),
                PediatricIngredientRow("آرد گندم (حاوی گلوتن) + عسل طبیعی", "مخصوص ۱۲ ماه به بالا", "در زیر ۱۲ ماه به دلیل خطر بوتولیسم نوزادی ممنوع است"),
                PediatricIngredientRow("آهن، روی، کلسیم و بیفیدوس BL", "مطابق جدول قوطی", "تکمیل‌کننده میان‌وعده کودک نوپا"),
              ),
            highlightsFa = listOf("قفل ایمنی: فقط ۱۲ ماه+", "حاوی گلوتن و عسل", "مناسب میان‌وعده نوپا"),
            howToUseFa =
              "تنها برای کودکان بالای ۱۲ ماه با آب جوشیده ولرم آماده شود و به‌عنوان میان‌وعده کنار تغذیه متنوع سفره مصرف شود.",
            timingFa = "صبحانه یا عصرانه برای کودک بالای ۱ سال.",
            storageOrSafetyNoteFa =
              "هشدار حیاتی: حاوی عسل است — مصرف برای شیرخوار زیر ۱۲ ماه اکیداً ممنوع است. همچنین حاوی گلوتن و شیر است.",
            overlapWarningFa = "هرگز به‌اشتباه به‌جای سرلاک برنج ۶ ماهگی برای نوزاد زیر ۱ سال استفاده نشود!",
            searchAliases = "سرلاک گندم و عسل گندم عسل نستله ۱۲ ماه بوتولیسم غذای کمکی",
          ),
          PediatricPharmacyProductVariant(
            id = "var_food_gainup_pediatric",
            nameFa = "پودر مکمل غذایی گین‌آپ کودک (Gain Up Pediatric — کارن)",
            brandMakerFa = "شرکت داروسازی کارن • ایران",
            dosageFormFa = "پودر مکمل کالری و پروتئین کودک (طعم وانیل/موز/شکلات)",
            ageRangeFa = "کودکان ۲ سال به بالا (۱ تا ۲ سال فقط با نظر پزشک)",
            photoResId = R.drawable.img_supp_3d_food_cereal,
            servingUnitFa = "در هر ۱ وعده (۲ پیمانه ≈ ۳۰ گرم در شیر یا آب)",
            elementalPerMlFa = "~۱۲۰ kcal + ~۴٫۵ g پروتئین (با شیر ≈ ۲۴۰ kcal)",
            openedShelfLifeFa = "در جای خشک و خنک با در بسته طبق تاریخ انقضای قوطی",
            ingredients =
              listOf(
                PediatricIngredientRow("انرژی (کالری)", "حدود ۱۲۰ kcal در ۳۰g پودر (با ۱ لیوان شیر ~۲۴۰ kcal)", "افزایش تراکم کالری ایمن در کودکان کم‌وزن یا بدغذا"),
                PediatricIngredientRow("پروتئین وی (Whey) و کربوهیدرات پیچیده", "حدود ۴ تا ۵ گرم پروتئین + مالتودکسترین", "حمایت از وزن‌گیری و عضله‌سازی بدون سنگینی معده"),
                PediatricIngredientRow("مجموعه ویتامین‌ها و مواد معدنی (A، D، E، C، گروه B، روی، آهن، کلسیم)", "غنی‌شده متناسب با نیاز کودک", "جبران شکاف ریزمغذی در کودکان کم‌اشتها"),
              ),
            highlightsFa = listOf("مکمل وزن‌گیری کودک ۲ سال+", "حاوی پروتئین وی و ویتامین‌ها", "نیاز به بررسی منحنی رشد"),
            howToUseFa =
              "پیمانه درج‌شده روی قوطی (معمولاً ۱ تا ۲ پیمانه متناسب با سن) را در شیر، آب‌میوه طبیعی یا فرنی/اسموتی ولرم حل کنید؛ زیر ۲ سال بدون تجویز پزشک مصرف نشود.",
            timingFa = "بین وعده‌های اصلی یا پس از غذا (عصرانه یا پیش از خواب) تا اشتهای ناهار و شام را کم نکند.",
            storageOrSafetyNoteFa =
              "حاوی پروتئین شیر/لاکتوز است. مکمل وزن‌گیری جایگزین بررسی پزشکی علل کم‌وزنی (کم‌خونی، سلیاک، عفونت ادراری یا کمبود تیروئید) نیست.",
            overlapWarningFa = "به‌دلیل وجود ویتامین A، D، آهن و زینک در پودر گین‌آپ، در صورت مصرف هم‌زمان شربت مولتی‌ویتامین حتماً با داروساز دوز کل را جمع‌بندی کنید.",
            searchAliases = "گین آپ گیم آپ گین‌آپ کودک Gain Up کارن پودر وزن گیری چاقی بدغذایی کودک",
          ),
          PediatricPharmacyProductVariant(
            id = "var_food_pediasure_complete",
            nameFa = "پودر مکمل غذایی کامل پدیاشور (PediaSure Complete — ابوت)",
            brandMakerFa = "ابوت (Abbott) • مکمل تغذیه کامل کودک",
            dosageFormFa = "پودر تغذیه متعادل کامل (وانیل/شکلات)",
            ageRangeFa = "کودکان ۱ تا ۱۰ سال (زیر ۱ سال ممنوع)",
            photoResId = R.drawable.img_supp_3d_food_cereal,
            servingUnitFa = "در هر ۱ وعده آماده (۵ پیمانه ≈ ۴۹g + ۱۹۰ mL آب = ۲۲۵ mL)",
            elementalPerMlFa = "۲۲۵ kcal (۱ kcal/mL) + ۶٫۷ g پروتئین + ۲۸ ریزمغذی",
            openedShelfLifeFa = "پس از باز شدن قوطی: حداکثر تا ۳ هفته در جای خشک و خنک",
            ingredients =
              listOf(
                PediatricIngredientRow("تراکم انرژی استاندارد کلینیکی", "۲۲۵ kcal در هر ۲۲۵ mL (دقیقاً ۱ kcal/mL)", "مکمل تغذیه کامل با نسبت متعادل درشت‌مغذی‌ها"),
                PediatricIngredientRow("پروتئین سه‌منبعی (شیر، وی، سویا)", "۶٫۷ گرم در هر وعده آماده", "حمایت علمی از رشد قدی و وزنی در کودکان کم‌وزن"),
                PediatricIngredientRow("پری‌بیوتیک FOS + ۲۸ ویتامین و مینرال (آرژنین و ویتامین K2)", "مطابق جدول بالینی قوطی", "پشتیبانی استخوان، ایمنی و هضم ملایم"),
              ),
            highlightsFa = listOf("تراکم دقیق ۱ kcal/mL", "فاقد گلوتن • کم‌لاکتوز", "مناسب ۱ تا ۱۰ سال با نظر پزشک"),
            howToUseFa =
              "ابتدا ۱۹۰ میلی‌لیتر آب سرد یا هم‌دما بریزید و سپس ۵ پیمانه هم‌سطح از پیمانه خود قوطی اضافه و هم بزنید (با آب جوش مخلوط نشود تا پروبیوتیک و ویتامین‌ها آسیب نبینند).",
            timingFa = "به‌عنوان میان‌وعده مغذی (عصر یا شب) در کنار وعده‌های اصلی سفره.",
            storageOrSafetyNoteFa =
              "برای شیرخوار زیر ۱ سال و کودکان مبتلا به گالاکتوزمی ممنوع است؛ در حساسیت به شیر گاو یا سویا مصرف نشود.",
            overlapWarningFa = "به‌خاطر غنی‌سازی کامل با ۲۸ ویتامین و مینرال، مصرف هم‌زمان با مولتی‌ویتامین یا آهن اضافی حتماً باید توسط پزشک یا داروساز بررسی شود.",
            searchAliases = "پدیاشور PediaSure ابوت مکمل غذایی کامل وزن گیری قد کودک ۱ تا ۱۰ سال",
          ),
        ),
    )

  val INFANT_FORMULA_COMPARISON_CATALOG =
    PediatricSupplementUsageGuide(
      formsBadgeFa = "مقایسه شیرخشک‌های پایه ۱، ۲، ۳ و شیرخشک‌های تخصصی (AR، HA، LF)",
      timingHeadlineFa = "آماده‌سازی با آب سالم و پیمانه اختصاصی همان قوطی • انتخاب نوع تخصصی فقط با پزشک",
      timingDetailsFa =
        "پیمانه هر برند شیرخشک حجم متفاوتی دارد؛ هرگز پیمانه دو قوطی را جابه‌جا نکنید و در شیرخشک‌های تخصصی (AR، HA، LF، پپتی) بدون ارزیابی پزشک تغییر برند ندهید.",
      variants =
        listOf(
          PediatricPharmacyProductVariant(
            id = "var_form_aptamil_1",
            nameFa = "شیرخشک آپتامیل ۱ (Aptamil 1 — نوتریشیا)",
            brandMakerFa = "نوتریشیا (Nutricia) • پایه ۱ استاندارد",
            dosageFormFa = "پودر شیرخشک مرحله ۱",
            ageRangeFa = "بدو تولد تا ۶ ماهگی",
            photoResId = R.drawable.img_supp_3d_formula,
            servingUnitFa = "در هر ۱۰۰ میلی‌لیتر شیر آماده",
            elementalPerMlFa = "۶۶ kcal • پروتئین ۱٫۳g • پری‌بیوتیک scGOS/lcFOS",
            openedShelfLifeFa = "پس از باز شدن قوطی: حداکثر تا ۴ هفته",
            ingredients =
              listOf(
                PediatricIngredientRow("انرژی و پروتئین", "۶۶ kcal • ۱٫۳g پروتئین (وی غالب)", "نسبت وی/کازئین نزدیک به شیر مادر برای هضم آسان"),
                PediatricIngredientRow("کربوهیدرات (لاکتوز)", "۷٫۳g (عمدتاً لاکتوز)", "تأمین انرژی پایه؛ مناسب شیرخوار بدون عدم تحمل لاکتوز"),
                PediatricIngredientRow("پری‌بیوتیک scGOS/lcFOS + DHA/ARA", "۰٫۸g پری‌بیوتیک + امگا ۳ و ۶", "حمایت از قوام مدفوع نرم، فلور روده و تکامل بینایی"),
              ),
            highlightsFa = listOf("پری‌بیوتیک اختصاصی GOS/FOS", "پروتئین وی غالب", "پایه ۱ (۰ تا ۶ ماه)"),
            howToUseFa = "نسبت دقیق آب و پیمانه هم‌سطح درج‌شده روی قوطی آپتامیل ۱ رعایت شود؛ با آب جوشیده خنک‌شده مطابق دستور ایمن آماده شود.",
            timingFa = "طبق تقاضای شیرخوار و برنامه رشد؛ حداکثر مصرف ظرف ۱ تا ۲ ساعت پس از آماده‌سازی.",
            storageOrSafetyNoteFa = "حاوی پروتئین شیر گاو و لاکتوز است؛ در حساسیت به پروتئین گاوی (CMPA) مناسب نیست.",
            searchAliases = "آپتامیل ۱ Aptamil 1 شیرخشک نوزاد ۰ تا ۶ ماه پری بیوتیک",
          ),
          PediatricPharmacyProductVariant(
            id = "var_form_nan_optipro_1",
            nameFa = "شیرخشک نان اپتی‌پرو ۱ (NAN Optipro 1 — نستله)",
            brandMakerFa = "نستله (Nestle) • پایه ۱ استاندارد",
            dosageFormFa = "پودر شیرخشک مرحله ۱ با پروبیوتیک",
            ageRangeFa = "بدو تولد تا ۶ ماهگی",
            photoResId = R.drawable.img_supp_3d_formula,
            servingUnitFa = "در هر ۱۰۰ میلی‌لیتر شیر آماده",
            elementalPerMlFa = "۶۷ kcal • پروتئین ۱٫۲۴g (Optipro) + پروبیوتیک",
            openedShelfLifeFa = "پس از باز شدن قوطی: حداکثر تا ۳–۴ هفته",
            ingredients =
              listOf(
                PediatricIngredientRow("پروتئین تنظیم‌شده Optipro", "۱٫۲۴g در ۱۰۰mL (کمی کمتر و سبک‌تر)", "کاهش بار پروتئینی روی کلیه نوزاد و پیشگیری از اضافه‌وزن زودرس"),
                PediatricIngredientRow("کربوهیدرات و لاکتوز", "۷٫۵g (لاکتوز ۱۰۰٪)", "فاقد ساکارز و شکر افزوده"),
                PediatricIngredientRow("پروبیوتیک زنده (L. reuteri / Bifidus) + DHA", "مطابق جدول قوطی", "کمک به آرامش گوارش؛ دمای آب نباید بسیار داغ باشد تا پروبیوتیک زنده بماند"),
              ),
            highlightsFa = listOf("پروتئین سبک Optipro", "حاوی پروبیوتیک زنده", "فاقد ساکارز (۰ تا ۶ ماه)"),
            howToUseFa = "آب جوشیده را مطابق دستور برچسب تا حدود ۴۰ درجه خنک کنید و سپس پودر را با پیمانه خود نان ۱ حل کنید.",
            timingFa = "بر اساس نیاز شیرخوار؛ باقی‌مانده شیشه پس از تغذیه دور ریخته شود.",
            storageOrSafetyNoteFa = "در نوزادان نارس یا زیر ۲ ماه با ریسک بالا، دمای ایمن آماده‌سازی را با پزشک هماهنگ کنید.",
            searchAliases = "نان ۱ نان اپتی پرو NAN Optipro 1 نستله شیرخشک نوزاد پروبیوتیک",
          ),
          PediatricPharmacyProductVariant(
            id = "var_form_biomil_plus_1",
            nameFa = "شیرخشک بیومیل پلاس ۱ (Biomil Plus 1 — فاسبل/ایران)",
            brandMakerFa = "فاسبل (تولید ایران) • پایه ۱ غنی‌شده",
            dosageFormFa = "پودر شیرخشک مرحله ۱",
            ageRangeFa = "بدو تولد تا ۶ ماهگی",
            photoResId = R.drawable.img_supp_3d_formula,
            servingUnitFa = "در هر ۱۰۰ میلی‌لیتر شیر آماده",
            elementalPerMlFa = "۶۶ kcal • پروتئین ۱٫۴g + امگا ۳/۶ و پری‌بیوتیک",
            openedShelfLifeFa = "پس از باز شدن قوطی: حداکثر تا ۴ هفته",
            ingredients =
              listOf(
                PediatricIngredientRow("انرژی و پروتئین", "۶۶ kcal • ۱٫۴g پروتئین (وی ۶۰٪ / کازئین ۴۰٪)", "الگوی متعادل رشد وزنی شیرخوار"),
                PediatricIngredientRow("اسیدهای چرب امگا ۳ و ۶ + نوکلئوتید", "DHA/ARA و تورین", "حمایت از رشد مغز، چشم و ایمنی"),
                PediatricIngredientRow("پری‌بیوتیک FOS + آهن و کلسیم", "مطابق جدول قوطی", "کمک به هضم مناسب و تأمین ریزمغذی پایه"),
              ),
            highlightsFa = listOf("دسترسی آسان داروخانه‌ای", "وی ۶۰٪ / کازئین ۴۰٪", "حاوی پری‌بیوتیک و امگا ۳ و ۶"),
            howToUseFa = "دقیقاً با پیمانه درون قوطی بیومیل پلاس ۱ و طبق جدول سن روی قوطی آماده شود.",
            timingFa = "طبق نیاز تغذیه‌ای شیرخوار در ۶ ماه اول زندگی.",
            storageOrSafetyNoteFa = "در جای خشک و خنک نگهداری شود (در یخچال گذاشته نشود تا پودر رطوبت نگیرد).",
            searchAliases = "بیومیل پلاس ۱ بیومیل ۱ Biomil Plus 1 شیرخشک نوزاد ایرانی",
          ),
          PediatricPharmacyProductVariant(
            id = "var_form_aptamil_2",
            nameFa = "شیرخشک آپتامیل ۲ (Aptamil 2 — ۶ تا ۱۲ ماه)",
            brandMakerFa = "نوتریشیا • پایه ۲ همراه غذای کمکی",
            dosageFormFa = "پودر شیرخشک مرحله ۲",
            ageRangeFa = "۶ تا ۱۲ ماهگی",
            photoResId = R.drawable.img_supp_3d_formula,
            servingUnitFa = "در هر ۱۰۰ میلی‌لیتر شیر آماده",
            elementalPerMlFa = "۶۸ kcal • آهن ~۱٫۰ mg + پری‌بیوتیک GOS/FOS",
            openedShelfLifeFa = "پس از باز شدن: حداکثر تا ۴ هفته",
            ingredients =
              listOf(
                PediatricIngredientRow("آهن و کلسیم افزایش‌یافته", "آهن حدود ۱٫۰ mg در ۱۰۰mL", "متناسب با افت ذخایر آهن نوزاد پس از ۶ ماهگی"),
                PediatricIngredientRow("پری‌بیوتیک scGOS/lcFOS + ویتامین D و C", "حمایت از جذب آهن و ایمنی", "همراهی ایمن با شروع تغذیه تکمیلی"),
              ),
            highlightsFa = listOf("آهن بالاتر از پایه ۱", "مخصوص ۶ تا ۱۲ ماه", "پری‌بیوتیک GOS/FOS"),
            howToUseFa = "از پایان ۶ ماهگی در کنار غذای کمکی مصرف شود؛ تغییر از پایه ۱ به ۲ تدریجی انجام شود.",
            timingFa = "بین وعده‌های غذای کمکی و پیش از خواب.",
            storageOrSafetyNoteFa = "در صورت مصرف حجم بالای شیرخشک پایه ۲ غنی‌شده با آهن، دوز قطره آهن را با پزشک مرور کنید.",
            overlapWarningFa = "برای شیرخوار زیر ۶ ماه مناسب نیست — پایه ۲ آهن و املاح بیشتری نسبت به پایه ۱ دارد.",
            searchAliases = "آپتامیل ۲ Aptamil 2 شیرخشک ۶ تا ۱۲ ماه پایه دو",
          ),
          PediatricPharmacyProductVariant(
            id = "var_form_supramil_2",
            nameFa = "شیرخشک سوپرامیل ۲ (SupraMil 2 — ۶ تا ۱۲ ماه)",
            brandMakerFa = "سوپرامیل • پایه ۲ غنی‌شده",
            dosageFormFa = "پودر شیرخشک مرحله ۲",
            ageRangeFa = "۶ تا ۱۲ ماهگی",
            photoResId = R.drawable.img_supp_3d_formula,
            servingUnitFa = "در هر ۱۰۰ میلی‌لیتر شیر آماده",
            elementalPerMlFa = "۶۷ kcal • آهن ~۱٫۱ mg + پری‌بیوتیک و DHA",
            openedShelfLifeFa = "پس از باز شدن: حداکثر تا ۴ هفته",
            ingredients =
              listOf(
                PediatricIngredientRow("پروتئین و انرژی", "۶۷ kcal • ۱٫۵g پروتئین", "حمایت از رشد وزنی نیمه دوم سال اول"),
                PediatricIngredientRow("آهن، روی، DHA/ARA و پری‌بیوتیک", "غنی‌شده برای ۶–۱۲ ماه", "پشتیبانی از خون‌سازی و رشد شناختی"),
              ),
            highlightsFa = listOf("پایه ۲ (۶ تا ۱۲ ماه)", "غنی از آهن و DHA", "طعم ملایم"),
            howToUseFa = "فقط با پیمانه داخل قوطی سوپرامیل ۲ و آب جوشیده ولرم آماده شود.",
            timingFa = "در کنار برنامه غذای کمکی ۶ تا ۱۲ ماهگی.",
            storageOrSafetyNoteFa = "زیر ۶ ماه مصرف نشود؛ پس از باز شدن ظرف ۴ هفته مصرف شود.",
            searchAliases = "سوپرامیل ۲ SupraMil 2 شیرخشک ۶ تا ۱۲ ماه",
          ),
          PediatricPharmacyProductVariant(
            id = "var_form_bebelac_ar",
            nameFa = "شیرخشک ضدرفلاکس ببلاک AR (تخصصی — با تجویز پزشک)",
            brandMakerFa = "نوتریشیا • فرمول تخصصی ضدبرگرداندن شیر",
            dosageFormFa = "پودر شیرخشک غلیظ‌شده (Anti-Reflux)",
            ageRangeFa = "از بدو تولد (فقط با تشخیص پزشک)",
            photoResId = R.drawable.img_supp_3d_formula,
            servingUnitFa = "در هر ۱۰۰ میلی‌لیتر شیر آماده",
            elementalPerMlFa = "۶۶ kcal • غلیظ‌شده با صمغ دانه خرنوب (Carob Gum)",
            openedShelfLifeFa = "پس از باز شدن: حداکثر تا ۴ هفته",
            ingredients =
              listOf(
                PediatricIngredientRow("غلظت‌دهنده طبیعی صمغ دانه خرنوب (Locust Bean Gum)", "افزایش ویسکوزیته در معده", "کاهش برگرداندن و رگورژیتاسیون شیر در شیرخوار"),
                PediatricIngredientRow("پروتئین و لاکتوز استاندارد", "حاوی پروتئین شیر گاو و لاکتوز", "برای آلرژی به پروتئین شیر گاو (CMPA) یا عدم تحمل لاکتوز طراحی نشده است"),
              ),
            highlightsFa = listOf("تخصصی ضدرفلاکس (AR)", "صمغ دانه خرنوب", "نیاز به تجویز پزشک"),
            howToUseFa = "پس از مخلوط‌کردن حدود ۵ تا ۷ دقیقه طبق دستور قوطی صبر کنید تا به غلظت مناسب برسد؛ سرشیشه استاندارد متناسب استفاده شود.",
            timingFa = "مطابق برنامه تجویزی پزشک اطفال؛ در صورت یبوست یا تشدید علائم به پزشک اطلاع دهید.",
            storageOrSafetyNoteFa = "هشدار تخصصی: ببلاک AR درمان آلرژی به پروتئین شیر گاو نیست و نباید خودسرانه جایگزین شیرخشک پایه شود.",
            overlapWarningFa = "فرمول تخصصی پزشکی — با شیرخشک معمولی یا LF/HA معادل نیست.",
            searchAliases = "ببلاک AR ضد رفلاکس ضدرفلاکس Bebelac AR صمغ خرنوب برگرداندن شیر",
          ),
          PediatricPharmacyProductVariant(
            id = "var_form_nan_ha_1",
            nameFa = "شیرخشک نان HA ۱ (هیدرولیز جزئی — تخصصی پزشک)",
            brandMakerFa = "نستله • پروتئین جزئی‌هیدرولیزشده",
            dosageFormFa = "پودر شیرخشک هایپوآلرژنیک (Partial Hydrolysate)",
            ageRangeFa = "بدو تولد تا ۶ ماه (با نظر پزشک)",
            photoResId = R.drawable.img_supp_3d_formula,
            servingUnitFa = "در هر ۱۰۰ میلی‌لیتر شیر آماده",
            elementalPerMlFa = "۶۷ kcal • پروتئین وی هیدرولیز جزئی (pHF)",
            openedShelfLifeFa = "پس از باز شدن: حداکثر تا ۳–۴ هفته",
            ingredients =
              listOf(
                PediatricIngredientRow("پروتئین وی هیدرولیزشده جزئی (Partially Hydrolyzed)", "پپتیدهای کوچک‌تر", "هضم آسان‌تر و کاهش بار آلرژنی در شیرخواران مستعد"),
                PediatricIngredientRow("پروبیوتیک + DHA/ARA", "حمایت از سیستم ایمنی گوارشی", "طعم کمی تلخ‌تر نسبت به شیرخشک معمولی که طبیعی است"),
              ),
            highlightsFa = listOf("پروتئین جزئی‌هیدرولیزشده", "برای درمان CMPA کافی نیست!", "انتخاب فقط با پزشک"),
            howToUseFa = "مطابق دستور دقیق قوطی و پیمانه همان محصول آماده شود.",
            timingFa = "صرفاً با پیگیری پزشک کودک.",
            storageOrSafetyNoteFa =
              "هشدار بالینی حیاتی: شیرخشک HA برای «درمان» حساسیت اثبات‌شده به پروتئین شیر گاو (CMPA) مناسب نیست؛ در CMPA پزشک فرمول هیدرولیز گسترده (پپتی) یا آمینواسیدی تجویز می‌کند.",
            overlapWarningFa = "HA با پپتی/آمینواسیدی و با شیرخشک بدون لاکتوز (LF) کاملاً متفاوت است.",
            searchAliases = "نان HA هایپوآلرژنیک هیدرولیز جزئی حساسیت NAN HA 1",
          ),
          PediatricPharmacyProductVariant(
            id = "var_form_bebelac_lf",
            nameFa = "شیرخشک بدون لاکتوز ببلاک LF / نان AL 110 (تخصصی پزشک)",
            brandMakerFa = "فرمول تخصصی فاقد لاکتوز (Lactose-Free)",
            dosageFormFa = "پودر شیرخشک بدون لاکتوز",
            ageRangeFa = "بر اساس دستور پزشک (معمولاً موقت پس از اسهال)",
            photoResId = R.drawable.img_supp_3d_formula,
            servingUnitFa = "در هر ۱۰۰ میلی‌لیتر شیر آماده",
            elementalPerMlFa = "۶۶ kcal • ۰٪ لاکتوز (جایگزین شربت گلوکز/مالتودکسترین)",
            openedShelfLifeFa = "پس از باز شدن: حداکثر تا ۴ هفته",
            ingredients =
              listOf(
                PediatricIngredientRow("کربوهیدرات فاقد لاکتوز", "۰ گرم لاکتوز (شربت گلوکز / مالتودکسترین)", "کاهش اسهال اسموتیک و نفخ در عدم تحمل لاکتوز"),
                PediatricIngredientRow("پروتئین کامل شیر گاو (کازئین)", "حاوی پروتئین شیر گاو!", "بنابراین در آلرژی به پروتئین شیر گاو (CMPA) ممنوع است"),
              ),
            highlightsFa = listOf("کاملاً بدون لاکتوز (LF)", "حاوی پروتئین شیر گاو!", "معمولاً مصرف دوره‌ای با پزشک"),
            howToUseFa = "صرفاً برای مدت تعیین‌شده توسط پزشک (مثلاً پس از اسهال شدید) مصرف و سپس طبق نظر پزشک به شیرخشک پایه برگردانده شود.",
            timingFa = "دقیقاً مطابق دستور پزشک کودک.",
            storageOrSafetyNoteFa =
              "هشدار حیاتی: شیرخشک بدون لاکتوز (LF) همچنان حاوی پروتئین شیر گاو است و برای کودک دارای آلرژی به پروتئین شیر گاو (CMPA) خطرناک و ممنوع است.",
            overlapWarningFa = "ببلاک LF / نان AL110 مخصوص عدم تحمل لاکتوز است و هرگز جایگزین شیرخشک آلرژی (پپتی/نئوکیت) نیست.",
            searchAliases = "ببلاک LF نان AL110 بدون لاکتوز Lactose Free اسهال عدم تحمل لاکتوز",
          ),
        ),
    )
}
