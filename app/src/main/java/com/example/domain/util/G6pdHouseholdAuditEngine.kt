package com.example.domain.util

import android.content.Context

enum class G6pdHouseholdCategory(val id: String, val labelFa: String) {
  FOOD_LEGUME("food_legume", "خوراکی و حبوبات"),
  HOUSEHOLD_CHEMICAL("household_chemical", "مواد شیمیایی منزل"),
  COSMETIC_TOPICAL("cosmetic_topical", "آرایشی و پوستی"),
  HERBAL_TRADITIONAL("herbal_traditional", "گیاهی و عطاری"),
}

enum class G6pdHouseholdRiskLevel(val codeEn: String) {
  STRICT_AVOID("STRICT AVOID"),
  CAUTION_VERIFY("CHECK LABEL"),
  USUALLY_TOLERATED("USUALLY TOLERATED"),
  UNKNOWN_REQUIRE_REVIEW("UNKNOWN / VERIFY"),
}

data class G6pdHouseholdTriggerEntry(
  val id: String,
  val category: G6pdHouseholdCategory,
  val nameFa: String,
  val nameEn: String,
  val aliases: List<String>,
  val riskLevel: G6pdHouseholdRiskLevel,
  val badgeFa: String,
  val guidanceFa: String,
  val saferAlternativeFa: String,
  val citationFa: String,
)

data class G6pdHouseholdScanResult(
  val query: String,
  val matchedEntries: List<G6pdHouseholdTriggerEntry>,
  val riskLevel: G6pdHouseholdRiskLevel,
  val headlineFa: String,
  val badgeFa: String,
  val guidanceFa: String,
  val saferAlternativeFa: String,
  val citationFa: String,
)

enum class HomeAuditItemState(val id: String, val labelFa: String) {
  UNAUDITED("unaudited", "بررسی‌نشده"),
  CLEARED("cleared", "ایمن شد"),
  TRIGGER_PRESENT("trigger_present", "در منزل هست"),
}

data class HomeAuditChecklistItem(
  val id: String,
  val category: G6pdHouseholdCategory,
  val roomLabelFa: String,
  val titleFa: String,
  val detailFa: String,
)

enum class HomeReadinessStatus {
  ACTION_REQUIRED,
  READY,
  IN_PROGRESS,
  UNAUDITED,
}

data class HomeReadinessSummary(
  val totalCount: Int,
  val clearedCount: Int,
  val presentTriggerCount: Int,
  val unauditedCount: Int,
  val status: HomeReadinessStatus,
  val heroBadgeLabelFa: String,
  val modalHeadlineFa: String,
  val progressFraction: Float,
)

/**
 * 100% deterministic, offline, Gemini-independent G6PD Household & Food Audit Engine.
 * Covers foods/legumes, home chemicals, cosmetics/topicals, and herbal/attari products,
 * with strict fail-closed UNKNOWN_REQUIRE_REVIEW handling for unrecognized queries.
 */
object G6pdHouseholdAuditEngine {
  private const val PREFS_NAME = "mano_g6pd_household_audit_prefs"
  private const val PREFS_KEY_PREFIX = "audit_state_"

  val QUICK_SCAN_CHIPS_FA: List<String> = listOf(
    "باقلا و باقلاپلو",
    "فلافل / آرد باقلا",
    "نفتالین",
    "حنا",
    "منتول / ویکس",
    "عدس و نخود",
    "تونیک کینین",
    "دمنوش عطاری",
  )

  val ENTRIES: List<G6pdHouseholdTriggerEntry> = listOf(
    G6pdHouseholdTriggerEntry(
      id = "fava_beans",
      category = G6pdHouseholdCategory.FOOD_LEGUME,
      nameFa = "باقلا (تازه، پخته، خشک، باقلاپلو و گرده)",
      nameEn = "Fava Beans (Vicia faba)",
      aliases = listOf("باقلا", "باقالی", "باقالا", "باقلاپلو", "باقالاپلو", "باقلا قاتق", "fava", "broad bean", "vicia faba"),
      riskLevel = G6pdHouseholdRiskLevel.STRICT_AVOID,
      badgeFa = "اجتناب اکید — محرک اصلی",
      guidanceFa = "باقلا (تازه، پخته، خشک، منجمد یا گرده مزرعه) شایع‌ترین عامل حمله همولیز حاد در کودکان ایرانی مبتلا به فاویسم است. مصرف باقلا توسط مادر شیرده نیز می‌تواند باعث همولیز در نوزاد شود.",
      saferAlternativeFa = "حذف کامل باقلا از آشپزخانه و فریزر؛ استفاده از عدس، لوبیا یا نخود در صورت نبود حساسیت غذایی جداگانه.",
      citationFa = "WHO G6PD Clinical Guidance · AAP / UpToDate Pediatrics",
    ),
    G6pdHouseholdTriggerEntry(
      id = "fava_flour_falafel",
      category = G6pdHouseholdCategory.FOOD_LEGUME,
      nameFa = "فلافل، سس‌ها و محصولات حاوی آرد باقلا",
      nameEn = "Falafel & Foods Containing Fava Bean Flour",
      aliases = listOf("فلافل", "آرد باقلا", "پروتئین باقلا", "پودر فلافل", "falafel", "fava flour", "broad bean flour"),
      riskLevel = G6pdHouseholdRiskLevel.CAUTION_VERIFY,
      badgeFa = "بررسی دقیق برچسب مواد",
      guidanceFa = "برخی فلافل‌های آماده، اسنک‌ها، نان‌های بدون گلوتن و محصولات پروتئینی گیاهی حاوی آرد یا پروتئین باقلا هستند. بدون اطمینان کامل از نبودن باقلا در ترکیبات مصرف نشود.",
      saferAlternativeFa = "تهیه خانگی فلافل صرفاً با نخود خالص و مطالعه برچسب محصولات بسته‌بندی پیش از خرید.",
      citationFa = "UpToDate Pediatric G6PD Prevention · Clinical Nutrition Guidance",
    ),
    G6pdHouseholdTriggerEntry(
      id = "quinine_tonic",
      category = G6pdHouseholdCategory.FOOD_LEGUME,
      nameFa = "نوشیدنی تونیک حاوی کینین (Tonic Water)",
      nameEn = "Quinine-Containing Tonic Water",
      aliases = listOf("تونیک", "کینین", "آب تونیک", "tonic", "tonic water", "quinine", "bitter lemon"),
      riskLevel = G6pdHouseholdRiskLevel.CAUTION_VERIFY,
      badgeFa = "احتیاط — پرهیز در کودک",
      guidanceFa = "نوشیدنی‌های تونیک و برخی نوشابه‌های تلخ حاوی کینین هستند که در منابع کلاسیک فاویسم با احتیاط بررسی می‌شود و اصولاً برای کودکان توصیه نمی‌شوند.",
      saferAlternativeFa = "آب ساده، دوغ کم‌نمک خانگی یا آبمیوه طبیعی رقیق‌شده مناسب سن کودک.",
      citationFa = "WHO / UpToDate G6PD Dietary Precautions",
    ),
    G6pdHouseholdTriggerEntry(
      id = "vitamin_c_megadose_drink",
      category = G6pdHouseholdCategory.FOOD_LEGUME,
      nameFa = "نوشیدنی یا قرص جوشان با مگادوز ویتامین C",
      nameEn = "High-Dose Ascorbic Acid / Effervescent Vitamin C",
      aliases = listOf("ویتامین c", "ویتامین سی", "قرص جوشان", "اسکوربیک اسید", "vitamin c", "ascorbic", "megadose"),
      riskLevel = G6pdHouseholdRiskLevel.CAUTION_VERIFY,
      badgeFa = "پرهیز از دوز بالا (مگادوز)",
      guidanceFa = "ویتامین C موجود در میوه‌ها و تغذیه روزمره بی‌خطر است، اما قرص‌های جوشان و مکمل‌های دوز بالای ویتامین C می‌توانند استرس اکسیداتیو و همولیز ایجاد کنند.",
      saferAlternativeFa = "تأمین ویتامین C از میوه و سبزیجات طبیعی و پرهیز از مکمل دوز بالا بدون تجویز پزشک.",
      citationFa = "UpToDate G6PD Management · NIH ODS",
    ),
    G6pdHouseholdTriggerEntry(
      id = "other_legumes_lentils",
      category = G6pdHouseholdCategory.FOOD_LEGUME,
      nameFa = "عدس، نخود، لوبیا، ماش و نخودفرنگی (سایر حبوبات)",
      nameEn = "Lentils, Chickpeas, Common Beans & Peas",
      aliases = listOf("عدس", "نخود", "لوبیا", "ماش", "لپه", "نخودفرنگی", "حبوبات", "lentil", "chickpea", "bean", "pea"),
      riskLevel = G6pdHouseholdRiskLevel.USUALLY_TOLERATED,
      badgeFa = "معمولاً قابل تحمل (غیرباقلا)",
      guidanceFa = "بر پایه راهنماهای AAP و UpToDate، محرک قطعی فاویسم فقط «باقلا (Vicia faba)» است و سایر حبوبات مانند عدس، نخود، لوبیا و ماش معمولاً برای کودکان فاویسم قابل تحمل هستند (مگر آلرژی جداگانه یا ترکیب شدن با آرد باقلا).",
      saferAlternativeFa = "در محصولات حبوبات آماده یا رستورانی مطمئن شوید باقلا یا آرد باقلا اضافه نشده باشد.",
      citationFa = "AAP Pediatrics · UpToDate G6PD Dietary Evidence",
    ),
    G6pdHouseholdTriggerEntry(
      id = "soy_blueberry_diet",
      category = G6pdHouseholdCategory.FOOD_LEGUME,
      nameFa = "سویا و بلوبری در مصرف غذایی معمول",
      nameEn = "Dietary Soy & Blueberries (Usual Portions)",
      aliases = listOf("سویا", "شیر سویا", "بلوبری", "soy", "soya", "blueberry"),
      riskLevel = G6pdHouseholdRiskLevel.USUALLY_TOLERATED,
      badgeFa = "معمولاً قابل تحمل در غذای معمول",
      guidanceFa = "شواهد بالینی معتبری مبنی بر همولیز ناشی از مصرف غذایی معمول سویا یا بلوبری وجود ندارد؛ با این حال از مکمل‌ها یا عصاره‌های غلیظ بدون نظر پزشک خودداری کنید.",
      saferAlternativeFa = "در صورت سابقه حساسیت فردی کودک یا مصرف فرآورده‌های صنعتی، برچسب ترکیبات را بررسی کنید.",
      citationFa = "UpToDate G6PD Evidence Review · G6PD Deficiency Association",
    ),
    G6pdHouseholdTriggerEntry(
      id = "naphthalene_mothballs",
      category = G6pdHouseholdCategory.HOUSEHOLD_CHEMICAL,
      nameFa = "نفتالین و قرص ضدبید لباس",
      nameEn = "Naphthalene Mothballs",
      aliases = listOf("نفتالین", "قرص نفتالین", "ضد بید", "ضدبید", "قرص کمد", "naphthalene", "mothball"),
      riskLevel = G6pdHouseholdRiskLevel.STRICT_AVOID,
      badgeFa = "اجتناب اکید — محرک خانگی",
      guidanceFa = "استنشاق بخار نفتالین یا تماس پوستی با پتو و لباس‌های نگهداری‌شده با نفتالین از خطرناک‌ترین عوامل همولیز شدید در نوزادان و کودکان مبتلا به فاویسم است.",
      saferAlternativeFa = "حذف کامل نفتالین از منزل و شست‌وشو و هوادهی کامل لباس‌ها و پتوهای انباری پیش از استفاده.",
      citationFa = "AAP Pediatrics · WHO G6PD Prevention",
    ),
    G6pdHouseholdTriggerEntry(
      id = "paradichlorobenzene_deodorizer",
      category = G6pdHouseholdCategory.HOUSEHOLD_CHEMICAL,
      nameFa = "بوگیرهای شیمیایی کمد و سرویس (پارادی‌کلروبنزن)",
      nameEn = "Paradichlorobenzene Blocks & Deodorizers",
      aliases = listOf("بوگیر", "پارادی کلروبنزن", "بوگیر سرویس", "قرص سرویس", "paradichlorobenzene", "deodorizer", "moth cake"),
      riskLevel = G6pdHouseholdRiskLevel.STRICT_AVOID,
      badgeFa = "اجتناب اکید — بخار همولیتیک",
      guidanceFa = "قرص‌های بوگیر و ضدبید شیمیایی جایگزین نفتالین (حاوی پارادی‌کلروبنزن) نیز در کودکان مبتلا به فاویسم خطر همولیز و مسمومیت دارند و نباید در منزل کودک استفاده شوند.",
      saferAlternativeFa = "تهویه طبیعی، شست‌وشوی منظم و کیسه‌های دربسته خشک بدون قرص شیمیایی.",
      citationFa = "Pediatric Toxicology · AAP Environmental Safety",
    ),
    G6pdHouseholdTriggerEntry(
      id = "methylene_blue_dye",
      category = G6pdHouseholdCategory.HOUSEHOLD_CHEMICAL,
      nameFa = "رنگ‌ها و محلول‌های حاوی متیلن بلو یا تولوئیدین بلو",
      nameEn = "Methylene Blue / Toluidine Blue Dyes",
      aliases = listOf("متیلن بلو", "تولوئیدین بلو", "جوهر متیلن", "methylene blue", "toluidine blue", "aniline dye"),
      riskLevel = G6pdHouseholdRiskLevel.STRICT_AVOID,
      badgeFa = "اجتناب اکید — پرخطر CPIC",
      guidanceFa = "متیلن بلو و تولوئیدین بلو (در برخی رنگدانه‌ها یا محلول‌های ضدعفونی آکواریوم/آزمایشگاهی) خطر بالای همولیز حاد در کمبود G6PD دارند و باید کاملاً دور از دسترس کودک باشند.",
      saferAlternativeFa = "نگهداری ایمن خارج از دسترس کودک و استفاده نکردن از محلول‌های رنگی ناشناخته.",
      citationFa = "CPIC 2023 (doi:10.1002/cpt.2735)",
    ),
    G6pdHouseholdTriggerEntry(
      id = "pesticide_solvent_fumes",
      category = G6pdHouseholdCategory.HOUSEHOLD_CHEMICAL,
      nameFa = "حشره‌کش‌ها، اسپری‌های قوی و بخار رنگ/تینر",
      nameEn = "Insecticides, Pesticides & Paint Solvents",
      aliases = listOf("حشره کش", "حشره‌کش", "سمپاشی", "سم پاشی", "تینر", "رنگ ساختمانی", "insecticide", "pesticide", "solvent"),
      riskLevel = G6pdHouseholdRiskLevel.CAUTION_VERIFY,
      badgeFa = "احتیاط — پرهیز از تماس و بخار",
      guidanceFa = "برخی حلال‌ها و سموم خانگی می‌توانند استرس اکسیداتیو و تحریک تنفسی شدید در کودک ایجاد کنند؛ کودک نباید در محیط سم‌پاشی یا رنگ‌آمیزی حضور داشته باشد.",
      saferAlternativeFa = "توری پنجره، تهویه کامل محیط و خارج کردن کودک تا رفع کامل بو و بخارات شیمیایی.",
      citationFa = "AAP Pediatric Environmental Health",
    ),
    G6pdHouseholdTriggerEntry(
      id = "henna_topical",
      category = G6pdHouseholdCategory.COSMETIC_TOPICAL,
      nameFa = "حنا، حنای هندی و تاتوی موقت حنا",
      nameEn = "Henna (Lawsonia inermis)",
      aliases = listOf("حنا", "حنای هندی", "حنای سیاه", "تاتو حنا", "henna", "lawsone"),
      riskLevel = G6pdHouseholdRiskLevel.STRICT_AVOID,
      badgeFa = "اجتناب اکید — جذب پوستی خطرناک",
      guidanceFa = "ماده «لوسون» موجود در حنا از طریق پوست نوزاد و کودک جذب می‌شود و موارد متعددی از همولیز حاد شدید و زردی تهدیدکننده حیات پس از حناگذاری در کودکان G6PD گزارش شده است.",
      saferAlternativeFa = "هرگز از حنا یا رنگ‌های پوستی سنتی روی پوست، دست، پا یا موی کودک مبتلا به فاویسم استفاده نکنید.",
      citationFa = "UpToDate · Pediatric Hematology Case Reviews",
    ),
    G6pdHouseholdTriggerEntry(
      id = "menthol_camphor_rub",
      category = G6pdHouseholdCategory.COSMETIC_TOPICAL,
      nameFa = "پماد و روغن‌های منتول یا کافور (مثل ویکس و اکالیپتوس)",
      nameEn = "Menthol & Camphor Balms / Rubs",
      aliases = listOf("منتول", "کافور", "ویکس", "پماد ویکس", "اکالیپتوس", "پماد سرماخوردگی", "menthol", "camphor", "vicks", "eucalyptus"),
      riskLevel = G6pdHouseholdRiskLevel.CAUTION_VERIFY,
      badgeFa = "احتیاط جدی — اجتناب در نوزاد و کودک",
      guidanceFa = "تماس یا مصرف مقادیر بالای منتول و کافور (در پمادهای سینه، روغن‌های معطر، آبنبات‌های منتول‌دار و برخی خمیردندان‌ها) در کودکان فاویسم با هشدار همولیز همراه است و کافور/ویکس برای کودکان زیر ۲ سال نیز ممنوعیت تنفسی دارد.",
      saferAlternativeFa = "بخور خنک ساده و قطره یا اسپری سدیم کلراید (سرم شست‌وشوی بینی) بدون منتول و کافور.",
      citationFa = "Pediatric G6PD Case Reports · AAP Cough/Cold Safety",
    ),
    G6pdHouseholdTriggerEntry(
      id = "unlabeled_herbal_attari",
      category = G6pdHouseholdCategory.HERBAL_TRADITIONAL,
      nameFa = "دمنوش، عرقیات و ترکیب‌های گیاهی بدون برچسب عطاری",
      nameEn = "Unlabeled Herbal / Traditional Remedies",
      aliases = listOf("عطاری", "دمنوش عطاری", "داروی گیاهی", "ترکیب گیاهی", "شربت گیاهی", "دمنوش", "herbal mix", "attari", "unknown herb", "acalypha"),
      riskLevel = G6pdHouseholdRiskLevel.STRICT_AVOID,
      badgeFa = "اجتناب اکید — ترکیب نامشخص",
      guidanceFa = "فرآورده‌های گیاهی بدون برچسب و ترکیب‌های عطاری ممکن است حاوی ترکیبات اکسیدان (مانند منتول غلیظ، گیاهان محلی همولیززا یا ناخالصی دارویی) باشند و در کودکان فاویسم ایمنی تأییدشده ندارند.",
      saferAlternativeFa = "پرهیز از دادن هرگونه ترکیب گیاهی فله‌ای به کودک و مشورت با پزشک یا داروساز پیش از مصرف.",
      citationFa = "WHO G6PD Guidance · MANO Fail-Closed Safety Rule",
    ),
    G6pdHouseholdTriggerEntry(
      id = "peppermint_concentrated_drop",
      category = G6pdHouseholdCategory.HERBAL_TRADITIONAL,
      nameFa = "عرق نعناع غلیظ، اسانس نعناع و قطره‌های منتول‌دار",
      nameEn = "Concentrated Peppermint Oil / Menthol Drops",
      aliases = listOf("عرق نعناع", "عرق نعنا", "اسانس نعناع", "قطره نعناع", "نعناع فلفلی", "peppermint", "mint oil"),
      riskLevel = G6pdHouseholdRiskLevel.CAUTION_VERIFY,
      badgeFa = "احتیاط — حاوی منتول غلیظ",
      guidanceFa = "اسانس نعناع فلفلی و قطره‌های غلیظ نعناع حاوی منتول بالا هستند که در کودکان مبتلا به فاویسم و به‌ویژه نوزادان توصیه نمی‌شوند.",
      saferAlternativeFa = "برای دل‌درد یا نفخ کودک فقط از روش‌های غیردارویی ایمن یا داروی تأییدشده توسط پزشک استفاده کنید.",
      citationFa = "Pediatric Hematology & Toxicology Reference",
    ),
  )

  val CHECKLIST_ITEMS: List<HomeAuditChecklistItem> = listOf(
    HomeAuditChecklistItem(
      id = "kitchen_fava_free",
      category = G6pdHouseholdCategory.FOOD_LEGUME,
      roomLabelFa = "آشپزخانه و فریزر",
      titleFa = "حذف کامل باقلا (تازه، خشک و منجمد)",
      detailFa = "اطمینان از نبودن باقلا و باقلاپلو در یخچال، فریزر و کابینت منزل.",
    ),
    HomeAuditChecklistItem(
      id = "packaged_fava_flour",
      category = G6pdHouseholdCategory.FOOD_LEGUME,
      roomLabelFa = "مواد غذایی آماده",
      titleFa = "بررسی برچسب فلافل و اسنک‌ها از نظر آرد باقلا",
      detailFa = "کنترل فهرست ترکیبات پودر فلافل، سس‌ها و محصولات پروتئینی گیاهی پیش از مصرف.",
    ),
    HomeAuditChecklistItem(
      id = "breastfeeding_diet",
      category = G6pdHouseholdCategory.FOOD_LEGUME,
      roomLabelFa = "تغذیه مادر شیرده",
      titleFa = "پرهیز مادر شیرده از باقلا (یا عدم شمول)",
      detailFa = "اگر کودک شیر مادر می‌خورد، مادر نباید باقلا مصرف کند؛ در غیر این صورت ایمن علامت بزنید.",
    ),
    HomeAuditChecklistItem(
      id = "closet_no_naphthalene",
      category = G6pdHouseholdCategory.HOUSEHOLD_CHEMICAL,
      roomLabelFa = "کمد و انباری",
      titleFa = "نبودن نفتالین و بوگیر شیمیایی در کمد لباس و پتو",
      detailFa = "بررسی جیب لباس‌های زمستانی، رختخواب مهمان و سرویس بهداشتی از نظر قرص نفتالین یا پارادی‌کلروبنزن.",
    ),
    HomeAuditChecklistItem(
      id = "skin_no_henna",
      category = G6pdHouseholdCategory.COSMETIC_TOPICAL,
      roomLabelFa = "حمام و پوست کودک",
      titleFa = "نبودن حنا، حنای هندی و رنگ پوستی سنتی",
      detailFa = "پرهیز کامل از تماس پوستی حنا و تاتوی موقت حنا با نوزاد و کودک.",
    ),
    HomeAuditChecklistItem(
      id = "topical_no_menthol",
      category = G6pdHouseholdCategory.COSMETIC_TOPICAL,
      roomLabelFa = "کمد آرایشی و سرماخوردگی",
      titleFa = "دور بودن پمادهای منتول/کافور (ویکس) و روغن‌های معطر",
      detailFa = "استفاده نکردن از پمادهای منتول‌دار، کافور و اسانس اکالیپتوس برای کودک.",
    ),
    HomeAuditChecklistItem(
      id = "herbal_cabinet_verified",
      category = G6pdHouseholdCategory.HERBAL_TRADITIONAL,
      roomLabelFa = "کابینت دمنوش و عطاری",
      titleFa = "نبودن ترکیب گیاهی یا دمنوش بدون برچسب عطاری",
      detailFa = "ندادن عرقیات غلیظ نعناع یا ترکیب‌های گیاهی ناشناخته به کودک بدون تأیید پزشک.",
    ),
    HomeAuditChecklistItem(
      id = "family_briefed",
      category = G6pdHouseholdCategory.FOOD_LEGUME,
      roomLabelFa = "اطرافیان و مهدکودک",
      titleFa = "اطلاع‌رسانی فهرست پرهیز فاویسم به خانواده و مهد",
      detailFa = "آگاه کردن پدربزرگ، مادربزرگ، پرستار و مربی از ممنوعیت باقلا، نفتالین، حنا و داروهای همولیتیک.",
    ),
  )

  fun normalize(raw: String): String {
    return raw
      .trim()
      .lowercase()
      .replace('ي', 'ی')
      .replace('ى', 'ی')
      .replace('ك', 'ک')
      .replace(Regex("[\u200c\\s]+"), " ")
  }

  fun entriesForCategory(category: G6pdHouseholdCategory?): List<G6pdHouseholdTriggerEntry> {
    return if (category == null) ENTRIES else ENTRIES.filter { it.category == category }
  }

  fun scanQuery(rawQuery: String, categoryFilter: G6pdHouseholdCategory? = null): G6pdHouseholdScanResult {
    val clean = rawQuery.trim()
    val norm = normalize(clean)
    val pool = entriesForCategory(categoryFilter)

    if (norm.isBlank()) {
      return G6pdHouseholdScanResult(
        query = "",
        matchedEntries = emptyList(),
        riskLevel = G6pdHouseholdRiskLevel.UNKNOWN_REQUIRE_REVIEW,
        headlineFa = "نام خوراکی، شوینده، ماده پوستی یا گیاهی را برای بررسی وارد کنید",
        badgeFa = "آماده پایش",
        guidanceFa = "می‌توانید مواردی مثل باقلاپلو، فلافل، عدس، نفتالین، حنا، پماد ویکس یا دمنوش عطاری را فوراً بررسی کنید.",
        saferAlternativeFa = "برای مرور کامل، از دسته‌بندی‌های زیر استفاده کنید.",
        citationFa = "WHO G6PD Guidance · AAP / UpToDate Pediatrics",
      )
    }

    val exactMatches = pool.filter { entry ->
      val candidates = (listOf(entry.nameFa, entry.nameEn) + entry.aliases).map(::normalize)
      candidates.any { it == norm }
    }

    val matched = exactMatches.ifEmpty {
      pool.filter { entry ->
        val candidates = (listOf(entry.nameFa, entry.nameEn) + entry.aliases).map(::normalize)
        candidates.any { c -> c.length >= 2 && (norm.contains(c) || c.includesToken(norm)) }
      }
    }

    // If filtered out by a specific category pill, check all categories before declaring unknown
    val fallbackAll = if (matched.isEmpty() && categoryFilter != null) {
      ENTRIES.filter { entry ->
        val candidates = (listOf(entry.nameFa, entry.nameEn) + entry.aliases).map(::normalize)
        candidates.any { c -> c == norm || (c.length >= 2 && (norm.contains(c) || c.includesToken(norm))) }
      }
    } else {
      matched
    }

    if (fallbackAll.isNotEmpty()) {
      val sorted = fallbackAll.sortedBy { it.riskLevel.ordinal }
      val primary = sorted.first()
      return G6pdHouseholdScanResult(
        query = clean,
        matchedEntries = sorted,
        riskLevel = primary.riskLevel,
        headlineFa = primary.nameFa,
        badgeFa = primary.badgeFa,
        guidanceFa = primary.guidanceFa,
        saferAlternativeFa = primary.saferAlternativeFa,
        citationFa = primary.citationFa,
      )
    }

    // Strict fail-closed UNKNOWN_REQUIRE_REVIEW
    return G6pdHouseholdScanResult(
      query = clean,
      matchedEntries = emptyList(),
      riskLevel = G6pdHouseholdRiskLevel.UNKNOWN_REQUIRE_REVIEW,
      headlineFa = "«$clean» در فهرست خانگی ثبت نشده — نیازمند بررسی",
      badgeFa = "نامشخص — تأیید لازم است",
      guidanceFa = "نبودن این خوراکی یا محصول در فهرست به‌معنی بی‌خطر بودن قطعی آن نیست. پیش از مصرف، برچسب ترکیبات را از نظر آرد باقلا، منتول/کافور، رنگ‌های مصنوعی یا مواد گیاهی ناشناخته بررسی و با پزشک یا داروساز مشورت کنید.",
      saferAlternativeFa = "در محصولات بسته‌بندی یا ترکیبی، تنها پس از اطمینان از تمام ترکیبات مصرف شود.",
      citationFa = "MANO Fail-Closed Safety Rule · WHO / UpToDate",
    )
  }

  private fun String.includesToken(query: String): Boolean {
    return query.length >= 3 && this.contains(query)
  }

  fun evaluateReadiness(states: Map<String, HomeAuditItemState>): HomeReadinessSummary {
    val total = CHECKLIST_ITEMS.size
    var cleared = 0
    var present = 0
    CHECKLIST_ITEMS.forEach { item ->
      when (states[item.id] ?: HomeAuditItemState.UNAUDITED) {
        HomeAuditItemState.CLEARED -> cleared++
        HomeAuditItemState.TRIGGER_PRESENT -> present++
        HomeAuditItemState.UNAUDITED -> Unit
      }
    }
    val unaudited = (total - cleared - present).coerceAtLeast(0)
    val progress = if (total == 0) 0f else cleared.toFloat() / total.toFloat()

    return when {
      present > 0 -> HomeReadinessSummary(
        totalCount = total,
        clearedCount = cleared,
        presentTriggerCount = present,
        unauditedCount = unaudited,
        status = HomeReadinessStatus.ACTION_REQUIRED,
        heroBadgeLabelFa = "${toPersianDigits(present)} محرک در منزل — نیازمند حذف",
        modalHeadlineFa = "${toPersianDigits(present)} مورد محرک فعال در منزل ثبت شده است — هرچه سریع‌تر ایمن‌سازی کنید",
        progressFraction = progress,
      )
      cleared == total && total > 0 -> HomeReadinessSummary(
        totalCount = total,
        clearedCount = cleared,
        presentTriggerCount = 0,
        unauditedCount = 0,
        status = HomeReadinessStatus.READY,
        heroBadgeLabelFa = "پایش خانه کامل: ${toPersianDigits(cleared)}/${toPersianDigits(total)} ایمن",
        modalHeadlineFa = "تمام ${toPersianDigits(total)} محور پایش منزل و خوراکی‌ها ایمن‌سازی شده‌اند",
        progressFraction = 1f,
      )
      cleared > 0 -> HomeReadinessSummary(
        totalCount = total,
        clearedCount = cleared,
        presentTriggerCount = 0,
        unauditedCount = unaudited,
        status = HomeReadinessStatus.IN_PROGRESS,
        heroBadgeLabelFa = "پایش خانه: ${toPersianDigits(cleared)}/${toPersianDigits(total)} ایمن",
        modalHeadlineFa = "${toPersianDigits(cleared)} از ${toPersianDigits(total)} مورد پایش خانه ایمن شده است",
        progressFraction = progress,
      )
      else -> HomeReadinessSummary(
        totalCount = total,
        clearedCount = 0,
        presentTriggerCount = 0,
        unauditedCount = total,
        status = HomeReadinessStatus.UNAUDITED,
        heroBadgeLabelFa = "پایش خانه: انجام‌نشده",
        modalHeadlineFa = "پایش ایمنی آشپزخانه، کمد لباس و خوراکی‌های منزل را انجام دهید",
        progressFraction = 0f,
      )
    }
  }

  fun loadAuditStates(context: Context): Map<String, HomeAuditItemState> {
    val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    return CHECKLIST_ITEMS.associate { item ->
      val raw = prefs.getString("$PREFS_KEY_PREFIX${item.id}", HomeAuditItemState.UNAUDITED.id)
      val parsed = HomeAuditItemState.entries.firstOrNull { it.id == raw } ?: HomeAuditItemState.UNAUDITED
      item.id to parsed
    }
  }

  fun saveAuditItemState(context: Context, itemId: String, state: HomeAuditItemState): Map<String, HomeAuditItemState> {
    context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
      .edit()
      .putString("$PREFS_KEY_PREFIX$itemId", state.id)
      .apply()
    return loadAuditStates(context)
  }

  fun resetAuditStates(context: Context): Map<String, HomeAuditItemState> {
    context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
      .edit()
      .clear()
      .apply()
    return CHECKLIST_ITEMS.associate { it.id to HomeAuditItemState.UNAUDITED }
  }

  private fun toPersianDigits(value: Int): String {
    val faDigits = charArrayOf('۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹')
    return value.toString().map { ch ->
      if (ch in '0'..'9') faDigits[ch - '0'] else ch
    }.joinToString("")
  }
}
