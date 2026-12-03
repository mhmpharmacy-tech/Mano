package com.example.domain.util

enum class DosageFormFilter(val id: String, val labelFa: String) {
  ALL("all", "همه شکل‌ها"),
  DROPS("drops", "قطره"),
  SYRUP_SUSPENSION("syrup_suspension", "شربت / سوسپانسیون"),
  SACHET_POWDER("sachet_powder", "ساشه / پودر"),
  TOPICAL("topical", "کرم / پماد / شامپو"),
  FORMULA("formula", "شیرخشک"),
}

enum class AssetProvenanceKind {
  VERIFIED_PACKAGING,
  EDUCATIONAL_ILLUSTRATION,
  PENDING_VERIFICATION,
}

data class AssetProvenanceBadge(
  val kind: AssetProvenanceKind,
  val labelFa: String,
  val detailFa: String,
  val assetId: String? = null,
)

data class VariantDifferentiatorBadge(
  val code: String,
  val labelFa: String,
  val caution: Boolean,
)

object ProductDisambiguation {
  // Mirrors the SHA-256 verified active entries in src/data/catalog-review/central-asset-registry.json
  private val VERIFIED_PACKAGING_IDS: Map<String, String> =
    mapOf(
      "supp_iron_sideral" to "asset-sideral-gocce-pack",
      "supp_iron_liposofer" to "asset-liposofer-drops-pack",
      "supp_iron_ferroglobin" to "asset-feroglobin-liquid-pack",
      "supp_prob_pedilact" to "asset-pedilact-drops-pack",
      "supp_vitd_danavid" to "asset-danavid-d3-pack",
      "hyg_bath_firooz" to "asset-firooz-shampoo-pack",
      "hyg_diaper_irox" to "asset-irox-diaper-cream-pack",
    )

  private val PENDING_LOCKED_IDS: Map<String, String> =
    mapOf(
      "formula_bebelac_3" to "asset-pending-bebelac-3",
      "formula_supramil_2" to "asset-pending-supramil-2",
      "supp_iron_ferrofort" to "asset-pending-ferrofort",
      "ferrofort_drops" to "asset-pending-ferrofort",
    )

  fun classifyDosageForms(haystack: String): Set<DosageFormFilter> {
    val text = haystack.lowercase()
    val forms = linkedSetOf<DosageFormFilter>()
    if (Regex("قطره|drop|قطره‌چکان").containsMatchIn(text)) forms.add(DosageFormFilter.DROPS)
    if (Regex("شربت|سوسپانسیون|syrup|suspension|محلول خوراکی|oral solution").containsMatchIn(text)) {
      forms.add(DosageFormFilter.SYRUP_SUSPENSION)
    }
    if (Regex("ساشه|پودر|sachet|powder|ors|پلی‌اتیلن").containsMatchIn(text)) {
      forms.add(DosageFormFilter.SACHET_POWDER)
    }
    if (Regex("کرم|پماد|ژل|شامپو|لوسیون|شوینده|خمیردندان|موضعی|cream|ointment|shampoo|lotion|wash").containsMatchIn(text)) {
      forms.add(DosageFormFilter.TOPICAL)
    }
    if (Regex("شیرخشک|formula|ببلاک|آپتامیل|نان|سوپرامیل|گیگوز|بیومیل|اپتامیل").containsMatchIn(text)) {
      forms.add(DosageFormFilter.FORMULA)
    }
    return forms
  }

  fun matchesDosageFormFilter(haystack: String, filter: DosageFormFilter): Boolean {
    if (filter == DosageFormFilter.ALL) return true
    return filter in classifyDosageForms(haystack)
  }

  fun extractVariantDifferentiators(haystack: String): List<VariantDifferentiatorBadge> {
    val lower = haystack.lowercase()
    val result = mutableListOf<VariantDifferentiatorBadge>()
    val seen = mutableSetOf<String>()

    fun add(code: String, labelFa: String, caution: Boolean) {
      if (seen.add(code)) result.add(VariantDifferentiatorBadge(code, labelFa, caution))
    }

    if (Regex("\\bforte\\b|فورت").containsMatchIn(lower)) {
      add("forte", "مدل Forte (غلظت متفاوت از ساده)", true)
    }
    if (Regex("\\bplus\\b|پلاس").containsMatchIn(lower)) {
      add("plus", "مدل Plus (ترکیب تکمیلی)", true)
    }
    if (Regex("بدون قند|sugar[\\s-]?free|فاقد قند").containsMatchIn(lower)) {
      add("sugar_free", "بدون قند", false)
    }
    if (Regex("قطره|drop").containsMatchIn(lower)) {
      add("form_drops", "شکل: قطره", false)
    }
    if (Regex("سوسپانسیون|suspension").containsMatchIn(lower)) {
      add("form_suspension", "شکل: سوسپانسیون", false)
    } else if (Regex("شربت|syrup").containsMatchIn(lower)) {
      add("form_syrup", "شکل: شربت", false)
    }
    if (Regex("ساشه|sachet").containsMatchIn(lower)) {
      add("form_sachet", "شکل: ساشه", false)
    }
    if (Regex("مرحله\\s*[۱1]|stage\\s*1|ببلاک\\s*[۱1]|آپتامیل\\s*[۱1]|نان\\s*[۱1]").containsMatchIn(lower)) {
      add("stage_1", "مرحله ۱ (شروع)", true)
    }
    if (Regex("مرحله\\s*[۲2]|stage\\s*2|سوپرامیل\\s*[۲2]|ببلاک\\s*[۲2]|آپتامیل\\s*[۲2]|نان\\s*[۲2]").containsMatchIn(lower)) {
      add("stage_2", "مرحله ۲ (پیگیری)", true)
    }
    if (Regex("مرحله\\s*[۳3]|stage\\s*3|ببلاک\\s*[۳3]|آپتامیل\\s*[۳3]|نان\\s*[۳3]").containsMatchIn(lower)) {
      add("stage_3", "مرحله ۳ (رشد)", true)
    }
    if (Regex("\\b(ar|anti[\\s-]?reflux)\\b|ضد\\s*رفلاکس").containsMatchIn(lower)) {
      add("formula_ar", "فرمول تخصصی AR", true)
    }
    if (Regex("\\b(lf|lactose[\\s-]?free)\\b|بدون لاکتوز").containsMatchIn(lower)) {
      add("formula_lf", "فرمول تخصصی LF (بدون لاکتوز)", true)
    }
    if (Regex("\\bha\\b|هایپوآلرژنیک|هیدرولیز").containsMatchIn(lower)) {
      add("formula_ha", "فرمول تخصصی HA", true)
    }
    if (Regex("pepti|پپتی").containsMatchIn(lower)) {
      add("formula_pepti", "فرمول تخصصی Pepti", true)
    }
    if (Regex("comfort|کامفورت").containsMatchIn(lower)) {
      add("formula_comfort", "فرمول تخصصی Comfort", true)
    }

    val concRegex = Regex("\\b\\d+(?:\\.\\d+)?\\s*(?:mg|mcg|µg|iu|g)\\s*/\\s*(?:\\d+(?:\\.\\d+)?\\s*)?(?:ml|mL|میلی‌لیتر)\\b", RegexOption.IGNORE_CASE)
    concRegex.findAll(haystack)
      .map { it.value.replace(Regex("\\s+"), " ").trim() }
      .distinct()
      .take(2)
      .forEachIndexed { idx, conc ->
        add("conc_$idx", "غلظت گزارش‌شده: $conc", true)
      }

    return result
  }

  fun resolveAssetProvenance(
    productIdOrSlug: String,
    hasEducationalDrawable: Boolean = false,
  ): AssetProvenanceBadge {
    val verifiedAssetId = VERIFIED_PACKAGING_IDS[productIdOrSlug]
    if (verifiedAssetId != null) {
      return AssetProvenanceBadge(
        kind = AssetProvenanceKind.VERIFIED_PACKAGING,
        labelFa = "بسته‌بندی اصلی تأییدشده",
        detailFa = "تطبیق‌شده در ثبت مرکزی تصاویر با اثرانگشت SHA-256 — نام و غلظت بطری خود را جداگانه بررسی کنید.",
        assetId = verifiedAssetId,
      )
    }
    val pendingAssetId = PENDING_LOCKED_IDS[productIdOrSlug]
    if (pendingAssetId != null) {
      return AssetProvenanceBadge(
        kind = AssetProvenanceKind.PENDING_VERIFICATION,
        labelFa = "در انتظار تأیید تصویر",
        detailFa = "تصویر بسته‌بندی اصلی هنوز تأیید نشده است؛ به متن نام و غلظت بسنده کنید.",
        assetId = pendingAssetId,
      )
    }
    if (hasEducationalDrawable) {
      return AssetProvenanceBadge(
        kind = AssetProvenanceKind.EDUCATIONAL_ILLUSTRATION,
        labelFa = "تصویر آموزشی",
        detailFa = "تصویر آموزشی جهت آشنایی با دسته محصول است و جایگزین تطبیق برچسب بسته‌بندی واقعی نیست.",
        assetId = null,
      )
    }
    return AssetProvenanceBadge(
      kind = AssetProvenanceKind.PENDING_VERIFICATION,
      labelFa = "در انتظار تأیید تصویر",
      detailFa = "مرجع تصویری بسته‌بندی اصلی این محصول هنوز ثبت یا تأیید نشده است.",
      assetId = null,
    )
  }
}
