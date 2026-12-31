package com.example.domain.util

import org.json.JSONObject

/**
 * Deterministic, review-only comparator and interaction-prevention engine for
 * Iranian pediatric iron drops and vitamin D3 / A+D drops.
 *
 * Safety invariants:
 * - Reads exact catalog identities from `unified-product-review.json` without inventing strengths,
 *   labels, IRC codes, or individual dosing prescriptions.
 * - Flags duplicate ingredients (e.g. combined Iron+D3/A+D drops paired with standalone D3/A+D drops),
 *   concentration/unit mismatches (e.g. 7 mg/mL vs 14/15 mg/mL, 400 IU/mL vs 400 IU/drop vs 1000 IU/mL),
 *   conflicting source records, and drug/food/heat spacing requirements.
 * - All records remain unapproved educational references (`clinicalApproved = false`, `labelVerified = false`).
 */
enum class DropCatalogKind(val id: String, val labelFa: String) {
  IRON("iron", "قطره آهن"),
  VITAMIN_D3("vitamin_d3", "قطره ویتامین D3 و A+D"),
}

enum class DropAgeBand(
  val id: String,
  val labelFa: String,
  val shortLabelFa: String,
  val vitaminDUlFa: String,
  val vitaminAUlFa: String,
  val ironUlFa: String,
  val guidanceHeadlineFa: String,
  val guidanceDetailFa: String,
) {
  UNDER_6M(
    id = "0_6m",
    labelFa = "۰ تا ۶ ماه",
    shortLabelFa = "۰–۶ ماه",
    vitaminDUlFa = "حداکثر ۱۰۰۰ IU/روز",
    vitaminAUlFa = "حداکثر ۶۰۰ میکروگرم (۲۰۰۰ IU)/روز",
    ironUlFa = "حداکثر ۴۰ mg/روز (شروع فقط با نظر پزشک)",
    guidanceHeadlineFa = "تمرکز پایه روی ویتامین D؛ شروع آهن تنها با تجویز پزشک",
    guidanceDetailFa =
      "در شیرخواران زیر ۶ ماه، راهنمای AAP/CDC نیاز پایه ویتامین D را ۴۰۰ واحد در روز در نظر می‌گیرد (مقدار شیرخشک غنی‌شده باید کسر شود). شروع قطره آهن پیش از ۶ ماهگی فقط در شرایط خاص (مانند نوزاد نارس) و با نظر مستقیم پزشک انجام می‌شود.",
  ),
  MONTHS_6_12(
    id = "6_12m",
    labelFa = "۶ تا ۱۲ ماه",
    shortLabelFa = "۶–۱۲ ماه",
    vitaminDUlFa = "حداکثر ۱۵۰۰ IU/روز",
    vitaminAUlFa = "حداکثر ۶۰۰ میکروگرم (۲۰۰۰ IU)/روز",
    ironUlFa = "حداکثر ۴۰ mg/روز (آهن المنتال)",
    guidanceHeadlineFa = "شروع هم‌زمان پایش آهن و ویتامین D بدون هم‌پوشانی",
    guidanceDetailFa =
      "در پایان ۶ ماهگی معمولاً قطره آهن به برنامه مراقبتی اضافه می‌شود. هرگز قطره ترکیبی آهن+ویتامین را هم‌زمان با قطره A+D یا D3 ساده بدون جمع‌بندی دوز کل توسط داروساز مصرف نکنید و غلظت mg/mL برندها را یکسان نگیرید.",
  ),
  MONTHS_12_24(
    id = "12_24m",
    labelFa = "۱۲ تا ۲۴ ماه",
    shortLabelFa = "۱۲–۲۴ ماه",
    vitaminDUlFa = "حداکثر ۲۵۰۰ IU/روز",
    vitaminAUlFa = "حداکثر ۶۰۰ میکروگرم (۲۰۰۰ IU)/روز",
    ironUlFa = "حداکثر ۴۰ mg/روز (آهن المنتال)",
    guidanceHeadlineFa = "مراقبت دندان و پرهیز از اشتباه گرفتن فرم ساده و Forte",
    guidanceDetailFa =
      "در سن ۱۲ تا ۲۴ ماهگی مراقبت از دندان‌ها پس از مصرف آهن اهمیت زیادی دارد. پیش از تعویض برند، ساده یا Forte بودن بطری و همچنین مولتی‌ویتامین یا شیرخشک مصرفی کودک را برای جلوگیری از دریافت مضاعف بررسی کنید.",
  ),
  YEARS_2_6(
    id = "2_6y",
    labelFa = "۲ تا ۶ سال",
    shortLabelFa = "۲–۶ سال",
    vitaminDUlFa = "۲۵۰۰ IU (تا ۳ سال) · ۳۰۰۰ IU (۴–۶ سال)",
    vitaminAUlFa = "۶۰۰ میکروگرم (تا ۳ سال) · ۹۰۰ میکروگرم (۴–۶ سال)",
    ironUlFa = "حداکثر ۴۰ mg/روز (آهن المنتال)",
    guidanceHeadlineFa = "تطبیق حجم قطره با شربت و کنترل مکمل‌های ترکیبی",
    guidanceDetailFa =
      "در کودکان ۲ تا ۶ ساله ممکن است با نظر پزشک از قطره به شربت منتقل شوند؛ هرگز تعداد قطره را مستقیم معادل پیمانه شربت قرار ندهید و تداخل با مولتی‌ویتامین، کلسیم و زینک را بررسی کنید.",
  ),
  ;

  companion object {
    fun fromMonths(ageMonths: Int?): DropAgeBand =
      when {
        ageMonths == null || ageMonths < 0 -> MONTHS_6_12
        ageMonths < 6 -> UNDER_6M
        ageMonths < 12 -> MONTHS_6_12
        ageMonths < 24 -> MONTHS_12_24
        else -> YEARS_2_6
      }
  }
}

enum class DropCoFactor(val id: String, val labelFa: String, val shortLabelFa: String) {
  FORMULA_FORTIFIED("formula", "شیرخشک غنی‌شده", "شیرخشک"),
  MULTIVITAMIN("multivitamin", "مولتی‌ویتامین هم‌زمان", "مولتی‌ویتامین"),
  ZINC("zinc", "قطره یا شربت زینک", "زینک"),
  CALCIUM_DAIRY("calcium_dairy", "کلسیم یا شیر/ماست هم‌زمان", "کلسیم/لبنیات"),
  LEVOTHYROXINE("levothyroxine", "لووتیروکسین", "لووتیروکسین"),
  ANTIBIOTIC("antibiotic", "آنتی‌بیوتیک خوراکی یا آنتی‌اسید", "آنتی‌بیوتیک"),
  ANTICONVULSANT_STEROID("anticonvulsant", "داروی ضدتشنج یا کورتون", "ضدتشنج/کورتون"),
  TEA_COFFEE("tea", "چای یا نوشیدنی کافئین‌دار", "چای"),
  PROBIOTIC_HEAT("heat", "شیر یا غذای داغ", "مایع داغ"),
}

enum class DropAlertSeverity(val rank: Int, val labelFa: String) {
  CRITICAL_DUPLICATE(0, "هم‌پوشانی مهم"),
  CONFLICT_HOLD(1, "نیازمند بررسی برچسب"),
  SPACING_REQUIRED(2, "فاصله زمانی ضروری"),
  INFO_NOTE(3, "نکته ایمنی"),
}

data class DropInteractionAlert(
  val id: String,
  val severity: DropAlertSeverity,
  val titleFa: String,
  val detailFa: String,
  val actionFa: String,
)

data class DropBrandItem(
  val key: String,
  val kind: DropCatalogKind,
  val nameFa: String,
  val shortNameFa: String,
  val manufacturer: String?,
  val authorizationHolder: String?,
  val activeSummary: String?,
  val strengthText: String?,
  val packText: String?,
  val sourceStatus: String,
  val isConflict: Boolean,
  val formTagFa: String,
  val containsIron: Boolean,
  val containsVitaminD3: Boolean,
  val containsVitaminA: Boolean,
  val containsZinc: Boolean,
  val containsMultivitamin: Boolean,
  val containsProbiotic: Boolean,
  val isForte: Boolean,
  val isPerDropUnit: Boolean,
  val numericIronMgPerMl: Double?,
  val numericD3IuPerMl: Double?,
  val isLiposomalOrGentle: Boolean,
  val clinicalApproved: Boolean,
  val labelVerified: Boolean,
) {
  val makerDisplayFa: String
    get() =
      when {
        !manufacturer.isNullOrBlank() && !authorizationHolder.isNullOrBlank() && manufacturer != authorizationHolder ->
          "سازنده: $manufacturer • صاحب پروانه: $authorizationHolder"
        !manufacturer.isNullOrBlank() -> "سازنده: $manufacturer"
        !authorizationHolder.isNullOrBlank() -> "صاحب پروانه: $authorizationHolder (نام کارخانه ثبت نشده)"
        else -> "سازنده/صاحب پروانه ثبت نشده"
      }

  val strengthDisplayFa: String
    get() =
      when {
        isConflict -> "تعارض منبع — روی جعبه بررسی شود"
        !strengthText.isNullOrBlank() -> strengthText
        else -> "نامشخص — برچسب بررسی شود"
      }
}

data class DailySpacingSlot(
  val windowTitleFa: String,
  val itemsFa: String,
  val ruleFa: String,
)

data class BrandPairComparison(
  val left: DropBrandItem,
  val right: DropBrandItem,
  val mismatchAlerts: List<DropInteractionAlert>,
  val sameActiveProfile: Boolean,
)

data class RegimenEvaluationResult(
  val ageBand: DropAgeBand,
  val alerts: List<DropInteractionAlert>,
  val spacingTimeline: List<DailySpacingSlot>,
)

object IronVitaminD3ComparatorEngine {

  val CURATED_IRON_KEYS: List<String> =
    listOf(
      "base:bsk-liposofer",
      "family:bsk-liposofer-forte-30",
      "family:liposofer-multi",
      "family:bsk-adzofer-30",
      "family:hihealth-felip-30",
      "family:hihealth-felip-fort-30",
      "family:eadeh-sunactin-forte-30",
      "base:abidi-ferro-fort-children",
      "base:intrapharm-fefol-kids",
      "base:kimiakala-lipiferr-forte",
      "family:kimazi-lipiferr-drops-30",
      "family:vitabiotics-wellbaby-iron-30",
      "family:dayonix-irofix-drops-30",
      "family:dayonix-irofix-forte-drops-30",
      "family:simorgh-ferrosomal-30",
      "family:zadiron-30",
      "family:pediabest-iron",
      "family:vivakids-ferosis-drops-30",
      "family:vitane-vitaglobin-drops-30",
      "family:vitane-multi-iron-zinc-30",
      "base:pharmanutra-sideral-gocce",
      "base:freshmorning-lipoferrous",
      "base:eurhovital-ferrokids",
    )

  val CURATED_VITAMIN_D3_KEYS: List<String> =
    listOf(
      "family:pediabest-d3-30",
      "family:vitabiotics-ultra-d3-30",
      "family:bsk-kid3-15",
      "family:bsk-kid3-fort-15",
      "family:vitane-d-trol-30",
      "family:zist-wellgut-d3-15",
      "base:vivakids-ad-drops",
      "base:dayonix-kidssi-ad",
      "base:eurhovital-ad-drops",
      "base:hihealth-camvit-ad",
      "base:pediabest-ad-drops",
      "base:alhavi-adokid",
      "base:hegmatan-ad-drops",
      "base:kharazmi-adsol",
    )

  private val COMBINED_D3_KEYS =
    setOf(
      "family:bsk-adzofer-30",
      "family:liposofer-multi",
      "family:zadiron-30",
      "family:dayonix-irofix-drops-30",
    )

  private val COMBINED_VITAMIN_A_KEYS =
    setOf(
      "family:bsk-adzofer-30",
      "family:liposofer-multi",
      "family:zadiron-30",
      "base:vivakids-ad-drops",
      "base:dayonix-kidssi-ad",
      "base:eurhovital-ad-drops",
      "base:hihealth-camvit-ad",
      "base:pediabest-ad-drops",
      "base:alhavi-adokid",
      "base:hegmatan-ad-drops",
      "base:kharazmi-adsol",
    )

  private val COMBINED_ZINC_KEYS =
    setOf(
      "family:bsk-adzofer-30",
      "family:zadiron-30",
      "family:vitane-multi-iron-zinc-30",
    )

  private val COMBINED_MULTI_KEYS =
    setOf(
      "family:liposofer-multi",
      "family:vitane-multi-iron-zinc-30",
    )

  fun loadCatalogFromUnifiedJson(unifiedJson: JSONObject?): List<DropBrandItem> {
    if (unifiedJson == null) return emptyList()
    val items = unifiedJson.optJSONArray("items") ?: return emptyList()
    val byKey = LinkedHashMap<String, JSONObject>()
    for (i in 0 until items.length()) {
      val obj = items.optJSONObject(i) ?: continue
      val key = obj.optString("key")
      if (key.isNotBlank()) byKey[key] = obj
    }
    val out = mutableListOf<DropBrandItem>()
    CURATED_IRON_KEYS.forEach { key ->
      byKey[key]?.let { obj -> out.add(parseItem(obj, DropCatalogKind.IRON)) }
    }
    CURATED_VITAMIN_D3_KEYS.forEach { key ->
      byKey[key]?.let { obj -> out.add(parseItem(obj, DropCatalogKind.VITAMIN_D3)) }
    }
    return out
  }

  private fun parseItem(obj: JSONObject, kind: DropCatalogKind): DropBrandItem {
    val key = obj.getString("key")
    val name = obj.optString("name").trim()
    val rid = obj.optJSONObject("reportedIdentity")
    val active = rid?.optStringOrNull("active")
    val strength = rid?.optStringOrNull("strength")
    val pack = rid?.optStringOrNull("pack") ?: obj.optStringOrNull("pack")
    val manufacturer = rid?.optStringOrNull("manufacturer")
    val holder = rid?.optStringOrNull("authorizationHolder")
    val sourceStatus = obj.optString("sourceStatus", "unknown")
    val isConflict = sourceStatus == "conflict" || key == "family:pediabest-iron"
    val activeLower = active.orEmpty().lowercase()
    val nameLower = name.lowercase()
    val keyLower = key.lowercase()

    val isProbiotic = key == "family:zist-wellgut-d3-15" || activeLower.contains("lactobacillus") || activeLower.contains("پروبیوتیک")
    val isAdDrop = kind == DropCatalogKind.VITAMIN_D3 && (key in COMBINED_VITAMIN_A_KEYS || activeLower.contains("ویتامین a") || nameLower.contains("آ د"))
    val isVitaminD3 = kind == DropCatalogKind.VITAMIN_D3 || key in COMBINED_D3_KEYS || activeLower.contains("d3") || activeLower.contains("ویتامین d")
    val isVitaminA = key in COMBINED_VITAMIN_A_KEYS || activeLower.contains("ویتامین a")
    val isZinc = key in COMBINED_ZINC_KEYS || activeLower.contains("روی") || activeLower.contains("zinc")
    val isMulti = key in COMBINED_MULTI_KEYS || activeLower.contains("مولتی")
    val isIron = kind == DropCatalogKind.IRON
    val isForte = keyLower.contains("fort") || nameLower.contains("فورت") || nameLower.contains("forte")
    val isPerDrop = strength?.lowercase()?.contains("/drop") == true
    val isLiposomal =
      activeLower.contains("لیپوزوم") ||
        activeLower.contains("میکروکپسول") ||
        activeLower.contains("سوکروزومیال") ||
        nameLower.contains("سیدرال") ||
        nameLower.contains("لیپوز") ||
        nameLower.contains("فروزومال") ||
        nameLower.contains("لیپیفر") ||
        nameLower.contains("فروفورت") ||
        nameLower.contains("ففول") ||
        nameLower.contains("لیپوفروس")

    val formTag =
      when {
        isProbiotic -> "پروبیوتیک + D3"
        isAdDrop -> "ویتامین A+D"
        kind == DropCatalogKind.VITAMIN_D3 && isForte -> "D3 فورت (قطره‌ای)"
        kind == DropCatalogKind.VITAMIN_D3 -> "D3 ساده"
        isMulti -> "ترکیبی: آهن + مولتی"
        isVitaminD3 && isZinc -> "ترکیبی: آهن + A+D + زینک"
        isVitaminD3 -> "ترکیبی: آهن + D3"
        isZinc -> "ترکیبی: آهن + زینک"
        isForte && isLiposomal -> "آهن ملایم فورت"
        isLiposomal -> "آهن لیپوزومال/ملایم"
        else -> "قطره آهن"
      }

    val numericIronMg = if (isIron && !isConflict) parseMgPerMl(strength) else null
    val numericD3Iu = if (kind == DropCatalogKind.VITAMIN_D3 && !isConflict && !isPerDrop) parseIuPerMl(strength) else null
    val shortName =
      name
        .replace("قطره آهن ", "")
        .replace("قطره خوراکی ", "")
        .replace("قطره ویتامین ", "")
        .replace("قطره ", "")
        .substringBefore(" — ")
        .substringBefore("؛")
        .trim()
        .take(32)

    return DropBrandItem(
      key = key,
      kind = kind,
      nameFa = name,
      shortNameFa = shortName.ifBlank { name.take(28) },
      manufacturer = manufacturer,
      authorizationHolder = holder,
      activeSummary = active,
      strengthText = strength,
      packText = pack,
      sourceStatus = sourceStatus,
      isConflict = isConflict,
      formTagFa = formTag,
      containsIron = isIron,
      containsVitaminD3 = isVitaminD3,
      containsVitaminA = isVitaminA,
      containsZinc = isZinc,
      containsMultivitamin = isMulti,
      containsProbiotic = isProbiotic,
      isForte = isForte,
      isPerDropUnit = isPerDrop,
      numericIronMgPerMl = numericIronMg,
      numericD3IuPerMl = numericD3Iu,
      isLiposomalOrGentle = isLiposomal,
      clinicalApproved = false,
      labelVerified = false,
    )
  }

  fun comparePair(left: DropBrandItem, right: DropBrandItem): BrandPairComparison {
    val alerts = mutableListOf<DropInteractionAlert>()

    if (left.isConflict || right.isConflict) {
      alerts.add(
        DropInteractionAlert(
          id = "pair_conflict_source",
          severity = DropAlertSeverity.CONFLICT_HOLD,
          titleFa = "تعارض اطلاعات منبع در یکی از دو برند",
          detailFa = "حداقل یکی از این دو فرآورده در منابع داروخانه‌ای دچار تعارض غلظت یا ترکیب است؛ تا پیش از تطبیق برچسب اصلی جعبه امکان مقایسه قطعی وجود ندارد.",
          actionFa = "برچسب سری ساخت واقعی و IRC روی جعبه را با داروساز بررسی کنید.",
        ),
      )
    }

    if (left.kind == DropCatalogKind.IRON && right.kind == DropCatalogKind.IRON) {
      val lm = left.numericIronMgPerMl
      val rm = right.numericIronMgPerMl
      if (lm != null && rm != null && kotlin.math.abs(lm - rm) > 0.01) {
        alerts.add(
          DropInteractionAlert(
            id = "iron_strength_mismatch",
            severity = DropAlertSeverity.CONFLICT_HOLD,
            titleFa = "اختلاف غلظت آهن المنتال (${fmt(lm)} در برابر ${fmt(rm)} mg/mL)",
            detailFa = "این دو برند در هر ۱ میلی‌لیتر مقدار آهن متفاوتی دارند. جایگزینی حجم یکسان یا تعداد قطره برابر می‌تواند باعث کم‌دوزی یا بیش‌دوزی شود.",
            actionFa = "پیش از تغییر برند، حجم جدید را بر اساس میلی‌گرم آهن المنتال با پزشک یا داروساز تطبیق دهید.",
          ),
        )
      } else if ((lm == null) != (rm == null) || (left.isForte != right.isForte)) {
        alerts.add(
          DropInteractionAlert(
            id = "iron_forte_or_unknown_mismatch",
            severity = DropAlertSeverity.CONFLICT_HOLD,
            titleFa = "تفاوت نسخه ساده و فورت یا نامشخص بودن غلظت",
            detailFa = "نسخه‌های Forte غلظت بالاتری از آهن نسبت به نسخه‌های ساده دارند و در یکی از برندها عدد قطعی mg/mL در منبع ثبت نشده است.",
            actionFa = "تعداد قطره یا میلی‌لیتر این دو محصول را بدون دیدن برچسب یکسان نگیرید.",
          ),
        )
      }
    }

    if (left.kind == DropCatalogKind.VITAMIN_D3 && right.kind == DropCatalogKind.VITAMIN_D3) {
      if (left.isPerDropUnit != right.isPerDropUnit) {
        alerts.add(
          DropInteractionAlert(
            id = "d3_unit_trap",
            severity = DropAlertSeverity.CRITICAL_DUPLICATE,
            titleFa = "تله واحد اندازه‌گیری: «هر قطره» در برابر «هر میلی‌لیتر»",
            detailFa = "یکی از فرآورده‌ها غلظت خود را بر حسب هر قطره (IU/drop) گزارش می‌کند و دیگری بر حسب میلی‌لیتر (IU/mL)؛ اشتباه گرفتن این دو واحد خطر مصرف چندبرابری ویتامین D دارد.",
            actionFa = "فقط از قطره‌چکان اختصاصی همان جعبه استفاده کنید و واحد IU روی برچسب را با داروساز چک کنید.",
          ),
        )
      } else {
        val ld = left.numericD3IuPerMl
        val rd = right.numericD3IuPerMl
        if (ld != null && rd != null && kotlin.math.abs(ld - rd) > 1.0) {
          alerts.add(
            DropInteractionAlert(
              id = "d3_strength_mismatch",
              severity = DropAlertSeverity.CONFLICT_HOLD,
              titleFa = "اختلاف غلظت ویتامین D3 (${fmt(ld)} در برابر ${fmt(rd)} IU/mL)",
              detailFa = "هر میلی‌لیتر این دو برند مقدار متفاوتی ویتامین D3 دارد؛ جایگزینی مستقیم حجم باعث خطای دریافت روزانه می‌شود.",
              actionFa = "در صورت تغییر برند، میزان IU روزانه را مجدداً با داروساز یا پزشک تطبیق دهید.",
            ),
          )
        }
      }
      if (left.containsVitaminA != right.containsVitaminA) {
        alerts.add(
          DropInteractionAlert(
            id = "ad_vs_d3_difference",
            severity = DropAlertSeverity.SPACING_REQUIRED,
            titleFa = "تفاوت ترکیب: قطره A+D در برابر D3 ساده",
            detailFa = "قطره A+D علاوه بر ویتامین D3 حاوی ویتامین A نیز هست؛ تغییر بین این دو نیازمند بررسی دریافت کل ویتامین A از شیرخشک و مولتی‌ویتامین است.",
            actionFa = "انتخاب بین A+D و D3 ساده را بر اساس سن و رژیم غذایی کودک با پزشک هماهنگ کنید.",
          ),
        )
      }
      if (left.containsProbiotic != right.containsProbiotic) {
        alerts.add(
          DropInteractionAlert(
            id = "d3_probiotic_difference",
            severity = DropAlertSeverity.INFO_NOTE,
            titleFa = "تفاوت فرمول: وجود پروبیوتیک در یکی از دو برند",
            detailFa = "قطره حاوی پروبیوتیک نباید با مایع داغ مخلوط شود و در دوره مصرف آنتی‌بیوتیک نیازمند فاصله ۲ تا ۳ ساعته است.",
            actionFa = "شرایط نگهداری و دمای مناسب مصرف را روی جعبه همان برند چک کنید.",
          ),
        )
      }
    }

    val sameProfile =
      left.containsVitaminA == right.containsVitaminA &&
        left.containsVitaminD3 == right.containsVitaminD3 &&
        left.containsZinc == right.containsZinc &&
        left.containsMultivitamin == right.containsMultivitamin &&
        left.containsProbiotic == right.containsProbiotic

    if (left.containsVitaminD3 != right.containsVitaminD3 || left.containsZinc != right.containsZinc || left.containsMultivitamin != right.containsMultivitamin) {
      alerts.add(
        DropInteractionAlert(
          id = "composition_overlap_diff",
          severity = DropAlertSeverity.SPACING_REQUIRED,
          titleFa = "تفاوت در ترکیبات همراه (ویتامین A/D، زینک یا مولتی‌ویتامین)",
          detailFa = "یکی از دو محصول ترکیبی است (${left.formTagFa} در برابر ${right.formTagFa})؛ اگر کودک مکمل دیگری مصرف می‌کند خطر هم‌پوشانی تغییر می‌کند.",
          actionFa = "پیش از انتخاب یا تعویض برند، تمام مکمل‌های هم‌زمان کودک را در بخش بررسی تداخل انتخاب کنید.",
        ),
      )
    }

    return BrandPairComparison(
      left = left,
      right = right,
      mismatchAlerts = alerts.sortedBy { it.severity.rank },
      sameActiveProfile = sameProfile,
    )
  }

  fun evaluateRegimen(
    ageBand: DropAgeBand,
    selectedIron: DropBrandItem?,
    selectedD3: DropBrandItem?,
    coFactors: Set<DropCoFactor>,
  ): RegimenEvaluationResult {
    val alerts = mutableListOf<DropInteractionAlert>()

    // 1. Age-specific safety checks
    if (ageBand == DropAgeBand.UNDER_6M && selectedIron != null) {
      alerts.add(
        DropInteractionAlert(
          id = "age_under_6m_iron",
          severity = DropAlertSeverity.CONFLICT_HOLD,
          titleFa = "شروع قطره آهن زیر ۶ ماه نیازمند تجویز مستقیم پزشک است",
          detailFa = "در شیرخواران سالم ۰ تا ۶ ماهه معمولاً آهن فقط از پایان ۶ ماهگی آغاز می‌شود؛ مگر در شرایط خاص مانند نوزاد نارس یا کم‌وزن.",
          actionFa = "پیش از دادن هر قطره آهن به شیرخوار زیر ۶ ماه با پزشک اطفال هماهنگ کنید.",
        ),
      )
    }

    // 2. Source conflict / per-drop unit holds
    if (selectedIron?.isConflict == true) {
      alerts.add(
        DropInteractionAlert(
          id = "iron_selected_conflict",
          severity = DropAlertSeverity.CONFLICT_HOLD,
          titleFa = "تعارض منبع در قطره آهن انتخاب‌شده (${selectedIron.shortNameFa})",
          detailFa = "در منابع آنلاین برای این برند غلظت یا اطلاعات متعارضی ثبت شده است.",
          actionFa = "دوز را صرفاً از روی برچسب واقعی بطری و با تأیید داروساز بخوانید.",
        ),
      )
    }
    if (selectedD3?.isPerDropUnit == true) {
      alerts.add(
        DropInteractionAlert(
          id = "d3_selected_per_drop",
          severity = DropAlertSeverity.CONFLICT_HOLD,
          titleFa = "احتیاط واحد قطره‌ای در ${selectedD3.shortNameFa}",
          detailFa = "غلظت این فرآورده بر حسب هر قطره (۴۰۰ IU/drop) گزارش شده و تبدیل آن به میلی‌لیتر در منابع دارای تعارض است.",
          actionFa = "هرگز از سرنگ یا قطره‌چکان برند دیگر برای این بطری استفاده نکنید.",
        ),
      )
    }

    // 3. Direct Iron-Product + D3/A+D Overlap Prevention
    if (selectedIron != null && selectedD3 != null) {
      if (selectedIron.containsVitaminD3) {
        val dupItems = buildList {
          add("ویتامین D3")
          if (selectedIron.containsVitaminA && selectedD3.containsVitaminA) add("ویتامین A")
        }.joinToString(" و ")
        alerts.add(
          DropInteractionAlert(
            id = "dup_iron_d3_combo",
            severity = DropAlertSeverity.CRITICAL_DUPLICATE,
            titleFa = "هم‌پوشانی مستقیم: $dupItems در هر دو قطره وجود دارد",
            detailFa = "${selectedIron.shortNameFa} (${selectedIron.formTagFa}) به‌طور هم‌زمان با ${selectedD3.shortNameFa} باعث دریافت مضاعف $dupItems می‌شود و ممکن است از سقف ایمن روزانه (${ageBand.vitaminDUlFa}) عبور کند.",
            actionFa = "از مصرف هم‌زمان خودداری کنید و ترکیب نهایی را با داروساز یا پزشک کودک تطبیق دهید.",
          ),
        )
      }
    }

    // 4. Co-factor Interactions & Duplicates
    val anyD3 = selectedD3 != null || selectedIron?.containsVitaminD3 == true
    val anyVitA = selectedD3?.containsVitaminA == true || selectedIron?.containsVitaminA == true
    val anyZinc = selectedIron?.containsZinc == true
    val anyProbiotic = selectedD3?.containsProbiotic == true

    if (DropCoFactor.FORMULA_FORTIFIED in coFactors && (anyD3 || anyVitA)) {
      alerts.add(
        DropInteractionAlert(
          id = "cofactor_formula_ad",
          severity = DropAlertSeverity.SPACING_REQUIRED,
          titleFa = "هم‌پوشانی احتمالی با شیرخشک غنی‌شده",
          detailFa = "بسیاری از شیرخشک‌ها حاوی ویتامین D و A هستند؛ مصرف هم‌زمان قطره A+D یا D3 ممکن است مجموع دریافت روزانه را بالا ببرد.",
          actionFa = "حجم شیرخشک روزانه کودک را با پزشک یا داروساز در میان بگذارید تا مقدار مکمل تنظیم شود.",
        ),
      )
    }

    if (DropCoFactor.MULTIVITAMIN in coFactors) {
      if (anyD3 || anyVitA || selectedIron?.containsMultivitamin == true) {
        alerts.add(
          DropInteractionAlert(
            id = "cofactor_multivitamin_dup",
            severity = DropAlertSeverity.CRITICAL_DUPLICATE,
            titleFa = "خطر دریافت مضاعف ویتامین A و D با مولتی‌ویتامین",
            detailFa = "قطره یا شربت مولتی‌ویتامین معمولاً حاوی ویتامین A، D3 و گاهی زینک یا آهن است. مصرف هم‌زمان با قطره D3/A+D یا آهن ترکیبی نیازمند حذف هم‌پوشانی است.",
            actionFa = "جدول پشت جعبه تمام مکمل‌ها را یک‌جا با داروساز بررسی کنید.",
          ),
        )
      }
    }

    if (DropCoFactor.ZINC in coFactors && (selectedIron != null || anyZinc)) {
      alerts.add(
        DropInteractionAlert(
          id = "cofactor_zinc_iron",
          severity = if (anyZinc) DropAlertSeverity.CRITICAL_DUPLICATE else DropAlertSeverity.SPACING_REQUIRED,
          titleFa = if (anyZinc) "هم‌پوشانی روی (زینک) و رقابت با جذب آهن" else "رقابت جذبی بین زینک و آهن",
          detailFa =
            if (anyZinc) "فرآورده آهن انتخاب‌شده خود حاوی زینک است؛ افزودن مکمل زینک جداگانه خطر عبور از سقف ایمن روزانه روی را افزایش می‌دهد."
            else "مصرف هم‌زمان زینک و آهن جذب هر دو ماده معدنی را در روده کاهش می‌دهد.",
          actionFa = if (anyZinc) "از مصرف دو محصول حاوی زینک هم‌زمان پرهیز کنید." else "بین زینک و قطره آهن حداقل ۱ تا ۲ ساعت فاصله زمانی بگذارید.",
        ),
      )
    }

    if (DropCoFactor.CALCIUM_DAIRY in coFactors && selectedIron != null) {
      alerts.add(
        DropInteractionAlert(
          id = "cofactor_calcium_iron",
          severity = DropAlertSeverity.SPACING_REQUIRED,
          titleFa = "کاهش جذب آهن توسط کلسیم، شیر و ماست",
          detailFa =
            if (selectedIron.isLiposomalOrGentle) "فرم‌های لیپوزومال/میکروکپسوله تداخل کمتری با لبنیات دارند، اما فاصله از شیر و مکمل کلسیم جذب را بهتر می‌کند."
            else "کلسیم و پروتئین‌های شیر جذب روده‌ای آهن را به‌طور محسوسی کاهش می‌دهند.",
          actionFa = "بین قطره آهن و شیر، ماست یا مکمل کلسیم ۱ تا ۲ ساعت فاصله بگذارید.",
        ),
      )
    }

    if (DropCoFactor.LEVOTHYROXINE in coFactors && selectedIron != null) {
      alerts.add(
        DropInteractionAlert(
          id = "cofactor_levothyroxine_iron",
          severity = DropAlertSeverity.CRITICAL_DUPLICATE,
          titleFa = "تداخل مهم آهن با لووتیروکسین",
          detailFa = "آهن جذب لووتیروکسین را به شدت کاهش می‌دهد و می‌تواند کنترل هورمون تیروئید کودک را مختل کند.",
          actionFa = "حداقل ۴ ساعت بین لووتیروکسین و قطره آهن فاصله بگذارید و با پزشک هماهنگ کنید.",
        ),
      )
    }

    if (DropCoFactor.ANTIBIOTIC in coFactors && (selectedIron != null || anyProbiotic)) {
      alerts.add(
        DropInteractionAlert(
          id = "cofactor_antibiotic_spacing",
          severity = DropAlertSeverity.SPACING_REQUIRED,
          titleFa = "فاصله زمانی ضروری با آنتی‌بیوتیک خوراکی یا آنتی‌اسید",
          detailFa =
            buildString {
              if (selectedIron != null) append("آهن با آنتی‌بیوتیک‌های کینولون/تتراسایکلین و آنتی‌اسیدها کمپلکس تشکیل می‌دهد و جذب هر دو کم می‌شود. ")
              if (anyProbiotic) append("آنتی‌بیوتیک خوراکی باکتری زنده داخل قطره پروبیوتیک+D3 را غیرفعال می‌کند.")
            }.trim(),
          actionFa = "بین این فرآورده‌ها و آنتی‌بیوتیک یا آنتی‌اسید دست‌کم ۲ تا ۳ ساعت فاصله بگذارید.",
        ),
      )
    }

    if (DropCoFactor.ANTICONVULSANT_STEROID in coFactors && anyD3) {
      alerts.add(
        DropInteractionAlert(
          id = "cofactor_anticonvulsant_d3",
          severity = DropAlertSeverity.SPACING_REQUIRED,
          titleFa = "کاهش سطح ویتامین D در مصرف ضدتشنج یا کورتون",
          detailFa = "داروهایی مانند فنوباربیتال، فنی‌توئین و کورتیکواستروئیدهای طولانی‌مدت متابولیسم ویتامین D را تسریع می‌کنند.",
          actionFa = "نیاز به پایش آزمایشگاهی یا تنظیم دوز ویتامین D را با پزشک کودک بررسی کنید.",
        ),
      )
    }

    if (DropCoFactor.TEA_COFFEE in coFactors && selectedIron != null) {
      alerts.add(
        DropInteractionAlert(
          id = "cofactor_tea_iron",
          severity = DropAlertSeverity.SPACING_REQUIRED,
          titleFa = "کاهش جذب آهن توسط چای و نوشیدنی‌های کافئین‌دار",
          detailFa = "تانن موجود در چای با آهن ترکیب شده و جذب آن را محدود می‌کند.",
          actionFa = "از دادن چای نزدیک به زمان مصرف آهن خودداری کنید (حداقل ۱ تا ۲ ساعت فاصله).",
        ),
      )
    }

    if (DropCoFactor.PROBIOTIC_HEAT in coFactors && anyProbiotic) {
      alerts.add(
        DropInteractionAlert(
          id = "cofactor_probiotic_heat",
          severity = DropAlertSeverity.CRITICAL_DUPLICATE,
          titleFa = "گرمای شیر یا غذای داغ پروبیوتیک را از بین می‌برد",
          detailFa = "قطره ${selectedD3?.shortNameFa.orEmpty()} حاوی پروبیوتیک زنده است و دمای بالای ۳۷ تا ۴۰ درجه آن را غیرفعال می‌کند.",
          actionFa = "قطره را فقط با قاشق یا مایع خنک/ولرم مصرف کنید.",
        ),
      )
    }

    if (alerts.isEmpty()) {
      alerts.add(
        DropInteractionAlert(
          id = "no_major_flag",
          severity = DropAlertSeverity.INFO_NOTE,
          titleFa = "تداخل واضحی در گزینه‌های انتخاب‌شده دیده نشد",
          detailFa = "این نتیجه به معنای تأیید دوز یا ایمنی قطعی نیست؛ پیش از مصرف همواره برچسب اصلی جعبه و نیاز سنی کودک را با داروساز تطبیق دهید.",
          actionFa = "هر تغییر برند را با مقایسه دقیق غلظت mg/mL یا IU/mL انجام دهید.",
        ),
      )
    }

    // 5. Daily Non-Prescriptive Spacing Timeline
    val timeline = buildList {
      if (DropCoFactor.LEVOTHYROXINE in coFactors) {
        add(
          DailySpacingSlot(
            windowTitleFa = "صبح زود (ناشتا)",
            itemsFa = "لووتیروکسین",
            ruleFa = "با فاصله حداقل ۴ ساعت از قطره آهن و مکمل‌های معدنی.",
          ),
        )
      }
      if (selectedD3 != null) {
        add(
          DailySpacingSlot(
            windowTitleFa = "صبح یا ظهر (همراه شیر/غذا)",
            itemsFa = selectedD3.shortNameFa,
            ruleFa =
              if (selectedD3.containsProbiotic) "همراه شیر یا غذای ولرم/خنک (نه داغ) برای جذب بهتر ویتامین D و حفظ باکتری زنده."
              else "ویتامین‌های محلول در چربی (D و A) همراه یا بلافاصله پس از وعده غذایی جذب بهتری دارند.",
          ),
        )
      }
      if (selectedIron != null) {
        add(
          DailySpacingSlot(
            windowTitleFa = "عصر یا بین دو وعده (با فاصله از لبنیات)",
            itemsFa = selectedIron.shortNameFa,
            ruleFa =
              if (DropCoFactor.ZINC in coFactors || DropCoFactor.CALCIUM_DAIRY in coFactors) "۱ تا ۲ ساعت فاصله از زینک، کلسیم، شیر، ماست و چای؛ مراقبت دهان متناسب با سن پس از مصرف."
              else "ساعت ثابت روز با فاصله مناسب از شیر و چای؛ ریختن آرام به سمت داخل گونه کودک نیمه‌نشسته.",
          ),
        )
      }
      if (DropCoFactor.ZINC in coFactors || DropCoFactor.ANTIBIOTIC in coFactors) {
        add(
          DailySpacingSlot(
            windowTitleFa = "زمان جداگانه (فاصله حداقل ۲ ساعت)",
            itemsFa = buildList {
              if (DropCoFactor.ZINC in coFactors) add("مکمل زینک")
              if (DropCoFactor.ANTIBIOTIC in coFactors) add("آنتی‌بیوتیک / آنتی‌اسید")
            }.joinToString(" و "),
            ruleFa = "برای جلوگیری از کاهش جذب یا غیرفعال شدن پروبیوتیک، از قطره آهن و پروبیوتیک جدا نگه دارید.",
          ),
        )
      }
    }

    return RegimenEvaluationResult(
      ageBand = ageBand,
      alerts = alerts.sortedBy { it.severity.rank },
      spacingTimeline = timeline,
    )
  }

  private fun JSONObject.optStringOrNull(key: String): String? {
    if (!has(key) || isNull(key)) return null
    val s = optString(key).trim()
    return s.ifEmpty { null }
  }

  private fun parseMgPerMl(strength: String?): Double? {
    if (strength.isNullOrBlank()) return null
    val match = Regex("""(\d+(?:\.\d+)?)\s*mg\s*/\s*(?:(\d+(?:\.\d+)?)\s*)?m[lL]""").find(strength) ?: return null
    val mg = match.groupValues[1].toDoubleOrNull() ?: return null
    val ml = match.groupValues.getOrNull(2)?.takeIf { it.isNotBlank() }?.toDoubleOrNull() ?: 1.0
    if (ml <= 0.0) return null
    return mg / ml
  }

  private fun parseIuPerMl(strength: String?): Double? {
    if (strength.isNullOrBlank()) return null
    val match = Regex("""(\d+(?:\.\d+)?)\s*IU\s*/\s*(?:(\d+(?:\.\d+)?)\s*)?m[lL]""", RegexOption.IGNORE_CASE).find(strength) ?: return null
    val iu = match.groupValues[1].toDoubleOrNull() ?: return null
    val ml = match.groupValues.getOrNull(2)?.takeIf { it.isNotBlank() }?.toDoubleOrNull() ?: 1.0
    if (ml <= 0.0) return null
    return iu / ml
  }

  private fun fmt(v: Double): String =
    if (kotlin.math.abs(v - v.toInt()) < 0.001) v.toInt().toString()
    else String.format(java.util.Locale.ROOT, "%.1f", v)
}
