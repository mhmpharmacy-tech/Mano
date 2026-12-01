package com.example.ui.components

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.BabyChangingStation
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.Medication
import androidx.compose.material.icons.rounded.Schedule
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material.icons.rounded.Verified
import androidx.compose.material.icons.rounded.WarningAmber
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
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
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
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

object PediatricSuspensionAndFormulaCatalog {
  val SUSPENSIONS: List<PediatricSuspensionGuide> =
    listOf(
      PediatricSuspensionGuide(
        id = "susp_amoxicillin",
        nameFa = "سوسپانسیون آموکسی‌سیلین کودکان",
        genericNameEn = "Amoxicillin Oral Suspension",
        categoryFa = "آنتی‌بیوتیک سوسپانسیون (نیازمند نسخه)",
        requiresPrescription = true,
        concentrationsFa = listOf("۱۲۵ mg در ۵ mL (استاندارد)", "۲۵۰ mg در ۵ mL (دوبرابر غلیظ‌تر)"),
        concentrationAlertFa =
          "تفاوت حیاتی غلظت: شربت ۲۵۰ mg/5 mL دقیقاً دو برابر شربت ۱۲۵ mg/5 mL دارو دارد؛ اگر داروخانه غلظت دیگری داد، حجم mL را حتماً مجدد با داروساز تطبیق دهید.",
        reconstitutionFa =
          "ابتدا پودر داخل شیشه را با تکان دادن آزاد کنید؛ سپس آب جوشیده سردشده را در دو مرحله تا خط نشانه روی بطری بریزید و هر بار خوب تکان دهید تا یکنواخت شود.",
        openedShelfLifeFa = "پس از حل‌کردن: ۷ روز در دمای اتاق یا ۱۴ روز در یخچال (۲–۸°C)",
        measurementGuidanceFa = "پیش از هر نوبت شیشه را ۱۰–۱۵ ثانیه تکان دهید و دقیق با سرنگ مدرج mL بکشید.",
        criticalDonTsFa = "دوره تجویزی پزشک را نیمه‌کاره قطع نکنید و شربت باقی‌مانده بعد از ۱۴ روز را دور بریزید.",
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
            "۱۵۶ mg در ۵ mL (نسبت ۴:۱)",
            "۲۲۸ mg در ۵ mL (نسبت ۷:۱ — هر ۱۲ ساعت)",
            "۳۱۲ mg در ۵ mL (نسبت ۴:۱)",
            "۴۵۷ mg در ۵ mL (نسبت ۷:۱ — هر ۱۲ ساعت)",
          ),
        concentrationAlertFa =
          "چهار غلظت کاملاً متفاوت در بازار ایران! نسبت‌های ۱۵۶ و ۳۱۲ معمولاً هر ۸ ساعت ولی ۲۲۸ و ۴۵۷ معمولاً هر ۱۲ ساعت تجویز می‌شوند. جایگزینی خودسرانه بین این ۴ عدد باعث خطای شدید دوز کلاولانات می‌شود.",
        reconstitutionFa =
          "پودر را تکان دهید، با آب جوشیده سردشده در دو نوبت دقیق تا خط نشانه رقیق کنید و پیش از هر بار مصرف به خوبی تکان دهید.",
        openedShelfLifeFa = "پس از حل‌کردن: حداکثر ۷ روز فقط در یخچال (۲–۸°C)",
        measurementGuidanceFa = "همراه یا بلافاصله در شروع غذا با سرنگ mL داده شود تا دل‌درد و تهوع کمتر شود.",
        criticalDonTsFa =
          "اگر رنگ سوسپانسیون تیره یا قهوه‌ای شد یا بیش از ۷ روز از حل‌کردن گذشت، به هیچ وجه مصرف نکنید و دور بریزید.",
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
          "بسیار مهم: هر دو غلظت ۱۰۰ و ۲۰۰ در داروخانه‌های ایران موجود است! اشتباه گرفتن ۲۰۰ به جای ۱۰۰ دوز کودک را دو برابر می‌کند.",
        reconstitutionFa =
          "طبق بروشور کارخانه (با حلال داخل جعبه یا آب جوشیده سردشده تا خط نشانه) آماده و پیش از هر نوبت کامل تکان داده شود.",
        openedShelfLifeFa = "پس از حل‌کردن: ۵ تا ۱۰ روز در دمای اتاق (طبق بروشور برند)",
        measurementGuidanceFa = "معمولاً روزی ۱ نوبت در ساعت ثابت با سرنگ مدرج mL؛ غلظت روی جعبه چک شود.",
        criticalDonTsFa =
          "برخی برندهای آزیترومایسین نباید در یخچال نگهداری شوند (غلیظ یا تلخ می‌شوند)؛ حتماً دمای نگهداری روی همان جعبه را بخوانید.",
        searchAliases = "آزیترومایسین ازیترومایسین ۱۰۰ ۲۰۰ زیتروماکس سوسپانسیون",
      ),
      PediatricSuspensionGuide(
        id = "susp_cefixime",
        nameFa = "سوسپانسیون سفیکسیم کودکان",
        genericNameEn = "Cefixime Oral Suspension",
        categoryFa = "آنتی‌بیوتیک سوسپانسیون (نیازمند نسخه)",
        requiresPrescription = true,
        concentrationsFa = listOf("۱۰۰ mg در ۵ mL (استاندارد رایج ایران)"),
        concentrationAlertFa =
          "اگرچه اغلب برندها ۱۰۰ mg/5 mL هستند، همیشه عدد mg در ۵ mL و حجم کل بطری را با نسخه پزشک تطبیق دهید.",
        reconstitutionFa =
          "پودر را با تکان دادن از دیواره جدا کنید، آب جوشیده سردشده را در دو مرحله تا خط نشانه اضافه و کامل حل کنید.",
        openedShelfLifeFa = "پس از حل‌کردن: حداکثر ۱۴ روز در دمای اتاق یا یخچال (طبق بروشور)",
        measurementGuidanceFa = "پیش از هر بار کشیدن با سرنگ mL، بطری را ۱۵–۲۰ ثانیه تکان دهید.",
        criticalDonTsFa = "در صورت بروز اسهال شدید یا خون در مدفوع حین مصرف آنتی‌بیوتیک، فوری با پزشک تماس بگیرید.",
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
        openedShelfLifeFa = "پس از بازشدن: دمای اتاق زیر ۲۵–۳۰°C، تا زمان انقضا (درپوش ایمن بسته شود)",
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
        openedShelfLifeFa = "پس از بازشدن: دمای اتاق دور از نور؛ مصرف مطابق دستور پزشک",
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
        preparationRuleFa = "معمولاً ۱ پیمانه هم‌سطح به ازای هر ۳۰ mL آب جوشیده خنک‌شده (~۴۰°C)؛ پیمانه فشرده نشود.",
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
        clinicalRoleFa = "مکمل رشد کودکان نوپا در کنار غذای سفره؛ غنی‌شده با آهن، ویتامین D و روی.",
        exampleBrandsFa = listOf("آپتامیل ۳", "نان اپتی‌پرو ۳", "ببلاک ۳"),
        requiresClinicianOrder = false,
        preparationRuleFa = "با آب جوشیده سردشده آماده و در لیوان یا شیشه تمیز داده شود.",
        safetyNoteFa = "در صورت مصرف شیرخشک غنی‌شده، دریافت هم‌زمان قطره آهن و ویتامین‌ها را با پزشک جمع‌بندی کنید.",
      ),
      VerifiedInfantFormulaGroup(
        id = "specialty_reflux_comfort",
        titleFa = "شیرخشک ضدرییفلاکس (AR) و هضم ملایم (Comfort)",
        ageRangeFa = "بر اساس تجویز پزشک",
        clinicalRoleFa = "فرمولاسیون غلیظ‌شده برای کاهش برگرداندن شیر (AR) یا پروتئین جزئی هیدرولیزشده/لاکتوز کمتر برای کولیک و نفخ (Comfort).",
        exampleBrandsFa = listOf("ببلاک AR (آنتی‌رفلاکس)", "ببلاک کامفورت"),
        requiresClinicianOrder = true,
        preparationRuleFa = "نوع AR پس از تکان‌دادن چند دقیقه می‌ماند تا غلیظ شود و ممکن است به سرشیشه با سوراخ کمی بزرگ‌تر نیاز داشته باشد.",
        safetyNoteFa = "انتخاب یا تعویض بین شیرخشک معمولی، AR و کامفورت باید با تشخیص پزشک کودک انجام شود.",
      ),
      VerifiedInfantFormulaGroup(
        id = "specialty_allergy_lf_soy",
        titleFa = "شیرخشک تخصصی حساسیت (HA/پپتی)، بدون لاکتوز (LF/AL110) و سویا",
        ageRangeFa = "فقط با تجویز پزشک اطفال",
        clinicalRoleFa = "پروتئین هیدرولیزشده برای پیشگیری یا مدیریت حساسیت به پروتئین شیر گاو، بدون لاکتوز برای اسهال طولانی/عدم تحمل لاکتوز، یا پایه سویا.",
        exampleBrandsFa = listOf("آپتامیل پپتی ۱ و ۲", "نان HA ۱", "نان AL 110", "ببلاک LF", "بیومیل سوی"),
        requiresClinicianOrder = true,
        preparationRuleFa = "دمای آب و شست‌وشوی دقیق شیشه بسیار حیاتی است؛ قوطی بازشده حداکثر ۳–۴ هفته در جای خشک و خنک (نه یخچال) بماند.",
        safetyNoteFa = "در حساسیت ثابت‌شده به شیر گاو، نان HA کافی نیست و نیاز به فرم کاملاً هیدرولیزشده (مثل پپتی) با نسخه پزشک است.",
      ),
    )

  val UNIVERSAL_FORMULA_SAFETY_RULES_FA: List<String> =
    listOf(
      "آب جوشیده را بگذارید تا حدود ۴۰ درجه (ولرم مایل به گرم) خنک شود؛ آب داغ ویتامین‌ها و پروبیوتیک شیرخشک را تخریب می‌کند.",
      "پیمانه را سرپُر اما بدون فشرده‌کردن بردارید و فقط از پیمانه داخل همان قوطی استفاده کنید.",
      "شیرخشک آماده‌شده در دمای اتاق حداکثر ۱ تا ۲ ساعت قابل مصرف است؛ باقی‌مانده تغذیه کودک را دوباره گرم نکنید و دور بریزید.",
      "قوطی بازشده شیرخشک را در جای خشک و خنک (نه داخل یخچال به‌علت رطوبت) نگه دارید و حداکثر ظرف ۳ تا ۴ هفته مصرف کنید.",
    )

  fun recommendFormulaGroupId(ageMonths: Int?): String? =
    when {
      ageMonths == null || ageMonths < 0 -> null
      ageMonths < 6 -> "stage_1_0_6m"
      ageMonths < 12 -> "stage_2_6_12m"
      else -> "stage_3_12m_plus"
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
    shape = RoundedCornerShape(22.dp),
    border = BorderStroke(1.dp, manoBorderColor()),
    shadowElevation = 1.dp,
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
            text = "تفاوت غلظت برندهای ایران (مثلاً ۱۲۵ در برابر ۲۵۰) و زمان نگهداری پس از حل‌کردن",
            style = MaterialTheme.typography.labelSmall,
            color = colors.muted,
          )
        }
      }

      OutlinedTextField(
        value = query,
        onValueChange = { query = it },
        placeholder = { Text("جست‌وجو: آموکسی‌سیلین، کوآموکسی‌کلاو، آزیترومایسین، سفیکسیم، ستیریزین...", maxLines = 1, overflow = TextOverflow.Ellipsis) },
        leadingIcon = { Icon(Icons.Rounded.Search, contentDescription = null, modifier = Modifier.size(18.dp)) },
        trailingIcon = {
          if (query.isNotEmpty()) {
            IconButton(
              onClick = { query = "" },
              modifier = Modifier.minimumInteractiveComponentSize(),
            ) {
              Icon(Icons.Rounded.Close, contentDescription = "پاک کردن جست‌وجو", modifier = Modifier.size(18.dp))
            }
          }
        },
        singleLine = true,
        shape = RoundedCornerShape(14.dp),
        modifier = Modifier.fillMaxWidth().testTag("suspension_reference_search"),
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
  val recommendedId = PediatricSuspensionAndFormulaCatalog.recommendFormulaGroupId(childAgeMonths)

  Surface(
    color = manoCardSurface(),
    shape = RoundedCornerShape(22.dp),
    border = BorderStroke(1.dp, manoBorderColor()),
    shadowElevation = 1.dp,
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
          color = colors.olive.container,
          shape = RoundedCornerShape(12.dp),
          modifier = Modifier.size(40.dp),
        ) {
          Icon(
            imageVector = Icons.Rounded.BabyChangingStation,
            contentDescription = null,
            tint = colors.olive.accent,
            modifier = Modifier.padding(8.dp),
          )
        }
        Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
          Text(
            text = "دسته‌بندی تاییدشده شیرخشک‌های ایران (بر اساس سن و کاربرد)",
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

      if (recommendedId != null && childAgeMonths != null) {
        val displayChild = childAliasFa?.takeIf { it.isNotBlank() } ?: "کودک"
        Surface(
          color = colors.cyan.container,
          shape = RoundedCornerShape(12.dp),
          border = BorderStroke(1.dp, colors.cyan.border),
          modifier = Modifier.fillMaxWidth().testTag("formula_child_stage_highlight"),
        ) {
          Row(
            modifier = Modifier.padding(horizontal = 10.dp, vertical = 7.dp),
            horizontalArrangement = Arrangement.spacedBy(6.dp),
            verticalAlignment = Alignment.CenterVertically,
          ) {
            Icon(Icons.Rounded.Verified, contentDescription = null, tint = colors.cyan.accent, modifier = Modifier.size(16.dp))
            Text(
              text = "رده سنی فعال $displayChild (${SupplementAgeContext.formatAgeLabelFa(childAgeMonths)}): گروه متناظر در پایین برجسته شده است.",
              style = MaterialTheme.typography.labelSmall,
              fontWeight = FontWeight.Bold,
              color = colors.cyan.accentInk,
            )
          }
        }
      }

      PediatricSuspensionAndFormulaCatalog.VERIFIED_FORMULA_GROUPS.forEach { group ->
        val isMatch = group.id == recommendedId
        Surface(
          color = if (isMatch) colors.sage.container.copy(alpha = 0.55f) else colors.background,
          shape = RoundedCornerShape(16.dp),
          border = BorderStroke(if (isMatch) 1.5.dp else 1.dp, if (isMatch) colors.sage.accent else manoBorderColor()),
          modifier = Modifier.fillMaxWidth().testTag("formula_group_${group.id}"),
        ) {
          Column(
            modifier = Modifier.padding(12.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp),
          ) {
            Row(
              modifier = Modifier.fillMaxWidth(),
              horizontalArrangement = Arrangement.SpaceBetween,
              verticalAlignment = Alignment.CenterVertically,
            ) {
              Text(
                text = group.titleFa,
                style = MaterialTheme.typography.labelLarge,
                fontWeight = FontWeight.ExtraBold,
                color = if (isMatch) colors.sage.accent else colors.ink,
                modifier = Modifier.weight(1f),
              )
              Spacer(Modifier.width(6.dp))
              Surface(
                color = if (group.requiresClinicianOrder) colors.gold.container else colors.sage.container,
                shape = RoundedCornerShape(8.dp),
              ) {
                Text(
                  text = if (group.requiresClinicianOrder) "نیازمند نظر پزشک" else group.ageRangeFa,
                  style = MaterialTheme.typography.labelSmall,
                  fontWeight = FontWeight.Bold,
                  color = if (group.requiresClinicianOrder) colors.gold.accentInk else colors.sage.accentInk,
                  modifier = Modifier.padding(horizontal = 7.dp, vertical = 2.dp),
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
                  color = manoCardSurface(),
                  shape = RoundedCornerShape(8.dp),
                  border = BorderStroke(0.75.dp, manoBorderColor()),
                ) {
                  Text(
                    text = brand,
                    style = MaterialTheme.typography.labelSmall,
                    fontWeight = FontWeight.SemiBold,
                    color = colors.ink,
                    modifier = Modifier.padding(horizontal = 7.dp, vertical = 2.dp),
                  )
                }
              }
            }
            Text(
              text = "روش استاندارد: ${group.preparationRuleFa}",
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

      Surface(
        color = colors.gold.container.copy(alpha = 0.7f),
        shape = RoundedCornerShape(14.dp),
        border = BorderStroke(1.dp, colors.gold.border),
        modifier = Modifier.fillMaxWidth(),
      ) {
        Column(
          modifier = Modifier.padding(11.dp),
          verticalArrangement = Arrangement.spacedBy(4.dp),
        ) {
          Text(
            text = "۴ اصل ایمنی تهیه و نگهداری هر شیرخشک",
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
        }
      }
    }
  }
}
