package com.example.ui.components

import android.content.Context
import android.content.Intent
import android.net.Uri
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Call
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.HealthAndSafety
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material.icons.rounded.Shield
import androidx.compose.material.icons.rounded.WarningAmber
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.ui.theme.ManoTheme
import com.example.ui.theme.manoBorderColor
import com.example.ui.theme.manoCardSurface

enum class G6pdShieldRiskTier {
  HIGH_AVOID,
  HOUSEHOLD_TRIGGER_AVOID,
  CAUTION_REGIMEN_DEPENDENT,
  CPIC_LOW_TO_NO_REVIEW,
  STANDARD_ANTIPYRETIC_USUAL_DOSE,
  UNKNOWN_REQUIRE_REVIEW,
}

data class G6pdShieldEntry(
  val id: String,
  val nameFa: String,
  val nameEn: String,
  val aliases: List<String>,
  val tier: G6pdShieldRiskTier,
  val badgeFa: String,
  val guidanceFa: String,
  val citationFa: String,
)

data class G6pdLookupResult(
  val query: String,
  val matchedEntry: G6pdShieldEntry?,
  val tier: G6pdShieldRiskTier,
  val headlineFa: String,
  val badgeFa: String,
  val guidanceFa: String,
  val citationFa: String,
)

data class G6pdCabinetFlag(
  val itemId: String,
  val productNameFa: String,
  val isCritical: Boolean,
  val titleFa: String,
  val bodyFa: String,
)

enum class G6pdAuditSeverity {
  CRITICAL,
  CAUTION,
  UNKNOWN,
  INFO,
  STANDARD,
}

data class G6pdSavedMedicationAuditItem(
  val id: String,
  val medicationLabelFa: String,
  val sourceLabelFa: String,
  val tier: G6pdShieldRiskTier,
  val severity: G6pdAuditSeverity,
  val badgeFa: String,
  val guidanceFa: String,
)

object G6pdActiveShieldEngine {
  private const val PREFS_NAME = "mano_g6pd_shield_prefs"
  private const val PREFS_KEY = "mano_g6pd_shield_enabled_v1"

  private val PROFILE_G6PD_KEYWORDS = listOf(
    "فاویسم",
    "فاویزم",
    "g6pd",
    "g-6-pd",
    "favism",
    "باقلا",
    "گلوکز ۶ فسفات",
    "گلوکز 6 فسفات",
  )

  private val IGNORED_MED_TOKENS = setOf(
    "",
    "-",
    "—",
    "ندارد",
    "نداریم",
    "خیر",
    "هیچ",
    "هیچکدام",
    "هیچ‌کدام",
    "ثبت نشده",
    "ثبت‌نشده",
    "نامشخص",
    "none",
    "no",
    "n/a",
    "na",
  )

  val QUICK_CHIPS_FA = listOf(
    "باقلا",
    "نفتالین",
    "حنا",
    "داپسون",
    "متیلن بلو",
    "نیتروفورانتوئین",
    "کوتریموکسازول",
    "آسپرین",
    "ویتامین C دوز بالا",
    "استامینوفن",
  )

  val ACUTE_HEMOLYSIS_RED_FLAGS_FA = listOf(
    "تغییر رنگ ادرار کودک به تیره، قهوه‌ای، چایی یا کولا",
    "زردی ناگهانی سفیدی چشم‌ها یا پوست",
    "رنگ‌پریدگی ناگهانی، بی‌حالی شدید، تنگی نفس یا تپش قلب",
    "درد ناگهانی شکم یا کمر پس از تماس با باقلا، نفتالین، حنا یا داروی جدید",
  )

  val ENTRIES: List<G6pdShieldEntry> = listOf(
    G6pdShieldEntry(
      id = "dapsone",
      nameFa = "داپسون",
      nameEn = "Dapsone",
      aliases = listOf("داپسون", "dapsone"),
      tier = G6pdShieldRiskTier.HIGH_AVOID,
      badgeFa = "اجتناب اکید — پرخطر",
      guidanceFa = "در گایدلاین CPIC 2023 در رده پرخطر (High Risk / Strong) قرار دارد و در کودک مبتلا به فاویسم باید اکیداً از آن اجتناب شود.",
      citationFa = "CPIC 2023 (doi:10.1002/cpt.2735)",
    ),
    G6pdShieldEntry(
      id = "methylene_blue",
      nameFa = "متیلن بلو",
      nameEn = "Methylene Blue",
      aliases = listOf("متیلن بلو", "methylene blue", "methylthioninium"),
      tier = G6pdShieldRiskTier.HIGH_AVOID,
      badgeFa = "اجتناب اکید — پرخطر",
      guidanceFa = "داروی پرخطر همولیتیک در کمبود G6PD (CPIC High Risk). در صورت نیاز به درمان، پزشک باید جایگزین مناسب انتخاب کند.",
      citationFa = "CPIC 2023 (doi:10.1002/cpt.2735)",
    ),
    G6pdShieldEntry(
      id = "rasburicase",
      nameFa = "راسبوریکاز",
      nameEn = "Rasburicase",
      aliases = listOf("راسبوریکاز", "rasburicase"),
      tier = G6pdShieldRiskTier.HIGH_AVOID,
      badgeFa = "اجتناب اکید — پرخطر",
      guidanceFa = "منع مصرف قطعی در کمبود G6PD به علت خطر همولیز شدید و متهموگلوبینمی (CPIC High / Strong).",
      citationFa = "CPIC 2023 (doi:10.1002/cpt.2735) · FDA Boxed Warning",
    ),
    G6pdShieldEntry(
      id = "tafenoquine",
      nameFa = "تافنوکین",
      nameEn = "Tafenoquine",
      aliases = listOf("تافنوکین", "tafenoquine"),
      tier = G6pdShieldRiskTier.HIGH_AVOID,
      badgeFa = "اجتناب اکید — پرخطر",
      guidanceFa = "منع مصرف قطعی در کمبود G6PD به علت همولیز حاد شدید (CPIC High / Strong).",
      citationFa = "CPIC 2023 (doi:10.1002/cpt.2735)",
    ),
    G6pdShieldEntry(
      id = "pegloticase",
      nameFa = "پگلوتیکاز",
      nameEn = "Pegloticase",
      aliases = listOf("پگلوتیکاز", "pegloticase"),
      tier = G6pdShieldRiskTier.HIGH_AVOID,
      badgeFa = "اجتناب اکید — پرخطر",
      guidanceFa = "منع مصرف در کمبود G6PD (CPIC High / Strong).",
      citationFa = "CPIC 2023 (doi:10.1002/cpt.2735)",
    ),
    G6pdShieldEntry(
      id = "toluidine_blue",
      nameFa = "تولوئیدین بلو",
      nameEn = "Toluidine Blue",
      aliases = listOf("تولوئیدین بلو", "toluidine blue"),
      tier = G6pdShieldRiskTier.HIGH_AVOID,
      badgeFa = "اجتناب اکید — پرخطر",
      guidanceFa = "در رده پرخطر CPIC 2023 است و باید در فاویسم اجتناب شود.",
      citationFa = "CPIC 2023 (doi:10.1002/cpt.2735)",
    ),
    G6pdShieldEntry(
      id = "fava_beans",
      nameFa = "باقلا (تازه، پخته، خشک یا گرده)",
      nameEn = "Fava Beans (Broad Beans)",
      aliases = listOf("باقلا", "باقالی", "باقالا", "باقلاپلو", "fava", "broad bean"),
      tier = G6pdShieldRiskTier.HOUSEHOLD_TRIGGER_AVOID,
      badgeFa = "محرک خانگی ممنوع",
      guidanceFa = "شایع‌ترین عامل حمله همولیز در کودکان ایرانی مبتلا به فاویسم. مصرف باقلا (تازه، پخته یا منجمد)، تماس با گرده و مصرف توسط مادر شیرده باید اکیداً اجتناب شود.",
      citationFa = "WHO G6PD Clinical Guidance · AAP / UpToDate",
    ),
    G6pdShieldEntry(
      id = "naphthalene",
      nameFa = "نفتالین (قرص ضدبید لباس)",
      nameEn = "Naphthalene Mothballs",
      aliases = listOf("نفتالین", "قرص نفتالین", "ضد بید", "naphthalene", "mothball"),
      tier = G6pdShieldRiskTier.HOUSEHOLD_TRIGGER_AVOID,
      badgeFa = "محرک خانگی ممنوع",
      guidanceFa = "استنشاق بخار یا تماس پوستی لباس‌های نگهداری‌شده با نفتالین می‌تواند باعث حمله همولیز شدید در کودک مبتلا به فاویسم شود.",
      citationFa = "AAP Pediatrics · WHO G6PD Prevention",
    ),
    G6pdShieldEntry(
      id = "henna",
      nameFa = "حنا (تماس پوستی در نوزاد و کودک)",
      nameEn = "Henna (Lawsonia inermis)",
      aliases = listOf("حنا", "حنای هندی", "henna"),
      tier = G6pdShieldRiskTier.HOUSEHOLD_TRIGGER_AVOID,
      badgeFa = "محرک خانگی ممنوع",
      guidanceFa = "جذب پوستی ماده لوسون موجود در حنا می‌تواند در نوزادان و کودکان مبتلا به فاویسم باعث همولیز حاد و زردی شدید شود.",
      citationFa = "UpToDate · Pediatric Hematology",
    ),
    G6pdShieldEntry(
      id = "nitrofurantoin",
      nameFa = "نیتروفورانتوئین",
      nameEn = "Nitrofurantoin",
      aliases = listOf("نیتروفورانتوئین", "نیتروفورانتوین", "فورادانتین", "nitrofurantoin", "furadantin"),
      tier = G6pdShieldRiskTier.CAUTION_REGIMEN_DEPENDENT,
      badgeFa = "احتیاط جدی — بررسی پزشک",
      guidanceFa = "در CPIC 2023 ریسک متوسط (Medium) دارد و در بسیاری از راهنماهای اطفال جایگزین ایمن‌تر برای عفونت ادراری ترجیح داده می‌شود. بدون تأیید پزشک مصرف نشود.",
      citationFa = "CPIC 2023 (doi:10.1002/cpt.2735) · FDA Label",
    ),
    G6pdShieldEntry(
      id = "primaquine",
      nameFa = "پریماکین",
      nameEn = "Primaquine",
      aliases = listOf("پریماکین", "primaquine"),
      tier = G6pdShieldRiskTier.CAUTION_REGIMEN_DEPENDENT,
      badgeFa = "وابسته به رژیم — ریسک همولیز",
      guidanceFa = "ریسک همولیز در پریماکین وابسته به دوز و رژیم درمانی است و فقط تحت نظارت تخصصی پزشک قابل بررسی است.",
      citationFa = "CPIC 2023 · WHO Malaria Guidelines",
    ),
    G6pdShieldEntry(
      id = "aspirin",
      nameFa = "آسپرین و سالیسیلات‌ها",
      nameEn = "Aspirin / Salicylates",
      aliases = listOf("آسپرین", "اسپرین", "سالیسیلات", "asa", "aspirin", "salicylate"),
      tier = G6pdShieldRiskTier.CAUTION_REGIMEN_DEPENDENT,
      badgeFa = "ممنوع در تب کودکان + احتیاط فاویسم",
      guidanceFa = "آسپرین در دوز بالا ریسک همولیز در فاویسم دارد و در کودکان مبتلا به تب/عفونت ویروسی به علت خطر سندرم ری ممنوع است.",
      citationFa = "CPIC 2023 · AAP Reye Syndrome Warning",
    ),
    G6pdShieldEntry(
      id = "nalidixic_acid",
      nameFa = "نالیدیکسیک اسید",
      nameEn = "Nalidixic Acid",
      aliases = listOf("نالیدیکسیک اسید", "نالیدیکسیک", "nalidixic"),
      tier = G6pdShieldRiskTier.CAUTION_REGIMEN_DEPENDENT,
      badgeFa = "احتیاط جدی — اجتناب در اطفال",
      guidanceFa = "در منابع داروشناسی با خطر همولیز در فاویسم گزارش شده و در اطفال جایگزین‌های ایمن‌تر دارد.",
      citationFa = "UpToDate · Medscape Pediatric G6PD",
    ),
    G6pdShieldEntry(
      id = "vitamin_c_high_dose",
      nameFa = "ویتامین C دوز بالا (مگادوز)",
      nameEn = "High-Dose Ascorbic Acid (Vitamin C)",
      aliases = listOf("ویتامین c", "ویتامین سی", "اسکوربیک اسید", "vitamin c", "ascorbic"),
      tier = G6pdShieldRiskTier.CAUTION_REGIMEN_DEPENDENT,
      badgeFa = "پرهیز از دوز بالا (مگادوز)",
      guidanceFa = "مقادیر غذایی معمولی مشکلی ندارد، اما مگادوز مکمل یا تزریقی ویتامین C می‌تواند باعث استرس اکسیداتیو و همولیز شود.",
      citationFa = "UpToDate G6PD Management · NIH ODS",
    ),
    G6pdShieldEntry(
      id = "sulfamethoxazole",
      nameFa = "سولفامتوکسازول / کوتریموکسازول",
      nameEn = "Sulfamethoxazole / Co-trimoxazole",
      aliases = listOf("سولفامتوکسازول", "کوتریموکسازول", "باکتریم", "سپترین", "sulfamethoxazole", "cotrimoxazole", "co-trimoxazole", "bactrim"),
      tier = G6pdShieldRiskTier.CPIC_LOW_TO_NO_REVIEW,
      badgeFa = "CPIC کم‌ریسک · احتیاط در ایران",
      guidanceFa = "در CPIC 2023 کم‌ریسک (Low-to-No) طبقه‌بندی شده است؛ اما در برچسب FDA و رویه بسیاری از پزشکان اطفال ایران همچنان با احتیاط بررسی می‌شود. فقط با نظر پزشک مصرف شود.",
      citationFa = "CPIC 2023 (doi:10.1002/cpt.2735) · FDA Label",
    ),
    G6pdShieldEntry(
      id = "ciprofloxacin",
      nameFa = "سیپروفلوکساسین",
      nameEn = "Ciprofloxacin",
      aliases = listOf("سیپروفلوکساسین", "سیپرو", "ciprofloxacin"),
      tier = G6pdShieldRiskTier.CPIC_LOW_TO_NO_REVIEW,
      badgeFa = "CPIC کم‌ریسک · نیازمند نسخه",
      guidanceFa = "در CPIC 2023 ریسک همولیز کم تا ناچیز دارد، اما در اطفال محدودیت مصرف اختصاصی دارد و فقط با تجویز پزشک مجاز است.",
      citationFa = "CPIC 2023 (doi:10.1002/cpt.2735)",
    ),
    G6pdShieldEntry(
      id = "chloramphenicol",
      nameFa = "کلرامفنیکل",
      nameEn = "Chloramphenicol",
      aliases = listOf("کلرامفنیکل", "chloramphenicol"),
      tier = G6pdShieldRiskTier.CPIC_LOW_TO_NO_REVIEW,
      badgeFa = "CPIC کم‌ریسک · نیازمند نظر پزشک",
      guidanceFa = "در CPIC 2023 کم‌ریسک است، اما به علت عوارض خونی اختصاصی صرفاً با تجویز پزشک مصرف می‌شود.",
      citationFa = "CPIC 2023 (doi:10.1002/cpt.2735)",
    ),
    G6pdShieldEntry(
      id = "chloroquine",
      nameFa = "کلروکین / هیدروکسی‌کلروکین",
      nameEn = "Chloroquine / Hydroxychloroquine",
      aliases = listOf("کلروکین", "هیدروکسی کلروکین", "chloroquine", "hydroxychloroquine"),
      tier = G6pdShieldRiskTier.CPIC_LOW_TO_NO_REVIEW,
      badgeFa = "CPIC کم‌ریسک · نیازمند نظر پزشک",
      guidanceFa = "در دوزهای استاندارد CPIC کم‌ریسک است، اما مصرف در کودک فقط تحت نظر پزشک مجاز است.",
      citationFa = "CPIC 2023 (doi:10.1002/cpt.2735)",
    ),
    G6pdShieldEntry(
      id = "acetaminophen",
      nameFa = "استامینوفن (در دوز استاندارد اطفال)",
      nameEn = "Acetaminophen (Paracetamol)",
      aliases = listOf("استامینوفن", "پاراستامول", "پانادول", "acetaminophen", "paracetamol"),
      tier = G6pdShieldRiskTier.STANDARD_ANTIPYRETIC_USUAL_DOSE,
      badgeFa = "معمولاً قابل مصرف در دوز استاندارد",
      guidanceFa = "در دوز استاندارد وزنی کودک معمولاً قابل تحمل است؛ از دوز بیش‌ازحد و شربت‌های ترکیبی سرماخوردگی پرهیز کنید و هنگام عفونت، علائم همولیز را پایش نمایید.",
      citationFa = "AAP Pediatric Fever Care · UpToDate G6PD",
    ),
    G6pdShieldEntry(
      id = "ibuprofen",
      nameFa = "ایبوپروفن (بالای ۶ ماه در دوز استاندارد)",
      nameEn = "Ibuprofen",
      aliases = listOf("ایبوپروفن", "بروفن", "ادویل", "ibuprofen", "brufen"),
      tier = G6pdShieldRiskTier.STANDARD_ANTIPYRETIC_USUAL_DOSE,
      badgeFa = "معمولاً قابل مصرف در دوز استاندارد",
      guidanceFa = "در کودکان بالای ۶ ماه بدون کم‌آبی و در دوز استاندارد وزنی معمولاً قابل مصرف است؛ در صورت کم‌آبی شدید یا حساسیت با پزشک مشورت کنید.",
      citationFa = "AAP Pediatric Fever Care · UpToDate G6PD",
    ),
  )

  fun normalize(input: String): String {
    return input
      .trim()
      .lowercase()
      .replace('ي', 'ی')
      .replace('ى', 'ی')
      .replace('ك', 'ک')
      .replace(Regex("[\u200c\\s]+"), " ")
  }

  fun evaluateQuery(rawQuery: String): G6pdLookupResult {
    val clean = rawQuery.trim()
    val norm = normalize(clean)
    if (norm.isEmpty()) {
      return G6pdLookupResult(
        query = "",
        matchedEntry = null,
        tier = G6pdShieldRiskTier.UNKNOWN_REQUIRE_REVIEW,
        headlineFa = "نام دارو یا محرک خانگی را برای بررسی فاویسم وارد کنید",
        badgeFa = "آماده بررسی",
        guidanceFa = "می‌توانید نام دارو (مثل کوتریموکسازول، نیتروفورانتوئین، آسپرین، استامینوفن) یا محرک خانگی (باقلا، نفتالین، حنا) را جست‌وجو کنید.",
        citationFa = "CPIC 2023 (doi:10.1002/cpt.2735) · WHO / AAP",
      )
    }

    // Match a reviewed name, not an arbitrary fragment or a combination.
    // Only a single recognized dosage-form prefix may be stripped.
    val withoutForm = norm.replaceFirst(
      Regex("^(?:قرص|کپسول|شربت|قطره|سوسپانسیون|tablet|capsule|syrup|drops|suspension) "),
      "",
    )
    val matched = ENTRIES.filter { entry ->
      (listOf(entry.nameFa, entry.nameEn) + entry.aliases).any {
        val canonical = normalize(it)
        canonical == norm || canonical == withoutForm
      }
    }.singleOrNull()

    if (matched != null) {
      return G6pdLookupResult(
        query = clean,
        matchedEntry = matched,
        tier = matched.tier,
        headlineFa = "${matched.nameFa} (${matched.nameEn})",
        badgeFa = matched.badgeFa,
        guidanceFa = matched.guidanceFa,
        citationFa = matched.citationFa,
      )
    }

    return G6pdLookupResult(
      query = clean,
      matchedEntry = null,
      tier = G6pdShieldRiskTier.UNKNOWN_REQUIRE_REVIEW,
      headlineFa = "«$clean» در فهرست ثبت‌شده یافت نشد — نیازمند بررسی داروساز",
      badgeFa = "نامشخص — تأیید لازم است",
      guidanceFa = "نبودن این نام در جدول به معنی بی‌خطر بودن آن در فاویسم نیست. بسیاری از داروهای ترکیبی، گیاهی یا نام‌های تجاری نیازمند تطبیق ماده مؤثره با داروساز یا پزشک هستند.",
      citationFa = "MANO Fail-Closed Safety Rule · CPIC 2023 Limitations",
    )
  }

  fun auditCabinet(items: List<HomeCabinetItem>, g6pdEnabled: Boolean): List<G6pdCabinetFlag> {
    if (!g6pdEnabled) return emptyList()
    val flags = mutableListOf<G6pdCabinetFlag>()
    items.forEach { item ->
      val lookup = evaluateQuery(item.productNameFa)
      when {
        lookup.matchedEntry != null &&
          (lookup.tier == G6pdShieldRiskTier.HIGH_AVOID || lookup.tier == G6pdShieldRiskTier.HOUSEHOLD_TRIGGER_AVOID) -> {
          flags.add(
            G6pdCabinetFlag(
              itemId = item.id,
              productNameFa = item.productNameFa,
              isCritical = true,
              titleFa = "هشدار فاویسم (اجتناب اکید): ${item.productNameFa}",
              bodyFa = lookup.guidanceFa,
            ),
          )
        }
        lookup.matchedEntry != null &&
          (lookup.tier == G6pdShieldRiskTier.CAUTION_REGIMEN_DEPENDENT || lookup.tier == G6pdShieldRiskTier.CPIC_LOW_TO_NO_REVIEW) -> {
          flags.add(
            G6pdCabinetFlag(
              itemId = item.id,
              productNameFa = item.productNameFa,
              isCritical = false,
              titleFa = "هشدار بررسی فاویسم: ${item.productNameFa}",
              bodyFa = lookup.guidanceFa,
            ),
          )
        }
        item.ingredientGroup == CabinetIngredientGroup.COLD_COMBINATION -> {
          flags.add(
            G6pdCabinetFlag(
              itemId = item.id,
              productNameFa = item.productNameFa,
              isCritical = false,
              titleFa = "بررسی فاویسم برای شربت ترکیبی: ${item.productNameFa}",
              bodyFa = "شربت‌های ترکیبی سرماخوردگی چند ماده مؤثره دارند؛ در کودک مبتلا به فاویسم پیش از مصرف، برچسب تمام اجزا را با داروساز بررسی کنید.",
            ),
          )
        }
        lookup.tier == G6pdShieldRiskTier.UNKNOWN_REQUIRE_REVIEW -> {
          flags.add(
            G6pdCabinetFlag(
              itemId = item.id,
              productNameFa = item.productNameFa,
              isCritical = false,
              titleFa = "فاویسم: نام فرآورده هنوز تطبیق نشده است: ${item.productNameFa}",
              bodyFa = "از روی نام ثبت‌شده نمی‌توان وضعیت این فرآورده را تعیین کرد. برچسب و همهٔ مواد مؤثره را با داروساز تطبیق دهید.",
            ),
          )
        }
      }
    }
    return flags
  }

  fun detectProfileG6pdHint(allergiesFa: String?, currentMedsFa: String?): Boolean {
    val combined = normalize("${allergiesFa.orEmpty()} ${currentMedsFa.orEmpty()}")
    if (combined.isBlank()) return false
    return PROFILE_G6PD_KEYWORDS.any { kw -> combined.contains(normalize(kw)) }
  }

  fun auditSavedMedications(
    cabinetItems: List<HomeCabinetItem>,
    treatmentPlanMedNamesFa: List<String>,
    currentMedsFa: String?,
  ): List<G6pdSavedMedicationAuditItem> {
    val seen = linkedSetOf<String>()
    val results = mutableListOf<G6pdSavedMedicationAuditItem>()

    fun addCandidate(
      id: String,
      labelFa: String,
      sourceLabelFa: String,
      isColdCombo: Boolean = false,
    ) {
      val clean = labelFa.trim()
      val norm = normalize(clean)
      if (norm.isBlank() || norm in IGNORED_MED_TOKENS || !seen.add(norm)) return

      val lookup = evaluateQuery(clean)
      if (lookup.matchedEntry != null) {
        val severity = when (lookup.tier) {
          G6pdShieldRiskTier.HIGH_AVOID, G6pdShieldRiskTier.HOUSEHOLD_TRIGGER_AVOID -> G6pdAuditSeverity.CRITICAL
          G6pdShieldRiskTier.CAUTION_REGIMEN_DEPENDENT -> G6pdAuditSeverity.CAUTION
          G6pdShieldRiskTier.CPIC_LOW_TO_NO_REVIEW -> G6pdAuditSeverity.INFO
          G6pdShieldRiskTier.STANDARD_ANTIPYRETIC_USUAL_DOSE -> G6pdAuditSeverity.STANDARD
          G6pdShieldRiskTier.UNKNOWN_REQUIRE_REVIEW -> G6pdAuditSeverity.UNKNOWN
        }
        results.add(
          G6pdSavedMedicationAuditItem(
            id = id,
            medicationLabelFa = clean,
            sourceLabelFa = sourceLabelFa,
            tier = lookup.tier,
            severity = severity,
            badgeFa = lookup.badgeFa,
            guidanceFa = lookup.guidanceFa,
          ),
        )
        return
      }

      if (isColdCombo) {
        results.add(
          G6pdSavedMedicationAuditItem(
            id = id,
            medicationLabelFa = clean,
            sourceLabelFa = sourceLabelFa,
            tier = G6pdShieldRiskTier.CAUTION_REGIMEN_DEPENDENT,
            severity = G6pdAuditSeverity.CAUTION,
            badgeFa = "شربت ترکیبی — بررسی برچسب",
            guidanceFa = "شربت‌های ترکیبی سرماخوردگی چند ماده مؤثره دارند؛ در کودک مبتلا به فاویسم پیش از مصرف، تمام اجزا را با داروساز بررسی کنید.",
          ),
        )
        return
      }

      results.add(
        G6pdSavedMedicationAuditItem(
          id = id,
          medicationLabelFa = clean,
          sourceLabelFa = sourceLabelFa,
          tier = G6pdShieldRiskTier.UNKNOWN_REQUIRE_REVIEW,
          severity = G6pdAuditSeverity.UNKNOWN,
          badgeFa = "نامشخص — تأیید داروساز",
          guidanceFa = lookup.guidanceFa,
        ),
      )
    }

    cabinetItems.forEach { item ->
      addCandidate(
        id = "cab_${item.id}",
        labelFa = item.productNameFa,
        sourceLabelFa = "کمد داروی خانگی",
        isColdCombo = item.ingredientGroup == CabinetIngredientGroup.COLD_COMBINATION,
      )
    }

    treatmentPlanMedNamesFa.forEachIndexed { idx, name ->
      addCandidate(
        id = "plan_$idx",
        labelFa = name,
        sourceLabelFa = "برنامه درمانی",
      )
    }

    currentMedsFa.orEmpty()
      .split(Regex("[،,;؛/+\\n]+"))
      .map { it.trim() }
      .filter { it.isNotEmpty() }
      .forEachIndexed { idx, token ->
        addCandidate(
          id = "profile_$idx",
          labelFa = token,
          sourceLabelFa = "پرونده کودک",
        )
      }

    return results.sortedBy { it.severity.ordinal }
  }

  fun isEnabled(context: Context): Boolean {
    return context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE).getBoolean(PREFS_KEY, false)
  }

  fun setEnabled(context: Context, enabled: Boolean) {
    context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
      .edit()
      .putBoolean(PREFS_KEY, enabled)
      .apply()
  }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun G6pdActiveShieldCard(
  onShieldToggled: (Boolean) -> Unit = {},
  modifier: Modifier = Modifier,
) {
  val colors = ManoTheme.colors
  val context = LocalContext.current
  var shieldEnabled by rememberSaveable { mutableStateOf(G6pdActiveShieldEngine.isEnabled(context)) }
  var query by rememberSaveable { mutableStateOf("") }
  val lookup = remember(query) { G6pdActiveShieldEngine.evaluateQuery(query) }

  val (resBg, resBorder, resInk) = when (lookup.tier) {
    G6pdShieldRiskTier.HIGH_AVOID, G6pdShieldRiskTier.HOUSEHOLD_TRIGGER_AVOID ->
      Triple(colors.coral.container, colors.coral.border, colors.coral.accentInk)
    G6pdShieldRiskTier.CAUTION_REGIMEN_DEPENDENT, G6pdShieldRiskTier.UNKNOWN_REQUIRE_REVIEW ->
      Triple(colors.gold.container, colors.gold.border, colors.gold.accentInk)
    G6pdShieldRiskTier.CPIC_LOW_TO_NO_REVIEW ->
      Triple(colors.cyan.container, colors.cyan.border, colors.cyan.accentInk)
    G6pdShieldRiskTier.STANDARD_ANTIPYRETIC_USUAL_DOSE ->
      Triple(colors.sage.container, colors.sage.border, colors.sage.accentInk)
  }

  Surface(
    color = manoCardSurface(),
    shape = ManoComponentDefaults.CardShape,
    border = BorderStroke(1.dp, if (shieldEnabled) colors.lavender.accent else colors.lavender.border),
    modifier = modifier.fillMaxWidth().testTag("g6pd_active_shield_card"),
  ) {
    Column(
      modifier = Modifier.padding(16.dp),
      verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
      Row(
        modifier = Modifier.fillMaxWidth(),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(10.dp),
      ) {
        Surface(
          color = colors.lavender.container,
          shape = RoundedCornerShape(12.dp),
          modifier = Modifier.size(40.dp),
        ) {
          Icon(
            imageVector = Icons.Rounded.Shield,
            contentDescription = null,
            tint = colors.lavender.accent,
            modifier = Modifier.padding(8.dp),
          )
        }
        Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
          Text(
            text = "سپر فعال فاویسم (کمبود آنزیم G6PD)",
            style = MaterialTheme.typography.titleSmall,
            fontWeight = FontWeight.ExtraBold,
            color = colors.ink,
          )
          Text(
            text = "بررسی داروهای پرخطر (CPIC 2023)، محرک‌های خانگی و هشدار خودکار در کمد و خلاصه مطب",
            style = MaterialTheme.typography.labelSmall,
            color = colors.muted,
          )
        }
      }

      Surface(
        color = if (shieldEnabled) colors.lavender.container else colors.background,
        shape = RoundedCornerShape(14.dp),
        border = BorderStroke(1.dp, if (shieldEnabled) colors.lavender.accent else manoBorderColor()),
        modifier = Modifier
          .fillMaxWidth()
          .heightIn(min = 52.dp)
          .clip(RoundedCornerShape(14.dp))
          .clickable {
            val next = !shieldEnabled
            shieldEnabled = next
            G6pdActiveShieldEngine.setEnabled(context, next)
            onShieldToggled(next)
          }
          .testTag("g6pd_shield_toggle_row"),
      ) {
        Row(
          modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp),
          verticalAlignment = Alignment.CenterVertically,
          horizontalArrangement = Arrangement.SpaceBetween,
        ) {
          Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
            Text(
              text = if (shieldEnabled) "سپر فاویسم برای کودک فعال است" else "کودک مبتلا به فاویسم (G6PD) است؟",
              style = MaterialTheme.typography.labelLarge,
              fontWeight = FontWeight.ExtraBold,
              color = if (shieldEnabled) colors.lavender.accentInk else colors.ink,
            )
            Text(
              text = if (shieldEnabled) {
                "هشدار فاویسم در صفحه اصلی، کمد دارویی و برگه چاپی پزشک فعال شد."
              } else {
                "با فعال‌سازی، کمد دارویی و برگه مطب به‌طور خودکار هشدار G6PD نمایش می‌دهند."
              },
              style = MaterialTheme.typography.labelSmall,
              color = colors.muted,
            )
          }
          Switch(
            checked = shieldEnabled,
            onCheckedChange = { next ->
              shieldEnabled = next
              G6pdActiveShieldEngine.setEnabled(context, next)
              onShieldToggled(next)
            },
            modifier = Modifier.testTag("g6pd_shield_switch"),
          )
        }
      }

      ManoInput(
        value = query,
        onValueChange = { query = it },
        label = "بررسی نام دارو یا محرک خانگی در فاویسم",
        placeholder = "باقلا، نفتالین، حنا، کوتریموکسازول، نیتروفورانتوئین، آسپرین...",
        leadingIcon = Icons.Rounded.Search,
        trailingIcon = {
          if (query.isNotEmpty()) {
            ManoIconButton(
              icon = Icons.Rounded.Close,
              contentDescription = "پاک کردن جست‌وجوی فاویسم",
              onClick = { query = "" },
              testTag = "g6pd_search_clear",
            )
          }
        },
        testTag = "g6pd_search_input",
      )

      FlowRow(
        horizontalArrangement = Arrangement.spacedBy(6.dp),
        verticalArrangement = Arrangement.spacedBy(6.dp),
      ) {
        G6pdActiveShieldEngine.QUICK_CHIPS_FA.forEach { chip ->
          Surface(
            color = if (G6pdActiveShieldEngine.normalize(query) == G6pdActiveShieldEngine.normalize(chip)) {
              colors.lavender.container
            } else {
              colors.background
            },
            shape = RoundedCornerShape(10.dp),
            border = BorderStroke(1.dp, manoBorderColor()),
            modifier = Modifier
              .heightIn(min = 48.dp)
              .clip(RoundedCornerShape(10.dp))
              .clickable { query = chip }
              .testTag("g6pd_chip_${chip.hashCode()}"),
          ) {
            Box(
              contentAlignment = Alignment.Center,
              modifier = Modifier.padding(horizontal = 10.dp, vertical = 8.dp),
            ) {
              Text(
                text = chip,
                style = MaterialTheme.typography.labelSmall,
                fontWeight = FontWeight.Bold,
                color = colors.ink,
              )
            }
          }
        }
      }

      if (query.isNotBlank()) {
        Surface(
          color = resBg,
          shape = RoundedCornerShape(14.dp),
          border = BorderStroke(1.dp, resBorder),
          modifier = Modifier.fillMaxWidth().testTag("g6pd_result_${lookup.tier.name}"),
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
                text = lookup.headlineFa,
                style = MaterialTheme.typography.titleSmall,
                fontWeight = FontWeight.ExtraBold,
                color = resInk,
                modifier = Modifier.weight(1f),
              )
              Surface(color = manoCardSurface(), shape = RoundedCornerShape(8.dp)) {
                Text(
                  text = lookup.badgeFa,
                  style = MaterialTheme.typography.labelSmall,
                  fontWeight = FontWeight.ExtraBold,
                  color = resInk,
                  modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp),
                )
              }
            }
            Text(
              text = lookup.guidanceFa,
              style = MaterialTheme.typography.bodySmall,
              color = colors.ink,
            )
            LtrText(text = lookup.citationFa, color = colors.muted)
          }
        }
      }

      Surface(
        color = colors.coral.container.copy(alpha = 0.88f),
        shape = RoundedCornerShape(14.dp),
        border = BorderStroke(1.2.dp, colors.coral.accent.copy(alpha = 0.42f)),
        modifier = Modifier.fillMaxWidth().testTag("g6pd_hemolysis_red_flags"),
      ) {
        Column(
          modifier = Modifier.padding(12.dp),
          verticalArrangement = Arrangement.spacedBy(6.dp),
        ) {
          Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(6.dp),
          ) {
            Icon(
              imageVector = Icons.Rounded.WarningAmber,
              contentDescription = null,
              tint = colors.coral.accent,
              modifier = Modifier.size(18.dp),
            )
            Text(
              text = "علائم خطر حمله همولیز حاد — مراجعه فوری به اورژانس",
              style = MaterialTheme.typography.labelLarge,
              fontWeight = FontWeight.ExtraBold,
              color = colors.coral.accentInk,
            )
          }
          G6pdActiveShieldEngine.ACUTE_HEMOLYSIS_RED_FLAGS_FA.forEach { flag ->
            Text(text = "• $flag", style = MaterialTheme.typography.bodySmall, color = colors.ink)
          }
          Surface(
            color = colors.coral.accent,
            shape = RoundedCornerShape(12.dp),
            modifier = Modifier.fillMaxWidth().testTag("g6pd_er_referral_banner"),
          ) {
            Text(
              text = "در مشاهده این علائم، بلافاصله به نزدیک‌ترین مرکز اورژانس اطفال مراجعه کنید.",
              style = MaterialTheme.typography.labelLarge,
              fontWeight = FontWeight.ExtraBold,
              color = MaterialTheme.colorScheme.onError,
              modifier = Modifier.padding(12.dp),
            )
          }
        }
      }

      Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(6.dp),
      ) {
        Icon(
          imageVector = Icons.Rounded.HealthAndSafety,
          contentDescription = null,
          tint = colors.muted,
          modifier = Modifier.size(16.dp),
        )
        Text(
          text = "نبودن دارو در فهرست به معنی بی‌خطر بودن آن نیست؛ همیشه نام دارو را پیش از مصرف با پزشک یا داروساز تطبیق دهید.",
          style = MaterialTheme.typography.labelSmall,
          color = colors.muted,
        )
      }
    }
  }
}
