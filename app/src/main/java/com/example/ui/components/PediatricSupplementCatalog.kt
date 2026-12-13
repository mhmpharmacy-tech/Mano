package com.example.ui.components

import androidx.annotation.DrawableRes
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.CompareArrows
import androidx.compose.material.icons.rounded.LocalPharmacy
import androidx.compose.material.icons.rounded.Schedule
import androidx.compose.material.icons.rounded.Science
import androidx.compose.material.icons.rounded.Verified
import androidx.compose.material.icons.rounded.WarningAmber
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.R
import com.example.ui.theme.ManoTheme
import com.example.ui.theme.manoBorderColor
import com.example.ui.theme.manoCardSurface

/**
 * Single row in a per-dose Supplement Facts or Hygiene Active Ingredients (INCI) table.
 */
data class PediatricIngredientRow(
  val nameFa: String,
  val amountPerDoseFa: String,
  val roleOrNoteFa: String,
)

/**
 * Educational reference for common Iranian pediatric pharmacy supplement & hygiene products
 * with offline studio photography, exact per-dose ingredient tables, administration ("نحوه مصرف"),
 * optimal timing ("زمان مصرف"), storage, and overlap/safety cautions.
 * Never prescribes an individual dose; parents verify batch label and child dosing with a clinician.
 */
data class PediatricPharmacyProductVariant(
  val id: String,
  val nameFa: String,
  val brandMakerFa: String = "فرآورده داروخانه‌ای ایران",
  val dosageFormFa: String,
  val ageRangeFa: String,
  @DrawableRes val photoResId: Int = R.drawable.img_supp_vit_d3,
  val servingUnitFa: String = "در هر دوز استاندارد برچسب",
  val elementalPerMlFa: String? = null,
  val openedShelfLifeFa: String? = null,
  val ingredients: List<PediatricIngredientRow> = emptyList(),
  val highlightsFa: List<String> = emptyList(),
  val howToUseFa: String,
  val timingFa: String,
  val storageOrSafetyNoteFa: String,
  val overlapWarningFa: String? = null,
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
        append(v.brandMakerFa).append(' ')
        append(v.dosageFormFa).append(' ')
        append(v.ageRangeFa).append(' ')
        append(v.servingUnitFa).append(' ')
        v.ingredients.forEach { ing ->
          append(ing.nameFa).append(' ')
          append(ing.amountPerDoseFa).append(' ')
          append(ing.roleOrNoteFa).append(' ')
        }
        v.highlightsFa.forEach { append(it).append(' ') }
        append(v.howToUseFa).append(' ')
        append(v.timingFa).append(' ')
        append(v.storageOrSafetyNoteFa).append(' ')
        if (v.overlapWarningFa != null) append(v.overlapWarningFa).append(' ')
        append(v.searchAliases).append(' ')
      }
    }
}

data class IranianCompareCategory(
  val id: String,
  val labelFa: String,
  val isHygiene: Boolean,
  val variants: List<PediatricPharmacyProductVariant>,
)

enum class SupplementVariantAgeStatus {
  SUITABLE,
  CAUTION,
  AVOID_UNDER_12M,
}

data class SupplementVariantAgeSuitability(
  val status: SupplementVariantAgeStatus,
  val badgeFa: String,
)

object SupplementAgeContext {
  fun careBracketIdForMonths(ageMonths: Int?): String? =
    when {
      ageMonths == null || ageMonths < 0 -> null
      ageMonths < 6 -> "0_6m"
      ageMonths < 24 -> "6_24m"
      else -> "2_6y"
    }

  fun careBracketLabelFa(bracketId: String): String =
    when (bracketId) {
      "0_6m" -> "۰ تا ۶ ماه"
      "6_24m" -> "۶ تا ۲۴ ماه"
      "2_6y" -> "۲ تا ۶ سال"
      else -> "همه"
    }

  fun formatAgeLabelFa(ageMonths: Int?): String {
    if (ageMonths == null || ageMonths < 0) return "نامشخص"
    if (ageMonths < 12) return "${com.example.domain.util.PersianNormalizer.toPersianDigits(ageMonths.toString())} ماهگی"
    val years = ageMonths / 12
    val rem = ageMonths % 12
    return if (rem == 0) {
      "${com.example.domain.util.PersianNormalizer.toPersianDigits(years.toString())} سالگی"
    } else {
      "${com.example.domain.util.PersianNormalizer.toPersianDigits(years.toString())} سال و ${com.example.domain.util.PersianNormalizer.toPersianDigits(rem.toString())} ماه"
    }
  }

  fun evaluateVariantSuitability(
    variantId: String,
    ageMonths: Int?,
  ): SupplementVariantAgeSuitability? {
    if (ageMonths == null || ageMonths < 0) return null
    if ((variantId == "var_iron_feroglobin" || variantId == "var_zinc_sanostol") && ageMonths < 12) {
      return SupplementVariantAgeSuitability(
        status = SupplementVariantAgeStatus.AVOID_UNDER_12M,
        badgeFa =
          if (variantId == "var_iron_feroglobin") {
            "هشدار زیر ۱ سال: حاوی عسل — برای کودک زیر ۱۲ ماه مجاز نیست"
          } else {
            "هشدار سنی: ویژه بالای ۱ سال — برای زیر ۱۲ ماه مناسب نیست"
          },
      )
    }
    if (variantId.startsWith("var_iron_") && ageMonths < 6) {
      return SupplementVariantAgeSuitability(
        status = SupplementVariantAgeStatus.CAUTION,
        badgeFa = "زیر ۶ ماه: شروع آهن تنها با نظر پزشک (به‌ویژه نوزاد نارس)",
      )
    }
    if ((variantId == "var_vit_d3_dearbear" || variantId == "var_multi_dearbear_gummies") && ageMonths < 36) {
      return SupplementVariantAgeSuitability(
        status = SupplementVariantAgeStatus.CAUTION,
        badgeFa = "زیر ۳ سال: فرم پاستیلی خطر خفگی دارد — تنها بالای ۳ سال با نظارت کامل والد",
      )
    }
    if ((variantId.startsWith("var_omega3_") || variantId == "var_multi_pediabest_syrup") && ageMonths < 24) {
      return SupplementVariantAgeSuitability(
        status = SupplementVariantAgeStatus.CAUTION,
        badgeFa = "زیر ۲ سال: مصرف این شربت تنها با نظر پزشک کودک و بررسی برچسب",
      )
    }
    if (variantId == "var_prob_kidilact_sachet" && ageMonths < 12) {
      return SupplementVariantAgeSuitability(
        status = SupplementVariantAgeStatus.CAUTION,
        badgeFa = "شیرخوار زیر ۱ سال: قطره پدی‌لاکت یا پروکید معمولاً ساده‌تر از ساشه است",
      )
    }
    if ((variantId == "var_zinc_syrup" || variantId == "var_zinc_sulfate_syrup") && ageMonths < 6) {
      return SupplementVariantAgeSuitability(
        status = SupplementVariantAgeStatus.CAUTION,
        badgeFa = "زیر ۶ ماه: مصرف شربت زینک تنها با تجویز پزشک",
      )
    }
    if ((variantId == "var_iron_irofix_syrup" || variantId == "var_iron_vitaglobin_tonic" || variantId == "var_multi_fefol_kids_immunity") && ageMonths < 12) {
      return SupplementVariantAgeSuitability(
        status = SupplementVariantAgeStatus.CAUTION,
        badgeFa = "زیر ۱ سال: مصرف این شربت تنها با تأیید پزشک و بررسی دقیق برچسب جعبه",
      )
    }
    return SupplementVariantAgeSuitability(
      status = SupplementVariantAgeStatus.SUITABLE,
      badgeFa = "متناسب با محدوده سنی پرونده کودک (برچسب را چک کنید)",
    )
  }
}

object PediatricSupplementCatalog {

  val VITAMIN_AD_D3 =
    PediatricSupplementUsageGuide(
      formsBadgeFa = "قطره A+D و D3 (الحاوی، پدیابست، دانا)",
      timingHeadlineFa = "صبح یا ظهر، همراه وعده شیر یا غذا",
      timingDetailsFa =
        "ویتامین‌های A و D محلول در چربی هستند؛ مصرف روزانه در یک ساعت ثابت (ترجیحاً صبح یا ظهر) همراه یا بلافاصله پس از وعده شیر یا غذای کودک جذب بهتری دارد و احتمال فراموشی را کم می‌کند.",
      variants =
        listOf(
          PediatricPharmacyProductVariant(
            id = "var_vit_ad_drops",
            nameFa = "قطره ویتامین A+D نوزادان (الحاوی / داروپخش / شهاب)",
            brandMakerFa = "تولید استاندارد داروخانه‌ای ایران",
            dosageFormFa = "قطره خوراکی",
            ageRangeFa = "۱۵ روزگی تا ۲ سال",
            photoResId = R.drawable.img_supp_vit_d3,
            servingUnitFa = "حجم مبنا باید از برچسب دقیق فرآورده تعیین شود؛ ضریب عمومی قطره وجود ندارد.",
            elementalPerMlFa = "۴۰۰ IU D3 + ۱۵۰۰ IU A در ۱ mL",
            ingredients =
              listOf(
                PediatricIngredientRow("ویتامین A (رتینیل پالمیتات)", "۱۵۰۰ واحد (IU)", "حمایت از بینایی، مخاط و ایمنی"),
                PediatricIngredientRow("ویتامین D3 (کوله‌کلسیفرول)", "۴۰۰ واحد (IU)", "جذب کلسیم و پیشگیری از راشیتیسم"),
              ),
            highlightsFa = listOf("مطابق برنامه کشوری نوزادان", "قطره‌چکان مدرج", "دور از نور نگهداری شود"),
            howToUseFa =
              "مقدار تجویزی را فقط بر اساس غلظت و وسیله مدرج همان فرآورده با داروساز تطبیق دهید.",
            timingFa = "یک‌بار در روز، صبح یا ظهر همراه یا بلافاصله پس از شیر یا غذا.",
            storageOrSafetyNoteFa =
              "در جای خشک و خنک (زیر ۲۵ درجه) و دور از نور مستقیم نگهداری شود.",
            overlapWarningFa = "هشدار هم‌پوشانی: هم‌زمان با قطره مولتی‌ویتامین یا قطره آدزیر حاوی A+D مصرف نشود.",
            searchAliases = "قطره آ د اد A+D الحاوی داروپخش شهاب نوزاد",
          ),
          PediatricPharmacyProductVariant(
            id = "var_vit_d3_drops",
            nameFa = "قطره ویتامین D3 خالص کودک (پدیابست / ویتان / دانا)",
            brandMakerFa = "برندهای رایج داروخانه‌ای ایران",
            dosageFormFa = "قطره خوراکی",
            ageRangeFa = "۱۵ روزگی تا ۶ سال",
            photoResId = R.drawable.img_supp_vit_d3,
            servingUnitFa = "در هر دوز مرجع روی برچسب (۱ میلی‌لیتر یا ۱ قطره)",
            elementalPerMlFa = "۴۰۰ IU D3 در ۱ mL یا ۱ قطره (برچسب چک شود)",
            ingredients =
              listOf(
                PediatricIngredientRow("ویتامین D3 خالص (Cholecalciferol)", "۴۰۰ واحد (IU)", "بدون ویتامین A؛ مناسب شیرخشک غنی‌شده"),
                PediatricIngredientRow("پایه روغنی MCT / خوراکی", "کمک به جذب محلول در چربی", "فاقد قند و رنگ مصنوعی"),
              ),
            highlightsFa = listOf("فاقد ویتامین A اضافی", "مناسب شیرخشک غنی‌شده", "بررسی غلظت روی جعبه ضروری"),
            howToUseFa =
              "برخی برندها ۴۰۰ واحد را در ۱ قطره و برخی در ۱ میلی‌لیتر دارند؛ تنها با قطره‌چکان اختصاصی همان بطری اندازه‌گیری شود و با پزشک یا داروساز هماهنگ شود.",
            timingFa = "یک‌بار در روز در ساعت ثابت، بلافاصله پس از شیر یا وعده اصلی غذا.",
            storageOrSafetyNoteFa =
              "از نگهداری در محیط گرم یا نور مستقیم خودداری کنید تا پایداری ویتامین D حفظ شود.",
            overlapWarningFa = "دقت حیاتی: پیش از چکاندن، برچسب «۴۰۰ IU در ۱ قطره» یا «۴۰۰ IU در ۱ میلی‌لیتر» را حتماً چک کنید.",
            searchAliases = "ویتامین دی۳ D3 پدیابست ویتان دانا قطره دی",
          ),
        ) + PediatricSupplementVerifiedVariantsData.VERIFIED_VITAMIN_VARIANTS,
    )

  val IRON_DROPS_AND_SYRUPS =
    PediatricSupplementUsageGuide(
      formsBadgeFa = "قطره و شربت آهن (سیدرال، لیپوزوفر، فروفورت، پدیابست، فروگلوبین)",
      timingHeadlineFa = "قطره معمولی: بین وعده‌ها با ۱–۲ ساعت فاصله از شیر • شربت: پس از ناهار یا شام",
      timingDetailsFa =
        "قطره‌های آهن معمولی بین دو وعده غذایی (۱ ساعت قبل یا ۲ ساعت بعد از شیر، ماست و چای) بیشترین جذب را دارند. فرم‌های لیپوزومال/سوکروزومیال (سیدرال، لیپوزوفر، فروفورت) تداخل کمتری با غذا دارند و شربت‌های ترکیبی (فروگلوبین) پس از وعده اصلی معده را کمتر تحریک می‌کنند.",
      variants =
        listOf(
          PediatricPharmacyProductVariant(
            id = "var_iron_sideral",
            nameFa = "قطره آهن سیدرال گوچه (SiderAL Gocce)",
            brandMakerFa = "فارمانوترا • عرضه داروخانه‌ای ایران",
            dosageFormFa = "قطره سوکروزومیال",
            ageRangeFa = "۶ تا ۲۴ ماه (و زیر ۳ سال)",
            photoResId = R.drawable.pack_sideral_gocce,
            servingUnitFa = "در هر ۱ میلی‌لیتر (۱۰ قطره)",
            elementalPerMlFa = "۷ mg آهن خالص در ۱ mL",
            openedShelfLifeFa = "پس از ترکیب: تا ۳۰ روز در یخچال",
            ingredients =
              listOf(
                PediatricIngredientRow("آهن المنتال سوکروزومیال (Sucrosomial Iron)", "۷ میلی‌گرم", "پوشش محافظ؛ جذب بالا بدون تماس مستقیم با دندان"),
                PediatricIngredientRow("ماده کمکی محافظ گوارش", "فاقد گلوتن", "حداقل دل‌درد، یبوست و طعم فلزی"),
              ),
            highlightsFa = listOf("بدون سیاهی دندان", "تحمل گوارشی بسیار بالا", "۷ mg آهن در ۱ mL"),
            howToUseFa =
              "پس از ترکیب ساشه پودر در بطری حلال طبق بروشور، پیش از هر مصرف خوب تکان دهید؛ مقدار تجویزشده توسط پزشک را با قطره‌چکان مدرج مستقیم یا با کمی آب بدهید.",
            timingFa = "در یک ساعت ثابت از روز؛ تداخل بسیار کمتری با شیر و غذا دارد.",
            storageOrSafetyNoteFa =
              "پس از آماده‌سازی در یخچال (۴ تا ۸ درجه) نگهداری و معمولاً ظرف ۳۰ روز مصرف شود.",
            overlapWarningFa = "توجه به غلظت: هر ۱ میلی‌لیتر ۷ میلی‌گرم آهن دارد (کمتر از فروفورت ۱۵ میلی‌گرمی)؛ تعداد قطره را خودسرانه برابر نگیرید.",
            searchAliases = "سیدرال Sideral Gocce آهن لیپوزومال سوکروزومیال بدون سیاهی دندان",
          ),
          PediatricPharmacyProductVariant(
            id = "var_iron_liposofer",
            nameFa = "قطره آهن لیپوزوفر (Liposofer)",
            brandMakerFa = "تحت لیسانس • عرضه داروخانه‌ای ایران",
            dosageFormFa = "قطره لیپوزومال",
            ageRangeFa = "۶ تا ۲۴ ماه (شربت: ۱ سال+)",
            photoResId = R.drawable.img_prod_iron_liposomal,
            servingUnitFa = "در هر ۱ میلی‌لیتر",
            elementalPerMlFa = "۷ mg آهن خالص در ۱ mL",
            ingredients =
              listOf(
                PediatricIngredientRow("آهن المنتال لیپوزومال (فریک پیروفسفات)", "۷ میلی‌گرم", "جذب ملایم با حداقل تغییر رنگ دندان"),
                PediatricIngredientRow("طعم‌دهنده ملایم تافی", "فاقد الکل و گلوتن", "پذیرش آسان‌تر در شیرخواران بدغذا"),
              ),
            highlightsFa = listOf("طعم تافی کودک‌پسند", "حداقل لک دندانی", "۷ mg آهن در ۱ mL"),
            howToUseFa =
              "شیشه را پیش از مصرف کامل تکان دهید و فقط با قطره‌چکان مدرج داخل جعبه اندازه بگیرید. طعم ملایم‌تر و احتمال بسیار کمتری برای تغییر رنگ دندان دارد.",
            timingFa = "با معده خالی یا پر قابل مصرف است؛ برای جذب ایده‌آل‌تر با فاصله از لبنیات یا همراه کمی ویتامین C داده شود.",
            storageOrSafetyNoteFa =
              "در دمای اتاق زیر ۲۵ درجه و کاملاً دور از دسترس کودک نگهداری شود.",
            searchAliases = "لیپوزوفر Liposofer قطره آهن شربت آهن لیپوزومال تافی",
          ),
          PediatricPharmacyProductVariant(
            id = "var_iron_liposofer_forte",
            nameFa = "قطره آهن لیپوزوفر فورت (Liposofer Fort — بنیان سلامت کسری)",
            brandMakerFa = "بنیان سلامت کسری (BSK) • ایران (۳۰ میلی‌لیتر)",
            dosageFormFa = "قطره سوسپانسیون خوراکی",
            ageRangeFa = "۶ تا ۲۴ ماه (و کودکان با نظر پزشک)",
            photoResId = R.drawable.pack_liposofer_forte,
            servingUnitFa = "در هر ۱ میلی‌لیتر",
            elementalPerMlFa = "۱۴ mg آهن خالص در ۱ mL",
            ingredients =
              listOf(
                PediatricIngredientRow("آهن المنتال لیپوزومال", "۱۴ میلی‌گرم", "دو برابر غلظت لیپوزوفر پایه (۱۴ در برابر ۷ mg/mL) با جذب ملایم"),
                PediatricIngredientRow("بسته‌بندی ۳۰ میلی‌لیتری با قطره‌چکان", "قطره خوراکی کودکان", "تکان‌دادن کامل شیشه پیش از هر نوبت ضروری است"),
              ),
            highlightsFa = listOf("۱۴ mg آهن در ۱ mL", "مدل Fort (غلظت دو برابر ساده)", "تصویر اصلی تاییدشده"),
            howToUseFa =
              "شیشه را پیش از مصرف به‌خوبی تکان دهید و دقیقاً مطابق دوز تجویزی پزشک با قطره‌چکان مدرج داخل جعبه به سمت داخل گونه کودک بدهید.",
            timingFa = "در ساعت ثابت روز؛ فرم لیپوزومال تحمل گوارشی بالاتری دارد ولی فاصله کوتاه از لبنیات به جذب کمک می‌کند.",
            storageOrSafetyNoteFa =
              "در دمای اتاق زیر ۲۵ درجه، دور از نور و کاملاً دور از دسترس کودک نگهداری شود.",
            overlapWarningFa =
              "تمایز حیاتی غلظت: لیپوزوفر فورت ۱۴ mg/mL آهن دارد، در حالی که لیپوزوفر پایه ۷ mg/mL است. حجم قطره این دو نسخه را یکسان نگیرید.",
            searchAliases = "لیپوزوفر فورت Liposofer Fort BSK ۱۴ میلی گرم بنیان سلامت کسری قطره آهن",
          ),
          PediatricPharmacyProductVariant(
            id = "var_iron_ferrofort",
            nameFa = "قطره آهن فروفورت (FerroFort — دکتر عبیدی)",
            brandMakerFa = "داروسازی دکتر عبیدی • ایران",
            dosageFormFa = "قطره لیپوزومال + ویتامین C",
            ageRangeFa = "۶ تا ۲۴ ماه",
            photoResId = R.drawable.img_prod_iron_liposomal,
            servingUnitFa = "در هر ۱ میلی‌لیتر",
            elementalPerMlFa = "۱۵ mg آهن خالص در ۱ mL",
            ingredients =
              listOf(
                PediatricIngredientRow("آهن المنتال لیپوزومال", "۱۵ میلی‌گرم", "غلظت بالاتر نسبت به سیدرال/لیپوزوفر (۱۵ در برابر ۷ mg)"),
                PediatricIngredientRow("ویتامین C (آسکوربیک اسید)", "۲۵ میلی‌گرم", "افزایش جذب روده‌ای آهن"),
              ),
            highlightsFa = listOf("۱۵ mg آهن در ۱ mL", "حاوی ویتامین C", "طعم توت‌فرنگی"),
            howToUseFa =
              "مقدار تعیین‌شده را با وسیله مدرج اختصاصی، آهسته به سمت داخل گونه کودک نیمه‌نشسته بدهید؛ مراقبت دهان متناسب با سن انجام شود.",
            timingFa = "بین دو وعده غذایی با ۱ تا ۲ ساعت فاصله از شیر، ماست و چای؛ در صورت دل‌درد، کمی پس از غذا.",
            storageOrSafetyNoteFa =
              "در دمای زیر ۲۵ درجه و دور از دسترس کودک؛ تیره شدن رنگ مدفوع طبیعی است.",
            overlapWarningFa = "هشدار غلظت: هر ۱ mL فروفورت ۱۵ mg آهن دارد (بیش از دو برابر سیدرال و لیپوزوفر)؛ حجم دوز را حتماً با پزشک یا داروساز تطبیق دهید.",
            searchAliases = "فروفورت Ferrofort عبیدی قطره آهن لیپوزومال ۱۵ میلی گرم",
          ),
          PediatricPharmacyProductVariant(
            id = "var_iron_pediabest",
            nameFa = "قطره آهن پدیابست (PediaBest Iron)",
            brandMakerFa = "پدیابست • داروخانه‌ای ایران",
            dosageFormFa = "قطره لیپوزومال",
            ageRangeFa = "۶ تا ۲۴ ماه",
            photoResId = R.drawable.img_supp_iron,
            servingUnitFa = "در هر ۱ میلی‌لیتر",
            elementalPerMlFa = "۷ mg آهن خالص در ۱ mL",
            ingredients =
              listOf(
                PediatricIngredientRow("آهن المنتال لیپوزومال", "۷ میلی‌گرم", "جذب ملایم بدون سیاهی دندان"),
                PediatricIngredientRow("ویتامین E", "۳ میلی‌گرم", "پایداری فرمولاسیون و آنتی‌اکسیدان"),
              ),
            highlightsFa = listOf("فاقد گلوتن و الکل", "۷ mg آهن در ۱ mL", "عوارض گوارشی کم"),
            howToUseFa =
              "پیش از مصرف تکان دهید و تنها با قطره‌چکان مدرج جعبه اندازه بگیرید؛ پس از مصرف چند قاشق آب به کودک بدهید.",
            timingFa = "روزانه در ساعت ثابت، ترجیحاً با فاصله ۱ ساعته از شیر و ماست.",
            storageOrSafetyNoteFa = "در جای خشک و خنک (زیر ۲۵ درجه) نگهداری شود.",
            overlapWarningFa =
              "تمایز ضروری با مدل Forte: پدیابست ساده ۷ mg/mL آهن دارد، در حالی که PediaBest Iron Forte دارای ۱۵ mg/mL آهن است (بیش از دو برابر). ساده یا Forte بودن بطری را پیش از مصرف چک کنید.",
            searchAliases = "پدیابست آهن PediaBest Iron Forte قطره لیپوزومال",
          ),
          PediatricPharmacyProductVariant(
            id = "var_iron_feroglobin",
            nameFa = "شربت آهن فروگلوبین (Feroglobin — ویتابیوتیکس)",
            brandMakerFa = "ویتابیوتیکس • داروخانه‌ای ایران",
            dosageFormFa = "شربت خوراکی (با عسل و مالت)",
            ageRangeFa = "۱ تا ۱۲ سال",
            photoResId = R.drawable.img_prod_iron_syrup,
            servingUnitFa = "در هر ۵ میلی‌لیتر (۱ پیمانه)",
            elementalPerMlFa = "۱٫۴ mg آهن + ۱ mg زینک در ۱ mL",
            ingredients =
              listOf(
                PediatricIngredientRow("آهن المنتال (سولفات/کمپلکس ملایم)", "۷ میلی‌گرم", "کمک به خون‌سازی و رفع خستگی"),
                PediatricIngredientRow("زینک (روی)", "۵ میلی‌گرم", "حمایت از رشد و سیستم ایمنی"),
                PediatricIngredientRow("اسید فولیک و ویتامین B12", "۱۵۰ mcg فولیک + ۵ mcg B12", "ضروری برای ساخت گلبول قرمز"),
                PediatricIngredientRow("ویتامین‌های B1، B2، B6 و مس", "B-Complex + 0.2 mg مس", "تکمیل متابولیسم انرژی و جذب آهن"),
              ),
            highlightsFa = listOf("مناسب ۱ سال به بالا", "حاوی زینک و B-Complex", "حاوی عسل (منع زیر ۱ سال)"),
            howToUseFa =
              "بطری را پیش از مصرف خوب تکان دهید و مقدار تجویزی را تنها با سرنگ خوراکی یا پیمانه مدرج (نه قاشق خانگی) بدهید؛ پس از مصرف کمی آب بنوشد.",
            timingFa = "بلافاصله پس از وعده اصلی غذا (ناهار یا شام) برای کاهش تهوع؛ ۱ تا ۲ ساعت فاصله از لبنیات و چای.",
            storageOrSafetyNoteFa =
              "در دمای زیر ۲۵ درجه و دور از دسترس کودک نگهداری شود.",
            overlapWarningFa = "هشدار سنی و هم‌پوشانی: به دلیل وجود عسل برای زیر ۱ سال ممنوع است و با مولتی‌ویتامین آهن‌دار/زینک جداگانه هم‌زمان نشود.",
            searchAliases = "فروگلوبین Feroglobin شربت آهن کودکان ویتابیوتیکس عسل",
          ),
          PediatricPharmacyProductVariant(
            id = "var_iron_irofix_syrup",
            nameFa = "شربت آهن آیروفیکس (Irofix Syrup — ۱۵۰ میلی‌لیتر)",
            brandMakerFa = "فینیکس / دایونیکس • عرضه داروخانه‌ای ایران (۱۵۰ میلی‌لیتر)",
            dosageFormFa = "شربت خوراکی آهن",
            ageRangeFa = "کودکان بالای ۱ سال (مطابق برچسب و نظر پزشک)",
            photoResId = R.drawable.pack_irofix_syrup_150,
            servingUnitFa = "میزان و واحد مصرف مطابق برچسب همان بطری",
            ingredients =
              listOf(
                PediatricIngredientRow("آهن خوراکی + ویتامین‌های همراه (برچسب جعبه چک شود)", "مطابق جدول پشت جعبه", "پیش از مصرف، مقدار دقیق آهن المنتال هر میلی‌لیتر روی کارتن بررسی شود"),
              ),
            highlightsFa = listOf("شربت ۱۵۰ میلی‌لیتری", "تطبیق دقیق غلظت با برچسب", "اندازه‌گیری فقط با پیمانه مدرج"),
            howToUseFa =
              "پیش از هر بار مصرف بطری را تکان دهید و مقدار تجویزی را تنها با پیمانه یا سرنگ مدرج (نه قاشق خانگی) اندازه بگیرید؛ بروشور محصول را برای سن مجاز بخوانید.",
            timingFa = "طبق دستور پزشک؛ ترجیحاً بعد از غذا یا با فاصله ۱ ساعته از لبنیات و چای.",
            storageOrSafetyNoteFa =
              "در جای خشک و خنک (زیر ۲۵ درجه) و کاملاً دور از دسترس کودک نگهداری شود.",
            overlapWarningFa = "با قطره آهن یا مولتی‌ویتامین آهن‌دار دیگر هم‌زمان مصرف نشود؛ پیش از مصرف برچسب ترکیبات را با داروساز تطبیق دهید.",
            searchAliases = "آیروفیکس Irofix Phoenix Dayonix شربت آهن ۱۵۰ میل",
          ),
          PediatricPharmacyProductVariant(
            id = "var_iron_vitaglobin_tonic",
            nameFa = "تونیک مایع ویتاگلوبین ویتان (Vitaglobin Liquid Tonic — ۲۰۰ میلی‌لیتر)",
            brandMakerFa = "ویتان (Vitane) • داروخانه‌ای ایران (۲۰۰ میلی‌لیتر)",
            dosageFormFa = "مایع خوراکی آهن و ویتامین‌ها",
            ageRangeFa = "کودکان بالای ۱ تا ۲ سال (مطابق برچسب و نظر پزشک)",
            photoResId = R.drawable.pack_vitaglobin_tonic_200,
            servingUnitFa = "میزان و واحد مصرف مطابق برچسب همان بطری",
            ingredients =
              listOf(
                PediatricIngredientRow("آهن + مجموعه ویتامین‌ها و مواد معدنی", "مطابق جدول پشت جعبه", "بررسی دقیق میزان آهن و ویتامین‌های گروه B و اسید فولیک از روی بسته‌بندی الزامی است"),
              ),
            highlightsFa = listOf("بطری ۲۰۰ میلی‌لیتری", "تطبیق جدول ترکیبات با داروساز", "پرهیز از هم‌پوشانی با شربت آهن دیگر"),
            howToUseFa =
              "بطری را تکان دهید و تنها با پیمانه مدرج استاندارد مطابق دستور پزشک و جدول سنی روی جعبه مصرف کنید؛ در کودکان زیر ۱ سال بدون نظر پزشک داده نشود.",
            timingFa = "همراه یا بلافاصله پس از وعده اصلی غذا برای کاهش ناراحتی معده.",
            storageOrSafetyNoteFa =
              "در جای خشک و خنک، دور از نور مستقیم و دسترس کودکان نگهداری شود.",
            overlapWarningFa = "از مصرف هم‌زمان با فروگلوبین، قطره آهن یا سایر مولتی‌ویتامین‌های آهن‌دار و زینک‌دار پرهیز کنید.",
            searchAliases = "ویتاگلوبین ویتان Vitaglobin Vitane شربت تونیک آهن ۲۰۰ میل",
          ),
        ) + PediatricSupplementVerifiedVariantsData.VERIFIED_IRON_VARIANTS,
    )

  val MULTIVITAMIN_AND_ZINC =
    PediatricSupplementUsageGuide(
      formsBadgeFa = "مولتی‌ویتامین و زینک (پدیابست، آدزیر، سانستول، میم، زینک سولفات)",
      timingHeadlineFa = "صبح پس از صبحانه یا ظهر همراه ناهار (پرهیز از مصرف شبانه)",
      timingDetailsFa =
        "قطره و شربت‌های مولتی‌ویتامین به دلیل وجود ویتامین‌های محلول در چربی (A، D، E) همراه غذا بهتر جذب می‌شوند و به علت ویتامین‌های گروه B بهتر است صبح یا ظهر داده شوند تا خواب شب کودک سبک نشود. مکمل زینک با آهن و کلسیم ۱ تا ۲ ساعت فاصله داشته باشد.",
      variants =
        listOf(
          PediatricPharmacyProductVariant(
            id = "var_multi_pediabest_drops",
            nameFa = "قطره مولتی‌ویتامین پدیابست (PediaBest Multivitamin)",
            brandMakerFa = "پدیابست • داروخانه‌ای ایران",
            dosageFormFa = "قطره خوراکی",
            ageRangeFa = "۱۵ روزگی تا ۲ سال",
            photoResId = R.drawable.img_supp_zinc_multi,
            servingUnitFa = "در هر ۱ میلی‌لیتر",
            elementalPerMlFa = "۴۰۰ IU D3 + ۱۵۰۰ IU A در ۱ mL",
            ingredients =
              listOf(
                PediatricIngredientRow("ویتامین A و ویتامین D3", "۱۵۰۰ IU A + ۴۰۰ IU D3", "تأمین کامل نیاز پایه روزانه نوزاد"),
                PediatricIngredientRow("ویتامین C", "۳۵ میلی‌گرم", "حمایت از ایمنی و کمک به جذب آهن"),
                PediatricIngredientRow("ویتامین E و گروه B (B1, B2, B3, B6)", "مقادیر استاندارد شیرخوار", "کمک به رشد و متابولیسم انرژی"),
              ),
            highlightsFa = listOf("جایگزین کامل قطره A+D", "فاقد الکل و پارابن", "مصرف صبح یا ظهر"),
            howToUseFa =
              "پیش از مصرف بطری را به‌آرامی تکان دهید؛ دوز مرجع رایج بروشور معمولاً ۱ میلی‌لیتر در روز با قطره‌چکان مدرج خود جعبه.",
            timingFa = "صبح یا ظهر همراه یا بلافاصله پس از شیر یا غذا؛ از مصرف در عصر و شب پرهیز شود.",
            storageOrSafetyNoteFa = "در جای خشک و خنک و دور از نور نگهداری شود.",
            overlapWarningFa = "هشدار هم‌پوشانی: دارای ۱۵۰۰ IU ویتامین A و ۴۰۰ IU ویتامین D3 است؛ هم‌زمان با قطره A+D داده نشود.",
            searchAliases = "پدیابست Pediabest قطره مولتی ویتامین نوزاد",
          ),
          PediatricPharmacyProductVariant(
            id = "var_multi_adzir",
            nameFa = "قطره آدزیر (Adzir — ویتان)",
            brandMakerFa = "ویتان • داروخانه‌ای ایران",
            dosageFormFa = "قطره ترکیبی A+D + آهن + زینک",
            ageRangeFa = "۶ تا ۲۴ ماه",
            photoResId = R.drawable.img_supp_zinc_multi,
            servingUnitFa = "در هر ۱ میلی‌لیتر",
            elementalPerMlFa = "۱۵ mg آهن + ۵ mg زینک + ۴۰۰ IU D3 در ۱ mL",
            ingredients =
              listOf(
                PediatricIngredientRow("آهن المنتال (فریک آمونیوم سیترات)", "۱۵ میلی‌گرم", "تأمین کامل آهن روزانه ۶ تا ۲۴ ماه"),
                PediatricIngredientRow("ویتامین A و ویتامین D3", "۱۵۰۰ IU A + ۴۰۰ IU D3", "تأمین کامل نیاز پایه A+D"),
                PediatricIngredientRow("زینک المنتال (روی)", "۵ میلی‌گرم", "حمایت از ایمنی و رشد جسمی"),
              ),
            highlightsFa = listOf("۴ مکمل در ۱ قطره", "۱۵ mg آهن + ۵ mg زینک", "صرفه‌جویی در تعداد قطره"),
            howToUseFa =
              "مقدار تعیین‌شده را با وسیله مدرج اختصاصی، آهسته به سمت داخل گونه کودک نیمه‌نشسته بدهید؛ مراقبت دهان متناسب با سن انجام شود.",
            timingFa = "صبح یا ظهر بلافاصله پس از وعده غذایی (معده پر) برای کاهش ناراحتی معده.",
            storageOrSafetyNoteFa = "در جای خشک و خنک (زیر ۲۵ درجه) و کاملاً دور از دسترس کودک نگهداری شود.",
            overlapWarningFa = "هشدار حیاتی: آدزیر هم A+D و هم ۱۵ mg آهن دارد؛ هم‌زمان با قطره A+D یا قطره آهن جداگانه بدون دستور پزشک ممنوع است.",
            searchAliases = "آدزیر Adzir ویتان قطره مولتی ویتامین آهن دار زینک",
          ),
          PediatricPharmacyProductVariant(
            id = "var_multi_sanostol",
            nameFa = "شربت مولتی‌ویتامین سانستول (Sanostol)",
            brandMakerFa = "عرضه استاندارد داروخانه‌ای ایران",
            dosageFormFa = "شربت خوراکی (ساده یا آهن‌دار)",
            ageRangeFa = "۱ تا ۶ سال به بالا",
            photoResId = R.drawable.img_prod_multi_syrup,
            servingUnitFa = "در هر ۵ میلی‌لیتر (۱ پیمانه)",
            elementalPerMlFa = "۲۰ IU D3 + ۲۴۰ IU A در ۱ mL",
            ingredients =
              listOf(
                PediatricIngredientRow("ویتامین A و ویتامین D3", "۱۲۰۰ IU A + ۱۰۰ IU D3", "نسخه پایه؛ میزان D3 کمتر از ۴۰۰ IU است"),
                PediatricIngredientRow("ویتامین C و ویتامین E", "۵۰ mg C + ۲٫۵ mg E", "آنتی‌اکسیدان و تقویت ایمنی"),
                PediatricIngredientRow("گروه B و دکسپانتنول", "B1/B2 ۱ mg + B6 ۰٫۵ mg + نیاسین ۵ mg", "حمایت از انرژی و اشتها در دوران رشد"),
              ),
            highlightsFa = listOf("طعم پرتقالی ملایم", "پیمانه مدرج استاندارد", "نسخه بدون قند هم موجود است"),
            howToUseFa =
              "بطری را پیش از هر نوبت تکان دهید و دقیقاً با پیمانه یا سرنگ مدرج (معمولاً ۵ میلی‌لیتر طبق سن و برچسب محصول، زیر نظر پزشک یا داروساز) اندازه بگیرید.",
            timingFa = "صبح بعد از صبحانه (و در صورت دو نوبت روزانه، ظهر همراه ناهار)؛ شب توصیه نمی‌شود.",
            storageOrSafetyNoteFa = "پس از باز شدن در جای خنک یا یخچال طبق دستور روی جعبه نگهداری شود.",
            overlapWarningFa = "نسخه «سانستول پلاس آهن» حاوی آهن نیز هست؛ قبل از مصرف هم‌زمان با شربت آهن برچسب را چک کنید.",
            searchAliases = "سانستول Sanostol مولتی سانستول شربت مولتی ویتامین",
          ),
          PediatricPharmacyProductVariant(
            id = "var_multi_mim_zinc",
            nameFa = "شربت میم اورنج (Mim Orange — دکتر مایر ۲۰۰ میلی‌لیتر)",
            brandMakerFa = "دکتر مایر / عرضه داروخانه‌ای ایران (۲۰۰ میلی‌لیتر)",
            dosageFormFa = "شربت مولتی‌ویتامین + آهن و زینک",
            ageRangeFa = "۱ تا ۱۲ سال",
            photoResId = 0,
            servingUnitFa = "در هر ۵ میلی‌لیتر (نصف پیمانه ۱۰ میلی‌لیتری برچسب)",
            elementalPerMlFa = "۱٫۸ mg آهن + ۰٫۷۵ mg زینک در ۱ mL",
            ingredients =
              listOf(
                PediatricIngredientRow("آهن المنتال", "۹ میلی‌گرم", "معادل ۱۸ mg در ۱۰ mL؛ توجه به واحد پیمانه!"),
                PediatricIngredientRow("زینک (روی)", "۳٫۷۵ میلی‌گرم", "معادل ۷٫۵ mg در ۱۰ mL"),
                PediatricIngredientRow("ویتامین‌های B1, B2, B6, B12", "B1 ۰٫۷۵ mg + B6 ۰٫۷۵ mg + B12 ۱٫۲۵ mcg", "حمایت از رشد و متابولیسم"),
                PediatricIngredientRow("ید، مس و سلنیوم", "ید ۴۵ mcg + مس ۰٫۲۵ mg", "ریزمغذی‌های تکاملی"),
              ),
            highlightsFa = listOf("طعم پرتقال طبیعی", "حاوی آهن + زینک + ید", "دقت به پیمانه ۵ در برابر ۱۰ mL"),
            howToUseFa =
              "بطری را خوب تکان دهید و دقیقاً طبق سن کودک با پیمانه مدرج بدهید (توجه: جدول روی جعبه اغلب بر مبنای ۱۰ میلی‌لیتر نوشته شده است).",
            timingFa = "همراه یا بلافاصله پس از ناهار (با فاصله از چای و لبنیات زیاد).",
            storageOrSafetyNoteFa = "در جای خشک و خنک (زیر ۲۵ درجه) نگهداری شود.",
            overlapWarningFa = "هشدار هم‌پوشانی: میم اورنج هم آهن و هم زینک دارد؛ هم‌زمان با فروگلوبین یا شربت زینک مصرف نشود.",
            searchAliases = "میم اورنج Mim Orange شربت ویتابیوتیکس آهن زینک",
          ),
          PediatricPharmacyProductVariant(
            id = "var_multi_vivakids_drops",
            nameFa = "قطره مولتی‌ویتامین ویواکیدز (VivaKids Multivitamin Drops — ۳۰ میلی‌لیتر)",
            brandMakerFa = "ویواکیدز (VivaKids) • داروخانه‌ای ایران (۳۰ میلی‌لیتر)",
            dosageFormFa = "قطره خوراکی مولتی‌ویتامین",
            ageRangeFa = "شیرخواران و کودکان (طبق برچسب و نظر پزشک)",
            photoResId = R.drawable.pack_vivakids_multivitamin_drops_30,
            servingUnitFa = "میزان و واحد مصرف مطابق برچسب همان بطری",
            ingredients =
              listOf(
                PediatricIngredientRow("مجموعه ویتامین‌های پایه کودک", "مطابق جدول پشت جعبه", "پیش از مصرف مقدار ویتامین A و D3 در هر میلی‌لیتر یا قطره را بررسی کنید"),
              ),
            highlightsFa = listOf("قطره ۳۰ میلی‌لیتری", "مصرف صبح یا ظهر همراه غذا", "بررسی هم‌پوشانی با قطره A+D"),
            howToUseFa =
              "پیش از مصرف شیشه را آرام تکان دهید و دوز دقیق را فقط با قطره‌چکان مدرج داخل جعبه طبق دستور پزشک اندازه بگیرید.",
            timingFa = "صبح یا ظهر همراه یا بلافاصله پس از شیر یا غذا.",
            storageOrSafetyNoteFa =
              "در جای خشک و خنک (زیر ۲۵ درجه) و دور از نور نگهداری شود.",
            overlapWarningFa = "در صورت داشتن ویتامین A و D3 در ترکیب این محصول، هم‌زمان با قطره A+D یا D3 جداگانه مصرف نشود.",
            searchAliases = "ویواکیدز ویوا کیدز VivaKids قطره مولتی ویتامین ۳۰ میل",
          ),
          PediatricPharmacyProductVariant(
            id = "var_multi_fefol_kids_immunity",
            nameFa = "شربت ففول کیدز + ایمیونیتی (Fefol Kids + Immunity — ۱۲۰ میلی‌لیتر)",
            brandMakerFa = "اینترافارم / افق دارو • ایران (۱۲۰ میلی‌لیتر)",
            dosageFormFa = "شربت مولتی‌ویتامین و ایمنی کودک",
            ageRangeFa = "کودکان بالای ۱ سال (طبق برچسب و نظر پزشک)",
            photoResId = R.drawable.pack_fefol_kids_immunity_120,
            servingUnitFa = "میزان و واحد مصرف مطابق برچسب همان بطری",
            ingredients =
              listOf(
                PediatricIngredientRow("ویتامین‌ها و ریزمغذی‌های حمایت ایمنی (برچسب جعبه چک شود)", "مطابق جدول پشت جعبه", "وجود یا مقدار آهن و ویتامین D را پیش از مصرف روی جعبه بررسی کنید"),
              ),
            highlightsFa = listOf("شربت ۱۲۰ میلی‌لیتری", "کنترل جدول پشت بسته برای آهن/ویتامین D", "مصرف روزانه با پیمانه مدرج"),
            howToUseFa =
              "بطری را پیش از مصرف تکان دهید و تنها با پیمانه یا سرنگ مدرج مطابق رده سنی درج‌شده روی جعبه و نظر پزشک یا داروساز مصرف کنید.",
            timingFa = "همراه یا پس از وعده غذایی اصلی (ترجیحاً صبح یا ظهر).",
            storageOrSafetyNoteFa =
              "در دمای زیر ۲۵ درجه و دور از دسترس کودک نگهداری شود.",
            overlapWarningFa = "پیش از مصرف هم‌زمان با مکمل‌های آهن یا مولتی‌ویتامین دیگر، جدول کامل ترکیبات این شربت را با داروساز چک کنید.",
            searchAliases = "ففول کیدز ایمیونیتی Fefol Kids Immunity افق دارو اینترافارم شربت ۱۲۰ میل",
          ),
          PediatricPharmacyProductVariant(
            id = "var_zinc_sulfate_syrup",
            nameFa = "شربت زینک سولفات ۵ میلی‌گرم/۵ میلی‌لیتر رازک (Razak Zinc 5 mg/5 mL — ۱۲۰ میلی‌لیتر)",
            brandMakerFa = "لابراتوارهای رازک • ایران (۱۲۰ میلی‌لیتر)",
            dosageFormFa = "شربت روی (زینک)",
            ageRangeFa = "۶ ماه تا ۱۲ سال",
            photoResId = 0,
            servingUnitFa = "در هر ۵ میلی‌لیتر (۱ پیمانه)",
            elementalPerMlFa = "۱ mg زینک خالص در ۱ mL",
            ingredients =
              listOf(
                PediatricIngredientRow("زینک المنتال (سولفات یا گلوکونات روی)", "۵ میلی‌گرم", "دوز استاندارد کودکان؛ پروتکل WHO اسهال حاد فقط با نظر پزشک"),
                PediatricIngredientRow("ویتامین‌های گروه B (در نسخه زینک پلاس)", "B-Complex + ویتامین C", "در نسخه ساده فقط زینک وجود دارد"),
              ),
            highlightsFa = listOf("۵ mg روی در ۵ mL", "کاربرد در اسهال حاد WHO", "فاصله از آهن و کلسیم"),
            howToUseFa =
              "تنها با سرنگ خوراکی یا پیمانه مدرج اندازه‌گیری شود. در اسهال حاد کودک (پروتکل WHO: ۱۰ تا ۲۰ mg/روز به مدت ۱۰–۱۴ روز) تنها طبق دستور پزشک یا داروساز مصرف شود.",
            timingFa = "بعد از غذا برای کاهش تهوع؛ با ۱ تا ۲ ساعت فاصله از قطره/شربت آهن و لبنیات.",
            storageOrSafetyNoteFa = "مصرف مزمن بیش از سقف سنی (۴ تا ۱۲ mg/روز) می‌تواند جذب مس را مختل کند.",
            overlapWarningFa = "در مصرف هم‌زمان با آهن جذب هر دو کاهش می‌یابد؛ حداقل ۱ تا ۲ ساعت فاصله بگذارید.",
            searchAliases = "زینک سولفات رازک Razak زینک پلاس شربت روی الحاوی ایران دارو دانا اسهال ۱۲۰ میل",
          ),
        ) + PediatricSupplementVerifiedVariantsData.VERIFIED_MULTI_ZINC_CALC_GROWTH_VARIANTS,
    )

  val PROBIOTICS_DROPS_AND_SACHETS =
    PediatricSupplementUsageGuide(
      formsBadgeFa = "پروبیوتیک کودک (پدی‌لاکت، پروکید، بایوکید، کیدی‌لاکت)",
      timingHeadlineFa = "همراه یا پس از شیر/غذا در دمای ولرم یا خنک • ۲ تا ۳ ساعت فاصله از آنتی‌بیوتیک",
      timingDetailsFa =
        "پروبیوتیک‌ها باکتری‌های زنده مفید هستند؛ گرمای بالای ۳۷ تا ۴۰ درجه آن‌ها را غیرفعال می‌کند. بهترین زمان، همراه یا بلافاصله پس از شیر یا غذا در ساعت ثابت روز است و هنگام مصرف آنتی‌بیوتیک باید دست‌کم ۲ تا ۳ ساعت فاصله رعایت شود.",
      variants =
        listOf(
          PediatricPharmacyProductVariant(
            id = "var_prob_pedilact",
            nameFa = "قطره پروبیوتیک پدی‌لاکت (PediLact — زیست‌تخمیر)",
            brandMakerFa = "زیست‌تخمیر • ایران",
            dosageFormFa = "قطره سین‌بیوتیک یخچالی",
            ageRangeFa = "نوزادی تا ۲ سال",
            photoResId = R.drawable.img_prod_probiotic_drop,
            servingUnitFa = "مقدار و سویه دقیق در واحد مصرف درج‌شده روی برچسب محصول",
            elementalPerMlFa = "۱۰⁹ CFU در ۱ mL (۳ سویه + FOS)",
            openedShelfLifeFa = "پس از باز شدن: تا ۲ ماه در یخچال",
            ingredients =
              listOf(
                PediatricIngredientRow("سویه‌های زنده (L. reuteri + L. rhamnosus + B. infantis)", "حداقل ۱۰⁹ CFU در ۱ mL", "۳ سویه اختصاصی گوارش و کولیک شیرخوار"),
                PediatricIngredientRow("پری‌بیوتیک FOS (فروکتوالیگوساکارید)", "تغذیه باکتری‌های مفید", "تبدیل فرمول به سین‌بیوتیک با ماندگاری بالاتر"),
              ),
            highlightsFa = listOf("نگهداری در یخچال ۲–۸°C", "۳ سویه + پری‌بیوتیک FOS", "طعم ملایم پرتقال"),
            howToUseFa =
              "روش آماده‌سازی، مقدار مصرف، شرایط نگهداری و سویه را از برچسب دقیق محصول بررسی کنید؛ نوزاد نارس نیازمند نظر تیم تخصصی است.",
            timingFa = "در ساعت ثابت روز همراه یا بعد از شیردهی؛ حداقل ۲ تا ۳ ساعت فاصله از آنتی‌بیوتیک.",
            storageOrSafetyNoteFa =
              "نگهداری اصلی در یخچال (۲ تا ۸ درجه سانتی‌گراد)؛ ۱۰ دقیقه پیش از دادن از یخچال بیرون بگذارید؛ پس از باز شدن تا ۲ ماه قابل مصرف است.",
            overlapWarningFa = "گرمای شیر داغ و هم‌زمانی با آنتی‌بیوتیک خوراکی باکتری‌های زنده را غیرفعال می‌کند.",
            searchAliases = "پدی لاکت پدی‌لاکت پد لاکت PediLact زیست تخمیر کولیک نوزاد",
          ),
          PediatricPharmacyProductVariant(
            id = "var_prob_prokid_drop",
            nameFa = "قطره پروبیوتیک پروکید (ProKid Drop)",
            brandMakerFa = "گسترش میلاد فارمد • ایران",
            dosageFormFa = "قطره روغنی بدون نیاز به یخچال",
            ageRangeFa = "از بدو تولد تا ۲ سال",
            photoResId = R.drawable.img_prod_probiotic_drop,
            servingUnitFa = "در هر دوز روزانه (۵ تا ۱۰ قطره)",
            elementalPerMlFa = "۱۰⁹ CFU در دوز ۵ قطره",
            openedShelfLifeFa = "پس از باز شدن: ۱ تا ۲ ماه زیر ۲۵°C (برچسب چک شود)",
            ingredients =
              listOf(
                PediatricIngredientRow("لاکتوباسیلوس روتری (Lactobacillus reuteri)", "حداقل ۱۰⁹ CFU", "سویه شناخته‌شده برای آرامش کولیک و گوارش نوزاد"),
                PediatricIngredientRow("پایه روغن آفتابگردان / MCT", "پایدار در دمای اتاق", "حفاظت از باکتری زنده بدون نیاز به یخچال"),
              ),
            highlightsFa = listOf("بدون نیاز به یخچال (<25°C)", "مناسب سفر و حمل", "پایه روغنی تک‌سویه"),
            howToUseFa =
              "روش مصرف و تعداد قطره صرفاً مطابق دستور همان فرآورده و نظر پزشک؛ تعداد قطره به فرآورده وابسته است.",
            timingFa = "یک‌بار در روز در ساعت ثابت، همراه یا بلافاصله پس از شیر؛ حداقل ۲ ساعت فاصله از آنتی‌بیوتیک.",
            storageOrSafetyNoteFa =
              "در دمای اتاق زیر ۲۵ درجه و دور از نور مستقیم نگهداری شود؛ مهلت مصرف پس از باز شدن روی جعبه بررسی شود.",
            searchAliases = "پروکید پرو کید ProKid گسترش میلاد فارمد قطره کولیک نوزاد",
          ),
          PediatricPharmacyProductVariant(
            id = "var_prob_biokid",
            nameFa = "ساشه پروبیوتیک بایوکید (BioKid — تک‌ژن زیست)",
            brandMakerFa = "تک‌ژن زیست • ایران",
            dosageFormFa = "ساشه پودر خوراکی",
            ageRangeFa = "کودکان ۲ سال+ (یا طبق نظر پزشک)",
            photoResId = R.drawable.img_prod_probiotic_sachet,
            servingUnitFa = "در هر ۱ ساشه (۱ گرم پودر)",
            elementalPerMlFa = "۱۰⁹ CFU در ۱ ساشه تک‌دوز",
            ingredients =
              listOf(
                PediatricIngredientRow("بیفیدوباکتریوم لاکتیس (Bifidobacterium lactis)", "حداقل ۱۰⁹ CFU", "حمایت از فلور روده در اسهال، نفخ و دوره آنتی‌بیوتیک"),
                PediatricIngredientRow("فرمول فاقد گلوتن و لبنیات", "مناسب سلیاک و عدم تحمل لاکتوز", "پروبیوتیک خالص (مولتی‌ویتامین نیست)"),
              ),
            highlightsFa = listOf("فاقد گلوتن و لاکتوز", "دمای اتاق زیر ۲۵°C", "ساشه تک‌دوز بهداشتی"),
            howToUseFa =
              "بایوکید مکمل پروبیوتیک است (مولتی‌ویتامین نیست). محتوای ۱ ساشه (یا ۱ تا ۲ ساشه طبق بروشور و نظر پزشک) را در آب، شیر یا ماست خنک/ولرم حل کرده و بلافاصله به کودک بدهید.",
            timingFa = "حین یا بلافاصله پس از وعده غذایی برای حفاظت در برابر اسید معده؛ ۲ تا ۳ ساعت فاصله از آنتی‌بیوتیک.",
            storageOrSafetyNoteFa = "هرگز در مایع یا غذای داغ حل نکنید؛ در جای خشک و زیر ۲۵ درجه نگهداری شود.",
            searchAliases = "بایوکید بایو کید BioKid تک ژن زیست ساشه پروبیوتیک اسهال نفخ",
          ),
          PediatricPharmacyProductVariant(
            id = "var_prob_prokid_kidilact_sachet",
            nameFa = "ساشه سین‌بیوتیک کیدی‌لاکت (KidiLact — زیست‌تخمیر)",
            brandMakerFa = "زیست‌تخمیر • ایران",
            dosageFormFa = "ساشه پودر چندسویه (سین‌بیوتیک)",
            ageRangeFa = "کودکان ۲ تا ۱۰ سال",
            photoResId = R.drawable.img_prod_probiotic_sachet,
            servingUnitFa = "در هر ۱ ساشه (۱ گرم پودر)",
            elementalPerMlFa = "۱۰⁹ CFU (۱۰ سویه + FOS) در ۱ ساشه",
            ingredients =
              listOf(
                PediatricIngredientRow("۱۰ سویه پروبیوتیک (لاکتوباسیلوس، بیفیدوباکتریوم و استرپتوکوکوس)", "حداقل ۱۰⁹ CFU", "پوشش گسترده اسهال حاد، یبوست و تقویت ایمنی گوارشی"),
                PediatricIngredientRow("پری‌بیوتیک FOS (فروکتوالیگوساکارید)", "تأمین غذای باکتری‌های مفید", "افزایش کلونیزاسیون مفید در روده کودک"),
              ),
            highlightsFa = listOf("۱۰ سویه زنده + FOS", "فاقد گلوتن", "مناسب دوره پس از آنتی‌بیوتیک"),
            howToUseFa =
              "محتویات ۱ ساشه (یا ۱ تا ۲ ساشه طبق نظر پزشک) را در کمی آب، ماست، شیر یا غذای خنک/ولرم (زیر ۳۷ درجه) مخلوط کرده و فوراً میل شود.",
            timingFa = "همراه یا بلافاصله پس از وعده غذایی؛ حداقل ۲ ساعت فاصله از آنتی‌بیوتیک.",
            storageOrSafetyNoteFa =
              "در جای خشک و خنک (ترجیحاً در یخچال برای ماندگاری بیشتر)؛ در نوزادان نارس یا نقص ایمنی فقط با تأیید مستقیم پزشک.",
            searchAliases = "کیدی لاکت کیدی‌لاکت KidiLact ساشه پروکید زیست تخمیر سین بیوتیک",
          ),
        ) + PediatricSupplementVerifiedVariantsData.VERIFIED_PROBIOTIC_VARIANTS,
    )

  val OMEGA3_SYRUP =
    PediatricSupplementUsageGuide(
      formsBadgeFa = "شربت امگا-۳ / DHA کودک (پدیابست، ول‌کید، یوروویتال)",
      timingHeadlineFa = "همراه یا بلافاصله پس از وعده اصلی غذا (ناهار یا شام)",
      timingDetailsFa =
        "اسیدهای چرب امگا-۳ (EPA و DHA) در حضور چربی وعده اصلی غذا بهتر جذب می‌شوند و مصرف پس از ناهار یا شام از برگشت طعم ماهی جلوگیری می‌کند.",
      variants =
        listOf(
          PediatricPharmacyProductVariant(
            id = "var_omega3_syrup",
            nameFa = "شربت امگا-۳ و DHA کودک پدیابست (PediaBest Omega-3 +3y — ۱۵۰ میلی‌لیتر)",
            brandMakerFa = "پدیابست • داروخانه‌ای ایران (۱۵۰ میلی‌لیتر)",
            dosageFormFa = "شربت خوراکی تصفیه‌شده",
            ageRangeFa = "۲ تا ۶ سال به بالا",
            photoResId = 0,
            servingUnitFa = "در هر ۵ میلی‌لیتر (۱ پیمانه مرجع)",
            elementalPerMlFa = "۲۰–۳۰ mg DHA در ۱ mL",
            openedShelfLifeFa = "پس از باز شدن: نگهداری در یخچال تا حدود ۴۵–۶۰ روز",
            ingredients =
              listOf(
                PediatricIngredientRow("DHA (دوکوزاهگزانوئیک اسید)", "حدود ۱۰۰ تا ۱۵۰ میلی‌گرم", "اسید چرب کلیدی رشد مغز و شبکیه چشم"),
                PediatricIngredientRow("EPA (ایکوزاپنتانوئیک اسید)", "حدود ۶۰ تا ۱۰۰ میلی‌گرم", "تعدیل التهاب و حمایت عروقی"),
                PediatricIngredientRow("ویتامین E طبیعی (آنتی‌اکسیدان)", "۳ تا ۵ میلی‌گرم", "جلوگیری از اکسید شدن روغن ماهی"),
              ),
            highlightsFa = listOf("تصفیه‌شده (کم‌جیوه)", "طعم لیمو/پرتقال", "پس از باز شدن در یخچال"),
            howToUseFa =
              "پیش از مصرف بطری را به‌آرامی تکان دهید و مقدار درج‌شده روی برچسب متناسب با سن کودک را با سرنگ خوراکی یا پیمانه مدرج بدهید؛ هرگز کپسول بزرگسالان را به کودک ندهید.",
            timingFa = "یک‌بار در روز همراه یا بلافاصله پس از وعده اصلی غذا (ناهار یا شام).",
            storageOrSafetyNoteFa =
              "پس از باز شدن در بطری، در یخچال نگهداری شود تا اکسید نشود و طعم ماهی نگیرد.",
            overlapWarningFa = "در آلرژی به ماهی منع مصرف دارد؛ در صورت وجود ویتامین A+D در برخی برندها با مولتی‌ویتامین تداخل بررسی شود.",
            searchAliases = "امگا ۳ امگا۳ شربت امگا Omega3 DHA EPA پدیابست یوروویتال ول کید روغن ماهی ۱۵۰ میل",
          ),
        ) + PediatricSupplementVerifiedVariantsData.VERIFIED_OMEGA3_VARIANTS,
    )

  fun forGuideId(id: String): PediatricSupplementUsageGuide? =
    when (id) {
      "supp_vit_ad_d3", "rec_vit_d3" -> VITAMIN_AD_D3
      "supp_iron", "rec_iron_drops" -> IRON_DROPS_AND_SYRUPS
      "supp_zinc_multi", "rec_zinc_multi" -> MULTIVITAMIN_AND_ZINC
      "supp_probiotic", "rec_probiotic" -> PROBIOTICS_DROPS_AND_SACHETS
      "supp_omega3", "rec_omega3" -> OMEGA3_SYRUP
      "supp_food_cereal", "rec_food_cereal" -> PediatricCategoryScienceAndFoodCatalog.FOOD_SUPPLEMENTS_CATALOG
      "supp_formula", "rec_formula" -> PediatricCategoryScienceAndFoodCatalog.INFANT_FORMULA_COMPARISON_CATALOG
      "hyg_diaper", "rec_zinc_cream" -> PediatricHygieneCatalogData.HYGIENE_DIAPER_BARRIER
      "hyg_bath_skin", "rec_gentle_wash" -> PediatricHygieneCatalogData.HYGIENE_BATH_SHAMPOO
      "hyg_oral_teeth", "rec_oral_care" -> PediatricHygieneCatalogData.HYGIENE_ORAL_TEETH
      "hyg_nose_eye_ear", "rec_nose_eye_ear" -> PediatricHygieneCatalogData.HYGIENE_NOSE_EYE_EAR
      "hyg_hands_nails_bottles", "rec_hands_nails_bottles" -> PediatricHygieneCatalogData.HYGIENE_HANDS_BOTTLES
      "hyg_sun_eczema_scalp", "rec_sun_eczema_scalp" -> PediatricHygieneExtendedCatalogData.HYGIENE_SUN_ECZEMA_SCALP
      "hyg_anti_lice", "rec_anti_lice" -> PediatricHygieneExtendedCatalogData.HYGIENE_ANTI_LICE
      "hyg_feeding_baby_gear", "rec_feeding_baby_gear" -> PediatricHygieneExtendedCatalogData.HYGIENE_FEEDING_BABY_GEAR
      else -> null
    }

  fun allCompareCategories(): List<IranianCompareCategory> =
    listOf(
      IranianCompareCategory("cmp_iron", "قطره و شربت آهن", false, IRON_DROPS_AND_SYRUPS.variants),
      IranianCompareCategory("cmp_multi", "مولتی‌ویتامین و زینک", false, MULTIVITAMIN_AND_ZINC.variants),
      IranianCompareCategory("cmp_probiotic", "پروبیوتیک کودک", false, PROBIOTICS_DROPS_AND_SACHETS.variants),
      IranianCompareCategory("cmp_vit_ad", "ویتامین A+D و D3", false, VITAMIN_AD_D3.variants),
      IranianCompareCategory("cmp_omega3", "امگا-۳ و DHA", false, OMEGA3_SYRUP.variants),
      IranianCompareCategory("cmp_food_cereal", "سرلاک و گین‌آپ", false, PediatricCategoryScienceAndFoodCatalog.FOOD_SUPPLEMENTS_CATALOG.variants),
      IranianCompareCategory("cmp_formula", "شیرخشک کودک", false, PediatricCategoryScienceAndFoodCatalog.INFANT_FORMULA_COMPARISON_CATALOG.variants),
      IranianCompareCategory("cmp_sun_eczema", "ضدآفتاب و اگزما", true, PediatricHygieneExtendedCatalogData.HYGIENE_SUN_ECZEMA_SCALP.variants),
      IranianCompareCategory("cmp_anti_lice", "ضدشپش ایمن", true, PediatricHygieneExtendedCatalogData.HYGIENE_ANTI_LICE.variants),
      IranianCompareCategory("cmp_diaper", "کرم سوختگی پا", true, PediatricHygieneCatalogData.HYGIENE_DIAPER_BARRIER.variants),
      IranianCompareCategory("cmp_bath", "شامپو، سیندت و مو", true, PediatricHygieneCatalogData.HYGIENE_BATH_SHAMPOO.variants),
      IranianCompareCategory("cmp_oral", "مسواک و خمیردندان", true, PediatricHygieneCatalogData.HYGIENE_ORAL_TEETH.variants),
      IranianCompareCategory("cmp_feeding_gear", "شیشه‌شیر و پستانک", true, PediatricHygieneExtendedCatalogData.HYGIENE_FEEDING_BABY_GEAR.variants),
      IranianCompareCategory("cmp_saline", "بینی و سالین ۰٫۹٪", true, PediatricHygieneCatalogData.HYGIENE_NOSE_EYE_EAR.variants),
      IranianCompareCategory("cmp_bottle", "شیشه‌شوی و دست", true, PediatricHygieneCatalogData.HYGIENE_HANDS_BOTTLES.variants),
    )

  fun findCompareCategoryForVariant(variantId: String): IranianCompareCategory? =
    allCompareCategories().firstOrNull { cat -> cat.variants.any { it.id == variantId } }

  fun detectConcentrationMismatchFa(
    left: PediatricPharmacyProductVariant,
    right: PediatricPharmacyProductVariant,
  ): String? {
    if (left.id == right.id) return null
    val leftUnit = left.servingUnitFa.trim()
    val rightUnit = right.servingUnitFa.trim()
    val leftStrength = left.elementalPerMlFa?.trim()
    val rightStrength = right.elementalPerMlFa?.trim()
    if (!leftStrength.isNullOrBlank() && !rightStrength.isNullOrBlank() && leftStrength != rightStrength) {
      return "تفاوت غلظت مؤثر: ${left.nameFa.substringBefore(" (")} ($leftStrength) در برابر ${right.nameFa.substringBefore(" (")} ($rightStrength) — حجم میلی‌لیتر یا تعداد قطره را یکسان نگیرید."
    }
    if (leftUnit != rightUnit) {
      return "تفاوت واحد پیمانه: «$leftUnit» در برابر «$rightUnit» — هنگام جابه‌جایی برند، معیار پیمانه را با برچسب تطبیق دهید."
    }
    return null
  }
}

/**
 * Prominent dedicated card highlighting optimal timing ("زمان مصرف") inside supplement/hygiene detail sheets.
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
          text = "زمان و روتین بهینه مصرف",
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
 * Structured pharmacy reference cards listing common Iranian pediatric supplements & hygiene products
 * with offline studio 4:3 photography, per-dose Ingredient / Supplement Facts tables, safety badges,
 * overlap warnings, and optional jump-to-comparator trigger.
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun PediatricPharmacyProductVariantsCard(
  usageGuide: PediatricSupplementUsageGuide,
  accentColor: Color,
  testTagValue: String,
  onCompareVariant: ((PediatricPharmacyProductVariant) -> Unit)? = null,
  childAgeMonths: Int? = null,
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
      verticalArrangement = Arrangement.spacedBy(12.dp),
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
            text = "محصولات داروخانه‌ای ایران (${usageGuide.formsBadgeFa})",
            style = MaterialTheme.typography.labelLarge,
            fontWeight = FontWeight.ExtraBold,
            color = accentColor,
          )
          Text(
            text = "تصویر محصول، جدول میزان ترکیبات هر دوز، نحوه مصرف و نکات ایمنی",
            style = MaterialTheme.typography.labelSmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
          )
        }
      }

      usageGuide.variants.forEach { variant ->
        Surface(
          color = MaterialTheme.colorScheme.surfaceContainerLow,
          shape = RoundedCornerShape(14.dp),
          border = BorderStroke(1.dp, manoBorderColor()),
          modifier = Modifier.fillMaxWidth().testTag("variant_card_${variant.id}"),
        ) {
          Column(
            modifier = Modifier.padding(12.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp),
          ) {
            // Product Header with 4:3 Studio Photo + Name & Maker
            Row(
              modifier = Modifier.fillMaxWidth(),
              horizontalArrangement = Arrangement.spacedBy(10.dp),
              verticalAlignment = Alignment.CenterVertically,
            ) {
              Surface(
                color = Color.White,
                shape = RoundedCornerShape(12.dp),
                border = BorderStroke(1.dp, manoBorderColor()),
                modifier =
                  Modifier
                    .width(84.dp)
                    .aspectRatio(4f / 3f)
                    .testTag("variant_photo_${variant.id}"),
              ) {
                if (variant.photoResId != 0) {
                  Image(
                    painter = painterResource(id = variant.photoResId),
                    contentDescription = variant.nameFa,
                    contentScale = ContentScale.Fit,
                    modifier = Modifier.fillMaxSize().padding(4.dp).clip(RoundedCornerShape(8.dp)),
                  )
                } else {
                  Text(
                    text = "بدون تصویر بسته",
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.padding(8.dp),
                  )
                }
              }

              Column(
                modifier = Modifier.weight(1f),
                verticalArrangement = Arrangement.spacedBy(3.dp),
              ) {
                Text(
                  text = variant.nameFa,
                  style = MaterialTheme.typography.titleSmall,
                  fontWeight = FontWeight.Bold,
                  color = MaterialTheme.colorScheme.onSurface,
                )
                Text(
                  text = "${variant.brandMakerFa} • ${variant.dosageFormFa} • ${variant.ageRangeFa}",
                  style = MaterialTheme.typography.labelSmall,
                  color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
                val provenance =
                  com.example.domain.util.ProductDisambiguation.resolveAssetProvenance(
                    productIdOrSlug = variant.id,
                    hasEducationalDrawable = variant.photoResId != 0,
                  )
                val differentiators =
                  com.example.domain.util.ProductDisambiguation.extractVariantDifferentiators(
                    "${variant.nameFa} ${variant.dosageFormFa} ${variant.elementalPerMlFa.orEmpty()}",
                  ).take(3)
                FlowRow(
                  horizontalArrangement = Arrangement.spacedBy(5.dp),
                  verticalArrangement = Arrangement.spacedBy(4.dp),
                ) {
                  val provBg =
                    when (provenance.kind) {
                      com.example.domain.util.AssetProvenanceKind.VERIFIED_PACKAGING -> ManoTheme.colors.sage.container
                      com.example.domain.util.AssetProvenanceKind.EDUCATIONAL_ILLUSTRATION -> ManoTheme.colors.cyan.container
                      com.example.domain.util.AssetProvenanceKind.PENDING_VERIFICATION -> ManoTheme.colors.gold.container
                    }
                  val provInk =
                    when (provenance.kind) {
                      com.example.domain.util.AssetProvenanceKind.VERIFIED_PACKAGING -> ManoTheme.colors.sage.accentInk
                      com.example.domain.util.AssetProvenanceKind.EDUCATIONAL_ILLUSTRATION -> ManoTheme.colors.cyan.accentInk
                      com.example.domain.util.AssetProvenanceKind.PENDING_VERIFICATION -> ManoTheme.colors.gold.accentInk
                    }
                  Surface(
                    color = provBg,
                    shape = RoundedCornerShape(8.dp),
                    modifier = Modifier.testTag("variant_provenance_${variant.id}"),
                  ) {
                    Text(
                      text = provenance.labelFa,
                      style = MaterialTheme.typography.labelSmall,
                      fontWeight = FontWeight.ExtraBold,
                      color = provInk,
                      modifier = Modifier.padding(horizontal = 7.dp, vertical = 2.dp),
                    )
                  }
                  differentiators.forEach { diff ->
                    Surface(
                      color = if (diff.caution) ManoTheme.colors.gold.container else MaterialTheme.colorScheme.surfaceContainerLow,
                      shape = RoundedCornerShape(8.dp),
                    ) {
                      Text(
                        text = diff.labelFa,
                        style = MaterialTheme.typography.labelSmall,
                        fontWeight = FontWeight.SemiBold,
                        color = if (diff.caution) ManoTheme.colors.gold.accentInk else MaterialTheme.colorScheme.onSurfaceVariant,
                        modifier = Modifier.padding(horizontal = 7.dp, vertical = 2.dp),
                      )
                    }
                  }
                  if (!variant.elementalPerMlFa.isNullOrBlank()) {
                      Surface(
                        color = ManoTheme.colors.cyan.container,
                        shape = RoundedCornerShape(8.dp),
                      ) {
                        Text(
                          text = "مؤثره در واحد پایه: ${variant.elementalPerMlFa}",
                          style = MaterialTheme.typography.labelSmall,
                          fontWeight = FontWeight.ExtraBold,
                          color = ManoTheme.colors.cyan.accentInk,
                          modifier = Modifier.padding(horizontal = 7.dp, vertical = 2.dp),
                        )
                      }
                    }
                    if (!variant.openedShelfLifeFa.isNullOrBlank()) {
                      Surface(
                        color = ManoTheme.colors.gold.container,
                        shape = RoundedCornerShape(8.dp),
                        border = BorderStroke(0.8.dp, ManoTheme.colors.gold.border),
                        modifier = Modifier.testTag("variant_shelf_life_${variant.id}"),
                      ) {
                        Text(
                          text = variant.openedShelfLifeFa,
                          style = MaterialTheme.typography.labelSmall,
                          fontWeight = FontWeight.Bold,
                          color = ManoTheme.colors.gold.accentInk,
                          modifier = Modifier.padding(horizontal = 7.dp, vertical = 2.dp),
                        )
                      }
                    }
                  }
              }
            }

            val ageSuitability = SupplementAgeContext.evaluateVariantSuitability(variant.id, childAgeMonths)
            if (ageSuitability != null) {
              val (bgColor, borderColor, textColor) =
                when (ageSuitability.status) {
                  SupplementVariantAgeStatus.AVOID_UNDER_12M ->
                    Triple(
                      ManoTheme.colors.coral.container,
                      ManoTheme.colors.coral.border,
                      ManoTheme.colors.coral.accentInk,
                    )
                  SupplementVariantAgeStatus.CAUTION ->
                    Triple(
                      ManoTheme.colors.gold.container,
                      ManoTheme.colors.gold.border,
                      ManoTheme.colors.gold.accentInk,
                    )
                  SupplementVariantAgeStatus.SUITABLE ->
                    Triple(
                      ManoTheme.colors.sage.container,
                      ManoTheme.colors.sage.border,
                      ManoTheme.colors.sage.accentInk,
                    )
                }
              Surface(
                color = bgColor,
                shape = RoundedCornerShape(10.dp),
                border = BorderStroke(1.dp, borderColor),
                modifier = Modifier.fillMaxWidth().testTag("variant_age_badge_${variant.id}"),
              ) {
                Row(
                  modifier = Modifier.padding(horizontal = 9.dp, vertical = 6.dp),
                  horizontalArrangement = Arrangement.spacedBy(6.dp),
                  verticalAlignment = Alignment.CenterVertically,
                ) {
                  Icon(
                    imageVector = Icons.Rounded.WarningAmber,
                    contentDescription = null,
                    tint = textColor,
                    modifier = Modifier.size(14.dp),
                  )
                  Text(
                    text = ageSuitability.badgeFa,
                    style = MaterialTheme.typography.labelSmall,
                    fontWeight = FontWeight.Bold,
                    color = textColor,
                  )
                }
              }
            }

            // Key Safety / Feature Chips
            if (variant.highlightsFa.isNotEmpty()) {
              FlowRow(
                horizontalArrangement = Arrangement.spacedBy(5.dp),
                verticalArrangement = Arrangement.spacedBy(4.dp),
              ) {
                variant.highlightsFa.forEach { badge ->
                  Surface(
                    color = ManoTheme.colors.sage.container.copy(alpha = 0.72f),
                    shape = RoundedCornerShape(8.dp),
                  ) {
                    Text(
                      text = badge,
                      style = MaterialTheme.typography.labelSmall,
                      fontWeight = FontWeight.SemiBold,
                      color = ManoTheme.colors.sage.accentInk,
                      modifier = Modifier.padding(horizontal = 7.dp, vertical = 2.dp),
                    )
                  }
                }
              }
            }

            // Per-Dose Ingredients / Supplement Facts Table
            if (variant.ingredients.isNotEmpty()) {
              Surface(
                color = manoCardSurface(),
                shape = RoundedCornerShape(12.dp),
                border = BorderStroke(1.dp, manoBorderColor()),
                modifier = Modifier.fillMaxWidth().testTag("variant_ingredients_${variant.id}"),
              ) {
                Column(modifier = Modifier.fillMaxWidth()) {
                  Row(
                    modifier =
                      Modifier
                        .fillMaxWidth()
                        .background(accentColor.copy(alpha = 0.10f))
                        .padding(horizontal = 10.dp, vertical = 6.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                  ) {
                    Icon(
                      imageVector = Icons.Rounded.Science,
                      contentDescription = null,
                      tint = accentColor,
                      modifier = Modifier.size(15.dp),
                    )
                    Text(
                      text = "جدول ترکیبات (${variant.servingUnitFa})",
                      style = MaterialTheme.typography.labelSmall,
                      fontWeight = FontWeight.ExtraBold,
                      color = accentColor,
                    )
                  }
                  variant.ingredients.forEachIndexed { ingIdx, ing ->
                    Column(
                      modifier = Modifier.fillMaxWidth().padding(horizontal = 10.dp, vertical = 6.dp),
                      verticalArrangement = Arrangement.spacedBy(2.dp),
                    ) {
                      Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                      ) {
                        Text(
                          text = ing.nameFa,
                          style = MaterialTheme.typography.labelMedium,
                          fontWeight = FontWeight.Bold,
                          color = MaterialTheme.colorScheme.onSurface,
                          modifier = Modifier.weight(1f),
                        )
                        Spacer(Modifier.width(8.dp))
                        Surface(
                          color = ManoTheme.colors.cyan.container,
                          shape = RoundedCornerShape(7.dp),
                        ) {
                          Text(
                            text = ing.amountPerDoseFa,
                            style = MaterialTheme.typography.labelSmall,
                            fontWeight = FontWeight.ExtraBold,
                            color = ManoTheme.colors.cyan.accentInk,
                            modifier = Modifier.padding(horizontal = 7.dp, vertical = 2.dp),
                          )
                        }
                      }
                      Text(
                        text = ing.roleOrNoteFa,
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                      )
                    }
                    if (ingIdx < variant.ingredients.lastIndex) {
                      HorizontalDivider(color = manoBorderColor().copy(alpha = 0.6f))
                    }
                  }
                }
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

            if (!variant.overlapWarningFa.isNullOrBlank()) {
              Surface(
                color = ManoTheme.colors.coral.container,
                shape = RoundedCornerShape(10.dp),
                border = BorderStroke(1.dp, ManoTheme.colors.coral.border),
                modifier = Modifier.fillMaxWidth(),
              ) {
                Row(
                  modifier = Modifier.padding(horizontal = 9.dp, vertical = 7.dp),
                  horizontalArrangement = Arrangement.spacedBy(6.dp),
                  verticalAlignment = Alignment.Top,
                ) {
                  Icon(
                    imageVector = Icons.Rounded.WarningAmber,
                    contentDescription = null,
                    tint = ManoTheme.colors.coral.accent,
                    modifier = Modifier.size(15.dp),
                  )
                  Text(
                    text = variant.overlapWarningFa,
                    style = MaterialTheme.typography.labelSmall,
                    fontWeight = FontWeight.SemiBold,
                    color = ManoTheme.colors.coral.accentInk,
                  )
                }
              }
            }

            if (onCompareVariant != null && (PediatricSupplementCatalog.findCompareCategoryForVariant(variant.id)?.variants?.size ?: 0) >= 2) {
              ManoButton(
                text = "مقایسه با سایر برندهای ایرانی این دسته",
                onClick = { onCompareVariant(variant) },
                variant = ManoButtonVariant.Secondary,
                fullWidth = true,
                leadingIcon = Icons.Rounded.CompareArrows,
                contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp),
                testTag = "variant_compare_btn_${variant.id}",
              )
            }
          }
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
          text = "نام و جدول ترکیبات صرفاً جهت آموزش و مقایسه علمی است؛ برچسب سری ساخت روی جعبه و نظر پزشک یا داروساز ملاک نهایی مصرف است.",
          style = MaterialTheme.typography.labelSmall,
          color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
      }
    }
  }
}
