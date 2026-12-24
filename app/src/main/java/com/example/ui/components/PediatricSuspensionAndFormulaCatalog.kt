package com.example.ui.components

import androidx.annotation.DrawableRes
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Apps
import androidx.compose.material.icons.rounded.BabyChangingStation
import androidx.compose.material.icons.rounded.ChildCare
import androidx.compose.material.icons.rounded.ChildFriendly
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.HealthAndSafety
import androidx.compose.material.icons.rounded.Info
import androidx.compose.material.icons.rounded.MedicalServices
import androidx.compose.material.icons.rounded.Medication
import androidx.compose.material.icons.rounded.Restaurant
import androidx.compose.material.icons.rounded.Schedule
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material.icons.rounded.TrendingUp
import androidx.compose.material.icons.rounded.WarningAmber
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.R
import com.example.domain.util.PersianNormalizer
import com.example.ui.theme.ManoTheme
import com.example.ui.theme.manoBorderColor
import com.example.ui.theme.manoCardSurface

data class PediatricSuspensionGuide(
  val id: String,
  val nameFa: String,
  val genericNameEn: String,
  val categoryFa: String,
  val requiresPrescription: Boolean,
  val concentrationsFa: List<String>,
  val concentrationAlertFa: String,
  val reconstitutionFa: String,
  val openedShelfLifeFa: String,
  val measurementGuidanceFa: String,
  val criticalDonTsFa: String,
  val searchAliases: String,
)

data class VerifiedInfantFormulaGroup(
  val id: String,
  val titleFa: String,
  val ageRangeFa: String,
  val clinicalRoleFa: String,
  val exampleBrandsFa: List<String>,
  val requiresClinicianOrder: Boolean,
  val preparationRuleFa: String,
  val safetyNoteFa: String,
)

data class VerifiedNutritionPackshotItem(
  val id: String,
  val titleFa: String,
  val stageOrAgeFa: String,
  @DrawableRes val photoResId: Int,
  val honeyUnder12mBlocked: Boolean = false,
)

enum class FormulaCategoryFilter(val id: String, val labelFa: String) {
  ALL("all", "همه رده‌ها (۵)"),
  BASE_1_3("base_1_3", "پایه سنی ۱ تا ۳"),
  SPECIALTY("specialty", "تخصصی پزشکی (AR / حساسیت)"),
}

object PediatricSuspensionAndFormulaCatalog {
  val SUSPENSION_REFERENCE_LABELS: Map<String, List<String>> = mapOf(
    "susp_amoxicillin" to listOf("https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=88e76bdd-39f2-48c4-91ca-609511afd382"),
    "susp_co_amoxiclav" to listOf("https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=04a31a42-d79e-bbb4-e063-6394a90a63ee", "https://www.medicines.org.uk/emc/product/10038/smpc"),
    "susp_azithromycin" to listOf("https://www.dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=99e5bd22-a721-4e2e-a46c-d61a53c25c3d", "https://www.dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?audience=professional&setid=6cb41b00-0589-42d0-9e3e-230385768875"),
    "susp_cefixime" to listOf("https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=6d68dbd9-7d75-4ff1-91db-79ff8ae879ec"),
  )

  val SUSPENSIONS: List<PediatricSuspensionGuide> =
    listOf(
      PediatricSuspensionGuide(
        id = "susp_amoxicillin",
        nameFa = "سوسپانسیون آموکسی‌سیلین کودکان",
        genericNameEn = "Amoxicillin Oral Suspension",
        categoryFa = "آنتی‌بیوتیک سوسپانسیون (نیازمند نسخه)",
        requiresPrescription = true,
        concentrationsFa = listOf("۱۲۵ mg در ۵ mL (نمونه غلظت)", "۲۵۰ mg در ۵ mL (دوبرابر غلیظ‌تر)"),
        concentrationAlertFa =
          "نمونه‌های ۱۲۵ و ۲۵۰ mg/5 mL از نظر غلظت دو برابر تفاوت دارند؛ هر تغییر فرآورده یا غلظت باید با داروساز و نسخه تطبیق داده شود.",
        reconstitutionFa =
          "اگر داروخانه فرآورده را آماده نکرده است، فقط نوع و حجم حلال و مراحل بازسازی درج‌شده در بروشور همان بطری را رعایت کنید. حجم نهایی بطری برابر حجم آب افزودنی نیست. در صورت ابهام، قبل از آماده‌سازی با داروساز هماهنگ کنید.",
        openedShelfLifeFa = "مدت و دمای نگهداری از برچسب همان فرآورده. نمونه برچسب آمریکایی DailyMed برای ۱۲۵ و ۲۵۰ mg/5 mL: دورریزی پس از ۱۴ روز؛ یخچال ترجیحی، نه الزامی. قابل تعمیم به برند ایرانی نیست.",
        measurementGuidanceFa = "قبل از هر نوبت طبق بروشور خوب تکان دهید؛ مقدار تجویزی را با سرنگ مدرج خوراکی mL اندازه بگیرید. فاصله و طول دوره صرفاً مطابق نسخه.",
        criticalDonTsFa = "تاریخ بازسازی و دورریزی را داروساز مشخص کند. دارو را طبق دوره تجویزی مصرف کنید؛ باقی‌مانده را برای بیماری دیگر نگه ندارید.",
        searchAliases = "آموکسی سیلین آموکسی‌سیلین ۱۲۵ ۲۵۰ سوسپانسیون آنتی بیوتیک فاراموکس",
      ),
      PediatricSuspensionGuide(
        id = "susp_co_amoxiclav",
        nameFa = "سوسپانسیون کوآموکسی‌کلاو (آگمنتین / فارمنتین)",
        genericNameEn = "Amoxicillin + Clavulanate Suspension",
        categoryFa = "آنتی‌بیوتیک سوسپانسیون (نیازمند نسخه)",
        requiresPrescription = true,
        concentrationsFa =
          listOf(
            "۱۲۵ + ۳۱٫۲۵ mg در ۵ mL (آموکسی‌سیلین + کلاولانات)",
            "۲۰۰ + ۲۸٫۵ mg در ۵ mL",
            "۲۵۰ + ۶۲٫۵ mg در ۵ mL",
            "۴۰۰ + ۵۷ mg در ۵ mL",
          ),
        concentrationAlertFa =
          "هر دو ماده مؤثره را جداگانه بر حسب mg/5 mL بررسی کنید؛ نسبت‌های ۴:۱ و حدود ۷:۱ معادل نیستند. از جمع دو ماده برای محاسبه دوز آموکسی‌سیلین یا تعیین فاصله مصرف استفاده نکنید.",
        reconstitutionFa =
          "اگر داروخانه فرآورده را آماده نکرده است، فقط نوع و حجم حلال و مراحل بازسازی درج‌شده در بروشور همان بطری را رعایت کنید. حجم نهایی بطری برابر حجم آب افزودنی نیست. در صورت ابهام، قبل از آماده‌سازی با داروساز هماهنگ کنید.",
        openedShelfLifeFa = "نگهداری پس از بازسازی طبق برچسب همان فرآورده؛ نمونه AUGMENTIN آمریکا: یخچال و دورریزی پس از ۱۰ روز؛ نمونه Augmentin Duo بریتانیا ۴۰۰/۵۷: یخچال و ۷ روز. این اعداد دستور عمومی برندهای ایران نیستند.",
        measurementGuidanceFa = "در برچسب AUGMENTIN مصرف در ابتدای غذا توصیه شده است؛ برای فرآورده تجویزشده دستور همان برچسب و داروساز را رعایت کنید. قبل از مصرف خوب تکان دهید و با سرنگ خوراکی اندازه بگیرید.",
        criticalDonTsFa =
          "تاریخ دورریزی و زنجیره دمایی را بررسی کنید؛ تغییر رنگ یا نگهداری نامطمئن نیازمند بررسی داروساز است. ظاهر طبیعی به تنهایی پایداری را ثابت نمی‌کند.",
        searchAliases = "کوآموکسی کلاو کواموکسی کلاو آگمنتین فارمنتین ۱۵۶ ۲۲۸ ۳۱۲ ۴۵۷",
      ),
      PediatricSuspensionGuide(
        id = "susp_azithromycin",
        nameFa = "سوسپانسیون آزیترومایسین کودکان",
        genericNameEn = "Azithromycin Oral Suspension",
        categoryFa = "آنتی‌بیوتیک سوسپانسیون (نیازمند نسخه)",
        requiresPrescription = true,
        concentrationsFa = listOf("۱۰۰ mg در ۵ mL", "۲۰۰ mg در ۵ mL (دوبرابر غلیظ‌تر)"),
        concentrationAlertFa =
          "نمونه‌های ۱۰۰ و ۲۰۰ mg/5 mL دو برابر تفاوت غلظت دارند. نام ژنریک و حجم به تنهایی برای تطبیق نسخه کافی نیست.",
        reconstitutionFa =
          "اگر داروخانه فرآورده را آماده نکرده است، فقط نوع و حجم حلال و مراحل بازسازی درج‌شده در بروشور همان بطری را رعایت کنید. حجم نهایی بطری برابر حجم آب افزودنی نیست. در صورت ابهام، قبل از آماده‌سازی با داروساز هماهنگ کنید.",
        openedShelfLifeFa = "دما و مهلت از برچسب همان فرآورده؛ نمونه‌های DailyMed: ۱۰ روز پس از بازسازی با محدوده ۵ تا ۳۰ یا ۵ تا ۲۵ درجه سانتی‌گراد، بسته به برچسب. حکم عمومی ممنوعیت یخچال یا دمای اتاق صادر نشود.",
        measurementGuidanceFa = "قبل از هر نوبت طبق بروشور خوب تکان دهید؛ مقدار تجویزی را با سرنگ مدرج خوراکی mL اندازه بگیرید. فاصله و طول دوره صرفاً مطابق نسخه.",
        criticalDonTsFa =
          "تعداد روزهای پایداری پس از بازسازی برابر طول دوره تجویزی نیست. باقیمانده را برای درمان بعدی نگه ندارید.",
        searchAliases = "آزیترومایسین ازیترومایسین ۱۰۰ ۲۰۰ زیتروماکس سوسپانسیون",
      ),
      PediatricSuspensionGuide(
        id = "susp_cefixime",
        nameFa = "سوسپانسیون سفیکسیم کودکان",
        genericNameEn = "Cefixime Oral Suspension",
        categoryFa = "آنتی‌بیوتیک سوسپانسیون (نیازمند نسخه)",
        requiresPrescription = true,
        concentrationsFa = listOf("۱۰۰ mg در ۵ mL", "۲۰۰ mg در ۵ mL (نمونه برچسب مرجع)"),
        concentrationAlertFa =
          "نمونه‌های ۱۰۰ و ۲۰۰ mg/5 mL در برچسب‌های مرجع متفاوت‌اند؛ موجودی و غلظت هر فرآورده ایرانی باید جداگانه تطبیق داده شود.",
        reconstitutionFa =
          "اگر داروخانه فرآورده را آماده نکرده است، فقط نوع و حجم حلال و مراحل بازسازی درج‌شده در بروشور همان بطری را رعایت کنید. حجم نهایی بطری برابر حجم آب افزودنی نیست. در صورت ابهام، قبل از آماده‌سازی با داروساز هماهنگ کنید.",
        openedShelfLifeFa = "در نمونه برچسب DailyMed برای سوسپانسیون ۱۰۰ و ۲۰۰ mg/5 mL: ۱۴ روز در دمای اتاق یا یخچال؛ دستور و تاریخ دورریزی فرآورده تحویلی باید تأیید شود.",
        measurementGuidanceFa = "قبل از هر نوبت طبق بروشور خوب تکان دهید؛ مقدار تجویزی را با سرنگ مدرج خوراکی mL اندازه بگیرید. فاصله و طول دوره صرفاً مطابق نسخه.",
        criticalDonTsFa = "در صورت اسهال شدید یا خون در مدفوع حین یا پس از درمان، ارزیابی پزشکی لازم است.",
        searchAliases = "سفیکسیم سفکسیم ۱۰۰ سوسپانسیون آنتی بیوتیک",
      ),
      PediatricSuspensionGuide(
        id = "susp_antipyretics",
        nameFa = "تفاوت غلظت تب‌برهای مایع (استامینوفن و ایبوپروفن)",
        genericNameEn = "Acetaminophen & Ibuprofen Liquid Concentrations",
        categoryFa = "تب‌بر و ضددرد اطفال",
        requiresPrescription = false,
        concentrationsFa =
          listOf(
            "قطره استامینوفن: ۱۰۰ mg در ۱ mL (۵۰۰ mg در ۵ mL!)",
            "شربت استامینوفن استاندارد: ۱۲۰ mg در ۵ mL",
            "سوسپانسیون استامینوفن غلیظ: ۱۶۰ mg در ۵ mL",
            "سوسپانسیون ایبوپروفن: ۱۰۰ mg در ۵ mL (یا ۲۰۰ mg در ۵ mL در برخی برندها)",
          ),
        concentrationAlertFa =
          "قطره استامینوفن بیش از ۴ برابر شربت ۱۲۰ mg غلیظ‌تر است! هرگز حجم سرنگ قطره و شربت را یکی نگیرید.",
        reconstitutionFa = "آماده مصرف است؛ سوسپانسیون ایبوپروفن را پیش از هر نوبت ۲۰ ثانیه تکان دهید.",
        openedShelfLifeFa = "شرایط نگهداری و مدت مصرف پس از بازشدن به فرآورده وابسته است؛ از تاریخ انقضای چاپ‌شده به تنهایی برای تعیین مهلت پس از بازشدن استفاده نکنید.",
        measurementGuidanceFa = "فقط با سرنگ مدرج mL بر اساس وزن فعلی کودک و فاصله زمانی ایمن.",
        criticalDonTsFa = "ایبوپروفن در نوزاد زیر ۶ ماه یا کودک دچار کم‌آبی/استفراغ بدون دستور پزشک ممنوع است.",
        searchAliases = "استامینوفن قطره شربت ۱۲۰ ۱۶۰ ایبوپروفن پروفن بروفن ۱۰۰ ۲۰۰",
      ),
      PediatricSuspensionGuide(
        id = "susp_cetirizine_ketotifen",
        nameFa = "تفاوت غلظت ضدحساسیت‌های مایع (ستیریزین و کتوتیفن)",
        genericNameEn = "Cetirizine & Ketotifen Pediatric Liquids",
        categoryFa = "آلرژی و تنفسی اطفال",
        requiresPrescription = true,
        concentrationsFa =
          listOf(
            "قطره ستیریزین: ۱۰ mg در ۱ mL (بسیار غلیظ)",
            "شربت ستیریزین: ۱ mg در ۱ mL (۵ mg در ۵ mL)",
            "شربت کتوتیفن: ۱ mg در ۵ mL",
          ),
        concentrationAlertFa =
          "قطره ستیریزین دقیقاً ۱۰ برابر شربت ستیریزین غلیظ‌تر است! اشتباه گرفتن ۱ mL قطره به جای ۱ mL شربت باعث خواب‌آلودگی شدید می‌شود.",
        reconstitutionFa = "آماده مصرف است؛ با سرنگ مدرج یا قطره‌چکان اختصاصی خود جعبه اندازه‌گیری شود.",
        openedShelfLifeFa = "شرایط نگهداری و مهلت پس از بازشدن مطابق برچسب دقیق همان فرآورده.",
        measurementGuidanceFa = "در کودک زیر ۲ سال، مصرف ضدحساسیت‌ها صرفاً باید با تجویز پزشک باشد.",
        criticalDonTsFa = "شربت‌های ضدحساسیت یا سرماخوردگی را خودسرانه برای خواباندن شیرخوار استفاده نکنید.",
        searchAliases = "ستیریزین ستیریزن قطره شربت کتوتیفن حساسیت آلرژی",
      ),
    )

  val VERIFIED_FORMULA_GROUPS: List<VerifiedInfantFormulaGroup> =
    listOf(
      VerifiedInfantFormulaGroup(
        id = "stage_1_0_6m",
        titleFa = "شیرخشک پایه ۱ (شروع از بدو تولد تا ۶ ماهگی)",
        ageRangeFa = "۰ تا ۶ ماه",
        clinicalRoleFa = "تنظیم‌شده نزدیک به شیر مادر برای نوزادانی که به هر دلیل از شیرخشک استفاده می‌کنند.",
        exampleBrandsFa = listOf("آپتامیل ۱", "نان اپتی‌پرو ۱", "ببلاک ۱", "بیومیل پلاس ۱", "سوپرامیل ۱", "گیگوز ۱"),
        requiresClinicianOrder = false,
        preparationRuleFa = "نسبت آب و پودر و نوع پیمانه را از برچسب همان فرآورده بخوانید؛ دما به شرایط کودک و دستور معتبر آماده‌سازی بستگی دارد.",
        safetyNoteFa = "در ۶ ماه اول تغذیه انحصاری با شیر مادر یا شیرخشک استاندارد است؛ آب اضافه یا عسل ممنوع است.",
      ),
      VerifiedInfantFormulaGroup(
        id = "stage_2_6_12m",
        titleFa = "شیرخشک پایه ۲ (شیرخوار ۶ تا ۱۲ ماهه)",
        ageRangeFa = "۶ تا ۱۲ ماه",
        clinicalRoleFa = "آهن و مواد مغذی متناسب با شروع غذای کمکی؛ ادامه تغذیه شیری در نیمه دوم سال اول.",
        exampleBrandsFa = listOf("آپتامیل ۲", "نان اپتی‌پرو ۲", "ببلاک ۲", "بیومیل ۲", "سوپرامیل ۲"),
        requiresClinicianOrder = false,
        preparationRuleFa = "نسبت دقیق آب و پیمانه درج‌شده روی قوطی همان برند رعایت شود (پیمانه‌های برندها با هم فرق دارند).",
        safetyNoteFa = "تا پایان ۱۲ ماهگی شیر گاو پاستوریزه جایگزین شیر مادر یا شیرخشک پایه نشود.",
      ),
      VerifiedInfantFormulaGroup(
        id = "stage_3_12m_plus",
        titleFa = "شیرخشک پایه ۳ (رشد کودک بالای ۱ سال)",
        ageRangeFa = "۱۲ ماه به بالا",
        clinicalRoleFa = "رده تجاری محصولات کودکان نوپا؛ برای همه کودکان لازم نیست. نیاز تغذیه‌ای و ترکیب دقیق فرآورده باید بررسی شود.",
        exampleBrandsFa = listOf("آپتامیل ۳", "نان اپتی‌پرو ۳", "ببلاک ۳"),
        requiresClinicianOrder = false,
        preparationRuleFa = "طبق دستور دقیق برچسب همان فرآورده، با آب سالم و ظرف تمیز آماده شود.",
        safetyNoteFa = "در صورت مصرف شیرخشک غنی‌شده، دریافت هم‌زمان قطره آهن و ویتامین‌ها را با پزشک جمع‌بندی کنید.",
      ),
      VerifiedInfantFormulaGroup(
        id = "specialty_reflux_comfort",
        titleFa = "شیرخشک ضدرییفلاکس (AR) و هضم ملایم (Comfort)",
        ageRangeFa = "بر اساس تجویز پزشک",
        clinicalRoleFa = "فرمولاسیون غلیظ‌شده برای کاهش برگرداندن شیر (AR) یا پروتئین جزئی هیدرولیزشده/لاکتوز کمتر برای کولیک و نفخ (Comfort).",
        exampleBrandsFa = listOf("ببلاک AR (آنتی‌رفلاکس)", "ببلاک کامفورت"),
        requiresClinicianOrder = true,
        preparationRuleFa = "زمان انتظار، روش مخلوط‌کردن و نوع سرشیشه فقط مطابق دستور همان فرآورده و نظر تیم درمان؛ سوراخ سرشیشه را خودسرانه تغییر ندهید.",
        safetyNoteFa = "انتخاب یا تعویض بین شیرخشک معمولی، AR و کامفورت باید با تشخیص پزشک کودک انجام شود.",
      ),
      VerifiedInfantFormulaGroup(
        id = "specialty_allergy_lf_soy",
        titleFa = "شیرخشک تخصصی حساسیت (HA/پپتی)، بدون لاکتوز (LF) و سویا",
        ageRangeFa = "فقط با تجویز پزشک اطفال",
        clinicalRoleFa = "فرمول‌های تخصصی با ترکیبات و کاربردهای متفاوت؛ HA، پپتی، LF و سویا معادل یکدیگر نیستند و انتخاب آن‌ها نیازمند ارزیابی پزشک است.",
        exampleBrandsFa = listOf("آپتامیل پپتی ۱ و ۲", "نان HA ۱", "ببلاک LF", "بیومیل سوی"),
        requiresClinicianOrder = true,
        preparationRuleFa = "دستور آماده‌سازی و مدت مصرف پس از بازشدن قوطی باید از برچسب همان فرآورده بررسی شود؛ برای فرمول‌های تخصصی با تیم درمان هماهنگ کنید.",
        safetyNoteFa = "HA با هیدرولیز جزئی برای درمان حساسیت اثبات‌شده به پروتئین شیر گاو مناسب نیست؛ پزشک نوع فرمول درمانی را تعیین می‌کند.",
      ),
    )

  val UNIVERSAL_FORMULA_SAFETY_RULES_FA: List<String> =
    listOf(
      "پودر شیرخشک استریل نیست. CDC برای اغلب شیرخواران رعایت دستور سازنده با آب سالم را توصیه می‌کند؛ WHO برای پودر شیرخشک دستور آماده‌سازی با آب حداقل ۷۰ درجه دارد. در نوزاد زیر ۲ ماه، نارس یا دارای ضعف ایمنی، احتیاط‌های ویژه CDC و نظر تیم درمان ضروری است. در صورت تعارض دستورها، از پزشک یا داروساز راهنمایی بگیرید.",
      "ابتدا حجم دقیق آب را اندازه بگیرید، سپس پودر را با پیمانه همان قوطی و دقیقاً مطابق دستور برچسب (پیمانه هم‌سطح در صورت ذکر) اضافه کنید؛ پودر یا آب اضافه نکنید.",
      "طبق CDC، شیرخشک آماده‌شده حداکثر تا ۲ ساعت پس از تهیه و ۱ ساعت پس از شروع تغذیه مصرف شود؛ اگر تغذیه شروع نشده و بلافاصله در یخچال گذاشته شود، حداکثر ۲۴ ساعت. باقی‌مانده شیشه پس از تغذیه دور ریخته شود؛ دستور سخت‌گیرانه‌تر فرآورده مقدم است.",
      "قوطی پودر را در جای خشک و خنک با در بسته نگهداری کنید؛ مدت مصرف پس از بازشدن و شرایط دقیق نگهداری از برچسب همان محصول تعیین می‌شود. تاریخ بازشدن را ثبت کنید.",
      "برای گروه‌های پرخطر، شیرخشک مایع آماده مصرف (RTF) در صورت مناسب‌بودن و دسترسی گزینه‌ای برای کاهش خطر آلودگی پودر است؛ فرمول تخصصی فقط با تیم درمان انتخاب شود.",
      "دست‌ها و تجهیزات تغذیه را تمیز کنید؛ برای گروه‌های پرخطر ضدعفونی تجهیزات اهمیت ویژه دارد. پس از آماده‌سازی با آب داغ، پیش از تغذیه آن را تا دمای مناسب خنک کنید؛ از مایکروویو استفاده نکنید.",
    )

  val VERIFIED_FORMULA_PACKSHOTS_BY_STAGE: Map<String, List<VerifiedNutritionPackshotItem>> =
    mapOf(
      "stage_1_0_6m" to listOf(
        VerifiedNutritionPackshotItem(
          id = "biomil-plus-1",
          titleFa = "بیومیل پلاس ۱",
          stageOrAgeFa = "۰ تا ۶ ماه",
          photoResId = 0,
        ),
      ),
      "stage_2_6_12m" to listOf(
        VerifiedNutritionPackshotItem(
          id = "aptamil-2",
          titleFa = "آپتامیل ۲",
          stageOrAgeFa = "۶ تا ۱۲ ماه",
          photoResId = 0,
        ),
        VerifiedNutritionPackshotItem(
          id = "supramil-2",
          titleFa = "سوپرامیل ۲",
          stageOrAgeFa = "۶ تا ۱۲ ماه",
          photoResId = 0,
        ),
      ),
      "stage_3_12m_plus" to listOf(
        VerifiedNutritionPackshotItem(
          id = "aptakid-3-plus",
          titleFa = "آپتاکید ۳ پلاس",
          stageOrAgeFa = "۱۲ ماه+",
          photoResId = 0,
        ),
        VerifiedNutritionPackshotItem(
          id = "truevital-3",
          titleFa = "تروویتال ۳",
          stageOrAgeFa = "۱۲ ماه+",
          photoResId = 0,
        ),
      ),
    )

  val VERIFIED_BABY_CEREAL_PACKSHOTS: List<VerifiedNutritionPackshotItem> =
    listOf(
      VerifiedNutritionPackshotItem("cerelac-rice", "سرلاک برنج (فرنی)", "۶ ماه به بالا", 0),
      VerifiedNutritionPackshotItem("cerelac-almond", "سرلاک بادام", "۶ ماه به بالا", 0),
      VerifiedNutritionPackshotItem("truevital-cereal-rice-milk", "سرلاک برنج و شیر تروویتال", "۶ ماه به بالا", 0),
      VerifiedNutritionPackshotItem("cerelac-wheat", "سرلاک گندم", "۶ ماه به بالا", 0),
      VerifiedNutritionPackshotItem("cerelac-wheat-apple", "سرلاک گندم و سیب", "۸ ماه به بالا", 0),
      VerifiedNutritionPackshotItem(
        id = "cerelac-wheat-honey",
        titleFa = "سرلاک گندم و عسل",
        stageOrAgeFa = "ممنوع زیر ۱۲ ماه (عسل)",
        photoResId = 0,
        honeyUnder12mBlocked = true,
      ),
      VerifiedNutritionPackshotItem("cerelac-multigrain-fruits", "سرلاک چندغله و میوه", "۱۲ ماه به بالا", 0),
      VerifiedNutritionPackshotItem("cerelac-nutribiscuit-wheat", "نوتری‌بیسکویت گندمی سرلاک", "۱۲ ماه به بالا", 0),
    )

  fun recommendFormulaGroupId(ageMonths: Int?): String? =
    when {
      ageMonths == null || ageMonths < 0 -> null
      ageMonths < 6 -> "stage_1_0_6m"
      ageMonths < 12 -> "stage_2_6_12m"
      else -> "stage_3_12m_plus"
    }

  fun filterFormulaGroups(filter: FormulaCategoryFilter): List<VerifiedInfantFormulaGroup> =
    when (filter) {
      FormulaCategoryFilter.ALL -> VERIFIED_FORMULA_GROUPS
      FormulaCategoryFilter.BASE_1_3 -> VERIFIED_FORMULA_GROUPS.filter { !it.requiresClinicianOrder }
      FormulaCategoryFilter.SPECIALTY -> VERIFIED_FORMULA_GROUPS.filter { it.requiresClinicianOrder }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun PediatricSuspensionReferenceCard(modifier: Modifier = Modifier) {
  val colors = ManoTheme.colors
  var query by rememberSaveable { mutableStateOf("") }

  val visible =
    remember(query) {
      val norm = PersianNormalizer.normalize(query)
      if (norm.isBlank()) {
        PediatricSuspensionAndFormulaCatalog.SUSPENSIONS
      } else {
        PediatricSuspensionAndFormulaCatalog.SUSPENSIONS.filter { item ->
          PersianNormalizer.normalize(
            "${item.nameFa} ${item.genericNameEn} ${item.concentrationsFa.joinToString(" ")} ${item.searchAliases}"
          ).contains(norm)
        }
      }
    }

  Surface(
    color = manoCardSurface(),
    shape = ManoComponentDefaults.CardShape,
    border = BorderStroke(1.dp, manoBorderColor()),
    shadowElevation = 0.dp,
    modifier = modifier.fillMaxWidth().testTag("pediatric_suspension_reference_card"),
  ) {
    Column(
      modifier = Modifier.padding(16.dp),
      verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
      Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(10.dp),
      ) {
        Surface(
          color = colors.lavender.container,
          shape = RoundedCornerShape(12.dp),
          modifier = Modifier.size(40.dp),
        ) {
          Icon(
            imageVector = Icons.Rounded.Medication,
            contentDescription = null,
            tint = colors.lavender.accent,
            modifier = Modifier.padding(8.dp),
          )
        }
        Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
          Text(
            text = "مرجع سوسپانسیون‌های رایج اطفال و عمر یخچالی",
            style = MaterialTheme.typography.titleSmall,
            fontWeight = FontWeight.ExtraBold,
            color = colors.ink,
          )
          Text(
            text = "نمونه غلظت و برچسب مرجع؛ دستور فرآورده ایرانی باید جداگانه بررسی شود.",
            style = MaterialTheme.typography.labelSmall,
            color = colors.muted,
          )
        }
      }

      SuspensionDiscardTrackerCard()

      ManoInput(
        value = query,
        onValueChange = { query = it },
        label = "جست‌وجو در سوسپانسیون‌ها",
        placeholder = "آموکسی‌سیلین، کوآموکسی‌کلاو، آزیترومایسین، سفیکسیم، ستیریزین...",
        leadingIcon = Icons.Rounded.Search,
        trailingIcon = {
          if (query.isNotEmpty()) {
            ManoIconButton(
              icon = Icons.Rounded.Close,
              contentDescription = "پاک کردن جست‌وجو",
              onClick = { query = "" },
              testTag = "suspension_reference_search_clear",
            )
          }
        },
        testTag = "suspension_reference_search",
      )

      visible.forEach { item ->
        Surface(
          color = colors.background,
          shape = RoundedCornerShape(16.dp),
          border = BorderStroke(1.dp, manoBorderColor()),
          modifier = Modifier.fillMaxWidth().testTag("suspension_guide_${item.id}"),
        ) {
          Column(
            modifier = Modifier.padding(12.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp),
          ) {
            Row(
              modifier = Modifier.fillMaxWidth(),
              horizontalArrangement = Arrangement.SpaceBetween,
              verticalAlignment = Alignment.CenterVertically,
            ) {
              Column(modifier = Modifier.weight(1f)) {
                Text(
                  text = item.nameFa,
                  style = MaterialTheme.typography.titleSmall,
                  fontWeight = FontWeight.Bold,
                  color = colors.ink,
                )
                LtrText(
                  text = item.genericNameEn,
                  color = colors.muted,
                )
              }
              if (item.requiresPrescription) {
                Surface(
                  color = colors.lavender.container,
                  shape = RoundedCornerShape(8.dp),
                ) {
                  Text(
                    text = "نیازمند نسخه",
                    style = MaterialTheme.typography.labelSmall,
                    fontWeight = FontWeight.Bold,
                    color = colors.lavender.accentInk,
                    modifier = Modifier.padding(horizontal = 7.dp, vertical = 3.dp),
                  )
                }
              }
            }

            FlowRow(
              horizontalArrangement = Arrangement.spacedBy(6.dp),
              verticalArrangement = Arrangement.spacedBy(4.dp),
            ) {
              item.concentrationsFa.forEach { conc ->
                Surface(
                  color = colors.cyan.container,
                  shape = RoundedCornerShape(8.dp),
                ) {
                  Text(
                    text = conc,
                    style = MaterialTheme.typography.labelSmall,
                    fontWeight = FontWeight.Bold,
                    color = colors.cyan.accentInk,
                    modifier = Modifier.padding(horizontal = 7.dp, vertical = 3.dp),
                  )
                }
              }
            }

            Surface(
              color = colors.gold.container,
              shape = RoundedCornerShape(10.dp),
              border = BorderStroke(0.8.dp, colors.gold.border),
              modifier = Modifier.fillMaxWidth().testTag("suspension_shelf_life_${item.id}"),
            ) {
              Row(
                modifier = Modifier.padding(horizontal = 9.dp, vertical = 6.dp),
                horizontalArrangement = Arrangement.spacedBy(6.dp),
                verticalAlignment = Alignment.CenterVertically,
              ) {
                Icon(Icons.Rounded.Schedule, contentDescription = null, tint = colors.gold.accent, modifier = Modifier.size(15.dp))
                Text(
                  text = item.openedShelfLifeFa,
                  style = MaterialTheme.typography.labelSmall,
                  fontWeight = FontWeight.ExtraBold,
                  color = colors.gold.accentInk,
                )
              }
            }

            Surface(
              color = colors.coral.container,
              shape = RoundedCornerShape(10.dp),
              border = BorderStroke(0.8.dp, colors.coral.border),
              modifier = Modifier.fillMaxWidth(),
            ) {
              Row(
                modifier = Modifier.padding(horizontal = 9.dp, vertical = 6.dp),
                horizontalArrangement = Arrangement.spacedBy(6.dp),
                verticalAlignment = Alignment.Top,
              ) {
                Icon(Icons.Rounded.WarningAmber, contentDescription = null, tint = colors.coral.accent, modifier = Modifier.size(15.dp))
                Text(
                  text = item.concentrationAlertFa,
                  style = MaterialTheme.typography.labelSmall,
                  fontWeight = FontWeight.SemiBold,
                  color = colors.coral.accentInk,
                )
              }
            }

            Text(
              text = "نحوه آماده‌سازی و مصرف: ${item.reconstitutionFa} (${item.measurementGuidanceFa})",
              style = MaterialTheme.typography.bodySmall,
              color = colors.ink,
            )
            Text(
              text = "هشدار نگهداری: ${item.criticalDonTsFa}",
              style = MaterialTheme.typography.labelSmall,
              color = colors.muted,
            )
            PediatricSuspensionAndFormulaCatalog.SUSPENSION_REFERENCE_LABELS[item.id].orEmpty().forEach { url ->
              androidx.compose.foundation.text.selection.SelectionContainer { Text("برچسب مرجع خارجی؛ نه تأیید فرآورده ایران:\n$url", style = MaterialTheme.typography.labelSmall) }
            }
          }
        }
      }
    }
  }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun VerifiedInfantFormulaGuideCard(
  childAgeMonths: Int? = null,
  childAliasFa: String? = null,
  modifier: Modifier = Modifier,
) {
  val colors = ManoTheme.colors
  var selectedFormulaFilterId by rememberSaveable { mutableStateOf(FormulaCategoryFilter.ALL.id) }
  val activeFormulaFilter =
    FormulaCategoryFilter.entries.firstOrNull { it.id == selectedFormulaFilterId } ?: FormulaCategoryFilter.ALL
  val recommendedId = PediatricSuspensionAndFormulaCatalog.recommendFormulaGroupId(childAgeMonths)
  val visibleGroups = PediatricSuspensionAndFormulaCatalog.filterFormulaGroups(activeFormulaFilter)

  Surface(
    color = colors.sage.container.copy(alpha = 0.45f),
    shape = RoundedCornerShape(22.dp),
    shadowElevation = 0.dp,
    modifier = modifier.fillMaxWidth().testTag("verified_infant_formula_guide_card"),
  ) {
    Column(
      modifier = Modifier.padding(16.dp),
      verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
      Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(10.dp),
      ) {
        Surface(
          color = manoCardSurface(),
          shape = CircleShape,
          modifier = Modifier.size(ManoIconScale.MedallionLg),
        ) {
          Icon(
            imageVector = Icons.Rounded.BabyChangingStation,
            contentDescription = null,
            tint = colors.olive.accent,
            modifier = Modifier.padding(10.dp).size(ManoIconScale.Lg),
          )
        }
        Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
          Text(
            text = "راهنمای رده‌های شیرخشک (نمونه‌ها نیازمند تطبیق برچسب ایران)",
            style = MaterialTheme.typography.titleSmall,
            fontWeight = FontWeight.ExtraBold,
            color = colors.ink,
          )
          Text(
            text = "مرور علمی پایه‌های ۱ تا ۳ و شیرخشک‌های تخصصی AR، کامفورت و ضدحساسیت با اصول آماده‌سازی ایمن",
            style = MaterialTheme.typography.labelSmall,
            color = colors.muted,
          )
        }
      }

      Surface(
        color = colors.gold.container,
        shape = RoundedCornerShape(50),
        modifier = Modifier.fillMaxWidth().testTag("formula_pending_packshot_notice"),
      ) {
        Row(
          modifier = Modifier.padding(horizontal = 12.dp, vertical = 7.dp),
          horizontalArrangement = Arrangement.spacedBy(6.dp),
          verticalAlignment = Alignment.CenterVertically,
        ) {
          Icon(
            imageVector = Icons.Rounded.HealthAndSafety,
            contentDescription = null,
            tint = colors.gold.accentInk,
            modifier = Modifier.size(ManoIconScale.Xs),
          )
          Text(
            text = "تصاویر تأییدشده تنها برای تطبیق ظاهری است؛ قوطی‌های فاقد تصویر تأییدشده (مانند ببلاک ۳) نمایش داده نمی‌شوند — همیشه مرحله روی قوطی را بررسی کنید",
            style = MaterialTheme.typography.labelSmall,
            fontWeight = FontWeight.Bold,
            color = colors.gold.accentInk,
          )
        }
      }

      FlowRow(
        horizontalArrangement = Arrangement.spacedBy(6.dp),
        verticalArrangement = Arrangement.spacedBy(4.dp),
        modifier = Modifier.fillMaxWidth().testTag("formula_category_filters"),
      ) {
        FormulaCategoryFilter.entries.forEach { f ->
          val selected = activeFormulaFilter == f
          val chipIcon =
            when (f) {
              FormulaCategoryFilter.ALL -> Icons.Rounded.Apps
              FormulaCategoryFilter.BASE_1_3 -> Icons.Rounded.ChildCare
              FormulaCategoryFilter.SPECIALTY -> Icons.Rounded.MedicalServices
            }
          FilterChip(
            selected = selected,
            onClick = { selectedFormulaFilterId = f.id },
            leadingIcon = { Icon(chipIcon, contentDescription = null, modifier = Modifier.size(ManoIconScale.Xs)) },
            label = {
              Text(
                text = f.labelFa,
                style = MaterialTheme.typography.labelSmall,
                fontWeight = FontWeight.Bold,
              )
            },
            colors = FilterChipDefaults.filterChipColors(
              selectedContainerColor = colors.sage.container,
              selectedLabelColor = colors.sage.accent,
            ),
            modifier = Modifier.minimumInteractiveComponentSize().testTag("formula_filter_${f.id}"),
          )
        }
      }

      if (recommendedId != null && childAgeMonths != null) {
        val displayChild = childAliasFa?.takeIf { it.isNotBlank() } ?: "کودک"
        Surface(
          color = colors.cyan.container,
          shape = RoundedCornerShape(14.dp),
          modifier = Modifier.fillMaxWidth().testTag("formula_child_stage_highlight"),
        ) {
          Row(
            modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp),
            horizontalArrangement = Arrangement.spacedBy(6.dp),
            verticalAlignment = Alignment.CenterVertically,
          ) {
            Icon(Icons.Rounded.Info, contentDescription = null, tint = colors.cyan.accent, modifier = Modifier.size(ManoIconScale.Xs))
            Text(
              text = "رده سنی فعال $displayChild (${SupplementAgeContext.formatAgeLabelFa(childAgeMonths)}): رده سنی تجاری برجسته شده؛ این به معنی انتخاب مناسب یا نیاز به تغییر شیرخشک نیست.",
              style = MaterialTheme.typography.labelSmall,
              fontWeight = FontWeight.Bold,
              color = colors.cyan.accentInk,
            )
          }
        }
      }

      visibleGroups.forEach { group ->
        val isMatch = group.id == recommendedId
        Surface(
          color = if (isMatch) manoCardSurface() else manoCardSurface().copy(alpha = 0.88f),
          shape = RoundedCornerShape(18.dp),
          border = if (isMatch) BorderStroke(1.5.dp, colors.sage.accent) else null,
          shadowElevation = if (isMatch) 2.dp else 0.dp,
          modifier = Modifier.fillMaxWidth().testTag("formula_group_${group.id}"),
        ) {
          Column(
            modifier = Modifier.padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp),
          ) {
            Row(
              modifier = Modifier.fillMaxWidth(),
              horizontalArrangement = Arrangement.SpaceBetween,
              verticalAlignment = Alignment.CenterVertically,
            ) {
              val groupIcon =
                when (group.id) {
                  "stage_1_0_6m" -> Icons.Rounded.ChildFriendly
                  "stage_2_6_12m" -> Icons.Rounded.Restaurant
                  "stage_3_12m_plus" -> Icons.Rounded.TrendingUp
                  "specialty_reflux_comfort" -> Icons.Rounded.HealthAndSafety
                  else -> Icons.Rounded.MedicalServices
                }
              Row(
                modifier = Modifier.weight(1f),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp),
              ) {
                Surface(
                  color = if (group.requiresClinicianOrder) colors.gold.container else colors.sage.container,
                  shape = CircleShape,
                  modifier = Modifier.size(ManoIconScale.MedallionSm),
                ) {
                  Icon(
                    imageVector = groupIcon,
                    contentDescription = null,
                    tint = if (group.requiresClinicianOrder) colors.gold.accentInk else colors.sage.accent,
                    modifier = Modifier.padding(7.dp).size(ManoIconScale.Xs),
                  )
                }
                Text(
                  text = group.titleFa,
                  style = MaterialTheme.typography.labelLarge,
                  fontWeight = FontWeight.ExtraBold,
                  color = if (isMatch) colors.sage.accent else colors.ink,
                  modifier = Modifier.weight(1f),
                )
              }
              Spacer(Modifier.width(6.dp))
              Surface(
                color = if (group.requiresClinicianOrder) colors.gold.container else colors.sage.container,
                shape = RoundedCornerShape(50),
              ) {
                Text(
                  text = if (group.requiresClinicianOrder) "نیازمند نظر پزشک" else group.ageRangeFa,
                  style = MaterialTheme.typography.labelSmall,
                  fontWeight = FontWeight.Bold,
                  color = if (group.requiresClinicianOrder) colors.gold.accentInk else colors.sage.accentInk,
                  modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp),
                )
              }
            }
            Text(group.clinicalRoleFa, style = MaterialTheme.typography.bodySmall, color = colors.ink)
            FlowRow(
              horizontalArrangement = Arrangement.spacedBy(5.dp),
              verticalArrangement = Arrangement.spacedBy(4.dp),
            ) {
              group.exampleBrandsFa.forEach { brand ->
                Surface(
                  color = colors.elevated,
                  shape = RoundedCornerShape(50),
                ) {
                  Text(
                    text = brand,
                    style = MaterialTheme.typography.labelSmall,
                    fontWeight = FontWeight.SemiBold,
                    color = colors.ink,
                    modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp),
                  )
                }
              }
            }
            val stagePackshots = PediatricSuspensionAndFormulaCatalog.VERIFIED_FORMULA_PACKSHOTS_BY_STAGE[group.id].orEmpty()
            if (stagePackshots.isNotEmpty()) {
              Row(
                modifier = Modifier.fillMaxWidth().padding(top = 4.dp),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
              ) {
                stagePackshots.forEach { pack ->
                  VerifiedNutritionPackshotTile(
                    item = pack,
                    testTagPrefix = "formula_packshot_",
                    modifier = Modifier.weight(1f),
                  )
                }
                if (stagePackshots.size == 1) {
                  Spacer(Modifier.weight(1f))
                }
              }
            }
            Text(
              text = "دستور نیازمند تطبیق: ${group.preparationRuleFa}",
              style = MaterialTheme.typography.labelSmall,
              fontWeight = FontWeight.SemiBold,
              color = colors.cyan.accentInk,
            )
            Text(
              text = group.safetyNoteFa,
              style = MaterialTheme.typography.labelSmall,
              color = colors.muted,
            )
          }
        }
      }

      // Baby Cereals Reference Gallery
      Surface(
        color = manoCardSurface(),
        shape = RoundedCornerShape(18.dp),
        border = BorderStroke(1.dp, manoBorderColor()),
        modifier = Modifier.fillMaxWidth().testTag("verified_baby_cereals_gallery"),
      ) {
        Column(
          modifier = Modifier.padding(14.dp),
          verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
          Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp),
          ) {
            Surface(
              color = colors.sage.container,
              shape = CircleShape,
              modifier = Modifier.size(ManoIconScale.MedallionSm),
            ) {
              Icon(
                imageVector = Icons.Rounded.Restaurant,
                contentDescription = null,
                tint = colors.sage.accent,
                modifier = Modifier.padding(7.dp).size(ManoIconScale.Xs),
              )
            }
            Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(1.dp)) {
              Text(
                text = "غلات کمکی کودک (مرجع آموزشی)",
                style = MaterialTheme.typography.labelLarge,
                fontWeight = FontWeight.ExtraBold,
                color = colors.ink,
              )
              Text(
                text = "شروع غذای کمکی از پایان ۶ ماهگی؛ سرلاک حاوی عسل برای زیر ۱۲ ماه ممنوع است (خطر بوتولیسم).",
                style = MaterialTheme.typography.labelSmall,
                color = colors.muted,
              )
            }
          }

          PediatricSuspensionAndFormulaCatalog.VERIFIED_BABY_CEREAL_PACKSHOTS.chunked(2).forEach { rowItems ->
            Row(
              modifier = Modifier.fillMaxWidth(),
              horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
              rowItems.forEach { cereal ->
                VerifiedNutritionPackshotTile(
                  item = cereal,
                  testTagPrefix = "cereal_packshot_",
                  modifier = Modifier.weight(1f),
                )
              }
              if (rowItems.size == 1) {
                Spacer(Modifier.weight(1f))
              }
            }
          }
        }
      }

      Surface(
        color = colors.gold.container.copy(alpha = 0.72f),
        shape = RoundedCornerShape(16.dp),
        modifier = Modifier.fillMaxWidth(),
      ) {
        Column(
          modifier = Modifier.padding(12.dp),
          verticalArrangement = Arrangement.spacedBy(4.dp),
        ) {
          Text(
            text = "اصول عمومی ایمنی آماده‌سازی و نگهداری پودر شیرخشک",
            style = MaterialTheme.typography.labelMedium,
            fontWeight = FontWeight.ExtraBold,
            color = colors.gold.accentInk,
          )
          PediatricSuspensionAndFormulaCatalog.UNIVERSAL_FORMULA_SAFETY_RULES_FA.forEach { rule ->
            Text(
              text = "• $rule",
              style = MaterialTheme.typography.labelSmall,
              color = colors.ink,
            )
          }
          androidx.compose.foundation.text.selection.SelectionContainer { Text("منابع عمومی، نه تأیید برچسب ایران:\nCDC: https://www.cdc.gov/infant-toddler-nutrition/formula-feeding/preparation-and-storage.html\nWHO: https://www.who.int/publications/i/item/9789241595414\nFDA: https://www.fda.gov/food/buy-store-serve-safe-food/handling-infant-formula-safely-what-you-need-know", style = MaterialTheme.typography.labelSmall, color = colors.muted) }
        }
      }
    }
  }
}

@Composable
private fun VerifiedNutritionPackshotTile(
  item: VerifiedNutritionPackshotItem,
  testTagPrefix: String,
  modifier: Modifier = Modifier,
) {
  val colors = ManoTheme.colors
  Surface(
    color = colors.background,
    shape = RoundedCornerShape(14.dp),
    border = BorderStroke(1.dp, if (item.honeyUnder12mBlocked) colors.coral.border else manoBorderColor()),
    modifier = modifier.testTag("$testTagPrefix${item.id}"),
  ) {
    Column(
      modifier = Modifier.padding(8.dp),
      verticalArrangement = Arrangement.spacedBy(6.dp),
    ) {
      Surface(
        color = colors.packshotStage,
        shape = RoundedCornerShape(14.dp),
        border = BorderStroke(1.dp, manoBorderColor().copy(alpha = 0.72f)),
        shadowElevation = 2.dp,
        modifier = Modifier.fillMaxWidth().aspectRatio(1f),
      ) {
        Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
          if (item.photoResId != 0) {
            Image(
              painter = painterResource(id = item.photoResId),
              contentDescription = item.titleFa,
              contentScale = ContentScale.Fit,
              modifier = Modifier.fillMaxSize().padding(6.dp).clip(RoundedCornerShape(8.dp)),
            )
          } else {
            Text(
              text = "تصویر دقیق بسته‌بندی در کتابخانه موجود نیست",
              style = MaterialTheme.typography.labelSmall,
              color = colors.muted,
              textAlign = TextAlign.Center,
              modifier = Modifier.padding(8.dp),
            )
          }
        }
      }
      Text(
        text = item.titleFa,
        style = MaterialTheme.typography.labelMedium,
        fontWeight = FontWeight.Bold,
        color = colors.ink,
        maxLines = 2,
        overflow = TextOverflow.Ellipsis,
      )
      Surface(
        color = if (item.honeyUnder12mBlocked) colors.coral.container else colors.sage.container,
        shape = RoundedCornerShape(8.dp),
      ) {
        Text(
          text = item.stageOrAgeFa,
          style = MaterialTheme.typography.labelSmall,
          fontWeight = FontWeight.Bold,
          color = if (item.honeyUnder12mBlocked) colors.coral.accentInk else colors.sage.accentInk,
          maxLines = 1,
          overflow = TextOverflow.Ellipsis,
          modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp),
        )
      }
    }
  }
}
