package com.example.ui.components

import com.example.R

/**
 * Extended Iranian Pediatric Hygiene & Infant Care Catalog (Verified Pharmacy Shelf Edition).
 * Strictly deduplicated against existing MANO Kid records (does NOT duplicate Firooz Baby Shampoo,
 * Irox/Ardene/Hydroderm basic diaper creams, Firooz/Seagull toothpastes, or Firooz/Baby First
 * bottle washes).
 */
object PediatricHygieneExtendedCatalogData {

  val EXTENDED_DIAPER_VARIANTS: List<PediatricPharmacyProductVariant> =
    listOf(
      PediatricPharmacyProductVariant(
        id = "hyg_instaheal_soducram",
        nameFa = "کرم التیام‌بخش زینک اکساید ۱۵٪ اینستاهیل (Instaheal Soducream)",
        brandMakerFa = "اینستاهیل • عرضه در داروخانه‌های ایران (۱۲۰ گرم)",
        dosageFormFa = "کرم غلیظ کاسه‌ای محافظ پوست",
        ageRangeFa = "از بدو تولد تا ۴ سال+",
        photoResId = R.drawable.img_hyg_instaheal_soducram,
        servingUnitFa = "ترکیبات کلیدی در فرمولاسیون",
        ingredients =
          listOf(
            PediatricIngredientRow(
              "زینک اکساید (Zinc Oxide)",
              "۱۵٪",
              "ایجاد سد فیزیکی قوی‌تر در برابر ادرار و مدفوع در قرمزی شدیدتر",
            ),
            PediatricIngredientRow(
              "پایه نرم‌کننده و ضدآب محافظ",
              "کرم غلیظ التیام‌بخش",
              "کاهش اصطکاک پوشک و کمک به ترمیم پوست ملتهب",
            ),
          ),
        highlightsFa = listOf("زینک اکساید ۱۵٪ قوی‌تر", "مناسب قرمزی و التهاب پوشک", "بسته‌بندی ۱۲۰ گرمی خانوادگی"),
        howToUseFa =
          "پس از شست‌وشو با آب ولرم و خشک‌کردن کامل پوست، لایه نازک و یکنواخت در هر تعویض پوشک (به‌ویژه پیش از خواب شبانه) بزنید.",
        timingFa = "در هر تعویض پوشک و به‌خصوص شب‌ها برای محافظت طولانی‌تر.",
        storageOrSafetyNoteFa =
          "فقط برای مصرف موضعی؛ از تماس با چشم پرهیز شود و در صورت قرمزی بیش از ۳ روز یا ضایعات حاشیه‌دار، جهت بررسی قارچ با پزشک مشورت کنید.",
        searchAliases = "اینستاهیل سودوکرم Soducream Instaheal زینک ۱۵ درصد کرم سوختگی پا پوشک",
      ),
      PediatricPharmacyProductVariant(
        id = "hyg_sivand_cz_cream",
        nameFa = "کرم کالاندولا و زینک اکساید ۱۰٪ سیوند (Sivand C-Z Cream)",
        brandMakerFa = "سیوند (Sivand) • ایران",
        dosageFormFa = "کرم موضعی التیام‌بخش صورت و بدن",
        ageRangeFa = "شیرخواران و کودکان (بدو تولد+)",
        photoResId = 0,
        servingUnitFa = "ترکیبات کلیدی در فرمولاسیون",
        ingredients =
          listOf(
            PediatricIngredientRow(
              "زینک اکساید (Zinc Oxide)",
              "۱۰٪",
              "محافظت تنفس‌پذیر و کاهش سوزش پوست ناحیه پوشک و چین‌ها",
            ),
            PediatricIngredientRow(
              "عصاره کالاندولا (گل همیشه‌بهار)",
              "ضدالتهاب گیاهی",
              "تسکین قرمزی، التهاب و خراشیدگی‌های سطحی پوست حساس کودک",
            ),
          ),
        highlightsFa = listOf("ترکیب کالاندولا + زینک ۱۰٪", "قابل استفاده برای ناحیه پوشک و قرمزی پوست", "بافت سبک با جذب ملایم"),
        howToUseFa =
          "روزی چند بار روی پوست تمیز و خشک ناحیه پوشک یا قرمزی‌های خفیف پوست کودک به آرامی بمالید.",
        timingFa = "در هر تعویض پوشک یا پس از شست‌وشوی ملایم پوست ملتهب.",
        storageOrSafetyNoteFa =
          "در دمای اتاق نگهداری شود و روی زخم‌های باز عفونی یا ترشح‌دار بدون نظر پزشک استفاده نشود.",
        searchAliases = "سیوند Sivand C-Z کالاندولا زینک ۱۰ درصد کرم التیام بخش پای کودک",
      ),
      PediatricPharmacyProductVariant(
        id = "hyg_irox_vaseline_zinc",
        nameFa = "وازلین حاوی زینک اکساید ۲۰٪ ایروکس (Irox Vaseline Zinc 20%)",
        brandMakerFa = "ایران آوندفر (ایروکس) • ایران",
        dosageFormFa = "پماد محافظ غلیظ (پایه وازلین + زینک ۲۰٪)",
        ageRangeFa = "بدو تولد تا ۳ سال",
        photoResId = 0,
        servingUnitFa = "ترکیبات کلیدی در فرمولاسیون",
        ingredients =
          listOf(
            PediatricIngredientRow(
              "زینک اکساید (Zinc Oxide)",
              "۲۰٪ (غلظت بالا)",
              "عایق رطوبتی قوی برای سوختگی‌های مقاوم یا اسهال حاد کودک",
            ),
            PediatricIngredientRow(
              "وازلین بهداشتی گرید دارویی",
              "پایه مسدودکننده رطوبت",
              "جلوگیری از تماس مستقیم ادرار و مدفوع با پوست آسیب‌دیده در طول شب",
            ),
          ),
        highlightsFa = listOf("حداکثر محافظت با زینک ۲۰٪", "مناسب شب و دوره اسهال", "ایجاد لایه ضدآب روی پوست"),
        howToUseFa =
          "لایه محافظ یکنواخت روی پوست کاملاً خشک ناحیه پوشک بزنید؛ هنگام پاک‌کردن، با آب ولرم و پنبه ملایم تمیز کنید و پوست را نسابید.",
        timingFa = "به‌ویژه پیش از خواب شبانه یا هنگام افزایش دفعات دفع در اسهال.",
        storageOrSafetyNoteFa =
          "نیازی به پاک‌کردن کامل لایه باقی‌مانده سالم در هر تعویض نیست تا به پوست ملتهب آسیب نرسد.",
        searchAliases = "ایروکس وازلین زینک ۲۰ درصد Irox Vaseline Zinc Oxide سوختگی شدید پای نوزاد",
      ),
    )

  val EXTENDED_BATH_SKIN_VARIANTS: List<PediatricPharmacyProductVariant> =
    listOf(
      PediatricPharmacyProductVariant(
        id = "hyg_sivand_syndet",
        nameFa = "شوینده مایع سیندت صورت و بدن کودک سیوند (Sivand Baby Liquid Syndet)",
        brandMakerFa = "سیوند (Sivand) • ایران",
        dosageFormFa = "پن مایع غیرصابونی (سیندت)",
        ageRangeFa = "نوزادان و کودکان با پوست خشک و حساس",
        photoResId = 0,
        servingUnitFa = "ترکیبات کلیدی در فرمولاسیون",
        ingredients =
          listOf(
            PediatricIngredientRow(
              "زینک اکساید و عصاره کالاندولا",
              "زینک ۳٪ + کالاندولا و گل ختمی",
              "ضدالتهاب، آرامش‌بخش خارش و مناسب پوست مستعد اگزما",
            ),
            PediatricIngredientRow(
              "پایه غیرصابونی سیندت (pH ~۴٫۸)",
              "فاقد صابون قلیایی",
              "حفظ لایه هیدرولیپیدی پوست بدون ایجاد کشیدگی پس از حمام",
            ),
          ),
        highlightsFa = listOf("شوینده غیرصابونی pH فیزیولوژیک", "حاوی زینک ۳٪ و کالاندولا", "مناسب پوست اگزمایی و حساس"),
        howToUseFa =
          "مقدار کمی روی پوست مرطوب صورت و بدن کودک بزنید، به‌آرامی کف ایجاد کرده و با آب ولرم کاملاً آبکشی نمایید.",
        timingFa = "در نوبت‌های حمام کودک (۲ تا ۳ بار در هفته) و شست‌وشوی روزمره پوست حساس.",
        storageOrSafetyNoteFa =
          "ظرف ۳ دقیقه پس از خشک‌کردن ملایم پوست، مرطوب‌کننده بدون عطر کودک استفاده شود.",
        searchAliases = "سیوند سیندت پن مایع کودک Sivand Liquid Syndet پوست خشک اگزما صورت بدن",
      ),
      PediatricPharmacyProductVariant(
        id = "hyg_irox_sweet_sleep",
        nameFa = "شامپو سر و بدن سوئیت اسلیپ ایروکس (Irox Sweet Sleep 2-in-1)",
        brandMakerFa = "ایران آوندفر (ایروکس) • ایران",
        dosageFormFa = "شامپو سر و بدن بدون سولفات و پارابن",
        ageRangeFa = "نوزادی تا ۶ سال",
        photoResId = R.drawable.pack_irox_sweet_sleep_shampoo,
        servingUnitFa = "ترکیبات کلیدی در فرمولاسیون",
        ingredients =
          listOf(
            PediatricIngredientRow(
              "فرمول ۰٪ سولفات، ۰٪ پارابن، ۰٪ نمک",
              "pH متعادل پوست کودک",
              "شست‌وشوی بسیار ملایم بدون سوزش چشم و خشکی پوست",
            ),
            PediatricIngredientRow(
              "عصاره اسطوخودوس (لوندر) و بابونه",
              "آرامش‌بخش و لطیف‌کننده",
              "مناسب روتین حمام ولرم پیش از خواب شبانه کودک",
            ),
          ),
        highlightsFa = listOf("فاقد سولفات، پارابن و نمک", "مناسب روتین حمام شبانه", "بدون سوزش چشم"),
        howToUseFa =
          "مقدار مناسبی روی مو و پوست مرطوب کودک ماساژ دهید و سپس با آب ولرم حدود ۳۷ درجه کاملاً آبکشی کنید.",
        timingFa = "حمام عصرگاهی یا پیش از خواب (۵ تا ۱۰ دقیقه) ۲ تا ۳ بار در هفته.",
        storageOrSafetyNoteFa =
          "در نوزادان دارای حساسیت شدید به اسانس‌ها، تست روی بخش کوچکی از پوست ساعد پیش از مصرف توصیه می‌شود.",
        searchAliases = "ایروکس سوئیت اسلیپ خواب شیرین Irox Sweet Sleep بدون سولفات شامپو سر و بدن کودک",
      ),
      PediatricPharmacyProductVariant(
        id = "hyg_olivex_baby_shampoo",
        nameFa = "شامپو سر و بدن و لوسیون کودک الیوکس (Olivex Happy Baby)",
        brandMakerFa = "الیوکس (Olivex) • ایران",
        dosageFormFa = "شامپو ملایم / لوسیون بدن کودک (pH 5.5)",
        ageRangeFa = "نوزادی تا ۶ سال",
        photoResId = R.drawable.img_hyg_olivex_irox_shampoo,
        servingUnitFa = "ترکیبات کلیدی در فرمولاسیون",
        ingredients =
          listOf(
            PediatricIngredientRow(
              "عصاره طبیعی زیتون و مرطوب‌کننده‌های گیاهی",
              "۰٪ پارابن • pH 5.5",
              "حفظ لطافت و جلوگیری از خشکی پوست نازک کودک",
            ),
            PediatricIngredientRow(
              "سورفکتانت‌های ملایم بدون اشک",
              "سازگار با پوست حساس",
              "پاکسازی ملایم سر و بدن بدون تحریک چشم",
            ),
          ),
        highlightsFa = listOf("فاقد پارابن و pH 5.5", "حاوی عصاره زیتون", "مناسب مصرف روزمره"),
        howToUseFa =
          "شامپو را با آب ولرم استفاده کرده و پس از خشک‌کردن ضربه‌ای پوست، لوسیون کودک را برای قفل رطوبت بمالید.",
        timingFa = "در نوبت حمام و پس از آن ظرف ۳ دقیقه برای مرطوب‌سازی.",
        storageOrSafetyNoteFa = "در جای خشک و خنک و دور از نور مستقیم خورشید نگهداری شود.",
        searchAliases = "الیوکس Olivex Happy Baby شامپو لوسیون کودک زیتون بدون پارابن",
      ),
      PediatricPharmacyProductVariant(
        id = "hyg_firooz_plain_oil_200",
        nameFa = "روغن ساده بدن کودک فیروز (۲۰۰ میلی‌لیتر)",
        brandMakerFa = "فیروز • ایران",
        dosageFormFa = "روغن بدن موضعی",
        ageRangeFa = "مطابق برچسب فرآورده",
        photoResId = 0,
        servingUnitFa = "مشخصات بسته‌بندی",
        ingredients = emptyList(),
        highlightsFa = listOf("روغن ساده، نه لوسیون و نه مدل معطر", "حجم ۲۰۰ میلی‌لیتر"),
        howToUseFa = "فقط برای مصرف خارجی و مطابق دستور بسته‌بندی استفاده شود.",
        timingFa = "مطابق دستور برچسب",
        storageOrSafetyNoteFa = "دور از دسترس کودک؛ از تماس با دهان و بینی و خطر استنشاق روغن جلوگیری شود.",
        searchAliases = "فیروز روغن بچه ساده ۲۰۰ Firooz Baby Body Oil",
      ),
      PediatricPharmacyProductVariant(
        id = "hyg_firooz_lotion_oil",
        nameFa = "لوسیون مرطوب‌کننده و روغن بدن کودک فیروز (Firooz Baby Lotion & Oil)",
        brandMakerFa = "گروه بهداشتی فیروز • ایران",
        dosageFormFa = "لوسیون سبک / روغن ماساژ کودک (آلوئه‌ورا، بابونه، اسطوخودوس)",
        ageRangeFa = "بدو تولد تا ۶ سال",
        photoResId = 0,
        servingUnitFa = "ترکیبات کلیدی در فرمولاسیون",
        ingredients =
          listOf(
            PediatricIngredientRow(
              "روغن‌های نرم‌کننده گرید بهداشتی و عصاره بابونه/آلوئه‌ورا",
              "جذب ملایم",
              "حفظ رطوبت پوست پس از حمام و مناسب ماساژ آرامش‌بخش نوزاد",
            ),
            PediatricIngredientRow(
              "ویتامین E و گلیسیرین (در لوسیون)",
              "آبرسان روزانه",
              "کاهش خشکی پوست در هوای سرد و خشک",
            ),
          ),
        highlightsFa = listOf("مناسب ماساژ نوزاد پس از حمام", "جذب سریع لوسیون بدون چربی اضافه", "در دسترس در سراسر ایران"),
        howToUseFa =
          "پس از حمام روی پوست کمی مرطوب به‌آرامی ماساژ دهید؛ از زدن روغن به کف دست و پای نوزاد هنگام راه‌رفتن (خطر سر خوردن) پرهیز کنید.",
        timingFa = "ظرف ۳ دقیقه پس از حمام و هنگام ماساژ آرام پیش از خواب.",
        storageOrSafetyNoteFa =
          "روغن بچه را کاملاً دور از دسترس کودک نگه دارید؛ استنشاق تصادفی روغن معدنی می‌تواند برای ریه کودک خطرناک باشد.",
        searchAliases = "فیروز لوسیون بدن روغن بچه Firooz Baby Lotion Oil ماساژ نوزاد آلوئه ورا بابونه",
      ),
      PediatricPharmacyProductVariant(
        id = "hyg_firooz_detangler",
        nameFa = "اسپری نرم‌کننده و گره‌بازکن موی کودک فیروز (Firooz Detangling Spray)",
        brandMakerFa = "گروه بهداشتی فیروز • ایران (۳۰۰ میلی‌لیتر)",
        dosageFormFa = "اسپری نرم‌کننده بدون نیاز به آبکشی",
        ageRangeFa = "کودکان بالای ۱ تا ۲ سال (موهای بلند یا مجعد)",
        photoResId = R.drawable.img_hyg_firooz_detangler,
        servingUnitFa = "ترکیبات کلیدی در فرمولاسیون",
        ingredients =
          listOf(
            PediatricIngredientRow(
              "پلیمرهای نرم‌کننده و ضدالکتریسیته ساکن",
              "فرمول سبک کودک (۳۰۰ mL)",
              "بازکردن سریع گره موی خیس یا خشک بدون کشیدگی و درد هنگام شانه‌زدن",
            ),
            PediatricIngredientRow(
              "مدل آبی بدون اسانس / مدل سبز عصاره‌دار",
              "بدون نیاز به آبکشی",
              "انتخاب نسخه آبی (بدون اسانس) برای کودکان با پوست یا تنفس حساس‌تر",
            ),
          ),
        highlightsFa = listOf("بدون نیاز به آبکشی", "بازکننده سریع گره مو بدون کشیدگی", "دارای مدل آبی بدون اسانس"),
        howToUseFa =
          "چند پاف از فاصله حدود ۱۵ سانتی‌متری روی ساقه موی نم‌دار یا خشک اسپری کنید (نه به سمت صورت) و با شانه دندانه‌درشت از پایین به بالا شانه بزنید.",
        timingFa = "پس از حمام یا صبح‌ها پیش از شانه‌کردن موهای بلند کودک.",
        storageOrSafetyNoteFa =
          "هنگام اسپری‌کردن مراقب چشم و دهان کودک باشید و از پاشیدن مستقیم روی کف زمین (خطر لغزندگی) خودداری کنید.",
        searchAliases = "فیروز اسپری گره باز کن نرم کننده مو کودک Firooz Detangling Spray آبی سبز ۳۰۰ میل",
      ),
      PediatricPharmacyProductVariant(
        id = "hyg_irox_body_lotion_100",
        nameFa = "لوسیون مرطوب‌کننده بدن کودک ایروکس (Irox Baby Body Lotion — ۱۰۰ میلی‌لیتر)",
        brandMakerFa = "ایران آوندفر (ایروکس) • ایران (۱۰۰ میلی‌لیتر)",
        dosageFormFa = "لوسیون مرطوب‌کننده سبک بدن کودک",
        ageRangeFa = "نوزادان و کودکان (بدو تولد+)",
        photoResId = R.drawable.pack_irox_baby_body_lotion_100,
        servingUnitFa = "ترکیبات کلیدی در فرمولاسیون",
        ingredients =
          listOf(
            PediatricIngredientRow("مرطوب‌کننده‌های ملایم کودک (طبق برچسب)", "حجم ۱۰۰ میلی‌لیتر", "حفظ رطوبت پوست نازک کودک پس از حمام بدون ایجاد چربی سنگین"),
          ),
        highlightsFa = listOf("تیوپ ۱۰۰ میلی‌لیتری ایروکس", "تصویر بسته‌بندی اصلی تأییدشده", "مصرف ظرف ۳ دقیقه پس از حمام"),
        howToUseFa = "پس از خشک‌کردن ضربه‌ای پوست کودک با حوله نرم، لایه نازکی از لوسیون را به آرامی روی بدن ماساژ دهید.",
        timingFa = "ظرف ۳ دقیقه پس از حمام و در هوای خشک برای جلوگیری از پوسته‌ریزی.",
        storageOrSafetyNoteFa = "فقط برای مصرف خارجی؛ از تماس با چشم و دهان کودک خودداری شود.",
        searchAliases = "ایروکس لوسیون بدن کودک ۱۰۰ میل Irox Baby Body Lotion",
      ),
      PediatricPharmacyProductVariant(
        id = "hyg_matilda_gentle_shampoo",
        nameFa = "شامپو ملایم کودک ماتیلدا (Matilda Baby Gentle Shampoo — ۲۰۰ میلی‌لیتر)",
        brandMakerFa = "ماتیلدا (Matilda) • عرضه داروخانه‌ای ایران (۲۰۰ میلی‌لیتر)",
        dosageFormFa = "شامپو سر و موی ملایم بدون اشک کودک",
        ageRangeFa = "نوزادان و کودکان",
        photoResId = R.drawable.pack_matilda_baby_gentle_shampoo_200,
        servingUnitFa = "ترکیبات کلیدی در فرمولاسیون",
        ingredients =
          listOf(
            PediatricIngredientRow("سورفکتانت‌های بسیار ملایم بدون سوزش چشم", "۰٪ پارابن و صابون • ۲۰۰ mL", "شست‌وشوی ملایم پوست سر و موی نوزاد بدون خشکی"),
          ),
        highlightsFa = listOf("بطری ۲۰۰ میلی‌لیتری ماتیلدا", "فرمول ملایم هیپوآلرژنیک بدون اشک", "تصویر بسته‌بندی اصلی تأییدشده"),
        howToUseFa = "مقدار کمی را روی مو و پوست سر مرطوب کودک به آرامی ماساژ دهید و با آب ولرم حدود ۳۷ درجه کاملاً آبکشی کنید.",
        timingFa = "در نوبت‌های حمام کودک (۲ تا ۳ بار در هفته).",
        storageOrSafetyNoteFa = "در دمای اتاق و دور از دسترس کودک نگهداری شود.",
        searchAliases = "ماتیلدا Matilda Baby Gentle Shampoo شامپو کودک ۲۰۰ میل",
      ),
    )

  val EXTENDED_ORAL_TEETH_VARIANTS: List<PediatricPharmacyProductVariant> =
    listOf(
      PediatricPharmacyProductVariant(
        id = "hyg_babyland_brush_0_2",
        nameFa = "مسواک کودک بیبی‌لند ۰ تا ۲ سال (Babyland Kids 0–2 Soft)",
        brandMakerFa = "بیبی‌لند (Babyland) • ایران (کد ۳۷۸)",
        dosageFormFa = "مسواک فوق‌نرم اولین دندان‌های شیری",
        ageRangeFa = "۶ ماه (اولین دندان) تا ۲ سال",
        photoResId = R.drawable.img_hyg_babyland_toothbrush,
        servingUnitFa = "ویژگی‌های طراحی ایمن",
        ingredients =
          listOf(
            PediatricIngredientRow(
              "الیاف بسیار نرم (Extra Soft / Soft)",
              "سر کوچک با لبه‌های گرد",
              "پاکسازی ملایم اولین دندان‌های شیری بدون خراشیدن لثه حساس",
            ),
            PediatricIngredientRow(
              "دسته کوتاه ارگونومیک با حلقه/گیره ضدلغزش",
              "مناسب دست کودک و والد",
              "پیشگیری از ورود عمیق مسواک به حلق و کمک به عادت‌پذیری کودک",
            ),
          ),
        highlightsFa = listOf("مخصوص اولین دندان تا ۲ سال", "برس بسیار نرم با سر کوچک", "دسته ایمن کوتاه ضدلغزش"),
        howToUseFa =
          "روزی ۲ بار (صبح و شب پیش از خواب) با مقدار خمیردندان فلورایددار به اندازه «یک دانه برنج» به‌آرامی روی تمام سطوح دندان‌های شیری بکشید.",
        timingFa = "صبح و شب درست پیش از خواب (پس از مسواک شبانه فقط آب داده شود).",
        storageOrSafetyNoteFa =
          "مسواک کودک را هر ۳ ماه یک‌بار، یا زودتر در صورت دفرمه‌شدن برس یا پس از بیماری عفونی دهان/گلو تعویض کنید.",
        searchAliases = "مسواک بیبی لند ۰ تا ۲ سال Babyland Kids 0-2 Soft کد ۳۷۸ اولین دندان شیرخوار",
      ),
      PediatricPharmacyProductVariant(
        id = "hyg_babyland_brush_2_5",
        nameFa = "مسواک کودک بیبی‌لند ۳ تا ۵ سال (Babyland Kids 3–5)",
        brandMakerFa = "بیبی‌لند (Babyland) • ایران (کد ۳۷۹)",
        dosageFormFa = "مسواک کودک با برس نرم و درپوش محافظ",
        ageRangeFa = "۳ تا ۵ سال",
        photoResId = R.drawable.img_hyg_babyland_toothbrush,
        servingUnitFa = "ویژگی‌های طراحی ایمن",
        ingredients =
          listOf(
            PediatricIngredientRow(
              "الیاف نرم (Soft) با چیدمان چندسطحی",
              "متناسب با رده سنی ۳ تا ۵ سال",
              "دسترسی آسان به دندان‌های آسیاب شیری که بیشترین خطر پوسیدگی را دارند",
            ),
            PediatricIngredientRow(
              "طراحی کارتونی با درپوش سر مسواک",
              "ایجاد انگیزه مسواک‌زدن",
              "ترغیب کودک به مسواک ۲ دقیقه‌ای با نظارت مستقیم والدین",
            ),
          ),
        highlightsFa = listOf("برس نرم مخصوص آسیاب‌های شیری", "دسته خوش‌دست کودکانه", "همراه درپوش محافظ بهداشتی"),
        howToUseFa =
          "تا سن ۶ تا ۸ سالگی، مسواک‌زدن نهایی باید با کمک و نظارت والدین انجام شود (مقدار خمیردندان از ۳ سالگی به اندازه یک نخود کوچک و آموزش تف‌کردن کف).",
        timingFa = "روزی ۲ بار به مدت ۲ دقیقه؛ به‌ویژه شب پیش از خواب.",
        storageOrSafetyNoteFa =
          "پیش از گذاشتن درپوش روی سر مسواک، اجازه دهید برس در هوای آزاد خشک شود تا رطوبت محبوس باعث رشد قارچ و باکتری نشود.",
        searchAliases = "مسواک بیبی لند ۳ تا ۵ سال Babyland Kids 3-5 کد ۳۷۹ مسواک کودک",
      ),
      PediatricPharmacyProductVariant(
        id = "hyg_doctors_brush_protector",
        nameFa = "محافظ بهداشتی سر مسواک کودک (Doctorsmade Toothbrush Protector)",
        brandMakerFa = "تجهیزات بهداشت دهان • عرضه در داروخانه‌های ایران (بسته ۲ عددی)",
        dosageFormFa = "درپوش گیره‌ای محافظ سر مسواک",
        ageRangeFa = "مناسب مسواک‌های کودک و خانواده",
        photoResId = R.drawable.img_hyg_toothbrush_protector,
        servingUnitFa = "ویژگی‌های بهداشتی",
        ingredients =
          listOf(
            PediatricIngredientRow(
              "بدنه پلاستیکی بهداشتی طرح‌دار",
              "قابل شست‌وشو و سبک",
              "محافظت از سر مسواک کودک در برابر آلودگی‌های محیط سرویس بهداشتی و کیف سفر",
            ),
            PediatricIngredientRow(
              "گیره ایمن متناسب با اغلب مسواک‌ها",
              "نصب و جداسازی سریع",
              "جلوگیری از تماس سر مسواک کودک با مسواک سایر اعضای خانواده",
            ),
          ),
        highlightsFa = listOf("محافظت در سفر و سرویس بهداشتی", "جلوگیری از تماس مسواک‌ها با هم", "طرح کودک‌پسند"),
        howToUseFa =
          "پس از شست‌وشوی کامل مسواک و خشک‌شدن نسبی الیاف، محافظ را روی سر مسواک ببندید و هفتگی خود محافظ را نیز با آب گرم و شوینده ملایم بشویید.",
        timingFa = "نگهداری روزانه پس از خشک‌شدن برس و هنگام سفر یا مهدکودک.",
        storageOrSafetyNoteFa =
          "قطعه کوچک است؛ در کودکان زیر ۳ سال فقط توسط والدین باز و بسته شود تا خطر بلع یا گذاشتن در دهان وجود نداشته باشد.",
        searchAliases = "محافظ مسواک درپوش سر مسواک کودک عروسکی Doctorsmade Toothbrush Protector",
      ),
      PediatricPharmacyProductVariant(
        id = "hyg_misswake_kids_toothpaste",
        nameFa = "خمیردندان کودک میسویک طعم توت‌فرنگی (Misswake Kids Toothpaste Strawberry)",
        brandMakerFa = "میسویک (Misswake) • ایران",
        dosageFormFa = "خمیردندان ژلی/کرمی کودک",
        ageRangeFa = "کودکان (میزان مصرف و فلوراید مطابق سن و برچسب)",
        photoResId = R.drawable.pack_misswake_kids_toothpaste_strawberry,
        servingUnitFa = "ویژگی‌های بهداشت دهان کودک",
        ingredients =
          listOf(
            PediatricIngredientRow("فرمولاسیون ملایم مخصوص دندان‌های شیری (طعم توت‌فرنگی)", "بررسی مقدار فلوراید (ppm) روی جعبه", "تمیزکردن ملایم مینای دندان شیری بدون سایندگی شدید"),
          ),
        highlightsFa = listOf("طعم توت‌فرنگی کودک‌پسند", "تصویر بسته‌بندی اصلی تأییدشده", "مقدار دانه برنج (<۳ سال) یا نخود (۳+ سال)"),
        howToUseFa = "برای زیر ۳ سال به اندازه یک دانه برنج و برای ۳ تا ۶ سال به اندازه یک نخود کوچک زیر نظر والدین مسواک زده شود و به کودک آموزش تف‌کردن کف داده شود.",
        timingFa = "روزی ۲ بار (صبح و شب درست پیش از خواب).",
        storageOrSafetyNoteFa = "دور از دسترس کودک نگهداری شود تا کودک به دلیل طعم میوه‌ای، خمیردندان را نبلعد.",
        searchAliases = "میسویک Misswake Kids Toothpaste خمیردندان کودک توت فرنگی",
      ),
    )

  val HYGIENE_SUN_ECZEMA_SCALP =
    PediatricSupplementUsageGuide(
      formsBadgeFa = "ضدآفتاب بیبی فرست SPF 30، آتوپیکس ایروکس و شامپو ضدشوره اطفال",
      timingHeadlineFa = "ضدآفتاب فیزیکی ۱۵ دقیقه قبل از آفتاب (بالای ۶ ماه) • کرم اگزما ظرف ۳ دقیقه پس از حمام",
      timingDetailsFa =
        "پوست کودک نازک‌تر و نسبت به نور خورشید و از دست دادن رطوبت بسیار حساس‌تر است. زیر ۶ ماهگی اولویت با سایه و پوشش فیزیکی است و برای پوست خشک/آتوپیک یا کلاهک گهواره‌ای باید از فرآورده‌های تخصصی فاقد کورتون و فاقد سولفات مخصوص اطفال استفاده شود.",
      variants =
        listOf(
          PediatricPharmacyProductVariant(
            id = "hyg_babyfirst_sunscreen",
            nameFa = "کرم ضدآفتاب کودک بیبی فرست SPF 30 (Baby First — سی‌گل)",
            brandMakerFa = "لابراتوار اخوی (سی‌گل) • ایران",
            dosageFormFa = "کرم ضدآفتاب فیزیکی کودک (UVA/UVB/IR)",
            ageRangeFa = "کودکان ۶ ماه به بالا",
            photoResId = R.drawable.img_hyg_babyfirst_sunscreen,
            servingUnitFa = "ترکیبات کلیدی در فرمولاسیون",
            ingredients =
              listOf(
                PediatricIngredientRow(
                  "فیلتر فیزیکی تیتانیوم دی‌اکساید (TiO2)",
                  "SPF 30 طیف وسیع UVA/UVB/IR",
                  "بازتاب فیزیکی نور خورشید با حداقل جذب پوستی و کمترین تحریک",
                ),
                PediatricIngredientRow(
                  "کمپلکس پری‌بیوتیک، آلوئه‌ورا و ویتامین E",
                  "فاقد پارابن، الکل و اسانس",
                  "حمایت از سد دفاعی و رطوبت پوست حساس کودک زیر آفتاب",
                ),
              ),
            highlightsFa = listOf("فیلتر فیزیکی ایمن کودک", "فاقد پارابن، الکل و اسانس", "مقاوم در برابر تعریق و آب"),
            howToUseFa =
              "۱۵ دقیقه پیش از قرار گرفتن در معرض آفتاب، لایه کافی روی صورت، گوش‌ها، گردن و نواحی باز بدن بزنید و هر ۲ ساعت یا پس از تعریق و شنا تمدید کنید.",
            timingFa = "پیش از خروج در ساعات آفتابی (به‌ویژه ۱۰ صبح تا ۴ عصر) با تمدید هر ۲ ساعت.",
            storageOrSafetyNoteFa =
              "در نوزادان زیر ۶ ماه، اولویت اصلی سایه، کلاه لبه‌دار و لباس نخی پوشیده است و استفاده از ضدآفتاب در این سن فقط در نواحی محدود و با مشورت پزشک توصیه می‌شود.",
            searchAliases = "ضدآفتاب کودک بیبی فرست سی گل Baby First Sunscreen SPF 30 آفتاب نوزاد",
          ),
          PediatricPharmacyProductVariant(
            id = "hyg_irox_atopix",
            nameFa = "کرم آتوپیکس کودک ایروکس — حاوی ۳٪ اوره و اوسرین (Irox Atopix)",
            brandMakerFa = "ایران آوندفر (ایروکس) • ایران",
            dosageFormFa = "کرم نرم‌کننده تخصصی پوست خشک و آتوپیک",
            ageRangeFa = "نوزادان و کودکان با خشکی شدید یا اگزما",
            photoResId = 0,
            servingUnitFa = "ترکیبات کلیدی در فرمولاسیون",
            ingredients =
              listOf(
                PediatricIngredientRow(
                  "اوره (Urea) و اوسرین (Eucerin)",
                  "اوره ۳٪ + پایه اوسرین",
                  "جذب و قفل طولانی رطوبت در لایه شاخی پوست‌های خشک و پوسته‌پوسته",
                ),
                PediatricIngredientRow(
                  "شی‌باتر، آلوئه‌ورا، بابونه و عصاره چای سبز",
                  "فاکتورهای مرطوب‌کننده طبیعی (NMF)",
                  "کاهش خارش، قرمزی و التهاب در درماتیت آتوپیک (اگزما)",
                ),
              ),
            highlightsFa = listOf("مخصوص خشکی شدید و اگزما (آتوپیک)", "حاوی ۳٪ اوره و اوسرین", "فاقد کورتون — مناسب مصرف روزانه"),
            howToUseFa =
              "روزی ۲ تا ۳ بار (به‌ویژه ظرف ۳ دقیقه پس از حمام ولرم کوتاه) روی نواحی خشک و زبر پوست کودک به آرامی بمالید.",
            timingFa = "بلافاصله پس از حمام و صبح و شب به‌صورت منظم در فصل سرد یا خشکی پوست.",
            storageOrSafetyNoteFa =
              "روی ضایعات باز، ترک‌خورده شدید یا عفونی (ترشح زرد) ممکن است اوره سوزش خفیف بدهد؛ در التهاب شدید با پزشک اطفال مشورت کنید.",
            searchAliases = "ایروکس آتوپیکس Irox Atopix اوره ۳ درصد اوسرین کرم اگزما خشکی پوست کودک آتوپیک",
          ),
          PediatricPharmacyProductVariant(
            id = "hyg_irox_antidandruff",
            nameFa = "شامپو ضدشوره و سبوره اطفال ایروکس (Irox Anti-Dandruff Baby)",
            brandMakerFa = "ایران آوندفر (ایروکس) • ایران",
            dosageFormFa = "شامپو ملایم ضدشوره و کلاهک گهواره‌ای اطفال",
            ageRangeFa = "نوزادان دارای کلاهک گهواره‌ای و کودکان دارای شوره سر",
            photoResId = R.drawable.img_hyg_irox_antidandruff,
            servingUnitFa = "ترکیبات کلیدی در فرمولاسیون",
            ingredients =
              listOf(
                PediatricIngredientRow(
                  "پیروکتون اولامین (Octopirox)",
                  "عامل ضدشوره ملایم اطفال",
                  "کنترل پوسته‌ریزی، شوره و درماتیت سبورئیک (کلاهک گهواره‌ای) بدون تحریک چشم",
                ),
                PediatricIngredientRow(
                  "عصاره کالاندولا، آویشن، اکیناسه و روغن جوجوبا",
                  "ضدالتهاب و التیام‌بخش پوست سر",
                  "نرم‌کردن پوسته‌های چرب و کاهش خارش پوست سر کودک",
                ),
              ),
            highlightsFa = listOf("مناسب کلاهک گهواره‌ای (Cradle Cap)", "حاوی Octopirox ملایم اطفال", "بدون سوزش چشم"),
            howToUseFa =
              "مقدار کمی روی پوست سر مرطوب به آرامی ماساژ دهید، ۱ تا ۲ دقیقه بماند و با آب ولرم کامل آبکشی کنید؛ پوسته‌های نرم‌شده را خیلی ملایم با برس نرم کودک جدا نمایید.",
            timingFa = "۲ تا ۳ بار در هفته تا برطرف‌شدن پوسته‌ریزی، سپس بازگشت به شامپوی ملایم روزمره.",
            storageOrSafetyNoteFa =
              "هرگز پوسته‌های چسبیده به سر نوزاد را با ناخن نکنید؛ در صورت قرمزی شدید، بوی نامطبوع یا گسترش به صورت و گوش، به پزشک مراجعه کنید.",
            searchAliases = "شامپو ضد شوره اطفال ایروکس اکتوپیروکس Octopirox کلاهک گهواره ای سبوره نوزاد",
          ),
          PediatricPharmacyProductVariant(
            id = "hyg_hydroderm_sunblock_cream",
            nameFa = "کرم ضدآفتاب کودکان هیدرودرم SPF 30 (Hydroderm Children Sunblock Cream)",
            brandMakerFa = "پارس حیان (هیدرودرم) • ایران",
            dosageFormFa = "کرم ضدآفتاب کودکان SPF 30",
            ageRangeFa = "کودکان ۶ ماه به بالا",
            photoResId = R.drawable.pack_hydroderm_children_sunblock_spf30,
            servingUnitFa = "ترکیبات کلیدی در فرمولاسیون",
            ingredients =
              listOf(
                PediatricIngredientRow("فیلترهای محافظ UVA/UVB کودک", "SPF 30 • مقاوم در برابر آب و تعریق", "محافظت پوست حساس کودک زیر آفتاب با حداقل تحریک"),
              ),
            highlightsFa = listOf("ضدآفتاب کرمی کودک SPF 30", "تصویر بسته‌بندی اصلی تأییدشده", "تمدید هر ۲ ساعت زیر آفتاب"),
            howToUseFa = "۱۵ دقیقه پیش از خروج در آفتاب روی پوست صورت و نواحی باز بدن بزنید و هر ۲ ساعت یا پس از تعریق و آب‌بازی تمدید کنید.",
            timingFa = "پیش از قرارگیری در آفتاب (به‌ویژه ۱۰ صبح تا ۴ عصر).",
            storageOrSafetyNoteFa = "در نوزادان زیر ۶ ماه اولویت با سایه، کلاه و لباس پوشیده است؛ از تماس با چشم پرهیز شود.",
            searchAliases = "هیدرودرم Hydroderm Children Sunblock SPF 30 کرم ضدآفتاب کودکان",
          ),
          PediatricPharmacyProductVariant(
            id = "hyg_hydroderm_sunblock_spray",
            nameFa = "اسپری ضدآفتاب کودک هیدرودرم SPF 30 (Hydroderm Baby Sunblock Spray)",
            brandMakerFa = "پارس حیان (هیدرودرم) • ایران",
            dosageFormFa = "اسپری ضدآفتاب کودک SPF 30",
            ageRangeFa = "کودکان ۶ ماه به بالا (با احتیاط عدم استنشاق)",
            photoResId = R.drawable.pack_hydroderm_baby_sunblock_spray_spf30,
            servingUnitFa = "ترکیبات کلیدی در فرمولاسیون",
            ingredients =
              listOf(
                PediatricIngredientRow("فیلترهای محافظ UVA/UVB در فرم اسپری", "SPF 30", "پخش سریع و یکنواخت روی بدن کودک پرجنب‌وجوش"),
              ),
            highlightsFa = listOf("فرم اسپری SPF 30 هیدرودرم", "هرگز مستقیم روی صورت اسپری نشود", "تصویر بسته‌بندی اصلی تأییدشده"),
            howToUseFa = "برای استفاده روی صورت کودک، ابتدا اسپری را روی کف دست والد بزنید و سپس به آرامی روی صورت کودک بمالید تا خطر استنشاق یا ورود به چشم وجود نداشته باشد.",
            timingFa = "۱۵ دقیقه قبل از آفتاب و تمدید هر ۲ ساعت.",
            storageOrSafetyNoteFa = "در محیط بسته یا باد شدید نزدیک دهان و بینی کودک اسپری نکنید؛ در زیر ۶ ماه اولویت با سایه است.",
            searchAliases = "هیدرودرم اسپری ضدآفتاب کودک Hydroderm Baby Sunblock Spray SPF 30",
          ),
          PediatricPharmacyProductVariant(
            id = "hyg_matilda_sun_rollon",
            nameFa = "رول‌آن ضدآفتاب کودک ماتیلدا SPF 50 (Matilda Baby Sun Roll-On)",
            brandMakerFa = "ماتیلدا (Matilda) • عرضه داروخانه‌ای ایران",
            dosageFormFa = "رول‌آن ضدآفتاب کودک SPF 50",
            ageRangeFa = "کودکان ۶ ماه به بالا",
            photoResId = R.drawable.pack_matilda_baby_sun_rollon_spf50,
            servingUnitFa = "ترکیبات کلیدی در فرمولاسیون",
            ingredients =
              listOf(
                PediatricIngredientRow("محافظت بالا UVA/UVB در اپلیکاتور رول‌آن", "SPF 50", "کاربرد تمیز و بدون پاشش تنفسی برای صورت و بدن کودک"),
              ),
            highlightsFa = listOf("رول‌آن SPF 50 بدون خطر استنشاق", "مناسب کیف سفر و مهدکودک", "تصویر بسته‌بندی اصلی تأییدشده"),
            howToUseFa = "۱۵ دقیقه پیش از آفتاب با رول‌آن روی نواحی باز پوست بکشید و با دست یکنواخت پخش کنید؛ هر ۲ ساعت تمدید شود.",
            timingFa = "پیش از قرارگیری در معرض آفتاب با تمدید منظم هر ۲ ساعت.",
            storageOrSafetyNoteFa = "در زیر ۶ ماه اولویت با سایه و پوشش فیزیکی است؛ پس از هر استفاده درپوش را ببندید.",
            searchAliases = "ماتیلدا رول آن ضدآفتاب کودک Matilda Baby Sun Roll-On SPF 50",
          ),
          PediatricPharmacyProductVariant(
            id = "hyg_ardene_solaris_kids",
            nameFa = "لوسیون ضدآفتاب کودک سولاریس آردن SPF 50 (Ardene Solaris Kids — ۱۰۰ میلی‌لیتر)",
            brandMakerFa = "پارس حیان (آردن سولاریس) • ایران (۱۰۰ میلی‌لیتر)",
            dosageFormFa = "لوسیون ضدآفتاب کودک SPF 50",
            ageRangeFa = "کودکان ۶ ماه به بالا",
            photoResId = R.drawable.pack_ardene_solaris_kids_spf50_100,
            servingUnitFa = "ترکیبات کلیدی در فرمولاسیون",
            ingredients =
              listOf(
                PediatricIngredientRow("محافظت طیف وسیع UVA/UVB کودک", "SPF 50 • حجم ۱۰۰ mL", "لوسیون مقاوم در برابر آب برای فعالیت بیرون از منزل"),
              ),
            highlightsFa = listOf("لوسیون SPF 50 سولاریس ۱۰۰ میل", "تصویر بسته‌بندی اصلی تأییدشده", "تمدید هر ۲ ساعت و پس از شنا"),
            howToUseFa = "۱۵ دقیقه قبل از آفتاب مقدار کافی روی پوست کودک بمالید و هر ۲ ساعت یا پس از شنا و تعریق تمدید کنید.",
            timingFa = "در ساعات آفتابی روز (۱۰ تا ۱۶) همراه کلاه و عینک مناسب.",
            storageOrSafetyNoteFa = "در زیر ۶ ماه اولویت اصلی سایه و لباس نخی پوشیده است؛ از تماس با چشم پرهیز شود.",
            searchAliases = "آردن سولاریس Ardene Solaris Kids SPF 50 ضدآفتاب کودک ۱۰۰ میل",
          ),
          PediatricPharmacyProductVariant(
            id = "hyg_matilda_atopic_cleansing",
            nameFa = "کرم شوینده پوست آتوپیک و خشک ماتیلدا (Matilda Atopic Cleansing Cream — ۲۰۰ میلی‌لیتر)",
            brandMakerFa = "ماتیلدا (Matilda) • عرضه داروخانه‌ای ایران (۲۰۰ میلی‌لیتر)",
            dosageFormFa = "کرم شوینده غیرصابونی پوست خشک و مستعد اگزما",
            ageRangeFa = "نوزادان و کودکان با پوست خشک و آتوپیک",
            photoResId = R.drawable.pack_matilda_atopic_cleansing_cream_200,
            servingUnitFa = "ترکیبات کلیدی در فرمولاسیون",
            ingredients =
              listOf(
                PediatricIngredientRow("پایه کرمی شوینده غیرصابونی محافظ سد پوستی", "۲۰۰ میلی‌لیتر • فاقد صابون خشن", "پاکسازی ملایم پوست خشک و حساس بدون تشدید خارش پس از حمام"),
              ),
            highlightsFa = listOf("مخصوص پوست خشک و آتوپیک (۲۰۰ میل)", "تصویر بسته‌بندی اصلی تأییدشده", "مرطوب‌سازی فوری پس از حمام"),
            howToUseFa = "مقدار مناسبی را روی پوست مرطوب کودک با آب ولرم (نه داغ) به آرامی بشویید، کامل آبکشی کنید و ظرف ۳ دقیقه مرطوب‌کننده بدون عطر بزنید.",
            timingFa = "در حمام‌های کوتاه ولرم (۵ تا ۱۰ دقیقه) ویژه پوست خشک و اگزمایی.",
            storageOrSafetyNoteFa = "جایگزین درمان پزشکی در شعله‌وری شدید یا عفونت پوستی اگزما نیست.",
            searchAliases = "ماتیلدا آتوپیک کرم شوینده Matilda Atopic Cleansing Cream ۲۰۰ میل اگزما پوست خشک",
          ),
        ),
    )

  val HYGIENE_ANTI_LICE =
    PediatricSupplementUsageGuide(
      formsBadgeFa = "سرم دایمتیکون ۹۲٪ پریم LS (بالای ۲ سال) و شامپو گیاهی سیوند (بالای ۳ سال)",
      timingHeadlineFa = "آغشته‌کردن کامل مو + شانه‌کشی دندانه‌ریز + تکرار الزامی در روز ۷ تا ۱۰",
      timingDetailsFa =
        "فرآورده‌های فیزیکی بر پایه دایمتیکون با بستن منافذ تنفسی شپش بدون نیاز به آفت‌کش شیمیایی عمل می‌کنند و مقاومت دارویی ایجاد نمی‌کنند. تکرار درمان در روز ۷ تا ۱۰ برای ریشه‌کنی تخم‌های باقی‌مانده (رشک) ضروری است.",
      variants =
        listOf(
          PediatricPharmacyProductVariant(
            id = "hyg_prime_ls_antilice",
            nameFa = "سرم ضدشپش و رشک پریم LS (Prime LS Choked Lice — ۹۲٪ دایمتیکون)",
            brandMakerFa = "لابراتوار دکتر اخوی (پریم) • ایران (۵۰ میلی‌لیتر)",
            dosageFormFa = "سرم موضعی غیرسمی (فاقد آفت‌کش)",
            ageRangeFa = "کودکان بالای ۲ سال و بزرگسالان",
            photoResId = R.drawable.img_hyg_prime_antilice,
            servingUnitFa = "ترکیبات کلیدی در فرمولاسیون",
            ingredients =
              listOf(
                PediatricIngredientRow(
                  "دایمتیکون (Dimethicone)",
                  "۹۲٪ (مکانیسم فیزیکی)",
                  "خفه‌کردن فیزیکی شپش بالغ و تخم (رشک) بدون ایجاد مقاومت دارویی و بدون سم شیمیایی",
                ),
                PediatricIngredientRow(
                  "روغن گریپ‌فروت و عصاره اسطوخودوس",
                  "فاقد آفت‌کش، پارابن و رنگ",
                  "کمک به آرامش پوست سر و تسهیل جداسازی رشک با شانه دندانه‌ریز",
                ),
              ),
            highlightsFa = listOf("دایمتیکون ۹۲٪ غیرسمی (Pesticide Free)", "مناسب کودکان بالای ۲ سال", "بدون ایجاد مقاومت دارویی"),
            howToUseFa =
              "روی موی خشک از ریشه تا ساقه (به‌ویژه پشت گوش و پشت گردن) کاملاً آغشته کنید، زمان درج‌شده روی بروشور را رعایت کرده و با شانه فلزی دندانه‌ریز رشک‌ها را جدا کرده و سپس بشویید.",
            timingFa = "نوبت اول + تکرار الزامی ۷ تا ۱۰ روز بعد برای قطع کامل چرخه تخم‌ها.",
            storageOrSafetyNoteFa =
              "هشدار مهم ایمنی: دایمتیکون قابل اشتعال است؛ تا پیش از شست‌وشوی کامل مو، از سشوار، شمع، اجاق گاز یا هر منبع حرارتی کاملاً فاصله بگیرید. در زیر ۲ سال فقط با نظر پزشک.",
            overlapWarningFa = "از ترکیب هم‌زمان با شامپوهای شیمیایی پرمترین یا لیندان خودداری کنید.",
            searchAliases = "پریم LS Prime Choked Lice دایمتیکون ۹۲ درصد سرم ضد شپش رشک کودکان بالای ۲ سال",
          ),
          PediatricPharmacyProductVariant(
            id = "hyg_sivand_antilice",
            nameFa = "شامپو ضدشپش گیاهی سیوند (Sivand Lice Defense Shampoo)",
            brandMakerFa = "سیوند (Sivand) • ایران",
            dosageFormFa = "شامپو گیاهی ضدشپش (همراه شانه دندانه‌ریز)",
            ageRangeFa = "کودکان بالای ۳ سال و بزرگسالان",
            photoResId = R.drawable.img_hyg_sivand_antilice,
            servingUnitFa = "ترکیبات کلیدی در فرمولاسیون",
            ingredients =
              listOf(
                PediatricIngredientRow(
                  "روغن چریش (Neem Oil) و عصاره‌های گیاهی",
                  "فرمول گیاهی فاقد آفت‌کش خشن",
                  "کمک به دفع و پاکسازی شپش سر و تسکین خارش پوست سر",
                ),
                PediatricIngredientRow(
                  "ترکیبات نرم‌کننده + شانه دندانه‌ریز همراه بسته",
                  "تسهیل شانه‌کشی مرطوب",
                  "آسان‌کردن جداکردن مکانیکی تخم‌ها (رشک) از ساقه مو",
                ),
              ),
            highlightsFa = listOf("پایه گیاهی (روغن چریش)", "همراه شانه دندانه‌ریز مخصوص", "کاهش خارش پوست سر"),
            howToUseFa =
              "طبق دستور بروشور روی موی مرطوب یا خشک ماساژ دهید، مدت توصیه‌شده صبر کنید، با شانه دندانه‌ریز موها را دسته به دسته شانه بکشید و کامل آبکشی کنید.",
            timingFa = "نوبت اول و تکرار طبق بروشور (معمولاً ۷ تا ۱۰ روز بعد) همراه شست‌وشوی ملحفه‌ها با آب داغ.",
            storageOrSafetyNoteFa =
              "مراقب تماس با چشم و دهان کودک باشید؛ در کودکان زیر ۳ سال یا دارای زخم باز پوست سر پیش از مصرف با پزشک یا داروساز مشورت شود.",
            searchAliases = "سیوند شامپو ضد شپش Sivand Lice Defense روغن چریش شانه ضد شپش رشک کودک",
          ),
        ),
    )

  val HYGIENE_FEEDING_BABY_GEAR =
    PediatricSupplementUsageGuide(
      formsBadgeFa = "شیشه‌شیر و سرشیشه آنتی‌کولیک بیبی‌لند / وی‌کر، پستانک شب‌تاب و لوازم نوزاد",
      timingHeadlineFa = "تطبیق جریان سرشیشه با سن شیرخوار • تعویض سیلیکون هر ۴ تا ۸ هفته",
      timingDetailsFa =
        "انتخاب بدنه بدون BPA، دریچه ضدنفخ مناسب و جریان متناسب با سن شیرخوار باعث تغذیه آرام‌تر و کاهش کولیک می‌شود. بازبینی روزانه سرشیشه و پستانک از نظر ترک‌خوردگی برای ایمنی نوزاد الزامی است.",
      variants =
        listOf(
          PediatricPharmacyProductVariant(
            id = "hyg_babyland_anticolic_bottle",
            nameFa = "شیشه‌شیر و سرشیشه آنتی‌کولیک بیبی‌لند و وی‌کر (Option+ / Colic-EZ / Wee Care)",
            brandMakerFa = "بیبی‌لند (Babyland) / وی‌کر (Wee Care) • ایران",
            dosageFormFa = "شیشه‌شیر پلی‌پروپیلن بدون BPA + سرشیشه سیلیکونی آنتی‌کولیک",
            ageRangeFa = "۰ تا ۳ ماه، ۳ تا ۶ ماه و +۶ ماه (بر اساس جریان سرشیشه)",
            photoResId = R.drawable.img_hyg_babyland_anticolic,
            servingUnitFa = "ویژگی‌های طراحی و ایمنی",
            ingredients =
              listOf(
                PediatricIngredientRow(
                  "بدنه پلی‌پروپیلن (PP) و سیلیکون گرید غذایی",
                  "۰٪ BPA (BPA-Free)",
                  "سبک، نشکن و ایمن در شست‌وشوی مکرر با آب گرم",
                ),
                PediatricIngredientRow(
                  "دریچه هوای آنتی‌کولیک (Option+ / Colic-EZ)",
                  "جریان آهسته، متوسط و سریع",
                  "تنظیم فشار داخل بطری و کاهش بلع هوا و نفخ شیرخوار",
                ),
              ),
            highlightsFa = listOf("فاقد BPA و ایمن برای نوزاد", "سیستم ضدنفخ (Anti-Colic)", "تنوع سایز سرشیشه ۰–۶ و +۶ ماه"),
            howToUseFa =
              "پیش از اولین مصرف ۵ دقیقه در آب جوش استریل کنید؛ حین شیردهی شیشه را طوری کج بگیرید که سرشیشه پر از شیر بماند و بلافاصله پس از وعده با برس اختصاصی بشویید.",
            timingFa = "شست‌وشوی فوری پس از هر وعده شیر و تعویض سرشیشه هر ۱ تا ۲ ماه یا با اولین نشانه ترک.",
            storageOrSafetyNoteFa =
              "هرگز شیشه‌شیر را در مایکروویو گرم نکنید (خطر نقاط داغ و سوختگی دهان) و پس از ۱۲ تا ۱۸ ماهگی به تدریج لیوان آموزشی را جایگزین کنید.",
            searchAliases = "شیشه شیر سرشیشه آنتی کولیک بیبی لند وی کر Babyland Option+ Colic-EZ Wee Care BPA Free",
          ),
          PediatricPharmacyProductVariant(
            id = "hyg_babyland_pacifier",
            nameFa = "پستانک ارتودنسی و شب‌تاب سیلیکونی بیبی‌لند و وی‌کر (BPA-Free)",
            brandMakerFa = "بیبی‌لند (Babyland) / وی‌کر (Wee Care) • ایران (کد ۳۸۳، ۴۸۰، ۴۸۲)",
            dosageFormFa = "پستانک سیلیکونی ارتودنسی / شب‌تاب با درپوش",
            ageRangeFa = "سایز ۱ (۰ تا ۶ ماه) و سایز ۲ (۶ تا ۱۸ ماه)",
            photoResId = R.drawable.img_hyg_babyland_pacifier,
            servingUnitFa = "ویژگی‌های طراحی و ایمنی",
            ingredients =
              listOf(
                PediatricIngredientRow(
                  "سیلیکون یکپارچه نرم بدون BPA",
                  "طراحی ارتودنسی با سوراخ تهویه سپر",
                  "کاهش تجمع بزاق و حساسیت دور دهان نوزاد",
                ),
                PediatricIngredientRow(
                  "مدل شب‌تاب (Luminescent) با درپوش بهداشتی",
                  "درخشش ملایم در تاریکی",
                  "پیداکردن آسان پستانک در شب بدون نیاز به روشن‌کردن چراغ",
                ),
              ),
            highlightsFa = listOf("سیلیکون ارتودنسی بدون BPA", "مدل شب‌تاب برای شب", "سپر تهویه‌دار ضدحساسیت دور دهان"),
            howToUseFa =
              "در نوزادان شیرمادرخوار پس از تثبیت شیردهی (حدود ۳–۴ هفتگی) استفاده شود؛ پیش از هر بار استفاده با کشش ملایم سلامت سر سیلیکونی را بررسی کنید.",
            timingFa = "شست‌وشوی روزانه و تعویض هر ۴ تا ۸ هفته یا فوری در صورت ترک یا چسبندگی.",
            storageOrSafetyNoteFa =
              "هرگز پستانک را به عسل یا شیرینی آغشته نکنید (خطر بوتولیسم زیر ۱ سال) و هرگز با نخ یا بند بلند دور گردن نوزاد نبندید.",
            searchAliases = "پستانک ارتودنسی شب تاب بیبی لند وی کر Babyland Luminescent Silicone Pacifier Wee Care",
          ),
          PediatricPharmacyProductVariant(
            id = "hyg_babyland_bottle_cleanser_500",
            nameFa = "مایع شوینده شیشه‌شیر و ظروف کودک بیبی‌لند (۵۰۰ میلی‌لیتر)",
            brandMakerFa = "بیبی‌لند • ایران",
            dosageFormFa = "مایع شوینده ظروف، بطری پمپی",
            ageRangeFa = "مصرف توسط بزرگسال",
            photoResId = 0,
            servingUnitFa = "مشخصات بسته‌بندی",
            ingredients = emptyList(),
            highlightsFa = listOf("شوینده شیشه‌شیر و ظروف", "بطری پمپی ۵۰۰ میلی‌لیتر"),
            howToUseFa = "طبق دستور برچسب برای شست‌وشوی ظروف استفاده و کاملاً آبکشی شود.",
            timingFa = "پس از استفاده از ظروف",
            storageOrSafetyNoteFa = "خوراکی نیست؛ دور از دسترس کودک نگهداری شود. جایگزین استریل‌کردن در موارد لازم نیست.",
            searchAliases = "بیبی لند شوینده شیشه شیر ظروف ۵۰۰ Babyland Bottle Cleanser",
          ),
          PediatricPharmacyProductVariant(
            id = "hyg_babyland_toy_cleanser_500",
            nameFa = "محلول پاک‌کننده سطوح و اسباب‌بازی کودک بیبی‌لند (۵۰۰ میلی‌لیتر)",
            brandMakerFa = "بیبی‌لند • ایران",
            dosageFormFa = "محلول پاک‌کننده، بطری اسپری",
            ageRangeFa = "مصرف توسط بزرگسال",
            photoResId = 0,
            servingUnitFa = "مشخصات بسته‌بندی",
            ingredients = emptyList(),
            highlightsFa = listOf("پاک‌کننده سطوح و اسباب‌بازی", "بطری اسپری ۵۰۰ میلی‌لیتر"),
            howToUseFa = "طبق دستور برچسب روی سطوح مجاز استفاده شود؛ برای وسایل در تماس با دهان، دستور آبکشی را رعایت کنید.",
            timingFa = "طبق نیاز و دستور برچسب",
            storageOrSafetyNoteFa = "خوراکی نیست؛ روی پوست کودک اسپری نشود، دور از دسترس کودک باشد. با شوینده‌های دیگر مخلوط نشود.",
            searchAliases = "بیبی لند پاک کننده اسباب بازی سطوح ۵۰۰ Babyland Toy Surface Cleanser",
          ),
          PediatricPharmacyProductVariant(
            id = "hyg_babyland_nipple_toy_care",
            nameFa = "لوازم بهداشتی نوزاد: رابط سینه، شوینده اسباب‌بازی، پودر لباسشویی و گوش‌پاک‌کن ایمن",
            brandMakerFa = "بیبی‌لند (Babyland) و گروه بهداشتی فیروز • ایران",
            dosageFormFa = "مجموعه مراقبت ایمن نوزاد و شیردهی",
            ageRangeFa = "بدو تولد تا ۳ سال",
            photoResId = 0,
            servingUnitFa = "اقلام کلیدی و استاندارد ایمنی",
            ingredients =
              listOf(
                PediatricIngredientRow(
                  "شوینده اسباب‌بازی و سطوح بیبی‌لند + پودر لباسشویی کودک فیروز",
                  "فرمول ملایم ضدحساسیت",
                  "شست‌وشوی ایمن لباس نوزاد و اسباب‌بازی‌های دهانی بدون تحریک پوست حساس",
                ),
                PediatricIngredientRow(
                  "رابط سینه سیلیکونی بیبی‌لند + گوش‌پاک‌کن ایمن کودک فیروز",
                  "سیلیکون نرم / سری پهن ایمنی",
                  "کمک موقت به شیردهی در شقاق سینه؛ گوش‌پاک‌کن ایمن صرفاً برای لاله بیرونی گوش و ناف",
                ),
              ),
            highlightsFa = listOf("شوینده بدون حساسیت لباس و اسباب‌بازی", "رابط سینه سیلیکونی شیردهی", "هشدار ایمنی گوش‌پاک‌کن"),
            howToUseFa =
              "لباس‌های نوزاد را جداگانه با پودر کودک بشویید و کامل آبکشی کنید؛ رابط سینه را پس از هر وعده بشویید و استریل نمایید.",
            timingFa = "شست‌وشوی منظم لباس و اسباب‌بازی دهانی + بازبینی روزانه سلامت وسایل.",
            storageOrSafetyNoteFa =
              "هشدار مهم: حتی گوش‌پاک‌کن ایمن کودک هرگز نباید وارد مجرای داخلی گوش شود و صرفاً برای پاکسازی لاله خارجی گوش و چین‌های پوستی است.",
            searchAliases = "رابط سینه بیبی لند شوینده اسباب بازی سطوح پودر لباسشویی کودک فیروز گوش پاک کن ایمن Nipple Shield",
          ),
        ),
    )
}
