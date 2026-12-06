package com.example.domain.util

enum class SupplementTopicFilter(val id: String, val labelFa: String, val iconKey: String) {
  ALL("all", "همه مکمل‌ها", "all"),
  VIT_AD_D3("supp_vit_ad_d3", "ویتامین A+D / D3", "sun"),
  IRON("supp_iron", "قطره و شربت آهن", "drop"),
  PROBIOTIC("supp_probiotic", "پروبیوتیک", "probiotic"),
  ZINC_MULTI("supp_zinc_multi", "زینک و مولتی‌ویتامین", "zinc_multi"),
  OMEGA3("supp_omega3", "امگا-۳ (DHA)", "omega3"),
}

enum class HygieneTopicFilter(val id: String, val labelFa: String, val iconKey: String) {
  ALL("all", "همه بهداشت", "all"),
  SUN_ECZEMA("hyg_sun_eczema_scalp", "ضدآفتاب و اگزما", "sun_skin"),
  ANTI_LICE("hyg_anti_lice", "ضدشپش ایمن", "anti_lice"),
  ORAL("hyg_oral_teeth", "دهان و مسواک", "oral"),
  FEEDING_GEAR("hyg_feeding_baby_gear", "شیشه‌شیر و پستانک", "feeding"),
  SKIN_BATH("hyg_bath_skin", "حمام و مو", "bath"),
  DIAPER("hyg_diaper", "بهداشت پوشک", "diaper"),
  EAR_NOSE("hyg_nose_eye_ear", "بینی، چشم و گوش", "ear_nose"),
  SANITATION("hyg_hands_nails_bottles", "وسایل و شست‌وشو", "sanitation"),
}

data class SupplementTimingScheduleSlot(
  val id: String,
  val iconKey: String,
  val relatedTopicIds: Set<String>,
  val windowTitleFa: String,
  val supplementsLabelFa: String,
  val interactionRuleFa: String,
)

object SupplementTimingCatalog {
  val DAILY_TIMING_SLOTS: List<SupplementTimingScheduleSlot> =
    listOf(
      SupplementTimingScheduleSlot(
        id = "morning_milk",
        iconKey = "morning_sun",
        relatedTopicIds = setOf("supp_vit_ad_d3", "supp_zinc_multi"),
        windowTitleFa = "صبح یا ظهر · همراه وعده شیر یا غذا",
        supplementsLabelFa = "ویتامین A+D / D3 و مولتی‌ویتامین کودک",
        interactionRuleFa =
          "جذب محلول در چربی با شیر/غذا بهتر است؛ زمان مصرف به برچسب وابسته است؛ مجموع دریافت A و D از شیرخشک و مکمل را بررسی کنید.",
      ),
      SupplementTimingScheduleSlot(
        id = "between_meals_iron",
        iconKey = "iron_drop",
        relatedTopicIds = setOf("supp_iron"),
        windowTitleFa = "بین وعده‌ها · ۱ تا ۲ ساعت فاصله از شیر و زینک",
        supplementsLabelFa = "قطره آهن (و شربت آهن پس از غذا در صورت تهوع)",
        interactionRuleFa =
          "شیر، ماست، کلسیم، چای و مکمل زینک جذب آهن را کاهش می‌دهند (فاصله و نحوه مصرف به نوع آهن و برچسب وابسته است؛ ویتامین C می‌تواند جذب برخی انواع آهن را بهتر کند).",
      ),
      SupplementTimingScheduleSlot(
        id = "warm_food_probiotic",
        iconKey = "probiotic_flask",
        relatedTopicIds = setOf("supp_probiotic"),
        windowTitleFa = "همراه شیر یا غذای ولرم · طبق برچسب؛ در انواع باکتریایی معمولاً با فاصله از آنتی‌بیوتیک",
        supplementsLabelFa = "قطره و ساشه پروبیوتیک (پدی‌لاکت، بایوکید، پروکید)",
        interactionRuleFa =
          "در شیر یا غذای داغ ریخته نشود تا باکتری مفید از بین نرود؛ فاصله مصرف پروبیوتیک با آنتی‌بیوتیک به سویه و برچسب فرآورده وابسته است؛ در انواع باکتریایی معمولاً حداقل ۲ ساعت.",
      ),
      SupplementTimingScheduleSlot(
        id = "main_meal_omega",
        iconKey = "omega_meal",
        relatedTopicIds = setOf("supp_omega3"),
        windowTitleFa = "همراه وعده اصلی غذا · ناهار یا شام",
        supplementsLabelFa = "شربت امگا-۳ و DHA کودک",
        interactionRuleFa =
          "چربی غذای اصلی جذب DHA/EPA را بالا می‌برد و برگشت بوی ماهی را کم می‌کند؛ در حساسیت به ماهی یا مصرف داروهای مؤثر بر انعقاد مشورت شود.",
      ),
    )
}
