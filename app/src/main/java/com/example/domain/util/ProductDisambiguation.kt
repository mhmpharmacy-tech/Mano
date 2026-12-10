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
  // Mirrors the SHA-256 verified active packaging entries in src/data/catalog-review/central-asset-registry.json
  private val VERIFIED_PACKAGING_IDS: Map<String, String> =
    mapOf(
      // Existing 6 verified supplement packshots
      "supp_iron_sideral" to "asset-sideral-gocce-pack",
      "var_iron_sideral" to "asset-sideral-gocce-pack",
      "var_iron_liposofer_forte" to "asset-liposofer-forte-pack",
      "var_iron_irofix_syrup" to "asset-irofix-syrup-150-pack",
      "var_iron_vitaglobin_tonic" to "asset-vitaglobin-tonic-200-pack",
      "var_multi_vivakids_drops" to "asset-vivakids-multivitamin-drops-30-pack",
      "var_multi_fefol_kids_immunity" to "asset-fefol-kids-immunity-120-pack",
      // Vitamins (5)
      "var_vit_ad_camvit" to "asset-camvit-ad-drops-30-pack",
      "var_vit_ad_vivakids" to "asset-vivakids-ad-drops-30-pack",
      "var_vit_ad_eurhovital" to "asset-eurhovital-ad-drops-30-pack",
      "var_vit_d3_dearbear" to "asset-dearbear-vitd3-gummies-60-pack",
      "var_vit_adc_vitane_kidsplus" to "asset-vitane-kids-plus-adc-30-pack",
      // Iron (3)
      "var_iron_felip_fort" to "asset-hihealth-felip-fort-children-pack",
      "var_iron_adzofer" to "asset-bsk-adzofer-drops-30-pack",
      "var_iron_liposofer_multi" to "asset-bsk-liposofer-multi-drops-30-pack",
      // Multivitamin, Zinc, Calcium & Growth (10)
      "var_multi_mim_zinc" to "asset-mimorange-liquid-200-pack",
      "var_zinc_sulfate_syrup" to "asset-razak-zinc-sulfate-5mg-120-pack",
      "var_multi_eurhovital_babyjuice" to "asset-eurhovital-babyjuice-drops-30-pack",
      "var_multi_pediabest_syrup" to "asset-pediabest-multivitamin-syrup-150-pack",
      "var_multi_dearbear_gummies" to "asset-dearbear-multivitamin-gummies-60-pack",
      "var_zinc_quatrekids_drops" to "asset-quatrekids-folate-zinc-c-drops-30-pack",
      "var_calc_coral_citrate" to "asset-coral-citrate-calcium-d3-180-pack",
      "var_calc_osteocare_liquid" to "asset-vitabiotics-osteocare-liquid-pack",
      "var_growth_argitall_syrup" to "asset-healthaid-argitall-syrup-250-pack",
      "var_growth_smartymax_arginine" to "asset-smartymax-arginine-lysine-150-pack",
      // Probiotics (3)
      "var_prob_yomogi_caps" to "asset-yomogi-250mg-20-caps-pack",
      "var_prob_wellgut_eczema" to "asset-prozist-wellgut-eczema-pack",
      "var_prob_wellgut_gg" to "asset-prozist-wellgut-gg-pack",
      // Omega-3 (3)
      "var_omega3_syrup" to "asset-pediabest-omega3-150-pack",
      "var_omega3_eurhovital_kids_zink" to "asset-eurhovital-omega3-zink-kids-200-pack",
      "var_omega3_liposomeg" to "asset-novahealth-liposomeg-omega3-120-pack",
      // Hygiene & Skin (9)
      "hyg_irox_sweet_sleep" to "asset-irox-sweet-sleep-shampoo-pack",
      "hyg_irox_body_lotion_100" to "asset-irox-baby-body-lotion-100-pack",
      "hyg_matilda_gentle_shampoo" to "asset-matilda-baby-gentle-shampoo-200-pack",
      "hyg_misswake_kids_toothpaste" to "asset-misswake-kids-toothpaste-strawberry-pack",
      "hyg_hydroderm_sunblock_cream" to "asset-hydroderm-children-sunblock-spf30-pack",
      "hyg_hydroderm_sunblock_spray" to "asset-hydroderm-baby-sunblock-spray-spf30-pack",
      "hyg_matilda_sun_rollon" to "asset-matilda-baby-sun-rollon-spf50-pack",
      "hyg_ardene_solaris_kids" to "asset-ardene-solaris-kids-spf50-100-pack",
      "hyg_matilda_atopic_cleansing" to "asset-matilda-atopic-cleansing-cream-200-pack",
      // Infant Formula Stages (5 + legacy alias)
      "biomil-plus-1" to "asset-biomil-plus-1-pack",
      "aptamil-2" to "asset-aptamil-2-pack",
      "supramil-2" to "asset-supramil-2-pack",
      "formula_supramil_2" to "asset-supramil-2-pack",
      "aptakid-3-plus" to "asset-aptakid-3-plus-pack",
      "truevital-3" to "asset-truevital-3-pack",
      // Baby Cereals (8)
      "cerelac-rice" to "asset-cerelac-rice-pack",
      "cerelac-almond" to "asset-cerelac-almond-pack",
      "truevital-cereal-rice-milk" to "asset-truevital-cereal-rice-milk-pack",
      "cerelac-wheat" to "asset-cerelac-wheat-pack",
      "cerelac-wheat-apple" to "asset-cerelac-wheat-apple-pack",
      "cerelac-wheat-honey" to "asset-cerelac-wheat-honey-pack",
      "cerelac-multigrain-fruits" to "asset-cerelac-multigrain-fruits-pack",
      "cerelac-nutribiscuit-wheat" to "asset-cerelac-nutribiscuit-wheat-pack",
      // Pediatric OTC & Rx Packaging Reference (7)
      "zingavish-syrup" to "asset-zingavish-syrup-120-pack",
      "goldaru-tussian-kids" to "asset-goldaru-tussian-kids-60-pack",
      "pediabest-colic-drops" to "asset-pediabest-colic-drops-30-pack",
      "vitaviva-melatonight" to "asset-vitaviva-melatonight-drops-30-pack",
      "restanex-mometasone-spray" to "asset-restanex-mometasone-spray-20-pack",
      "hydrocortisone-1-ointment" to "asset-hydrocortisone-1-ointment-15g-pack",
      "cetadin-dc-solution" to "asset-cetadin-dc-solution-200-pack",
    )

  private val WATERMARK_QUARANTINED_IDS: Map<String, String> =
    mapOf(
      "supp_iron_ferrofort" to "asset-quarantine-ferrofort-baby-daroo",
      "var_iron_ferrofort" to "asset-quarantine-ferrofort-baby-daroo",
      "supp_iron_pediabest" to "asset-quarantine-pediabest-darutamin",
      "var_iron_pediabest" to "asset-quarantine-pediabest-darutamin",
    )

  private val PENDING_LOCKED_IDS: Map<String, String> =
    mapOf(
      "formula_bebelac_3" to "asset-pending-bebelac-3",
      "bebelac-3" to "asset-pending-bebelac-3",
      "biogaia-protectis-baby" to "asset-pending-biogaia-protectis",
      "var_vit_ad_drops" to "asset-pending-var_vit_ad_drops",
      "var_vit_d3_drops" to "asset-pending-var_vit_d3_drops",
      "supp_vitd_danavid" to "asset-pending-var_vit_d3_drops",
      "var_iron_liposofer" to "asset-pending-var_iron_liposofer",
      "supp_iron_liposofer" to "asset-pending-var_iron_liposofer",
      "var_iron_feroglobin" to "asset-pending-var_iron_feroglobin",
      "supp_iron_ferroglobin" to "asset-pending-var_iron_feroglobin",
      "var_multi_pediabest_drops" to "asset-pending-var_multi_pediabest_drops",
      "var_multi_adzir" to "asset-pending-var_multi_adzir",
      "var_multi_sanostol" to "asset-pending-var_multi_sanostol",
      "var_prob_pedilact" to "asset-pending-var_prob_pedilact",
      "supp_prob_pedilact" to "asset-pending-var_prob_pedilact",
      "var_prob_prokid_drop" to "asset-pending-var_prob_prokid_drop",
      "var_prob_biokid" to "asset-pending-var_prob_biokid",
      "var_prob_prokid_kidilact_sachet" to "asset-pending-var_prob_prokid_kidilact_sachet",
      "hyg_irox_diaper" to "asset-pending-hyg_irox_diaper",
      "hyg_diaper_irox" to "asset-pending-hyg_irox_diaper",
      "hyg_ardene_diaper" to "asset-pending-hyg_ardene_diaper",
      "hyg_hydroderm_diaper" to "asset-pending-hyg_hydroderm_diaper",
      "hyg_firooz_shampoo" to "asset-pending-hyg_firooz_shampoo",
      "hyg_bath_firooz" to "asset-pending-hyg_firooz_shampoo",
      "hyg_hydroderm_wash" to "asset-pending-hyg_hydroderm_wash",
      "hyg_babyfirst_wash" to "asset-pending-hyg_babyfirst_wash",
      "hyg_firooz_toothpaste" to "asset-pending-hyg_firooz_toothpaste",
      "hyg_seagull_toothpaste" to "asset-pending-hyg_seagull_toothpaste",
      "hyg_saline_drops" to "asset-pending-hyg_saline_drops",
      "hyg_saline_spray" to "asset-pending-hyg_saline_spray",
      "hyg_firooz_bottle_wash" to "asset-pending-hyg_firooz_bottle_wash",
      "hyg_babyfirst_bottle_wash" to "asset-pending-hyg_babyfirst_bottle_wash",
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

  private val REGISTERED_MEDICATION_EDUCATIONAL_DISCLOSURES: Map<String, String> =
    mapOf(
      "acetaminophen-pediatric" to "تصویر آموزشی جهت آشنایی با گروه استامینوفن کودکان است؛ غلظت قطره (۱۰۰ mg/mL) و شربت (۱۲۰ mg/5mL) را همیشه روی بطری واقعی تطبیق دهید.",
      "ibuprofen-pediatric" to "تصویر آموزشی سوسپانسیون ایبوپروفن کودکان است؛ غلظت بطری واقعی (۱۰۰ یا ۲۰۰ mg/5mL) را پیش از کشیدن با سرنگ بررسی کنید.",
      "ors-oral-rehydration" to "تصویر آموزشی ساشه ORS است؛ حجم دقیق آب جوشیده سردشده (۲۵۰ mL یا ۱ لیتر) را روی بسته واقعی خود بخوانید.",
      "otc-cough-cold-caution" to "تصویر آموزشی گروه هشدار شربت‌های سرماخوردگی و سرفه کودکان است و توصیه به مصرف خودسرانه محسوب نمی‌شود.",
      "antibiotic-suspensions-pediatric" to "تصویر آموزشی گروه سوسپانسیون‌های آنتی‌بیوتیک نسخه‌ای است؛ نوع آنتی‌بیوتیک، شرایط یخچالی و طول دوره را فقط از روی نسخه و برچسب بطری تطبیق دهید.",
      "cetirizine-antihistamine-pediatric" to "تصویر آموزشی گروه شربت/قطره آنتی‌هیستامین کودکان است؛ نام ژنریک و حداقل سن مجاز روی بطری خود را بررسی کنید.",
      "saline-nasal-drops-spray" to "تصویر آموزشی سرم سدیم کلراید ۰٫۹٪ بینی است؛ مطمئن شوید روی بطری فقط Sodium Chloride 0.9% درج شده و داروی ضداحتقان ندارد.",
      "simethicone-dimethicone-drops" to "تصویر آموزشی قطره ضدنفخ سایمتیکون است؛ هرگز با قطره‌های ضداسپاسم ممنوع زیر ۶ ماه مانند دی‌سیکلومین اشتباه نشود.",
      "vitamin-d3-iron-drops" to "تصویر نمونه گروه قطره‌های ویتامین D3 و آهن است؛ میزان IU و mg آهن المنتال هر برند ایرانی روی بطری متفاوت است.",
      "topical-zinc-vs-steroid-cream" to "تصویر نمونه کرم محافظ پوستی (زینک اکساید) است و جایگزین برچسب پمادهای نسخه‌ای کورتونی یا ضدقارچ نیست.",
    )

  private val MEDICATION_CANONICAL_SLUG_ALIASES: Map<String, String> =
    mapOf(
      "ors-pediatric" to "ors-oral-rehydration",
      "amoxicillin-suspension" to "antibiotic-suspensions-pediatric",
      "cetirizine-pediatric" to "cetirizine-antihistamine-pediatric",
      "iron-vitamin-d-drops" to "vitamin-d3-iron-drops",
    )

  fun resolveAssetProvenance(
    productIdOrSlug: String,
    hasEducationalDrawable: Boolean = false,
  ): AssetProvenanceBadge {
    val canonicalKey = MEDICATION_CANONICAL_SLUG_ALIASES[productIdOrSlug] ?: productIdOrSlug
    val verifiedAssetId = VERIFIED_PACKAGING_IDS[canonicalKey]
    if (verifiedAssetId != null) {
      return AssetProvenanceBadge(
        kind = AssetProvenanceKind.VERIFIED_PACKAGING,
        labelFa = "بسته‌بندی اصلی تأییدشده",
        detailFa = "تصویر بسته‌بندی اصلی بررسی و تأیید شده است — نام و غلظت روی بطری خود را جداگانه بررسی کنید.",
        assetId = verifiedAssetId,
      )
    }
    val quarantinedAssetId = WATERMARK_QUARANTINED_IDS[canonicalKey]
    if (quarantinedAssetId != null) {
      return AssetProvenanceBadge(
        kind = AssetProvenanceKind.PENDING_VERIFICATION,
        labelFa = "بدون تصویر بسته",
        detailFa = "تصویر قبلی به دلیل وجود واترمارک فروشگاهی نمایش داده نمی‌شود؛ مشخصات را از روی برچسب بسته بخوانید.",
        assetId = quarantinedAssetId,
      )
    }
    val pendingAssetId = PENDING_LOCKED_IDS[canonicalKey]
    if (pendingAssetId != null) {
      return AssetProvenanceBadge(
        kind = AssetProvenanceKind.PENDING_VERIFICATION,
        labelFa = "بدون تصویر بسته",
        detailFa = "تصویر اختصاصی این بسته هنوز ثبت نشده است؛ به متن نام و غلظت روی جعبه بسنده کنید.",
        assetId = pendingAssetId,
      )
    }
    val registeredMedDisclosure = REGISTERED_MEDICATION_EDUCATIONAL_DISCLOSURES[canonicalKey]
    if (registeredMedDisclosure != null && hasEducationalDrawable) {
      return AssetProvenanceBadge(
        kind = AssetProvenanceKind.EDUCATIONAL_ILLUSTRATION,
        labelFa = "تصویر آموزشی",
        detailFa = registeredMedDisclosure,
        assetId = canonicalKey,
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
      labelFa = "بدون تصویر بسته",
      detailFa = "تصویر اختصاصی بسته‌بندی این محصول هنوز ثبت نشده است؛ برچسب واقعی بسته را بررسی کنید.",
      assetId = null,
    )
  }
}
