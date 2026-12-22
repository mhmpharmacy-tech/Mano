package com.example.ui.components

import com.example.R

/**
 * Iranian pharmacy pediatric hygiene product catalog (diaper barrier creams, gentle syndet
 * shampoos, pediatric toothpastes, isotonic saline 0.9%, and food-safe bottle cleansers).
 * Every product lists key active ingredients (INCI/concentrations), safe usage, and explicit
 * clinical cautions (e.g., no OTC potent topical steroids under diapers, no talc, no ear swabs).
 */
object PediatricHygieneCatalogData {

  val HYGIENE_DIAPER_BARRIER =
    PediatricSupplementUsageGuide(
      formsBadgeFa = "کرم محافظ پای کودک (ایروکس، آردن، هیدرودرم، اینستاهیل، سیوند)",
      timingHeadlineFa = "در هر تعویض پوشک روی پوست کاملاً خشک + نوبت‌های کوتاه هواخوری روزانه",
      timingDetailsFa =
        "پس از شست‌وشوی ملایم با آب ولرم و خشک‌کردن ضربه‌ای با حوله نخی، لایه‌ای نازک از کرم زینک اکساید بدون عطر ایجاد سد فیزیکی در برابر رطوبت و آنزیم‌های ادرار و مدفوع می‌کند.",
      variants =
        listOf(
          PediatricPharmacyProductVariant(
            id = "hyg_irox_diaper",
            nameFa = "کرم محافظ پای کودک ایروکس (Irox Diaper Cream)",
            brandMakerFa = "ایران آوندفر • ایران",
            dosageFormFa = "کرم محافظ تیوبی",
            ageRangeFa = "بدو تولد تا ۳ سال",
            photoResId = R.drawable.img_hyg_diaper_cream,
            servingUnitFa = "ترکیبات فعال کلیدی در فرمولاسیون",
            ingredients =
              listOf(
                PediatricIngredientRow("زینک اکساید (Zinc Oxide)", "درصد وابسته به فرآورده؛ برچسب دقیق بررسی شود", "سد فیزیکی ضد رطوبت و ضد التهاب"),
                PediatricIngredientRow("عصاره کالاندولا و بیزابولول", "عصاره گیاهی استاندارد", "التیام قرمزی و سوزش پوست حساس"),
                PediatricIngredientRow("دکسپانتنول (ویتامین B5)", "ملایم و ترمیم‌کننده", "کمک به بازسازی سد پوستی"),
                PediatricIngredientRow("روغن جوانه گندم و موم زنبور", "پایه محافظ نرم‌کننده", "کاهش اصطکاک پوشک بدون بستن منافذ"),
              ),
            highlightsFa = listOf("فاقد پارابن و کورتون", "مناسب پوست حساس", "بدون پودر تالک"),
            howToUseFa =
              "پس از شست‌وشو و خشک‌کردن کامل پوست، لایه نازک و یکنواخت در ناحیه پوشک و چین‌ها بزنید؛ نیاز به ماساژ شدید نیست.",
            timingFa = "در هر نوبت تعویض پوشک و به‌ویژه پیش از خواب شبانه.",
            storageOrSafetyNoteFa =
              "در دمای اتاق زیر ۳۰ درجه و دور از گرما نگهداری شود؛ در صورت قرمزی شدید با دانه‌های حاشیه‌دار بیش از ۳ روز به پزشک مراجعه شود.",
            overlapWarningFa = "هشدار: هرگز با پمادهای کورتونی قوی (مثل بتامتازون/تریامسینولون) یا پودر تالک ترکیب نشود.",
            searchAliases = "ایروکس Irox کرم سوختگی پا زینک اکساید کالاندولا پوشک",
          ),
          PediatricPharmacyProductVariant(
            id = "hyg_ardene_diaper",
            nameFa = "کرم محافظ پای کودک آردن بیبی (Ardene Baby)",
            brandMakerFa = "لابراتوار پارس حیان • ایران",
            dosageFormFa = "کرم محافظ تیوبی",
            ageRangeFa = "بدو تولد تا ۳ سال",
            photoResId = R.drawable.img_hyg_diaper_cream,
            servingUnitFa = "ترکیبات فعال کلیدی در فرمولاسیون",
            ingredients =
              listOf(
                PediatricIngredientRow("زینک اکساید میکرونایز", "درصد وابسته به فرآورده؛ برچسب دقیق بررسی شود", "محافظت یکنواخت بدون ایجاد سفیدک سفت"),
                PediatricIngredientRow("آلانتوئین و شی‌باتر", "مرطوب‌کننده التیام‌بخش", "کاهش خارش و خشکی پوست نوزاد"),
                PediatricIngredientRow("روغن بادام شیرین و ویتامین E", "آنتی‌اکسیدان و نرم‌کننده", "تغذیه سد لیپیدی پوست"),
              ),
            highlightsFa = listOf("فاقد عطر و اسانس", "بدون پارابن و الکل", "بافت سبک و قابل شست‌وشو"),
            howToUseFa =
              "روی پوست تمیز و کاملاً خشک در ناحیه پوشک بمالید؛ هنگام پاک‌کردن بعدی با آب ولرم و بدون سایش شدید تمیز کنید.",
            timingFa = "در هر تعویض پوشک و پس از هر بار اجابت مزاج.",
            storageOrSafetyNoteFa =
              "مناسب پیشگیری روزمره از ادرارسوختگی؛ در صورت ترشح چرکی یا زخم باز، بررسی پزشک الزامی است.",
            overlapWarningFa = "پرهیز از دستمال مرطوب الکلی/عطردار پیش از زدن کرم محافظ.",
            searchAliases = "آردن Ardene Baby کرم پای کودک سوختگی پوشک زینک",
          ),
          PediatricPharmacyProductVariant(
            id = "hyg_hydroderm_diaper",
            nameFa = "کرم سوختگی پای هیدرودرم بیبی (Hydroderm Baby)",
            brandMakerFa = "لابراتوار پارس حیان • ایران",
            dosageFormFa = "کرم محافظ پری‌بیوتیک",
            ageRangeFa = "بدو تولد تا ۳ سال",
            photoResId = R.drawable.img_hyg_diaper_cream,
            servingUnitFa = "ترکیبات فعال کلیدی در فرمولاسیون",
            ingredients =
              listOf(
                PediatricIngredientRow("زینک اکساید (Zinc Oxide)", "درصد وابسته به فرآورده؛ برچسب دقیق بررسی شود", "عایق تنفس‌پذیر در برابر ادرار و مدفوع"),
                PediatricIngredientRow("کمپلکس پری‌بیوتیک (Bioecolia)", "حمایت از میکروبیوم پوست", "کمک به کاهش رشد باکتری‌ها و قارچ‌های فرصت‌طلب"),
                PediatricIngredientRow("عصاره کالاندولا و پانتنول", "ضد التهاب ملایم", "تسریع ترمیم پوست ملتهب"),
              ),
            highlightsFa = listOf("حاوی پری‌بیوتیک پوستی", "فاقد لانولین و پارابن", "بدون کورتون"),
            howToUseFa =
              "لایه نازک و یکدست روی پوست خشک پوشک قرار دهید و روزانه چند نوبت کوتاه اجازه هواخوری بدون پوشک بدهید.",
            timingFa = "در هر تعویض پوشک (به‌ویژه در دوره دندان‌درآوردن یا اسهال خفیف).",
            storageOrSafetyNoteFa =
              "پس از باز شدن در تیوب محکم بسته شود؛ برای عفونت قارچی تاییدشده جایگزین ضدقارچ تجویزی پزشک نیست.",
            searchAliases = "هیدرودرم Hydroderm Baby کرم سوختگی پوشک پری بیوتیک",
          ),
        ) + PediatricHygieneExtendedCatalogData.EXTENDED_DIAPER_VARIANTS,
    )

  val HYGIENE_BATH_SHAMPOO =
    PediatricSupplementUsageGuide(
      formsBadgeFa = "شامپو، سیندت، لوسیون و گره‌بازکن (فیروز، هیدرودرم، سیوند، ایروکس، الیوکس)",
      timingHeadlineFa = "حمام کوتاه ۵ تا ۱۰ دقیقه‌ای با آب ولرم ۳۷ درجه (۲ تا ۳ بار در هفته)",
      timingDetailsFa =
        "شوینده‌های سندت (Syndet) بدون سولفات و با pH خنثی حدود ۵٫۵ سد چربی پوست نوزاد را حفظ می‌کنند. ظرف ۳ دقیقه پس از خشک‌کردن ملایم، مرطوب‌کننده بدون عطر بزنید.",
      variants =
        listOf(
          PediatricPharmacyProductVariant(
            id = "hyg_firooz_shampoo",
            nameFa = "شامپو بچه فیروز (Firooz Baby Shampoo)",
            brandMakerFa = "گروه بهداشتی فیروز • ایران",
            dosageFormFa = "شامپو مایع بدون اشک",
            ageRangeFa = "نوزادی تا ۶ سال+",
            photoResId = R.drawable.img_hyg_bath_shampoo,
            servingUnitFa = "ترکیبات کلیدی و مشخصات ایمنی",
            ingredients =
              listOf(
                PediatricIngredientRow("سورفکتانت‌های ملایم آمفوتریک", "فرمول بدون سوزش چشم", "پاکسازی ملایم پوست سر بدون تحریک چشم"),
                PediatricIngredientRow("گلیسیرین گیاهی", "مرطوب‌کننده پایه", "کاهش خشکی مو و پوست سر کودک"),
                PediatricIngredientRow("pH تنظیم‌شده کودک", "حدود ۵٫۵ تا ۶٫۵", "سازگار با سد طبیعی پوست نوزاد"),
              ),
            highlightsFa = listOf("بدون اشک", "فاقد الکل و رنگ تحریک‌کننده", "در دسترس در تمام داروخانه‌ها"),
            howToUseFa =
              "مقدار بسیار کمی را روی موی خیس کودک با نوک انگشتان به‌آرامی کف کنید و با آب ولرم ۳۷ درجه کامل آبکشی نمایید.",
            timingFa = "۲ تا ۳ نوبت در هفته برای نوزاد؛ در کودکان پرتحرک حسب نیاز.",
            storageOrSafetyNoteFa =
              "در نوزادان دارای اگزمای شدید یا خشکی پوست، استفاده از شوینده‌های سندت بدون اسانس (هیدرودرم/بیبی فرست) ارجح است.",
            searchAliases = "فیروز Firooz شامپو بچه نوزاد بدون اشک حمام",
          ),
          PediatricPharmacyProductVariant(
            id = "hyg_hydroderm_wash",
            nameFa = "شامپو سر و بدن هیدرودرم بیبی (Hydroderm Baby 2-in-1)",
            brandMakerFa = "لابراتوار پارس حیان • ایران",
            dosageFormFa = "شوینده سندت پمپی",
            ageRangeFa = "بدو تولد تا ۶ سال",
            photoResId = R.drawable.img_hyg_bath_shampoo,
            servingUnitFa = "ترکیبات کلیدی و مشخصات ایمنی",
            ingredients =
              listOf(
                PediatricIngredientRow("پایه سندت بدون سولفات (SLS/SLES-Free)", "سورفکتانت بسیار ملایم", "پاکسازی بدون خشک‌کردن سد پوستی"),
                PediatricIngredientRow("عصاره بابونه و جو دوسر (Oat)", "ضد خارش و التیام‌بخش", "مناسب پوست خشک و مستعد اگزما"),
                PediatricIngredientRow("پانتنول (پروویتامین B5)", "آبرسان و نرم‌کننده", "تقویت نرمی پوست و موی ظریف"),
                PediatricIngredientRow("pH فیزیولوژیک پوست", "۵٫۵ بدون صابون", "حفظ اسید مانتل محافظ پوست نوزاد"),
              ),
            highlightsFa = listOf("فاقد سولفات و صابون", "فاقد پارابن", "مناسب پوست خشک و حساس"),
            howToUseFa =
              "۱ پمپ در کف دست یا اسفنج نرم نوزادی بریزید، بدن و سر کودک را ملایم بشویید و ظرف ۳ دقیقه پس از خشک‌کردن لوسیون بزنید.",
            timingFa = "۲ تا ۳ بار در هفته در حمام ۵ تا ۱۰ دقیقه‌ای با آب ولرم.",
            storageOrSafetyNoteFa =
              "تا پیش از افتادن کامل بند ناف، حمام اسفنجی انجام شود و روی بند ناف الکل، بتادین یا پودر زده نشود.",
            searchAliases = "هیدرودرم Hydroderm Baby شامپو سر و بدن سندت بدون سولفات اگزما",
          ),
          PediatricPharmacyProductVariant(
            id = "hyg_babyfirst_wash",
            nameFa = "شامپو سر و بدن ملایم بیبی فرست (Baby First — سی‌گل)",
            brandMakerFa = "لابراتوار اخوی (سی‌گل) • ایران",
            dosageFormFa = "شوینده ملایم پمپی",
            ageRangeFa = "بدو تولد تا ۶ سال",
            photoResId = R.drawable.img_hyg_bath_shampoo,
            servingUnitFa = "ترکیبات کلیدی و مشخصات ایمنی",
            ingredients =
              listOf(
                PediatricIngredientRow("شوینده غیرصابونی بدون اشک", "هیپوآلرژنیک (ضد حساسیت)", "مناسب شست‌وشوی روزمره پوست حساس"),
                PediatricIngredientRow("عصاره آلوئه‌ورا و کالاندولا", "مرطوب‌کننده و آرامش‌بخش", "کاهش قرمزی پس از حمام"),
                PediatricIngredientRow("گلیسیرین و ویتامین E", "حفظ رطوبت پوست", "جلوگیری از کشیدگی و پوسته‌ریزی"),
              ),
            highlightsFa = listOf("ضد حساسیت", "فاقد پارابن و صابون", "بدون سوزش چشم"),
            howToUseFa =
              "مقدار کم روی پوست مرطوب ماساژ ملایم داده شود و با آب ولرم شسته شود؛ از تماس طولانی کف با پوست خشک پرهیز شود.",
            timingFa = "در نوبت‌های حمام کودک (۲ تا ۳ بار در هفته در شیرخوار).",
            storageOrSafetyNoteFa =
              "هرگز کودک را حتی یک لحظه در وان تنها نگذارید و دمای آب را با پشت مچ دست تست کنید.",
            searchAliases = "بیبی فرست Baby First سی گل شامپو بدن کودک نوزاد",
          ),
        ) + PediatricHygieneExtendedCatalogData.EXTENDED_BATH_SKIN_VARIANTS,
    )

  val HYGIENE_ORAL_TEETH =
    PediatricSupplementUsageGuide(
      formsBadgeFa = "خمیردندان، مسواک کودک و محافظ (فیروز، سی‌گل، بیبی‌لند)",
      timingHeadlineFa = "روزی ۲ بار (صبح و به‌ویژه شب پیش از خواب پس از آخرین وعده)",
      timingDetailsFa =
        "طبق راهنمای AAPD و AAP، با رویش اولین دندان شیری تا ۳ سالگی مقدار خمیردندان فلورایددار در حد «یک دانه برنج» و از ۳ تا ۶ سالگی «یک نخود کوچک» با نظارت والدین توصیه می‌شود.",
      variants =
        listOf(
          PediatricPharmacyProductVariant(
            id = "hyg_firooz_toothpaste",
            nameFa = "خمیردندان ژله‌ای کودک فیروز (Firooz Kids Toothpaste)",
            brandMakerFa = "گروه بهداشتی فیروز • ایران",
            dosageFormFa = "خمیردندان ژله‌ای تیوبی",
            ageRangeFa = "۱ تا ۶ سال",
            photoResId = R.drawable.img_hyg_oral_teeth,
            servingUnitFa = "ترکیبات کلیدی در فرمولاسیون",
            ingredients =
              listOf(
                PediatricIngredientRow("فلوراید کودک (سدیم فلوراید)", "حدود ۵۰۰ ppm (طبق نوع بسته‌بندی)", "مقاوم‌سازی مینای دندان شیری در برابر پوسیدگی"),
                PediatricIngredientRow("زایلیتول (Xylitol)", "شیرین‌کننده غیرپوسیدگی‌زا", "کاهش باکتری‌های مولد پوسیدگی و طعم ملایم"),
                PediatricIngredientRow("سیلیکای بسیار نرم بدون SLS", "پاک‌کننده غیرساینده", "تمیزکردن پلاک بدون آسیب به مینای نازک شیری"),
              ),
            highlightsFa = listOf("فاقد شکر و SLS", "طعم ملایم کودک‌پسند", "سازگار با مسواک بسیار نرم"),
            howToUseFa =
              "زیر ۳ سال فقط به اندازه یک دانه برنج و از ۳ تا ۶ سال به اندازه یک نخود روی مسواک نرم بگذارید و به کودک آموزش دهید کف اضافی را تف کند.",
            timingFa = "روزی ۲ بار (صبح و شب درست پیش از خواب).",
            storageOrSafetyNoteFa =
              "تیوب خمیردندان را دور از دسترس کودک بگذارید تا به عنوان خوراکی بلعیده نشود.",
            overlapWarningFa = "در صورت مصرف قطره فلوراید، مقدار خمیردندان را با دندانپزشک اطفال هماهنگ کنید.",
            searchAliases = "فیروز خمیردندان کودک مسواک فلوراید دندان شیری",
          ),
          PediatricPharmacyProductVariant(
            id = "hyg_seagull_toothpaste",
            nameFa = "ژل دندان نوزاد و خمیردندان بیبی فرست / سی‌گل (Baby First)",
            brandMakerFa = "لابراتوار اخوی (سی‌گل) • ایران",
            dosageFormFa = "ژل دندان / خمیردندان",
            ageRangeFa = "۶ ماه تا ۶ سال (دو فرمول مجزا)",
            photoResId = R.drawable.img_hyg_oral_teeth,
            servingUnitFa = "ترکیبات کلیدی در فرمولاسیون",
            ingredients =
              listOf(
                PediatricIngredientRow("زایلیتول (Xylitol)", "کمک به تعادل pH دهان", "ایمن در صورت بلع تصادفی در شیرخواران"),
                PediatricIngredientRow("فلوراید طبق رده سنی", "۰ ppm (زیر ۲ سال) یا ۵۰۰–۱۰۰۰ ppm (۳–۶ سال)", "انتخاب نسخه فلورایددار از اولین دندان طبق نظر دندانپزشک"),
                PediatricIngredientRow("عصاره بابونه و آلوئه‌ورا", "التیام‌بخش لثه", "ملایم در دوره رویش دندان‌های شیری"),
              ),
            highlightsFa = listOf("فاقد پارابن، شکر و SLS", "مناسب مسواک انگشتی سیلیکونی", "فاقد رنگ مصنوعی"),
            howToUseFa =
              "پیش از رویش دندان لثه را با گاز مرطوب پاک کنید؛ پس از رویش دندان‌ها روزی ۲ بار با مسواک انگشتی یا کودک مسواک بزنید.",
            timingFa = "صبح و شب پیش از خواب؛ پس از مسواک شبانه فقط آب داده شود.",
            storageOrSafetyNoteFa =
              "هرگز کودک را با شیشه‌شیر یا آبمیوه نخوابانید؛ این مهم‌ترین عامل پوسیدگی زودرس دندان‌های شیری است.",
            searchAliases = "سی گل بیبی فرست Seagull Baby First خمیردندان ژل دندان نوزاد زایلیتول",
          ),
        ) + PediatricHygieneExtendedCatalogData.EXTENDED_ORAL_TEETH_VARIANTS,
    )

  val HYGIENE_NOSE_EYE_EAR =
    PediatricSupplementUsageGuide(
      formsBadgeFa = "سرم کلرید سدیم ۰٫۹٪ (داروپخش، سینادارو، رینوسالتین)",
      timingHeadlineFa = "۱ تا ۲ قطره یا ۱ پاف ملایم در هر سوراخ بینی، پیش از شیر خوردن یا خواب",
      timingDetailsFa =
        "محلول ایزوتونیک کلرید سدیم ۰٫۹٪ فاقد داروی منقبض‌کننده عروق است، مخاط بینی شیرخوار را مرطوب می‌کند و تنفس هنگام شیر خوردن را آسان می‌سازد.",
      variants =
        listOf(
          PediatricPharmacyProductVariant(
            id = "hyg_saline_drops",
            nameFa = "قطره بینی کلرید سدیم ۰٫۹٪ استریل (داروپخش / سینادارو)",
            brandMakerFa = "داروپخش / سینادارو • ایران",
            dosageFormFa = "قطره استریل بینی",
            ageRangeFa = "از بدو تولد تا ۶ سال+",
            photoResId = R.drawable.img_hyg_nose_eye_ear,
            servingUnitFa = "ترکیبات در هر ۱ میلی‌لیتر محلول",
            ingredients =
              listOf(
                PediatricIngredientRow("سدیم کلراید (Sodium Chloride)", "۹ میلی‌گرم (۰٫۹٪ ایزوتونیک)", "رقیق‌کردن ترشحات بینی بدون سوزش مخاط"),
                PediatricIngredientRow("آب مقطر استریل (Water for Injection)", "تا حجم ۱ میلی‌لیتر", "فاقد داروی ضداحتقان و ایمن برای نوزاد"),
              ),
            highlightsFa = listOf("فاقد دارو و ضداحتقان", "ایمن از روز اول تولد", "قابل استفاده چندبار در روز"),
            howToUseFa =
              "۱ تا ۲ قطره در هر سوراخ بینی بچکانید، ۳۰ ثانیه صبر کنید و در صورت انسداد واضح با پوآر سیلیکونی تمیز به‌آرامی ترشحات را بکشید.",
            timingFa = "۱۰ دقیقه پیش از شیردهی و پیش از خواب شبانه.",
            storageOrSafetyNoteFa =
              "پس از باز شدن در بطری طبق مهلت روی جعبه (معمولاً ۳۰ روز یا ویال تک‌دوز) مصرف شود؛ نوک قطره‌چکان به داخل بینی نخورد.",
            overlapWarningFa = "هشدار: از قطره‌های ضداحتقان بزرگسالان (فنیل‌افرین/اکسی‌متازولین) در نوزادان خودسرانه استفاده نشود.",
            searchAliases = "کلرید سدیم نرمال سالین داروپخش سینادارو قطره بینی نوزاد گرفتگی بینی",
          ),
          PediatricPharmacyProductVariant(
            id = "hyg_saline_spray",
            nameFa = "اسپری بینی ایزوتونیک کودک (رینوسالتین / نوزالین / سپتومار)",
            brandMakerFa = "تولید داروخانه‌ای استاندارد • ایران",
            dosageFormFa = "اسپری میست ملایم بینی",
            ageRangeFa = "شیرخواران ۶ ماه+ و کودکان (نسخه نوزادی از تولد)",
            photoResId = R.drawable.img_hyg_nose_eye_ear,
            servingUnitFa = "ترکیبات در محلول اسپری",
            ingredients =
              listOf(
                PediatricIngredientRow("محلول ایزوتونیک کلرید سدیم / آب دریای تصفیه‌شده", "۰٫۹٪ ایزوتونیک", "شست‌وشوی یکنواخت مخاط بینی با فشار بسیار ملایم"),
                PediatricIngredientRow("نازل ایمن کودک (Micro-Diffuser)", "طراحی با مانع ورود عمیق", "پیشگیری از ضربه به دیواره بینی شیرخوار"),
              ),
            highlightsFa = listOf("فاقد مواد نگهدارنده", "پاشش یکنواخت و ملایم", "بدون ایجاد وابستگی مخاطی"),
            howToUseFa =
              "سر کودک را کمی به پهلو بگیرید، ۱ پاف کوتاه در سوراخ بالایی بزنید و پس از نرم‌شدن ترشحات با دستمال نرم یا پوآر تمیز کنید.",
            timingFa = "پیش از خواب، پس از بازگشت از فضای آلوده و هنگام سرماخوردگی.",
            storageOrSafetyNoteFa =
              "نازل اسپری را پس از هر مصرف با آب گرم شسته و خشک کنید؛ هر اسپری فقط برای یک کودک استفاده شود.",
            overlapWarningFa = "هرگز از گوش‌پاک‌کن داخل مجرای گوش استفاده نکنید؛ فقط لاله بیرونی گوش را تمیز کنید.",
            searchAliases = "رینوسالتین نوزالین سپتومار اسپری بینی کودک سالین آب دریا",
          ),
        ),
    )

  val HYGIENE_HANDS_BOTTLES =
    PediatricSupplementUsageGuide(
      formsBadgeFa = "شیشه‌شوی و شوینده دست کودک (فیروز، بیبی فرست)",
      timingHeadlineFa = "شست‌وشوی فوری شیشه‌شیر پس از هر وعده + شستن دست‌ها ۲۰ ثانیه پیش از غذا",
      timingDetailsFa =
        "شوینده‌های اختصاصی شیشه‌شیر با پایه گیاهی و آبکشی سریع، چربی شیر را بدون برجای گذاشتن عطر یا بقایای شیمیایی پاک می‌کنند. در منزل آب و صابون ملایم بر ژل الکلی اولویت دارد.",
      variants =
        listOf(
          PediatricPharmacyProductVariant(
            id = "hyg_firooz_bottle_wash",
            nameFa = "مایع شست‌وشوی شیشه‌شیر و پستانک فیروز (Firooz Bottle Wash)",
            brandMakerFa = "گروه بهداشتی فیروز • ایران",
            dosageFormFa = "مایع شوینده پایه گیاهی",
            ageRangeFa = "مناسب وسایل از بدو تولد",
            photoResId = R.drawable.img_hyg_hands_bottles,
            servingUnitFa = "ترکیبات کلیدی در فرمولاسیون",
            ingredients =
              listOf(
                PediatricIngredientRow("سورفکتانت‌های گیاهی (Alkyl Polyglucoside)", "ملایم و ایمن در تماس خوراکی", "پاک‌کردن چربی شیر و باقی‌مانده فرمول بدون رسوب"),
                PediatricIngredientRow("اسید سیتریک خوراکی", "تنظیم‌کننده pH و بوگیر", "رفع بوی ترشیدگی شیر از سرشیشه و پستانک"),
                PediatricIngredientRow("فاقد رنگ، فسفات و اسانس تند", "آبکشی کامل و سریع", "بدون باقی‌ماندن طعم صابون در شیشه‌شیر"),
              ),
            highlightsFa = listOf("پایه گیاهی ایمن", "بدون رنگ و پارابن", "آبکشی سریع و کامل"),
            howToUseFa =
              "چند قطره روی برس اختصاصی شیشه‌شیر بریزید، شیشه و سرشیشه را با آب گرم بشویید، کامل آبکشی کرده و وارونه روی پایه تمیز خشک کنید.",
            timingFa = "بلافاصله پس از هر وعده شیر تا از رشد باکتری در بقایای شیر جلوگیری شود.",
            storageOrSafetyNoteFa =
              "سرشیشه‌های ترک‌خورده یا تغییررنگ‌یافته را به موقع تعویض کنید و مایع شوینده را دور از دسترس کودک نگه دارید.",
            searchAliases = "فیروز شیشه شوی مایع شستشوی شیشه شیر پستانک ظروف کودک",
          ),
          PediatricPharmacyProductVariant(
            id = "hyg_babyfirst_bottle_wash",
            nameFa = "مایع شیشه‌شوی و شوینده دست ملایم بیبی فرست (Baby First)",
            brandMakerFa = "لابراتوار اخوی (سی‌گل) • ایران",
            dosageFormFa = "شوینده ملایم پمپی",
            ageRangeFa = "از بدو تولد تا ۶ سال",
            photoResId = R.drawable.img_hyg_hands_bottles,
            servingUnitFa = "ترکیبات کلیدی در فرمولاسیون",
            ingredients =
              listOf(
                PediatricIngredientRow("پاک‌کننده‌های ملایم گیاهی (Food-Grade)", "غیرسمی و فاقد عطر تند", "مناسب شیشه‌شیر، پستانک، قاشق و اسباب‌بازی دهانی"),
                PediatricIngredientRow("گلیسیرین ملایم", "محافظ پوست دست والدین و کودک", "کاهش خشکی پوست در شست‌وشوی مکرر روزانه"),
              ),
            highlightsFa = listOf("فاقد الکل و پارابن", "مناسب ظروف و اسباب‌بازی", "سازگار با پوست حساس"),
            howToUseFa =
              "شیشه‌شیر را با آب گرم و برس اختصاصی بشویید؛ برای دست‌های کودک شست‌وشوی ۲۰ ثانیه‌ای با آب و شوینده ملایم پیش از غذا انجام شود.",
            timingFa = "پس از هر وعده برای ظروف؛ پیش از غذا و پس از بازی برای دست‌ها.",
            storageOrSafetyNoteFa =
              "ژل‌های ضدعفونی‌کننده الکلی باید کاملاً دور از دسترس کودک باشند و پیش از مکیدن انگشت استفاده نشوند.",
            searchAliases = "بیبی فرست سی گل مایع شیشه شور شوینده دست کودک ناخن",
          ),
        ),
    )
}
