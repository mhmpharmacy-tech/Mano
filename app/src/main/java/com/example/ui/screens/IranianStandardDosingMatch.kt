package com.example.ui.screens

import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.getValue
import androidx.compose.runtime.setValue
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.dp
import com.example.domain.util.LiquidFormulationId
import org.json.JSONObject

internal data class IranianStandardDosingMatch(
  val id: String,
  val titleFa: String,
  val concentrationFa: String,
  val dosingRuleFa: String,
  val ageLimitFa: String,
  val intervalFa: String,
  val safetyNoteFa: String,
  val requiresPharmacistApproval: Boolean = true,
  val calibratedFormulationId: LiquidFormulationId? = null,
)

private fun normFa(value: String?): String = (value ?: "")
  .replace('ي', 'ی')
  .replace('ى', 'ی')
  .replace('ك', 'ک')
  .replace('\u200c', ' ')
  .replace(Regex("\\s+"), " ")
  .trim()
  .lowercase(java.util.Locale.ROOT)

private val ACET_100 = Regex("""100\s*mg\s*/\s*(?:1\s*)?ml""")
private val ACET_120 = Regex("""120\s*mg\s*/\s*5\s*ml""")
private val ACET_160 = Regex("""160\s*mg\s*/\s*5\s*ml""")
private val IBU_100 = Regex("""100\s*mg\s*/\s*5\s*ml""")
private val CET_1 = Regex("""1\s*mg\s*/\s*ml""")
private val CET_5_5 = Regex("""5\s*mg\s*/\s*5\s*ml""")
private val VITD_400_ML = Regex("""400\s*iu\s*/\s*ml""")
private val VITD_400_DROP = Regex("""400\s*iu\s*/\s*drop""")
private val VITD_1000_ML = Regex("""1000\s*iu\s*/\s*ml""")
private val IRON_15_ML = Regex("""15\s*mg\s*/\s*(?:1\s*)?ml""")

/**
 * Matches catalog products whose concentration and active ingredient correspond directly
 * to standard Iranian pediatric dosing protocols (calibrated MANO liquid formulations or
 * Iran MOH routine single-ingredient Vitamin D3 / elemental iron drops).
 *
 * Strictly returns null for products with unresolved conflicts, multi-ingredient combos,
 * missing strength, or sourceStatus == "conflict"/"pending".
 */
internal fun iranianStandardDosingMatch(
  p: JSONObject,
  conflictRegistry: JSONObject?,
  validatedRows: List<JSONObject> = emptyList(),
): IranianStandardDosingMatch? {
  // Product-specific dosing is not permitted by a reported identity or caller-supplied flags.
  if (p.opt("clinicalApproved") != true || p.opt("labelVerified") != true ||
    !nativeIdentityRegistryReady(conflictRegistry, validatedRows)) return null
  val canonical = validatedRows.singleOrNull { it.optString("key") == p.optString("key") } ?: return null
  if (canonical.opt("clinicalApproved") != true || canonical.opt("labelVerified") != true ||
    canonical.optString("group") != p.optString("group") || canonical.optString("sourceStatus") != p.optString("sourceStatus") ||
    canonical.optJSONObject("reportedIdentity")?.toString() != p.optJSONObject("reportedIdentity")?.toString()) return null
  if (p.optString("group") !in setOf("medicine", "supplement")) return null
  if (p.optString("sourceStatus") in setOf("conflict", "pending")) return null
  if (nativeCatalogIdentityConflict(p.optString("key"), conflictRegistry) != null) return null

  val identity = p.optJSONObject("reportedIdentity") ?: return null
  val active = normFa(identity.opt("active") as? String)
  val strength = normFa(identity.opt("strength") as? String)
  val form = normFa(identity.opt("form") as? String)
  if (active.isBlank() || strength.isBlank() || form.isBlank()) return null
  if (active.contains("+") || active.contains(" و ") || active.contains("،")) return null

  if (active == "استامینوفن") {
    if (ACET_100.matches(strength) && form == "قطره خوراکی") {
      return IranianStandardDosingMatch(
        id = "acetaminophen_drops_100",
        titleFa = "قطره استامینوفن کودکان (۱۰۰ mg/mL)",
        concentrationFa = "۱۰۰ میلی‌گرم در هر ۱ mL",
        dosingRuleFa = "۱۰ تا ۱۵ میلی‌گرم بر کیلوگرم در هر نوبت (حداکثر ۵۰۰ میلی‌گرم در هر نوبت)",
        ageLimitFa = "مصرف خانگی از ۳ ماهگی به بالا؛ تب در شیرخوار زیر ۳ ماه نیازمند ارزیابی فوری پزشک است.",
        intervalFa = "هر ۴ تا ۶ ساعت در صورت نیاز (حداکثر ۵ نوبت در ۲۴ ساعت)",
        safetyNoteFa = "این قطره ۱۰۰ mg/mL است؛ هرگز با سرنگ بزرگ یا پیمانه شربت داده نشود.",
        calibratedFormulationId = LiquidFormulationId.ACETAMINOPHEN_DROPS_100,
      )
    }
    if (ACET_120.matches(strength) && (form == "سوسپانسیون خوراکی" || form == "محلول خوراکی" || form == "شربت خوراکی")) {
      return IranianStandardDosingMatch(
        id = "acetaminophen_syrup_120_5",
        titleFa = "شربت/سوسپانسیون استامینوفن (۱۲۰ mg / 5 mL)",
        concentrationFa = "۲۴ میلی‌گرم در هر ۱ mL (۱۲۰ میلی‌گرم در ۵ mL)",
        dosingRuleFa = "۱۰ تا ۱۵ میلی‌گرم بر کیلوگرم در هر نوبت (بر اساس وزن کودک در ماشین‌حساب دوز مانو)",
        ageLimitFa = "مصرف خانگی از ۳ ماهگی به بالا؛ تب زیر ۳ ماه فوریت پزشکی است.",
        intervalFa = "هر ۴ تا ۶ ساعت در صورت نیاز (حداکثر ۵ نوبت در ۲۴ ساعت)",
        safetyNoteFa = "هم‌زمان با شربت‌های ترکیبی سرماخوردگی مصرف نشود تا خطر مسمومیت کبدی ایجاد نشود.",
        calibratedFormulationId = LiquidFormulationId.ACETAMINOPHEN_SYRUP_120_5,
      )
    }
    if (ACET_160.matches(strength) && (form == "سوسپانسیون خوراکی" || form == "محلول خوراکی" || form == "شربت خوراکی")) {
      return IranianStandardDosingMatch(
        id = "acetaminophen_syrup_160_5",
        titleFa = "سوسپانسیون استامینوفن غلیظ (۱۶۰ mg / 5 mL)",
        concentrationFa = "۳۲ میلی‌گرم در هر ۱ mL (۱۶۰ میلی‌گرم در ۵ mL)",
        dosingRuleFa = "۱۰ تا ۱۵ میلی‌گرم بر کیلوگرم در هر نوبت (بر اساس وزن کودک در ماشین‌حساب دوز مانو)",
        ageLimitFa = "مصرف خانگی از ۳ ماهگی به بالا؛ تب زیر ۳ ماه فوریت پزشکی است.",
        intervalFa = "هر ۴ تا ۶ ساعت در صورت نیاز (حداکثر ۵ نوبت در ۲۴ ساعت)",
        safetyNoteFa = "عدد روی جعبه را چک کنید که ۱۲۰/۵ است یا ۱۶۰/۵؛ حجم mL این دو متفاوت است.",
        calibratedFormulationId = LiquidFormulationId.ACETAMINOPHEN_SYRUP_160_5,
      )
    }
  }

  if (active == "ایبوپروفن" && IBU_100.matches(strength) && (form == "سوسپانسیون خوراکی" || form == "شربت خوراکی")) {
    return IranianStandardDosingMatch(
      id = "ibuprofen_syrup_100_5",
      titleFa = "سوسپانسیون ایبوپروفن (۱۰۰ mg / 5 mL)",
      concentrationFa = "۲۰ میلی‌گرم در هر ۱ mL (۱۰۰ میلی‌گرم در ۵ mL)",
      dosingRuleFa = "۵ تا ۱۰ میلی‌گرم بر کیلوگرم در هر نوبت (حداکثر ۴۰۰ میلی‌گرم در هر نوبت)",
      ageLimitFa = "فقط از ۶ ماهگی به بالا؛ زیر ۶ ماه یا در کم‌آبی و استفراغ شدید ممنوع است.",
      intervalFa = "هر ۶ تا ۸ ساعت همراه کمی شیر یا غذا (حداکثر ۳ تا ۴ نوبت در ۲۴ ساعت)",
      safetyNoteFa = "شیشه را ۲۰ ثانیه کامل تکان دهید.",
      calibratedFormulationId = LiquidFormulationId.IBUPROFEN_SYRUP_100_5,
    )
  }

  if ((active == "ستیریزین" || active == "سیتیریزین") &&
    (CET_1.matches(strength) || CET_5_5.matches(strength)) &&
    (form == "شربت خوراکی" || form == "محلول خوراکی")
  ) {
    return IranianStandardDosingMatch(
      id = "cetirizine_syrup_5_5",
      titleFa = "شربت ستیریزین (۵ mg / 5 mL)",
      concentrationFa = "۱ میلی‌گرم در هر ۱ mL (۵ میلی‌گرم در ۵ mL)",
      dosingRuleFa = "۲ تا ۵ سال: ۲.۵ میلی‌لیتر روزانه؛ ۶ سال به بالا: ۵ تا ۱۰ میلی‌لیتر روزانه (یک نوبت در ۲۴ ساعت)",
      ageLimitFa = "مصرف روتین خانگی از ۲ سالگی به بالا؛ زیر ۲ سال تنها با دستور پزشک.",
      intervalFa = "معمولاً یک نوبت در ۲۴ ساعت",
      safetyNoteFa = "دوز ستیریزین بر پایه رده سنی تنظیم می‌شود، نه صرفاً وزن.",
      calibratedFormulationId = LiquidFormulationId.CETIRIZINE_SYRUP_5_5,
    )
  }

  if (active == "ویتامین d3" && form == "قطره خوراکی") {
    if (VITD_400_ML.matches(strength)) {
      return IranianStandardDosingMatch(
        id = "iran_vitd3_400_ml",
        titleFa = "قطره ویتامین D3 استاندارد ایران (۴۰۰ IU/mL)",
        concentrationFa = "۴۰۰ واحد بین‌المللی در هر ۱ میلی‌لیتر",
        dosingRuleFa = "دوز پیشگیری روتین ایران (زیر ۱ سال): ۴۰۰ واحد روزانه معادل ۱ میلی‌لیتر کامل با قطره‌چکان مدرج همین بسته.",
        ageLimitFa = "از روز ۳ تا ۵ تولد طبق برنامه کشوری؛ هم‌زمان با قطره A+D مصرف نشود.",
        intervalFa = "یک نوبت در روز همراه شیر یا غذا",
        safetyNoteFa = "عدد روی شیشه را مطابقت دهید که ۴۰۰ IU/mL است (نه ۴۰۰ IU در هر قطره).",
      )
    }
    if (VITD_400_DROP.matches(strength)) {
      return IranianStandardDosingMatch(
        id = "iran_vitd3_400_drop",
        titleFa = "قطره ویتامین D3 غلیظ (۴۰۰ IU در هر قطره)",
        concentrationFa = "۴۰۰ واحد بین‌المللی در هر ۱ قطره",
        dosingRuleFa = "دوز پیشگیری روتین (زیر ۱ سال): دقیقاً ۱ قطره در روز (۴۰۰ واحد). هرگز ۱ میلی‌لیتر کامل داده نشود!",
        ageLimitFa = "از بدو تولد با رعایت دقیق تعداد قطره؛ هم‌زمان با قطره A+D مصرف نشود.",
        intervalFa = "یک نوبت در روز",
        safetyNoteFa = "هشدار غلظت بالا: هر ۱ قطره معادل کل نیاز روزانه شیرخوار است.",
      )
    }
    if (VITD_1000_ML.matches(strength)) {
      return IranianStandardDosingMatch(
        id = "iran_vitd3_1000_ml",
        titleFa = "قطره ویتامین D3 (۱۰۰۰ IU/mL)",
        concentrationFa = "۱۰۰۰ واحد بین‌المللی در هر ۱ میلی‌لیتر",
        dosingRuleFa = "دوز پیشگیری روتین ۴۰۰ واحد معادل ۰.۴ میلی‌لیتر در روز (با سرنگ/قطره‌چکان مدرج دقیق).",
        ageLimitFa = "تطبیق دقیق خط ۰.۴ mL روی قطره‌چکان الزامی است؛ هم‌زمان با قطره A+D مصرف نشود.",
        intervalFa = "یک نوبت در روز",
        safetyNoteFa = "این فرآورده ۲.۵ برابر غلیظ‌تر از قطره استاندارد ۴۰۰ IU/mL است؛ با ۱ mL کامل اشتباه گرفته نشود.",
      )
    }
  }

  if (active == "آهن المنتال" && form == "قطره خوراکی") {
    if (IRON_15_ML.matches(strength)) {
      return IranianStandardDosingMatch(
        id = "iran_iron_15_ml",
        titleFa = "قطره آهن استاندارد ایران (۱۵ mg/mL آهن المنتال)",
        concentrationFa = "۱۵ میلی‌گرم آهن المنتال در هر ۱ میلی‌لیتر",
        dosingRuleFa = "دوز پیشگیری روتین کشوری (۶ تا ۲۴ ماهگی در شیرخوار ترم): ۱۵ میلی‌گرم آهن المنتال در روز معادل ۱ میلی‌لیتر.",
        ageLimitFa = "شروع روتین از پایان ۶ ماهگی تا ۲۴ ماهگی؛ در نوزاد نارس یا درمان کم‌خونی دوز با نظر پزشک تعیین می‌شود.",
        intervalFa = "یک نوبت در روز (دور از لبنیات و چای)",
        safetyNoteFa = "دور از دسترس کودک نگهداری شود؛ عدد ۱۵ mg/mL روی شیشه بررسی شود.",
      )
    }
  }

  return null
}

@androidx.compose.runtime.Composable
internal fun InlineIranianSyringeCalculator(
  formulation: LiquidFormulationId,
) {
  var open by androidx.compose.runtime.remember(formulation) { androidx.compose.runtime.mutableStateOf(false) }
  var weightText by androidx.compose.runtime.remember(formulation) { androidx.compose.runtime.mutableStateOf("") }
  var ageText by androidx.compose.runtime.remember(formulation) { androidx.compose.runtime.mutableStateOf("") }

  androidx.compose.material3.Button(
    onClick = { open = !open },
    modifier = androidx.compose.ui.Modifier
      .fillMaxWidth()
      .padding(top = 6.dp)
      .testTag("inline_syringe_toggle"),
  ) {
    androidx.compose.material3.Text(
      if (open) "بستن ماشین‌حساب سرنگ" else "محاسبه مستقیم دوز روی سرنگ با وزن کودک",
    )
  }

  if (!open) return

  val weightKg = androidx.compose.runtime.remember(weightText) {
    com.example.domain.util.ClinicalNumberInput.decimal(weightText)?.toFloat()
  }
  val ageMonths = androidx.compose.runtime.remember(ageText) {
    com.example.domain.util.LiquidDoseVisualizerEngine.parseAgeMonthsFromText(ageText)
  }
  val hasInput = weightText.isNotBlank() || ageText.isNotBlank()
  val evaluation = androidx.compose.runtime.remember(formulation, ageMonths, weightKg, hasInput) {
    if (hasInput) com.example.domain.util.LiquidDoseVisualizerEngine.evaluate(formulation, ageMonths, weightKg) else null
  }

  androidx.compose.foundation.layout.Column(
    modifier = androidx.compose.ui.Modifier
      .fillMaxWidth()
      .padding(top = 6.dp)
      .testTag("inline_syringe_calculator"),
    verticalArrangement = androidx.compose.foundation.layout.Arrangement.spacedBy(8.dp),
  ) {
    androidx.compose.foundation.layout.Row(
      modifier = androidx.compose.ui.Modifier.fillMaxWidth(),
      horizontalArrangement = androidx.compose.foundation.layout.Arrangement.spacedBy(8.dp),
    ) {
      androidx.compose.material3.OutlinedTextField(
        value = weightText,
        onValueChange = { weightText = it.take(6) },
        label = { androidx.compose.material3.Text("وزن (kg)") },
        singleLine = true,
        modifier = androidx.compose.ui.Modifier.weight(1f).testTag("inline_syringe_weight"),
      )
      androidx.compose.material3.OutlinedTextField(
        value = ageText,
        onValueChange = { ageText = it.take(4) },
        label = { androidx.compose.material3.Text("سن (ماه)") },
        singleLine = true,
        modifier = androidx.compose.ui.Modifier.weight(1f).testTag("inline_syringe_age"),
      )
    }

    if (evaluation != null) {
      if (evaluation.isBlocked) {
        androidx.compose.material3.Surface(
          color = androidx.compose.material3.MaterialTheme.colorScheme.errorContainer,
          shape = androidx.compose.foundation.shape.RoundedCornerShape(10.dp),
          modifier = androidx.compose.ui.Modifier.fillMaxWidth().testTag("inline_syringe_blocked"),
        ) {
          androidx.compose.foundation.layout.Column(
            modifier = androidx.compose.ui.Modifier.padding(10.dp),
            verticalArrangement = androidx.compose.foundation.layout.Arrangement.spacedBy(4.dp),
          ) {
            androidx.compose.material3.Text(
              evaluation.alertTitleFa,
              fontWeight = androidx.compose.ui.text.font.FontWeight.Bold,
              color = androidx.compose.material3.MaterialTheme.colorScheme.onErrorContainer,
              style = androidx.compose.material3.MaterialTheme.typography.labelLarge,
            )
            androidx.compose.material3.Text(
              evaluation.alertBodyFa,
              color = androidx.compose.material3.MaterialTheme.colorScheme.onErrorContainer,
              style = androidx.compose.material3.MaterialTheme.typography.bodySmall,
            )
          }
        }
      } else {
        val fillFraction = (evaluation.recommendedMl / formulation.maxSyringeMl).coerceIn(0.04f, 1f)
        androidx.compose.material3.Surface(
          color = androidx.compose.material3.MaterialTheme.colorScheme.surface,
          shape = androidx.compose.foundation.shape.RoundedCornerShape(10.dp),
          modifier = androidx.compose.ui.Modifier.fillMaxWidth().testTag("inline_syringe_result"),
        ) {
          androidx.compose.foundation.layout.Column(
            modifier = androidx.compose.ui.Modifier.padding(10.dp),
            verticalArrangement = androidx.compose.foundation.layout.Arrangement.spacedBy(6.dp),
          ) {
            androidx.compose.material3.Text(
              "حجم پیشنهادی روی سرنگ: ${com.example.domain.util.LiquidDoseVisualizerEngine.formatMl(evaluation.recommendedMl)}",
              fontWeight = androidx.compose.ui.text.font.FontWeight.Bold,
              color = androidx.compose.material3.MaterialTheme.colorScheme.primary,
              style = androidx.compose.material3.MaterialTheme.typography.titleSmall,
            )
            androidx.compose.material3.Text(
              "بازه ایمن: ${com.example.domain.util.LiquidDoseVisualizerEngine.formatMl(evaluation.minSafeMl)} تا ${com.example.domain.util.LiquidDoseVisualizerEngine.formatMl(evaluation.maxSafeMl)} (${com.example.domain.util.PersianNormalizer.toPersianDigits(evaluation.recommendedMg.toString())} mg)",
              style = androidx.compose.material3.MaterialTheme.typography.bodySmall,
            )
            androidx.compose.material3.LinearProgressIndicator(
              progress = { fillFraction },
              modifier = androidx.compose.ui.Modifier.fillMaxWidth().height(10.dp),
              color = androidx.compose.material3.MaterialTheme.colorScheme.primary,
              trackColor = androidx.compose.material3.MaterialTheme.colorScheme.surfaceVariant,
            )
            androidx.compose.material3.Text(
              evaluation.alertBodyFa,
              style = androidx.compose.material3.MaterialTheme.typography.labelSmall,
            )
          }
        }
      }
    }
  }
}

