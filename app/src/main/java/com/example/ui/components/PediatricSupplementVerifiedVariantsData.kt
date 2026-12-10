package com.example.ui.components

import com.example.R

/**
 * Verified watermark-free Iranian pediatric pharmacy supplement packaging variants.
 * Modular companion to [PediatricSupplementCatalog], mirrored 1-to-1 with Web `iranianPediatricCatalog.ts`.
 * Strictly educational: never prescribes or infers individual doses from packaging photos.
 */
object PediatricSupplementVerifiedVariantsData {

  val VERIFIED_VITAMIN_VARIANTS: List<PediatricPharmacyProductVariant> =
    listOf(
      PediatricPharmacyProductVariant(
        id = "var_vit_ad_vivakids",
        nameFa = "قطره ویتامین A+D ویواکیدز (VivaKids A+D Drops — ۳۰ میلی‌لیتر)",
        brandMakerFa = "ویواکیدز (VivaKids) • داروخانه‌ای ایران (۳۰ میلی‌لیتر)",
        dosageFormFa = "قطره خوراکی A+D",
        ageRangeFa = "نوزادان و شیرخواران (طبق برچسب و نظر پزشک)",
        photoResId = R.drawable.pack_vivakids_ad_drops_30,
        servingUnitFa = "حجم و میزان واحد IU مطابق جدول برچسب همان بطری",
        ingredients =
          listOf(
            PediatricIngredientRow("ویتامین A و ویتامین D3", "مطابق جدول پشت جعبه", "بررسی دقیق مقدار IU در هر ۱ میلی‌لیتر پیش از مصرف الزامی است"),
          ),
        highlightsFa = listOf("قطره ۳۰ میلی‌لیتری", "تصویر بسته‌بندی اصلی تأییدشده", "پرهیز از هم‌پوشانی با مولتی‌ویتامین A+D"),
        howToUseFa = "مقدار تجویزی را تنها با قطره‌چکان مدرج اختصاصی همان بطری و طبق دستور پزشک یا داروساز اندازه‌گیری کنید.",
        timingFa = "صبح یا ظهر، همراه یا بلافاصله پس از وعده شیر یا غذا.",
        storageOrSafetyNoteFa = "در جای خشک و خنک (زیر ۲۵ درجه) و دور از نور مستقیم نگهداری شود.",
        overlapWarningFa = "هم‌زمان با قطره مولتی‌ویتامین یا قطره A+D دیگر مصرف نشود.",
        searchAliases = "ویواکیدز VivaKids قطره آ د A+D ۳۰ میل",
      ),
      PediatricPharmacyProductVariant(
        id = "var_vit_ad_camvit",
        nameFa = "قطره ویتامین A+D کم‌ویت (Camvit A+D Drops — ۳۰ میلی‌لیتر)",
        brandMakerFa = "کم‌ویت (Camvit) • عرضه داروخانه‌ای ایران (۳۰ میلی‌لیتر)",
        dosageFormFa = "قطره خوراکی A+D",
        ageRangeFa = "نوزادان و شیرخواران (طبق برچسب و نظر پزشک)",
        photoResId = R.drawable.pack_camvit_ad_drops_30,
        servingUnitFa = "حجم و میزان واحد IU مطابق جدول برچسب همان بطری",
        ingredients =
          listOf(
            PediatricIngredientRow("ویتامین A و ویتامین D3", "مطابق جدول پشت جعبه", "مقدار دقیق هر میلی‌لیتر را پیش از مصرف روی جعبه بررسی کنید"),
          ),
        highlightsFa = listOf("قطره ۳۰ میلی‌لیتری", "تصویر بسته‌بندی اصلی تأییدشده", "تطبیق با قطره‌چکان اختصاصی"),
        howToUseFa = "بطری را پیش از مصرف آرام تکان دهید و دوز تجویزی را فقط با قطره‌چکان مدرج همان جعبه بدهید.",
        timingFa = "روزانه در ساعت ثابت (ترجیحاً صبح یا ظهر) پس از شیر یا غذا.",
        storageOrSafetyNoteFa = "دور از نور مستقیم و گرما، در دمای زیر ۲۵ درجه نگهداری شود.",
        overlapWarningFa = "با سایر قطره‌های حاوی ویتامین A و D3 هم‌زمان نشود.",
        searchAliases = "کم ویت کم‌ویت Camvit قطره آ د A+D ۳۰ میل",
      ),
      PediatricPharmacyProductVariant(
        id = "var_vit_ad_eurhovital",
        nameFa = "قطره ویتامین A+D یوروویتال (Eurho Vital A+D Drops — ۳۰ میلی‌لیتر)",
        brandMakerFa = "یوروویتال (Eurho Vital) • ایران (۳۰ میلی‌لیتر)",
        dosageFormFa = "قطره خوراکی A+D",
        ageRangeFa = "نوزادان و شیرخواران (طبق برچسب و نظر پزشک)",
        photoResId = R.drawable.pack_eurhovital_ad_drops_30,
        servingUnitFa = "حجم و میزان واحد IU مطابق جدول برچسب همان بطری",
        ingredients =
          listOf(
            PediatricIngredientRow("ویتامین A و ویتامین D3", "مطابق جدول پشت جعبه", "بررسی جدول غلظت و واحد اندازه‌گیری روی برچسب الزامی است"),
          ),
        highlightsFa = listOf("قطره ۳۰ میلی‌لیتری", "تصویر بسته‌بندی اصلی تأییدشده", "مصرف همراه وعده غذایی"),
        howToUseFa = "مقدار تعیین‌شده توسط پزشک را تنها با قطره‌چکان داخل همان جعبه اندازه‌گیری کنید.",
        timingFa = "یک‌بار در روز، صبح یا ظهر، همراه یا پس از شیر یا غذا.",
        storageOrSafetyNoteFa = "در جای خشک و خنک (زیر ۲۵ درجه) و دور از دسترس کودک نگهداری شود.",
        overlapWarningFa = "از مصرف هم‌زمان با قطره مولتی‌ویتامین یا D3 جداگانه بدون هماهنگی با پزشک خودداری کنید.",
        searchAliases = "یوروویتال Eurho Vital قطره آ د A+D ۳۰ میل",
      ),
      PediatricPharmacyProductVariant(
        id = "var_vit_d3_dearbear",
        nameFa = "پاستیل ویتامین D3 کودک دیر بر (Dear Bear Vitamin D3 Gummies — ۶۰ عددی)",
        brandMakerFa = "دیر بر (Dear Bear) • داروخانه‌ای ایران (۶۰ عدد)",
        dosageFormFa = "پاستیل جویدنی ویتامین D3",
        ageRangeFa = "کودکان بالای ۳ سال (با توانایی کامل جویدن)",
        photoResId = R.drawable.pack_dearbear_vitd3_gummies_60,
        servingUnitFa = "مقدار IU هر عدد پاستیل مطابق جدول برچسب همان قوطی",
        ingredients =
          listOf(
            PediatricIngredientRow("ویتامین D3 (کوله‌کلسیفرول)", "مطابق برچسب روی قوطی", "کمک به استحکام استخوان و ایمنی در کودکان بزرگ‌تر"),
          ),
        highlightsFa = listOf("فرم پاستیلی کودک‌پسند (۶۰ عدد)", "فقط بالای ۳ سال با نظارت والد", "کاملاً دور از دسترس کودک"),
        howToUseFa = "فقط برای کودکانی که کاملاً قادر به جویدن ایمن هستند و زیر نظر والد؛ مقدار مجاز روزانه را از روی برچسب با داروساز تطبیق دهید.",
        timingFa = "همراه یا پس از وعده اصلی غذا (صبحانه یا ناهار).",
        storageOrSafetyNoteFa = "خطر خفگی در زیر ۳ سال و خطر مصرف بیش‌ازحد به دلیل ظاهر شکلاتی؛ در جای خنک و کاملاً دور از دسترس کودک نگهداری شود.",
        overlapWarningFa = "بسیار مهم: به دلیل ظاهر پاستیلی، ممکن است کودک آن را با خوراکی اشتباه بگیرد؛ با سایر مکمل‌های ویتامین D هم‌زمان نشود.",
        searchAliases = "دیر بر Dear Bear پاستیل ویتامین دی D3 ۶۰ عددی gummies",
      ),
      PediatricPharmacyProductVariant(
        id = "var_vit_adc_vitane_kidsplus",
        nameFa = "قطره ویتامین A+D+C کیدز پلاس ویتان (Vitane Kids Plus ADC — ۳۰ میلی‌لیتر)",
        brandMakerFa = "ویتان (Vitane) • داروخانه‌ای ایران (۳۰ میلی‌لیتر)",
        dosageFormFa = "قطره خوراکی A+D+C",
        ageRangeFa = "شیرخواران و کودکان (طبق برچسب و نظر پزشک)",
        photoResId = R.drawable.pack_vitane_kids_plus_adc_30,
        servingUnitFa = "میزان ویتامین‌های A، D و C در هر دوز مطابق برچسب همان بطری",
        ingredients =
          listOf(
            PediatricIngredientRow("ویتامین A + ویتامین D3 + ویتامین C", "مطابق جدول پشت جعبه", "ترکیب پایه A+D همراه با ویتامین C؛ جدول غلظت چک شود"),
          ),
        highlightsFa = listOf("ترکیب A+D+C", "قطره ۳۰ میلی‌لیتری", "تصویر بسته‌بندی اصلی تأییدشده"),
        howToUseFa = "پیش از مصرف به‌آرامی تکان دهید و مقدار تجویزشده را با قطره‌چکان مدرج همان جعبه بدهید.",
        timingFa = "صبح یا ظهر همراه یا بلافاصله پس از شیر یا غذا.",
        storageOrSafetyNoteFa = "در جای خشک و خنک (زیر ۲۵ درجه) و دور از نور مستقیم نگهداری شود.",
        overlapWarningFa = "به دلیل داشتن ویتامین A و D3، هم‌زمان با قطره A+D یا مولتی‌ویتامین دیگر بدون نظر پزشک مصرف نشود.",
        searchAliases = "ویتان کیدز پلاس Vitane Kids Plus ADC قطره آ د ث ۳۰ میل",
      ),
    )

  val VERIFIED_IRON_VARIANTS: List<PediatricPharmacyProductVariant> =
    listOf(
      PediatricPharmacyProductVariant(
        id = "var_iron_felip_fort",
        nameFa = "قطره آهن لیپوزومال فلیپ فورت کودک های‌هلث (HiHealth Felip Fort Children)",
        brandMakerFa = "های‌هلث (HiHealth) • داروخانه‌ای ایران",
        dosageFormFa = "قطره سوسپانسیون آهن لیپوزومال (مدل Fort)",
        ageRangeFa = "۶ ماه به بالا (طبق برچسب و نظر پزشک)",
        photoResId = R.drawable.pack_hihealth_felip_fort_children,
        servingUnitFa = "مقدار آهن المنتال در هر میلی‌لیتر مطابق برچسب همان بطری",
        ingredients =
          listOf(
            PediatricIngredientRow("آهن لیپوزومال (مدل Fort)", "مطابق جدول پشت جعبه", "غلظت مدل Fort با مدل ساده متفاوت است؛ برچسب را دقیق بخوانید"),
          ),
        highlightsFa = listOf("مدل Fort — تطبیق غلظت الزامی", "آهن لیپوزومال با تحمل گوارشی بهتر", "تصویر بسته‌بندی اصلی تأییدشده"),
        howToUseFa = "بطری را پیش از هر نوبت به‌خوبی تکان دهید و مقدار دقیق تجویزی پزشک را با قطره‌چکان اختصاصی همان جعبه به سمت داخل گونه کودک بدهید.",
        timingFa = "در ساعت ثابت روز؛ رعایت فاصله از شیر و لبنیات به جذب بهتر کمک می‌کند.",
        storageOrSafetyNoteFa = "در دمای زیر ۲۵ درجه، دور از نور و کاملاً دور از دسترس کودک نگهداری شود.",
        overlapWarningFa = "هشدار مدل Fort: غلظت آهن در نسخه‌های Fort بالاتر از قطره‌های ساده است؛ هرگز حجم قطره را بدون تطبیق برچسب برابر نگیرید.",
        searchAliases = "فلیپ فورت های هلث HiHealth Felip Fort قطره آهن لیپوزومال",
      ),
      PediatricPharmacyProductVariant(
        id = "var_iron_adzofer",
        nameFa = "قطره آهن آدزوفر بنیان سلامت کسری (BSK Adzofer Drops — ۳۰ میلی‌لیتر)",
        brandMakerFa = "بنیان سلامت کسری (BSK) • ایران (۳۰ میلی‌لیتر)",
        dosageFormFa = "قطره خوراکی آهن (همراه ویتامین‌ها طبق برچسب)",
        ageRangeFa = "۶ تا ۲۴ ماه (و کودکان با نظر پزشک)",
        photoResId = R.drawable.pack_bsk_adzofer_drops_30,
        servingUnitFa = "میزان آهن و ویتامین‌ها در هر میلی‌لیتر مطابق برچسب همان بطری",
        ingredients =
          listOf(
            PediatricIngredientRow("آهن خوراکی (و ریزمغذی‌های همراه طبق برچسب)", "مطابق جدول پشت جعبه", "پیش از مصرف، وجود ویتامین A/D/زینک روی جدول جعبه را بررسی کنید"),
          ),
        highlightsFa = listOf("قطره ۳۰ میلی‌لیتری BSK", "بررسی هم‌پوشانی با A+D و زینک", "تصویر بسته‌بندی اصلی تأییدشده"),
        howToUseFa = "شیشه را خوب تکان دهید و مقدار تجویزی پزشک را فقط با قطره‌چکان مدرج همان جعبه به سمت داخل گونه بدهید.",
        timingFa = "در ساعت ثابت روز (در صورت داشتن ویتامین‌ها، صبح یا ظهر همراه/پس از غذا طبق دستور داروساز).",
        storageOrSafetyNoteFa = "در جای خشک و خنک (زیر ۲۵ درجه) و کاملاً دور از دسترس کودک نگهداری شود.",
        overlapWarningFa = "در صورت وجود ویتامین A+D یا زینک در جدول ترکیبات جعبه، از مصرف هم‌زمان با قطره A+D یا آهن جداگانه پرهیز شود.",
        searchAliases = "آدزوفر ادزوفر Adzofer BSK بنیان سلامت کسری قطره آهن ۳۰ میل",
      ),
      PediatricPharmacyProductVariant(
        id = "var_iron_liposofer_multi",
        nameFa = "قطره لیپوزوفر مولتی بنیان سلامت کسری (BSK Liposofer Multi — ۳۰ میلی‌لیتر)",
        brandMakerFa = "بنیان سلامت کسری (BSK) • ایران (۳۰ میلی‌لیتر)",
        dosageFormFa = "قطره ترکیبی مولتی‌ویتامین + آهن لیپوزومال",
        ageRangeFa = "۶ تا ۲۴ ماه (طبق برچسب و نظر پزشک)",
        photoResId = R.drawable.pack_bsk_liposofer_multi_drops_30,
        servingUnitFa = "مقدار آهن و ویتامین‌ها در هر میلی‌لیتر مطابق برچسب همان بطری",
        ingredients =
          listOf(
            PediatricIngredientRow("آهن لیپوزومال + مجموعه ویتامین‌های کودک", "مطابق جدول پشت جعبه", "تمایز کامل از لیپوزوفر ساده و فورت: این محصول مولتی‌ویتامین هم دارد"),
          ),
        highlightsFa = listOf("ترکیبی: آهن لیپوزومال + مولتی‌ویتامین", "قطره ۳۰ میلی‌لیتری BSK", "پرهیز از هم‌پوشانی با A+D و آهن جداگانه"),
        howToUseFa = "بطری را پیش از هر نوبت خوب تکان دهید و مقدار دقیق تجویزی را با قطره‌چکان مدرج داخل جعبه اندازه بگیرید.",
        timingFa = "صبح یا ظهر پس از وعده شیر یا غذا (برای کاهش تحریک معده و جلوگیری از اختلال خواب شبانه).",
        storageOrSafetyNoteFa = "در دمای زیر ۲۵ درجه، دور از نور مستقیم و دور از دسترس کودک نگهداری شود.",
        overlapWarningFa = "هشدار هم‌پوشانی: این نسخه Multi است و نباید هم‌زمان با قطره آهن ساده، لیپوزوفر فورت یا قطره A+D بدون نظر پزشک داده شود.",
        searchAliases = "لیپوزوفر مولتی Liposofer Multi BSK بنیان سلامت کسری قطره آهن مولتی ویتامین",
      ),
    )

  val VERIFIED_MULTI_ZINC_CALC_GROWTH_VARIANTS: List<PediatricPharmacyProductVariant> =
    listOf(
      PediatricPharmacyProductVariant(
        id = "var_multi_eurhovital_babyjuice",
        nameFa = "قطره مولتی‌ویتامین بیبی‌جویس یوروویتال (Eurho Vital Baby Juice — ۳۰ میلی‌لیتر)",
        brandMakerFa = "یوروویتال (Eurho Vital) • ایران (۳۰ میلی‌لیتر)",
        dosageFormFa = "قطره خوراکی مولتی‌ویتامین کودک",
        ageRangeFa = "شیرخواران و کودکان (طبق برچسب و نظر پزشک)",
        photoResId = R.drawable.pack_eurhovital_babyjuice_drops_30,
        servingUnitFa = "مقدار ویتامین‌ها در هر دوز مطابق برچسب همان بطری",
        ingredients =
          listOf(
            PediatricIngredientRow("مجموعه ویتامین‌های ضروری کودک", "مطابق جدول پشت جعبه", "وجود و مقدار ویتامین A و D3 را روی جدول بسته بررسی کنید"),
          ),
        highlightsFa = listOf("قطره ۳۰ میلی‌لیتری یوروویتال", "مصرف صبح یا ظهر", "تصویر بسته‌بندی اصلی تأییدشده"),
        howToUseFa = "شیشه را آرام تکان دهید و مقدار تعیین‌شده را فقط با قطره‌چکان اختصاصی داخل جعبه اندازه‌گیری کنید.",
        timingFa = "صبح یا ظهر همراه یا بلافاصله پس از شیر یا غذا.",
        storageOrSafetyNoteFa = "در جای خشک و خنک (زیر ۲۵ درجه) و دور از نور نگهداری شود.",
        overlapWarningFa = "در صورت وجود ویتامین A و D3 در ترکیب، با قطره A+D یا مولتی‌ویتامین دیگر هم‌زمان مصرف نشود.",
        searchAliases = "بیبی جویس بیبی‌جویس یوروویتال Eurho Vital Baby Juice قطره مولتی ویتامین ۳۰ میل",
      ),
      PediatricPharmacyProductVariant(
        id = "var_multi_pediabest_syrup",
        nameFa = "شربت مولتی‌ویتامین کودک پدیابست (PediaBest Multivitamin Syrup — ۱۵۰ میلی‌لیتر)",
        brandMakerFa = "پدیابست (PediaBest) • داروخانه‌ای ایران (۱۵۰ میلی‌لیتر)",
        dosageFormFa = "شربت مولتی‌ویتامین کودکان",
        ageRangeFa = "کودکان بالای ۲ سال (طبق برچسب و نظر پزشک)",
        photoResId = R.drawable.pack_pediabest_multivitamin_syrup_150,
        servingUnitFa = "مقدار هر ویتامین در هر ۵ میلی‌لیتر مطابق برچسب همان بطری",
        ingredients =
          listOf(
            PediatricIngredientRow("مجموعه ویتامین‌های کودک (شربت ۱۵۰ mL)", "مطابق جدول پشت جعبه", "تمایز از قطره مولتی‌ویتامین پدیابست؛ پیمانه و رده سنی را بررسی کنید"),
          ),
        highlightsFa = listOf("شربت ۱۵۰ میلی‌لیتری", "تمایز از قطره شیرخوار پدیابست", "اندازه‌گیری فقط با پیمانه مدرج"),
        howToUseFa = "بطری را پیش از مصرف تکان دهید و مقدار متناسب با سن کودک را تنها با پیمانه یا سرنگ مدرج (نه قاشق خانگی) بدهید.",
        timingFa = "صبح بعد از صبحانه یا ظهر همراه ناهار (پرهیز از مصرف شبانه).",
        storageOrSafetyNoteFa = "در جای خشک و خنک (زیر ۲۵ درجه) و دور از دسترس کودک نگهداری شود.",
        overlapWarningFa = "پیش از مصرف هم‌زمان با سایر شربت‌های مولتی‌ویتامین یا D3، جدول پشت جعبه را با داروساز تطبیق دهید.",
        searchAliases = "پدیابست PediaBest شربت مولتی ویتامین ۱۵۰ میل",
      ),
      PediatricPharmacyProductVariant(
        id = "var_multi_dearbear_gummies",
        nameFa = "پاستیل مولتی‌ویتامین کودک دیر بر (Dear Bear Multivitamin Gummies — ۶۰ عددی)",
        brandMakerFa = "دیر بر (Dear Bear) • داروخانه‌ای ایران (۶۰ عدد)",
        dosageFormFa = "پاستیل جویدنی مولتی‌ویتامین",
        ageRangeFa = "کودکان بالای ۳ سال (با توانایی کامل جویدن)",
        photoResId = R.drawable.pack_dearbear_multivitamin_gummies_60,
        servingUnitFa = "ترکیبات در هر عدد پاستیل مطابق جدول برچسب همان قوطی",
        ingredients =
          listOf(
            PediatricIngredientRow("مجموعه ویتامین‌های کودک (پاستیل جویدنی)", "مطابق جدول پشت قوطی", "میزان ویتامین A، D و زینک هر عدد را پیش از مصرف بررسی کنید"),
          ),
        highlightsFa = listOf("۶۰ عدد پاستیل جویدنی", "فقط بالای ۳ سال با نظارت والد", "دور از دسترس کودک نگهداری شود"),
        howToUseFa = "تنها برای کودکانی که مهارت کامل جویدن دارند و تحت نظارت والد؛ هرگز بیش از تعداد مجاز روزانه روی برچسب داده نشود.",
        timingFa = "صبح یا ظهر پس از وعده اصلی غذا.",
        storageOrSafetyNoteFa = "در زیر ۳ سال خطر خفگی دارد و به دلیل ظاهر شکلاتی باید کاملاً دور از دسترس کودک نگهداری شود.",
        overlapWarningFa = "با سایر مولتی‌ویتامین‌ها یا پاستیل ویتامین D3 دیر بر هم‌زمان نشود تا دریافت اضافی ویتامین‌های محلول در چربی رخ ندهد.",
        searchAliases = "دیر بر Dear Bear پاستیل مولتی ویتامین کودک ۶۰ عددی gummies",
      ),
      PediatricPharmacyProductVariant(
        id = "var_zinc_quatrekids_drops",
        nameFa = "قطره فولات، زینک و ویتامین C کواترکیدز (QuatreKids Folate + Zinc + C — ۳۰ میلی‌لیتر)",
        brandMakerFa = "کواترکیدز (QuatreKids) • داروخانه‌ای ایران (۳۰ میلی‌لیتر)",
        dosageFormFa = "قطره خوراکی فولات + زینک + ویتامین C",
        ageRangeFa = "شیرخواران و کودکان (طبق برچسب و نظر پزشک)",
        photoResId = R.drawable.pack_quatrekids_folate_zinc_c_drops_30,
        servingUnitFa = "مقدار زینک، فولات و ویتامین C در هر دوز مطابق برچسب همان بطری",
        ingredients =
          listOf(
            PediatricIngredientRow("زینک + فولات + ویتامین C", "مطابق جدول پشت جعبه", "فاقد ویتامین A و D؛ اما میزان دقیق زینک روزانه باید کنترل شود"),
          ),
        highlightsFa = listOf("ترکیب فولات، زینک و ویتامین C", "قطره ۳۰ میلی‌لیتری", "فاصله ۱–۲ ساعته از قطره آهن"),
        howToUseFa = "شیشه را آرام تکان دهید و مقدار تجویزی را تنها با قطره‌چکان مدرج همان جعبه اندازه‌گیری کنید.",
        timingFa = "پس از وعده غذایی و با ۱ تا ۲ ساعت فاصله از قطره آهن یا لبنیات زیاد.",
        storageOrSafetyNoteFa = "در جای خشک و خنک (زیر ۲۵ درجه) و دور از نور نگهداری شود.",
        overlapWarningFa = "هم‌زمان با شربت زینک یا مولتی‌ویتامین زینک‌دار دیگر بدون بررسی سقف مجاز روزانه روی مصرف نشود.",
        searchAliases = "کواترکیدز QuatreKids قطره زینک فولات ویتامین سی ۳۰ میل",
      ),
      PediatricPharmacyProductVariant(
        id = "var_calc_coral_citrate",
        nameFa = "شربت کلسیم سیترات و ویتامین D3 کورال (Coral Citrate Calcium + D3 — ۱۸۰ میلی‌لیتر)",
        brandMakerFa = "کورال (Coral) • داروخانه‌ای ایران (۱۸۰ میلی‌لیتر)",
        dosageFormFa = "سوسپانسیون/شربت کلسیم سیترات + D3",
        ageRangeFa = "کودکان (رده سنی و مقدار مطابق برچسب و نظر پزشک)",
        photoResId = R.drawable.pack_coral_citrate_calcium_d3_180,
        servingUnitFa = "مقدار کلسیم المنتال و D3 در هر ۵ میلی‌لیتر مطابق برچسب",
        ingredients =
          listOf(
            PediatricIngredientRow("کلسیم سیترات + ویتامین D3 (و ریزمغذی‌های همراه)", "مطابق جدول پشت جعبه", "حمایت از رشد استخوان؛ بررسی مقدار D3 برای جلوگیری از هم‌پوشانی"),
          ),
        highlightsFa = listOf("بطری ۱۸۰ میلی‌لیتری", "کلسیم سیترات + ویتامین D3", "حداقل ۲ ساعت فاصله از آهن"),
        howToUseFa = "بطری را پیش از هر نوبت به‌خوبی تکان دهید و تنها با پیمانه یا سرنگ مدرج طبق دستور پزشک اندازه بگیرید.",
        timingFa = "ترجیحاً همراه یا پس از غذا و با حداقل ۲ ساعت فاصله از قطره یا شربت آهن.",
        storageOrSafetyNoteFa = "در جای خشک و خنک و دور از دسترس کودک نگهداری شود؛ مصرف اضافی کلسیم بدون نیاز می‌تواند باعث یبوست شود.",
        overlapWarningFa = "کلسیم جذب آهن را کاهش می‌دهد (۲ ساعت فاصله بگذارید)؛ مقدار ویتامین D3 آن را با قطره D3 یا مولتی‌ویتامین جمع‌بندی کنید.",
        searchAliases = "کورال سیترات Coral Citrate شربت کلسیم ویتامین دی ۱۸۰ میل",
      ),
      PediatricPharmacyProductVariant(
        id = "var_calc_osteocare_liquid",
        nameFa = "شربت استئوکر لیکوئید ویتابیوتیکس (Vitabiotics Osteocare Liquid)",
        brandMakerFa = "ویتابیوتیکس (Vitabiotics) • داروخانه‌ای ایران",
        dosageFormFa = "سوسپانسیون مایع کلسیم، منیزیم، زینک و D3",
        ageRangeFa = "کودکان بالای ۳ سال (یا رده سنی درج‌شده روی جعبه با نظر پزشک)",
        photoResId = R.drawable.pack_vitabiotics_osteocare_liquid,
        servingUnitFa = "مقدار کلسیم، منیزیم، زینک و D3 مطابق جدول برچسب همان بطری",
        ingredients =
          listOf(
            PediatricIngredientRow("کلسیم + منیزیم + زینک + ویتامین D3", "مطابق جدول پشت جعبه", "مجموعه استخوان‌ساز؛ جدول پشت جعبه را برای تداخل زینک و D3 بررسی کنید"),
          ),
        highlightsFa = listOf("کلسیم + منیزیم + زینک + D3", "تکان‌دادن کامل پیش از مصرف", "حداقل ۲ ساعت فاصله از آهن"),
        howToUseFa = "بطری را پیش از هر بار مصرف کامل تکان دهید و مقدار تجویزی پزشک را فقط با پیمانه مدرج اندازه بگیرید.",
        timingFa = "همراه یا بلافاصله پس از وعده اصلی غذا (با حداقل ۲ ساعت فاصله از مکمل آهن).",
        storageOrSafetyNoteFa = "در جای خشک و خنک (زیر ۲۵ درجه) و دور از دسترس کودک نگهداری شود.",
        overlapWarningFa = "دارای زینک و ویتامین D3 نیز هست؛ هم‌زمان با شربت زینک یا کلسیم دیگر مصرف نشود و ۲ ساعت با آهن فاصله داشته باشد.",
        searchAliases = "استئوکر استیوکر Osteocare Vitabiotics ویتابیوتیکس شربت کلسیم منیزیم زینک",
      ),
      PediatricPharmacyProductVariant(
        id = "var_growth_argitall_syrup",
        nameFa = "شربت آرژیتال هلث اید (HealthAid Argitall Syrup — ۲۵۰ میلی‌لیتر)",
        brandMakerFa = "هلث اید (HealthAid) • داروخانه‌ای ایران (۲۵۰ میلی‌لیتر)",
        dosageFormFa = "شربت ال-آرژینین و ویتامین‌های رشد",
        ageRangeFa = "کودکان (فقط مطابق رده سنی برچسب و نظر پزشک اطفال)",
        photoResId = R.drawable.pack_healthaid_argitall_syrup_250,
        servingUnitFa = "مقدار ال-آرژینین و ویتامین‌ها در هر پیمانه مطابق برچسب",
        ingredients =
          listOf(
            PediatricIngredientRow("ال-آرژینین + ویتامین‌ها و مواد معدنی", "مطابق جدول پشت جعبه", "مکمل حمایتی تغذیه‌ای؛ جایگزین بررسی پزشکی اختلال رشد نیست"),
          ),
        highlightsFa = listOf("بطری ۲۵۰ میلی‌لیتری", "مصرف فقط با نظر پزشک اطفال", "بررسی هم‌پوشانی با مولتی‌ویتامین"),
        howToUseFa = "بطری را پیش از مصرف تکان دهید و تنها در صورت صلاحدید پزشک اطفال با پیمانه مدرج مطابق جدول سنی روی جعبه مصرف کنید.",
        timingFa = "مطابق دستور پزشک یا بروشور محصول (معمولاً همراه یا پس از وعده غذایی).",
        storageOrSafetyNoteFa = "در جای خشک و خنک نگهداری شود؛ هرگونه نگرانی درباره قد و وزن کودک نیازمند بررسی نمودار رشد توسط پزشک است.",
        overlapWarningFa = "به دلیل وجود ویتامین‌ها و ریزمغذی‌های همراه در بسیاری از شربت‌های رشد، جدول پشت جعبه را برای جلوگیری از هم‌پوشانی با مولتی‌ویتامین چک کنید.",
        searchAliases = "آرژیتال ارژیتال Argitall HealthAid هلث اید شربت ال آرژینین رشد قد ۲۵۰ میل",
      ),
      PediatricPharmacyProductVariant(
        id = "var_growth_smartymax_arginine",
        nameFa = "شربت ال-آرژینین و ال-لیزین اسمارتی‌مکس (SmartyMax Arginine + Lysine — ۱۵۰ میلی‌لیتر)",
        brandMakerFa = "اسمارتی‌مکس (SmartyMax) • داروخانه‌ای ایران (۱۵۰ میلی‌لیتر)",
        dosageFormFa = "شربت آمینواسید و ریزمغذی کودک",
        ageRangeFa = "کودکان (مطابق رده سنی برچسب و نظر پزشک اطفال)",
        photoResId = R.drawable.pack_smartymax_arginine_lysine_150,
        servingUnitFa = "مقدار ال-آرژینین، ال-لیزین و ویتامین‌ها مطابق برچسب",
        ingredients =
          listOf(
            PediatricIngredientRow("ال-آرژینین + ال-لیزین (+ ریزمغذی‌های برچسب)", "مطابق جدول پشت جعبه", "مکمل تغذیه‌ای کودک؛ پایش رشد باید توسط پزشک انجام شود"),
          ),
        highlightsFa = listOf("شربت ۱۵۰ میلی‌لیتری", "ال-آرژینین و ال-لیزین", "تصویر بسته‌بندی اصلی تأییدشده"),
        howToUseFa = "پیش از مصرف تکان دهید و دوز متناسب با سن کودک را تنها با پیمانه یا سرنگ مدرج و طبق نظر پزشک یا داروساز بدهید.",
        timingFa = "طبق توصیه پزشک یا برچسب محصول (ترجیحاً روزانه در ساعت ثابت).",
        storageOrSafetyNoteFa = "در جای خشک و خنک (زیر ۲۵ درجه) و دور از دسترس کودک نگهداری شود.",
        overlapWarningFa = "هم‌زمان با سایر شربت‌های آرژینین (مانند آرژیتال) یا مولتی‌ویتامین‌های هم‌پوشان بدون بررسی داروساز مصرف نشود.",
        searchAliases = "اسمارتی مکس اسمارتی‌مکس SmartyMax آرژینین لیزین Arginine Lysine ۱۵۰ میل",
      ),
    )

  val VERIFIED_PROBIOTIC_VARIANTS: List<PediatricPharmacyProductVariant> =
    listOf(
      PediatricPharmacyProductVariant(
        id = "var_prob_yomogi_caps",
        nameFa = "کپسول پروبیوتیک یوموگی ۲۵۰ میلی‌گرم (Yomogi 250 mg — ۲۰ عددی)",
        brandMakerFa = "آردی‌پارم / عرضه داروخانه‌ای ایران (۲۰ کپسول)",
        dosageFormFa = "کپسول مخمر ساکارومایسس بولاردی ۲۵۰ mg",
        ageRangeFa = "کودکان و بزرگسالان (فقط مطابق رده سنی برچسب و نظر پزشک)",
        photoResId = R.drawable.pack_yomogi_250mg_20_caps,
        servingUnitFa = "در هر ۱ کپسول ۲۵۰ میلی‌گرمی",
        elementalPerMlFa = "۲۵۰ mg ساکارومایسس بولاردی در ۱ کپسول",
        ingredients =
          listOf(
            PediatricIngredientRow("مخمر زنده ساکارومایسس بولاردی (Saccharomyces boulardii)", "۲۵۰ میلی‌گرم", "کمک به مدیریت اسهال حاد و اسهال ناشی از آنتی‌بیوتیک با نظر پزشک"),
          ),
        highlightsFa = listOf("بسته ۲۰ عددی ۲۵۰ mg", "خطر بلع کپسول در کودک خردسال", "منع در نقص ایمنی/کاتتر وریدی مرکزی"),
        howToUseFa = "در کودکانی که قادر به بلع کپسول نیستند، محتویات کپسول تنها در صورت تأیید پزشک/بروشور در مقدار کمی مایع یا غذای خنک/ولرم (نه داغ) مخلوط شود.",
        timingFa = "مطابق دستور پزشک؛ در مایع داغ (>۵۰°C) یا بسیار سرد مخلوط نشود.",
        storageOrSafetyNoteFa = "هشدار حیاتی: در بیماران با نقص ایمنی شدید، نوزادان نارس یا دارای کاتتر وریدی مرکزی به دلیل خطر فونژمی ممنوع است؛ در دمای اتاق زیر ۲۵ درجه نگهداری شود.",
        overlapWarningFa = "هم‌زمان با داروهای ضدقارچ خوراکی اثر یوموگی کاهش می‌یابد؛ در اسهال همراه با کم‌آبی، ORS اولویت اصلی است.",
        searchAliases = "یوموگی Yomogi ساکارومایسس بولاردی ۲۵۰ کپسول اسهال پروبیوتیک",
      ),
      PediatricPharmacyProductVariant(
        id = "var_prob_wellgut_eczema",
        nameFa = "پروبیوتیک ول‌گات اگزما پروزیست (Prozist Wellgut Eczema)",
        brandMakerFa = "زیست‌تخمیر / پروزیست (Prozist) • ایران",
        dosageFormFa = "ساشه/مکمل پروبیوتیک اختصاصی پوست آتوپیک",
        ageRangeFa = "کودکان (رده سنی و نحوه مصرف مطابق برچسب و نظر پزشک)",
        photoResId = R.drawable.pack_prozist_wellgut_eczema,
        servingUnitFa = "سویه و شمارش CFU در هر دوز مطابق برچسب همان جعبه",
        ingredients =
          listOf(
            PediatricIngredientRow("سویه‌های پروبیوتیک اختصاصی حمایت از درماتیت آتوپیک", "مطابق جدول پشت جعبه", "مکمل حمایتی در کنار مرطوب‌کننده و درمان پزشک؛ جایگزین داروی تجویزی نیست"),
          ),
        highlightsFa = listOf("محصول پروزیست / زیست‌تخمیر", "تصویر بسته‌بندی اصلی تأییدشده", "حفظ فاصله از مایع داغ و آنتی‌بیوتیک"),
        howToUseFa = "محتوای هر دوز را طبق بروشور در مایع یا غذای خنک/ولرم (زیر ۳۷ درجه) حل کرده و بلافاصله مصرف شود.",
        timingFa = "روزانه در ساعت ثابت همراه یا پس از غذا؛ ۲ تا ۳ ساعت فاصله از آنتی‌بیوتیک.",
        storageOrSafetyNoteFa = "شرایط دمایی (یخچال یا زیر ۲۵ درجه) را دقیقاً از روی جعبه بررسی کنید؛ در نوزاد نارس یا نقص ایمنی فقط با نظر پزشک.",
        overlapWarningFa = "مکمل حمایتی است و جایگزین درمان موضعی یا ارزیابی پزشک در اگزمای شدید/عفونی نمی‌شود.",
        searchAliases = "ول گات ول‌گات اگزما پروزیست زیست تخمیر Prozist Wellgut Eczema پروبیوتیک",
      ),
      PediatricPharmacyProductVariant(
        id = "var_prob_wellgut_gg",
        nameFa = "پروبیوتیک ول‌گات جی‌جی پروزیست (Prozist Wellgut GG)",
        brandMakerFa = "زیست‌تخمیر / پروزیست (Prozist) • ایران",
        dosageFormFa = "مکمل پروبیوتیک حاوی سویه LGG",
        ageRangeFa = "کودکان (رده سنی و نحوه مصرف مطابق برچسب و نظر پزشک)",
        photoResId = R.drawable.pack_prozist_wellgut_gg,
        servingUnitFa = "شمارش CFU سویه لاکتوباسیلوس رامنوسوس GG مطابق برچسب",
        ingredients =
          listOf(
            PediatricIngredientRow("لاکتوباسیلوس رامنوسوس GG (LGG)", "مطابق جدول پشت جعبه", "سویه شناخته‌شده برای حمایت گوارشی و دوره پس از آنتی‌بیوتیک"),
          ),
        highlightsFa = listOf("سویه اختصاصی LGG", "محصول پروزیست / زیست‌تخمیر", "۲ تا ۳ ساعت فاصله از آنتی‌بیوتیک"),
        howToUseFa = "مطابق بروشور همان بسته در مایع یا غذای ولرم/خنک (زیر ۳۷ درجه) مخلوط کرده و بلافاصله به کودک بدهید.",
        timingFa = "همراه یا پس از وعده غذایی؛ حداقل ۲ تا ۳ ساعت فاصله از آنتی‌بیوتیک خوراکی.",
        storageOrSafetyNoteFa = "دمای نگهداری درج‌شده روی جعبه را رعایت کنید؛ در نوزادان نارس یا کودکان دارای نقص ایمنی تنها با تأیید پزشک.",
        searchAliases = "ول گات ول‌گات جی جی پروزیست زیست تخمیر Prozist Wellgut GG LGG پروبیوتیک",
      ),
    )

  val VERIFIED_OMEGA3_VARIANTS: List<PediatricPharmacyProductVariant> =
    listOf(
      PediatricPharmacyProductVariant(
        id = "var_omega3_eurhovital_kids_zink",
        nameFa = "شربت امگا-۳ + زینک کودک یوروویتال (Eurho Vital Omega-3 + Zink Kids — ۲۰۰ میلی‌لیتر)",
        brandMakerFa = "یوروویتال (Eurho Vital) • ایران (۲۰۰ میلی‌لیتر)",
        dosageFormFa = "شربت امگا-۳ (EPA/DHA) + زینک و ویتامین‌ها",
        ageRangeFa = "کودکان بالای ۲ تا ۳ سال (طبق برچسب و نظر پزشک)",
        photoResId = R.drawable.pack_eurhovital_omega3_zink_kids_200,
        servingUnitFa = "مقدار EPA، DHA و زینک در هر پیمانه مطابق برچسب همان بطری",
        openedShelfLifeFa = "پس از باز شدن: نگهداری در یخچال طبق برچسب",
        ingredients =
          listOf(
            PediatricIngredientRow("اسیدهای چرب امگا-۳ (DHA + EPA)", "مطابق جدول پشت جعبه", "حمایت از تکامل مغزی و بینایی کودک"),
            PediatricIngredientRow("زینک (روی) + ویتامین‌های همراه", "مطابق جدول پشت جعبه", "نیازمند بررسی هم‌پوشانی با شربت زینک یا مولتی‌ویتامین"),
          ),
        highlightsFa = listOf("بطری ۲۰۰ میلی‌لیتری", "امگا-۳ همراه با زینک", "نگهداری در یخچال پس از باز شدن"),
        howToUseFa = "بطری را پیش از مصرف تکان دهید و مقدار متناسب با سن کودک را با پیمانه یا سرنگ مدرج بدهید.",
        timingFa = "همراه یا بلافاصله پس از ناهار یا شام (با فاصله از قطره/شربت آهن به دلیل وجود زینک).",
        storageOrSafetyNoteFa = "پس از باز شدن در بطری، در یخچال نگهداری شود تا روغن ماهی اکسید نشود.",
        overlapWarningFa = "در آلرژی به ماهی ممنوع است؛ به دلیل داشتن زینک (و احتمال وجود ویتامین‌های دیگر روی برچسب)، هم‌زمان با شربت زینک جداگانه مصرف نشود.",
        searchAliases = "یوروویتال امگا ۳ زینک Eurho Vital Omega 3 Zink Kids ۲۰۰ میل",
      ),
      PediatricPharmacyProductVariant(
        id = "var_omega3_liposomeg",
        nameFa = "شربت امگا-۳ لیپوزومال لیپوزومگ نواهلث (NovaHealth Liposomeg — ۱۲۰ میلی‌لیتر)",
        brandMakerFa = "نواهلث (NovaHealth) • داروخانه‌ای ایران (۱۲۰ میلی‌لیتر)",
        dosageFormFa = "شربت امگا-۳ لیپوزومال",
        ageRangeFa = "کودکان بالای ۲ تا ۳ سال (طبق برچسب و نظر پزشک)",
        photoResId = R.drawable.pack_novahealth_liposomeg_omega3_120,
        servingUnitFa = "مقدار DHA و EPA در هر پیمانه مطابق برچسب همان بطری",
        openedShelfLifeFa = "پس از باز شدن: نگهداری در یخچال طبق برچسب",
        ingredients =
          listOf(
            PediatricIngredientRow("امگا-۳ لیپوزومال (DHA + EPA)", "مطابق جدول پشت جعبه", "فرمولاسیون لیپوزومال برای کاهش طعم و بوی ماهی و جذب بهتر"),
          ),
        highlightsFa = listOf("فرمول لیپوزومال ۱۲۰ میلی‌لیتری", "طعم ملایم‌تر برای کودک", "تصویر بسته‌بندی اصلی تأییدشده"),
        howToUseFa = "پیش از هر نوبت به‌آرامی تکان دهید و مقدار تجویزی متناسب با سن را تنها با پیمانه مدرج اندازه بگیرید.",
        timingFa = "یک‌بار در روز همراه یا بلافاصله پس از وعده اصلی غذا.",
        storageOrSafetyNoteFa = "پس از باز شدن در یخچال نگهداری و در مهلت درج‌شده روی برچسب مصرف شود.",
        overlapWarningFa = "در آلرژی به ماهی منع مصرف دارد؛ هم‌زمان با سایر مکمل‌های امگا-۳ مصرف نشود.",
        searchAliases = "لیپوزومگ نواهلث NovaHealth Liposomeg شربت امگا ۳ لیپوزومال ۱۲۰ میل",
      ),
    )
}
