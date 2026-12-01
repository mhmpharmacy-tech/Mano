package com.example.ui.components

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.LocalPharmacy
import androidx.compose.material.icons.rounded.Schedule
import androidx.compose.material.icons.rounded.Verified
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.ui.theme.ManoTheme
import com.example.ui.theme.manoBorderColor
import com.example.ui.theme.manoCardSurface

/**
 * Educational reference for common pediatric pharmacy supplement products (drops, syrups, sachets)
 * with clear administration ("نحوه مصرف"), optimal timing ("زمان مصرف"), and storage/safety tips.
 * Never prescribes an individual dose; parents are reminded to verify exact product concentration
 * and child-specific dosing with a pharmacist or pediatrician.
 */
data class PediatricPharmacyProductVariant(
  val id: String,
  val nameFa: String,
  val dosageFormFa: String,
  val ageRangeFa: String,
  val howToUseFa: String,
  val timingFa: String,
  val storageOrSafetyNoteFa: String,
  val searchAliases: String = "",
)

data class PediatricSupplementUsageGuide(
  val formsBadgeFa: String,
  val timingHeadlineFa: String,
  val timingDetailsFa: String,
  val variants: List<PediatricPharmacyProductVariant>,
) {
  fun buildSearchableText(): String =
    buildString {
      append(formsBadgeFa).append(' ')
      append(timingHeadlineFa).append(' ')
      append(timingDetailsFa).append(' ')
      variants.forEach { v ->
        append(v.nameFa).append(' ')
        append(v.dosageFormFa).append(' ')
        append(v.ageRangeFa).append(' ')
        append(v.howToUseFa).append(' ')
        append(v.timingFa).append(' ')
        append(v.storageOrSafetyNoteFa).append(' ')
        append(v.searchAliases).append(' ')
      }
    }
}

object PediatricSupplementCatalog {

  val VITAMIN_AD_D3 =
    PediatricSupplementUsageGuide(
      formsBadgeFa = "قطره A+D و D3",
      timingHeadlineFa = "صبح یا ظهر، همراه وعده شیر یا غذا",
      timingDetailsFa =
        "ویتامین‌های A و D محلول در چربی هستند؛ مصرف روزانه در یک ساعت ثابت (ترجیحاً صبح یا ظهر) همراه یا بلافاصله پس از وعده شیر یا غذای کودک جذب بهتری دارد و احتمال فراموشی را کم می‌کند.",
      variants =
        listOf(
          PediatricPharmacyProductVariant(
            id = "var_vit_ad_drops",
            nameFa = "قطره ویتامین A+D نوزادان (استاندارد داروخانه‌ای)",
            dosageFormFa = "قطره",
            ageRangeFa = "۱۵ روزگی تا ۲ سال",
            howToUseFa =
              "مقدار مرجع رایج کشوری معمولاً ۱ میلی‌لیتر (حدود ۲۵ قطره معادل ۴۰۰ واحد D3) با قطره‌چکان مدرج خود محصول؛ غلظت درج‌شده روی جعبه را پیش از شروع با داروساز تطبیق دهید.",
            timingFa = "یک‌بار در روز، صبح یا ظهر همراه یا بلافاصله پس از شیر یا غذا.",
            storageOrSafetyNoteFa =
              "در جای خشک و خنک و دور از نور نگهداری شود؛ هم‌زمان با قطره مولتی‌ویتامین حاوی A+D مصرف نشود.",
            searchAliases = "قطره آ د اد A+D نوزاد",
          ),
          PediatricPharmacyProductVariant(
            id = "var_vit_d3_drops",
            nameFa = "قطره ویتامین D3 خالص کودک",
            dosageFormFa = "قطره",
            ageRangeFa = "۱۵ روزگی تا ۶ سال",
            howToUseFa =
              "برخی برندها ۴۰۰ واحد را در ۱ قطره و برخی در ۱ میلی‌لیتر دارند؛ تنها با قطره‌چکان اختصاصی همان بطری اندازه‌گیری شود و برای کودکانی که شیرخشک غنی‌شده می‌خورند با پزشک یا داروساز هماهنگ شود.",
            timingFa = "یک‌بار در روز در ساعت ثابت، بلافاصله پس از شیر یا وعده اصلی غذا.",
            storageOrSafetyNoteFa =
              "از نگهداری در محیط گرم یا نور مستقیم خودداری کنید تا پایداری ویتامین D حفظ شود.",
            searchAliases = "ویتامین دی۳ D3 قطره دی",
          ),
        ),
    )

  val IRON_DROPS_AND_SYRUPS =
    PediatricSupplementUsageGuide(
      formsBadgeFa = "قطره و شربت آهن",
      timingHeadlineFa = "قطره معمولی: بین وعده‌ها با ۱–۲ ساعت فاصله از شیر • شربت: پس از ناهار یا شام",
      timingDetailsFa =
        "قطره‌های آهن معمولی بین دو وعده غذایی (۱ ساعت قبل یا ۲ ساعت بعد از شیر، ماست و چای) بیشترین جذب را دارند. فرم‌های لیپوزومال (مانند سیدرال و لیپوزوفر) تداخل کمتری با غذا دارند و شربت‌های ترکیبی آهن (مانند فروگلوبین) پس از وعده اصلی معده را کمتر تحریک می‌کنند.",
      variants =
        listOf(
          PediatricPharmacyProductVariant(
            id = "var_iron_sideral",
            nameFa = "قطره آهن سیدرال گوچه (SiderAL Gocce) — لیپوزومال",
            dosageFormFa = "قطره",
            ageRangeFa = "۶ تا ۲۴ ماه",
            howToUseFa =
              "بطری را پیش از هر مصرف خوب تکان دهید؛ مقدار تجویزشده توسط پزشک را با قطره‌چکان مدرج مستقیم در دهان کودک یا با کمی آب بدهید. پوشش لیپوزومی باعث حداقل سیاهی دندان و عارضه گوارشی می‌شود.",
            timingFa =
              "در یک ساعت ثابت از روز (ترجیحاً بین دو وعده شیردهی)؛ تداخل بسیار کمتری با شیر و غذا دارد.",
            storageOrSafetyNoteFa =
              "پس از آماده‌سازی طبق بروشور، معمولاً در یخچال نگهداری و در مهلت درج‌شده مصرف می‌شود.",
            searchAliases = "سیدرال Sideral Gocce آهن لیپوزومال سوکروزومیال بدون سیاهی دندان",
          ),
          PediatricPharmacyProductVariant(
            id = "var_iron_liposofer",
            nameFa = "قطره و شربت آهن لیپوزوفر (Liposofer)",
            dosageFormFa = "قطره و شربت",
            ageRangeFa = "قطره: ۶–۲۴ ماه • شربت: ۱ سال+",
            howToUseFa =
              "شیشه را پیش از مصرف کامل تکان دهید و فقط با قطره‌چکان یا پیمانه مدرج داخل جعبه اندازه بگیرید. طعم ملایم‌تر و احتمال بسیار کمتری برای تغییر رنگ دندان دارد.",
            timingFa =
              "با معده خالی یا پر قابل مصرف است؛ برای جذب ایده‌آل‌تر با فاصله از لبنیات یا همراه کمی آب‌میوه طبیعی حاوی ویتامین C داده شود.",
            storageOrSafetyNoteFa =
              "درب ایمن را محکم ببندید و کاملاً دور از دسترس کودک نگهداری کنید.",
            searchAliases = "لیپوزوفر Liposofer قطره آهن شربت آهن لیپوزومال",
          ),
          PediatricPharmacyProductVariant(
            id = "var_iron_ferrofort",
            nameFa = "قطره آهن فروفورت (Ferrofort) و قطره‌های استاندارد آهن",
            dosageFormFa = "قطره",
            ageRangeFa = "۶ تا ۲۴ ماه",
            howToUseFa =
              "با قطره‌چکان در بخش عقب زبان بچکانید و بلافاصله چند قاشق آب یا کمی پوره میوه حاوی ویتامین C بدهید؛ سپس دندان‌های شیری را با گاز مرطوب یا مسواک نرم پاک کنید.",
            timingFa =
              "بین دو وعده غذایی با ۱ تا ۲ ساعت فاصله از شیر، ماست و چای؛ در صورت دل‌درد، کمی پس از غذا داده شود.",
            storageOrSafetyNoteFa =
              "تیره شدن رنگ مدفوع طبیعی است؛ دوز دقیق را فقط بر اساس وزن و نظر پزشک یا داروساز تنظیم کنید.",
            searchAliases = "فروفورت Ferrofort آیرون کید فروکیدز قطره آهن",
          ),
          PediatricPharmacyProductVariant(
            id = "var_iron_feroglobin",
            nameFa = "شربت آهن فروگلوبین (Feroglobin) و شربت‌های آهن کودک",
            dosageFormFa = "شربت",
            ageRangeFa = "۱ تا ۱۲ سال",
            howToUseFa =
              "بطری را پیش از مصرف خوب تکان دهید و مقدار تجویزی را تنها با سرنگ خوراکی یا پیمانه مدرج (نه قاشق خانگی) بدهید؛ پس از مصرف کمی آب بنوشد.",
            timingFa =
              "بلافاصله پس از وعده اصلی غذا (ناهار یا شام) برای کاهش تهوع و دل‌درد؛ ۱ تا ۲ ساعت فاصله از لبنیات، چای و مکمل کلسیم یا زینک.",
            storageOrSafetyNoteFa =
              "چون حاوی ویتامین‌های B و زینک نیز هست، از مصرف هم‌زمان با مولتی‌ویتامین حاوی آهن بدون مشورت داروساز پرهیز شود.",
            searchAliases = "فروگلوبین Feroglobin شربت آهن کودکان آیرون پلاس سندروس",
          ),
        ),
    )

  val MULTIVITAMIN_AND_ZINC =
    PediatricSupplementUsageGuide(
      formsBadgeFa = "قطره و شربت مولتی‌ویتامین + زینک",
      timingHeadlineFa = "صبح پس از صبحانه یا ظهر همراه ناهار (پرهیز از مصرف شبانه)",
      timingDetailsFa =
        "قطره و شربت‌های مولتی‌ویتامین به دلیل وجود ویتامین‌های محلول در چربی (A، D، E) همراه غذا بهتر جذب می‌شوند و به علت ویتامین‌های گروه B بهتر است صبح یا ظهر داده شوند تا خواب شب کودک سبک نشود. مکمل زینک با آهن و کلسیم ۱ تا ۲ ساعت فاصله داشته باشد.",
      variants =
        listOf(
          PediatricPharmacyProductVariant(
            id = "var_multi_pediabest_drops",
            nameFa = "قطره مولتی‌ویتامین پدیابست (Pediabest) و قطره‌های نوزادی",
            dosageFormFa = "قطره",
            ageRangeFa = "۱۵ روزگی تا ۲ سال",
            howToUseFa =
              "پیش از مصرف بطری را به‌آرامی تکان دهید؛ دوز مرجع رایج بروشور معمولاً ۱ میلی‌لیتر در روز با سرنگ یا قطره‌چکان مدرج خود جعبه (در صورت مصرف، قطره A+D جداگانه تکرار نشود).",
            timingFa = "صبح یا ظهر همراه یا بلافاصله پس از شیر یا غذا؛ از مصرف در عصر و شب پرهیز شود.",
            storageOrSafetyNoteFa =
              "در جای خشک و خنک نگهداری شود؛ پیش از شروع هم‌زمان با شیرخشک غنی‌شده با داروساز مشورت کنید.",
            searchAliases = "پدیابست Pediabest قطره مولتی ویتامین بیبی جوس نوزاد",
          ),
          PediatricPharmacyProductVariant(
            id = "var_multi_adzir",
            nameFa = "قطره آدزیر (Adzir — ویتامین A+D همراه آهن و زینک)",
            dosageFormFa = "قطره",
            ageRangeFa = "۶ تا ۲۴ ماه",
            howToUseFa =
              "مقدار تعیین‌شده (معمولاً ۱ میلی‌لیتر روزانه طبق بروشور و تأیید پزشک) را با قطره‌چکان مدرج بدهید؛ چون حاوی آهن است پس از مصرف کمی آب بدهید و دندان‌ها را پاک کنید.",
            timingFa = "صبح یا ظهر بلافاصله پس از وعده غذایی (معده پر) برای پیشگیری از ناراحتی معده.",
            storageOrSafetyNoteFa =
              "هشدار تداخل: به دلیل داشتن آهن و ویتامین A+D، هم‌زمان با قطره آهن یا A+D جداگانه بدون نظر پزشک داده نشود.",
            searchAliases = "آدزیر Adzir ویتان قطره مولتی ویتامین آهن دار",
          ),
          PediatricPharmacyProductVariant(
            id = "var_multi_sanostol",
            nameFa = "شربت مولتی‌ویتامین سانستول (Sanostol) و شربت پدیابست",
            dosageFormFa = "شربت",
            ageRangeFa = "۱ تا ۶ سال به بالا",
            howToUseFa =
              "بطری را پیش از هر نوبت تکان دهید و دقیقاً با پیمانه یا سرنگ مدرج (معمولاً ۵ میلی‌لیتر طبق سن و برچسب محصول، زیر نظر پزشک یا داروساز) اندازه بگیرید.",
            timingFa = "صبح بعد از صبحانه (و در صورت دو نوبت روزانه، ظهر همراه ناهار)؛ عصر و شب توصیه نمی‌شود.",
            storageOrSafetyNoteFa =
              "پس از باز شدن در جای خنک یا یخچال طبق دستور روی جعبه نگهداری شود.",
            searchAliases = "سانستول Sanostol مولتی سانستول شربت مولتی ویتامین پدیابست کیندر کیدزپلاس",
          ),
          PediatricPharmacyProductVariant(
            id = "var_multi_mim_zinc",
            nameFa = "شربت میم اورنج (Mim Orange) و شربت زینک سولفات/پلاس",
            dosageFormFa = "شربت",
            ageRangeFa = "۱ تا ۱۲ سال",
            howToUseFa =
              "بطری را خوب تکان دهید و با پیمانه استاندارد بدهید. شربت میم حاوی مولتی‌ویتامین، آهن و زینک است؛ شربت زینک ساده در اسهال حاد کودک (پروتکل WHO) با دوز سنی و نظر داروساز یا پزشک مصرف می‌شود.",
            timingFa =
              "شربت میم همراه یا بلافاصله پس از غذا (دور از چای و لبنیات زیاد)؛ شربت زینک با ۱ تا ۲ ساعت فاصله از قطره آهن و کلسیم.",
            storageOrSafetyNoteFa =
              "از ترکیب چند شربت تقویتی و قطره به‌صورت هم‌زمان پرهیز کنید تا دریافت بیش از حد ریزمغذی رخ ندهد.",
            searchAliases = "میم Mim Orange زینک پلاس زینک سولفات شربت روی اشتهاآور مولتی ویتامین",
          ),
        ),
    )

  val PROBIOTICS_DROPS_AND_SACHETS =
    PediatricSupplementUsageGuide(
      formsBadgeFa = "قطره و ساشه پروبیوتیک (پدی‌لاکت، بایوکید، پروکید)",
      timingHeadlineFa = "همراه یا پس از شیر/غذا در دمای ولرم یا خنک • ۲ تا ۳ ساعت فاصله از آنتی‌بیوتیک",
      timingDetailsFa =
        "پروبیوتیک‌ها باکتری‌های زنده مفید هستند؛ گرمای بالای ۳۷ تا ۴۰ درجه آن‌ها را غیرفعال می‌کند. بهترین زمان، همراه یا بلافاصله پس از شیر یا غذا در ساعت ثابت روز است و هنگام مصرف آنتی‌بیوتیک باید دست‌کم ۲ تا ۳ ساعت فاصله رعایت شود.",
      variants =
        listOf(
          PediatricPharmacyProductVariant(
            id = "var_prob_pedilact",
            nameFa = "قطره پدی‌لاکت (PediLact) — زیست‌تخمیر",
            dosageFormFa = "قطره",
            ageRangeFa = "نوزادی تا ۲ سال",
            howToUseFa =
              "پیش از هر بار مصرف بطری را خوب تکان دهید تا سویه‌ها یکنواخت شوند. مقدار مرجع رایج بروشور ۵ تا ۱۵ قطره در روز (یا طبق تجویز پزشک) مستقیم در دهان یا در قاشق شیر/آب ولرم (هرگز داغ نباشد).",
            timingFa =
              "در ساعت ثابت روز (همراه یا بعد از شیردهی؛ در دوزهای بالاتر قابل تقسیم در روز)؛ حداقل ۲ تا ۳ ساعت فاصله از آنتی‌بیوتیک.",
            storageOrSafetyNoteFa =
              "نگهداری اصلی در یخچال (۲ تا ۸ درجه سانتی‌گراد)؛ ۱۰ دقیقه پیش از دادن از یخچال بیرون بگذارید؛ پس از باز شدن تا ۲ ماه قابل مصرف است.",
            searchAliases = "پدی لاکت پدی‌لاکت پد لاکت پدلاکت PediLact زیست تخمیر کولیک نوزاد",
          ),
          PediatricPharmacyProductVariant(
            id = "var_prob_biokid",
            nameFa = "ساشه پروبیوتیک بایوکید (BioKid)",
            dosageFormFa = "ساشه (پودر)",
            ageRangeFa = "کودکان ۲ سال+ (یا طبق نظر پزشک)",
            howToUseFa =
              "بایوکید مکمل پروبیوتیک حاوی بیفیدوباکتریوم لاکتیس است (مولتی‌ویتامین نیست). محتوای ۱ ساشه (یا ۱ تا ۲ ساشه طبق بروشور و نظر پزشک) را در آب، شیر یا آبمیوه خنک یا ولرم حل کرده و بلافاصله به کودک بدهید.",
            timingFa =
              "حین یا بلافاصله پس از وعده غذایی برای حفاظت بهتر از باکتری‌ها در برابر اسید معده؛ حداقل ۲ تا ۳ ساعت فاصله از آنتی‌بیوتیک.",
            storageOrSafetyNoteFa =
              "هرگز در مایع یا غذای داغ حل نکنید؛ در جای خشک و خنک (زیر ۲۵ درجه) و دور از رطوبت نگهداری شود.",
            searchAliases = "بایوکید بایو کید BioKid بیوکید ساشه پروبیوتیک اسهال نفخ",
          ),
          PediatricPharmacyProductVariant(
            id = "var_prob_prokid_drop",
            nameFa = "قطره پروکید (ProKid Drop)",
            dosageFormFa = "قطره",
            ageRangeFa = "از بدو تولد تا ۲ سال",
            howToUseFa =
              "شیشه قطره را پیش از مصرف کامل تکان دهید؛ مقدار مرجع رایج معمولاً ۵ قطره در روز (یا طبق دستور پزشک) مستقیم در دهان یا مخلوط در کمی شیر یا آب ولرم.",
            timingFa =
              "یک‌بار در روز در ساعت ثابت، همراه یا بلافاصله پس از شیر؛ حداقل ۲ ساعت فاصله از آنتی‌بیوتیک.",
            storageOrSafetyNoteFa =
              "دمای نگهداری روی جعبه همان سری ساخت (یخچالی یا زیر ۲۵ درجه) و مهلت پس از باز شدن را بررسی کنید.",
            searchAliases = "پروکید پرو کید ProKid قطره پروکید کولیک دل پیچه نوزاد",
          ),
          PediatricPharmacyProductVariant(
            id = "var_prob_prokid_kidilact_sachet",
            nameFa = "ساشه پروکید (ProKid) و ساشه کیدی‌لاکت (KidiLact)",
            dosageFormFa = "ساشه (پودر)",
            ageRangeFa = "کودکان ۱ تا ۲ سال به بالا",
            howToUseFa =
              "محتویات ۱ ساشه (یا ۱ تا ۲ ساشه طبق نظر پزشک) را در کمی آب، ماست، شیر یا غذای خنک/ولرم (زیر ۳۷ درجه) مخلوط کرده و فوراً میل شود.",
            timingFa =
              "همراه یا بلافاصله پس از وعده غذایی؛ در دوره آنتی‌بیوتیک حداقل ۲ ساعت فاصله زمانی رعایت شود.",
            storageOrSafetyNoteFa =
              "در نوزادان نارس یا کودکان با نقص ایمنی، مصرف هرگونه پروبیوتیک تنها با تأیید مستقیم پزشک مجاز است.",
            searchAliases = "کیدی لاکت کیدی‌لاکت KidiLact ساشه پروکید ProKid Sachet سین بیوتیک",
          ),
        ),
    )

  val OMEGA3_SYRUP =
    PediatricSupplementUsageGuide(
      formsBadgeFa = "شربت امگا-۳ (DHA)",
      timingHeadlineFa = "همراه یا بلافاصله پس از وعده اصلی غذا (ناهار یا شام)",
      timingDetailsFa =
        "اسیدهای چرب امگا-۳ (EPA و DHA) در حضور چربی وعده اصلی غذا بهتر جذب می‌شوند و مصرف پس از ناهار یا شام از برگشت طعم ماهی جلوگیری می‌کند.",
      variants =
        listOf(
          PediatricPharmacyProductVariant(
            id = "var_omega3_syrup",
            nameFa = "شربت امگا-۳ و DHA مخصوص کودکان",
            dosageFormFa = "شربت",
            ageRangeFa = "۲ تا ۶ سال به بالا",
            howToUseFa =
              "پیش از مصرف بطری را به‌آرامی تکان دهید و مقدار درج‌شده روی برچسب متناسب با سن کودک را با سرنگ خوراکی یا پیمانه مدرج بدهید؛ هرگز کپسول بزرگسالان را به کودک ندهید.",
            timingFa = "یک‌بار در روز همراه یا بلافاصله پس از وعده اصلی غذا (ناهار یا شام).",
            storageOrSafetyNoteFa =
              "پس از باز شدن در بطری، اغلب شربت‌های امگا-۳ برای حفظ تازگی و جلوگیری از اکسید شدن باید در یخچال نگهداری شوند.",
            searchAliases = "امگا ۳ امگا۳ شربت امگا Omega3 DHA EPA روغن ماهی کودکان",
          ),
        ),
    )

  fun forGuideId(id: String): PediatricSupplementUsageGuide? =
    when (id) {
      "supp_vit_ad_d3", "rec_vit_d3" -> VITAMIN_AD_D3
      "supp_iron", "rec_iron_drops" -> IRON_DROPS_AND_SYRUPS
      "supp_zinc_multi", "rec_zinc_multi" -> MULTIVITAMIN_AND_ZINC
      "supp_probiotic", "rec_probiotic" -> PROBIOTICS_DROPS_AND_SACHETS
      "supp_omega3", "rec_omega3" -> OMEGA3_SYRUP
      else -> null
    }
}

/**
 * Prominent dedicated card highlighting optimal timing ("زمان مصرف") inside supplement detail sheets.
 */
@Composable
fun PediatricSupplementTimingCard(
  timingHeadlineFa: String,
  timingDetailsFa: String,
  accentColor: Color,
  testTagValue: String,
  modifier: Modifier = Modifier,
) {
  Surface(
    color = ManoTheme.colors.cyan.container,
    shape = RoundedCornerShape(16.dp),
    border = BorderStroke(1.dp, ManoTheme.colors.cyan.border),
    modifier = modifier.fillMaxWidth().testTag(testTagValue),
  ) {
    Column(
      modifier = Modifier.padding(14.dp),
      verticalArrangement = Arrangement.spacedBy(6.dp),
    ) {
      Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(7.dp),
      ) {
        Icon(
          imageVector = Icons.Rounded.Schedule,
          contentDescription = null,
          tint = accentColor,
          modifier = Modifier.size(18.dp),
        )
        Text(
          text = "زمان مصرف بهینه",
          style = MaterialTheme.typography.labelLarge,
          fontWeight = FontWeight.ExtraBold,
          color = ManoTheme.colors.cyan.accentInk,
        )
      }
      Text(
        text = timingHeadlineFa,
        style = MaterialTheme.typography.bodySmall,
        fontWeight = FontWeight.Bold,
        color = MaterialTheme.colorScheme.onSurface,
      )
      Text(
        text = timingDetailsFa,
        style = MaterialTheme.typography.bodySmall,
        color = MaterialTheme.colorScheme.onSurfaceVariant,
      )
    }
  }
}

/**
 * Structured pharmacy reference cards listing common pediatric drops, syrups, and sachets
 * (e.g., PediLact, BioKid, ProKid, SiderAL, Liposofer, Feroglobin, Pediabest, Sanostol, Mim)
 * with explicit "نحوه مصرف" and "زمان مصرف" blocks.
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun PediatricPharmacyProductVariantsCard(
  usageGuide: PediatricSupplementUsageGuide,
  accentColor: Color,
  testTagValue: String,
  modifier: Modifier = Modifier,
) {
  if (usageGuide.variants.isEmpty()) return

  Surface(
    color = manoCardSurface(),
    shape = RoundedCornerShape(16.dp),
    border = BorderStroke(1.dp, accentColor.copy(alpha = 0.28f)),
    modifier = modifier.fillMaxWidth().testTag(testTagValue),
  ) {
    Column(
      modifier = Modifier.padding(14.dp),
      verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
      Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(7.dp),
      ) {
        Icon(
          imageVector = Icons.Rounded.LocalPharmacy,
          contentDescription = null,
          tint = accentColor,
          modifier = Modifier.size(19.dp),
        )
        Column(verticalArrangement = Arrangement.spacedBy(1.dp)) {
          Text(
            text = "محصولات رایج داروخانه‌ای (${usageGuide.formsBadgeFa})",
            style = MaterialTheme.typography.labelLarge,
            fontWeight = FontWeight.ExtraBold,
            color = accentColor,
          )
          Text(
            text = "راهنمای آموزشی نحوه مصرف و زمان مصرف هر شکل دارویی",
            style = MaterialTheme.typography.labelSmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
          )
        }
      }

      usageGuide.variants.forEachIndexed { idx, variant ->
        Surface(
          color = MaterialTheme.colorScheme.surfaceContainerLow,
          shape = RoundedCornerShape(13.dp),
          border = BorderStroke(1.dp, manoBorderColor()),
          modifier = Modifier.fillMaxWidth().testTag("variant_card_${variant.id}"),
        ) {
          Column(
            modifier = Modifier.padding(11.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp),
          ) {
            Text(
              text = variant.nameFa,
              style = MaterialTheme.typography.titleSmall,
              fontWeight = FontWeight.Bold,
              color = MaterialTheme.colorScheme.onSurface,
            )
            FlowRow(
              horizontalArrangement = Arrangement.spacedBy(6.dp),
              verticalArrangement = Arrangement.spacedBy(4.dp),
            ) {
              Surface(
                color = accentColor.copy(alpha = 0.14f),
                shape = RoundedCornerShape(8.dp),
              ) {
                Text(
                  text = variant.dosageFormFa,
                  style = MaterialTheme.typography.labelSmall,
                  fontWeight = FontWeight.Bold,
                  color = accentColor,
                  modifier = Modifier.padding(horizontal = 7.dp, vertical = 2.dp),
                )
              }
              Surface(
                color = MaterialTheme.colorScheme.secondaryContainer,
                shape = RoundedCornerShape(8.dp),
              ) {
                Text(
                  text = variant.ageRangeFa,
                  style = MaterialTheme.typography.labelSmall,
                  fontWeight = FontWeight.Medium,
                  color = MaterialTheme.colorScheme.onSecondaryContainer,
                  modifier = Modifier.padding(horizontal = 7.dp, vertical = 2.dp),
                )
              }
            }
            HorizontalDivider(color = manoBorderColor().copy(alpha = 0.7f))
            Text(
              text = "نحوه مصرف: ${variant.howToUseFa}",
              style = MaterialTheme.typography.bodySmall,
              color = MaterialTheme.colorScheme.onSurface,
            )
            Text(
              text = "زمان مصرف: ${variant.timingFa}",
              style = MaterialTheme.typography.bodySmall,
              fontWeight = FontWeight.SemiBold,
              color = ManoTheme.colors.cyan.accentInk,
            )
            Text(
              text = "نگهداری و احتیاط: ${variant.storageOrSafetyNoteFa}",
              style = MaterialTheme.typography.labelSmall,
              color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
          }
        }
        if (idx < usageGuide.variants.lastIndex) {
          // Spacing handled by Column Arrangement.spacedBy(10.dp)
        }
      }

      Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(6.dp),
      ) {
        Icon(
          imageVector = Icons.Rounded.Verified,
          contentDescription = null,
          tint = MaterialTheme.colorScheme.primary,
          modifier = Modifier.size(15.dp),
        )
        Text(
          text = "نام محصولات صرفاً جهت آموزش نحوه و زمان مصرف است؛ دوز دقیق هر کودک باید با بروشور محصول و نظر پزشک یا داروساز تطبیق داده شود.",
          style = MaterialTheme.typography.labelSmall,
          color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
      }
    }
  }
}
