package com.example.ui.screens

import androidx.annotation.DrawableRes
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.rememberCoroutineScope
import kotlinx.coroutines.launch
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Apps
import androidx.compose.material.icons.rounded.BabyChangingStation
import androidx.compose.material.icons.rounded.Bathtub
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.ChildCare
import androidx.compose.material.icons.rounded.CleanHands
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.HealthAndSafety
import androidx.compose.material.icons.rounded.Hearing
import androidx.compose.material.icons.rounded.Info
import androidx.compose.material.icons.rounded.LocalPharmacy
import androidx.compose.material.icons.rounded.MedicalInformation
import androidx.compose.material.icons.rounded.Medication
import androidx.compose.material.icons.rounded.Restaurant
import androidx.compose.material.icons.rounded.Science
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material.icons.rounded.SentimentSatisfiedAlt
import androidx.compose.material.icons.rounded.SetMeal
import androidx.compose.material.icons.rounded.Spa
import androidx.compose.material.icons.rounded.SwapHoriz
import androidx.compose.material.icons.rounded.WarningAmber
import androidx.compose.material.icons.rounded.WaterDrop
import androidx.compose.material.icons.rounded.WbSunny
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.R
import com.example.ui.components.manoSmoothEntrance
import com.example.ui.theme.ManoMotion
import com.example.domain.model.ChildProfileDemo
import com.example.domain.util.HygieneTopicFilter
import com.example.domain.util.LiquidDoseVisualizerEngine
import com.example.domain.util.PersianNormalizer
import com.example.domain.util.SupplementTopicFilter
import com.example.ui.components.SupplementTimingSummaryCard
import com.example.ui.components.AlertSeverity
import com.example.ui.components.ClinicalBulletList
import com.example.ui.components.FlowchartDownConnector
import com.example.ui.components.ManoButton
import com.example.ui.components.ManoButtonVariant
import com.example.ui.components.ManoCompactScreenHeader
import com.example.ui.components.ManoComponentDefaults
import com.example.ui.components.ManoFlowDetailBottomSheet
import com.example.ui.components.ManoFlowchartIconTile
import com.example.ui.components.ManoIconButton
import com.example.ui.components.ManoInput
import com.example.BuildConfig
import com.example.ui.components.CatalogIntakeReviewCard
import com.example.ui.components.IranianBrandComparatorCard
import com.example.ui.components.IronVitaminD3ComparatorSection
import com.example.ui.components.PediatricIconKind
import com.example.ui.components.PediatricPharmacyProductVariantsCard
import com.example.ui.components.PediatricSupplementCatalog
import com.example.ui.components.PediatricSupplementTimingCard
import com.example.ui.components.DedicatedSupplementCategoryHubView
import com.example.ui.components.FoodSupplementsHubSection
import com.example.ui.components.InfantFormulaHubAndComparatorSection
import com.example.ui.components.PopularSupplementsQuickShowcase
import com.example.ui.components.VerifiedInfantFormulaGuideCard
import com.example.ui.components.SeverityAlert
import com.example.ui.components.SupplementAgeContext
import com.example.ui.components.TopicAccentRole
import com.example.ui.components.resolveAccentColor
import com.example.ui.theme.ManoTheme
import com.example.ui.theme.manoBorderColor
import com.example.ui.theme.manoCardSurface

private enum class CareGuideTab(val id: String, val labelFa: String) {
  SUPPLEMENTS("supplements", "مکمل‌ها"),
  FOOD_SUPPLEMENTS("food_supplements", "سرلاک و گین‌آپ"),
  FORMULA("formula", "شیرخشک"),
  HYGIENE("hygiene", "بهداشت"),
}

private enum class CareAgeFilter(val id: String, val labelFa: String) {
  ALL("all", "همه"),
  UNDER_6M("0_6m", "۰-۶ ماه"),
  MONTHS_6_24("6_24m", "۶-۲۴ ماه"),
  YEARS_2_6("2_6y", "۲-۶ سال"),
}

private data class SupplementOrHygieneGuide(
  val id: String,
  val tab: CareGuideTab,
  val shortTitleFa: String,
  val titleFa: String,
  val subtitleFa: String,
  val ageLabelFa: String,
  val ageFilters: Set<CareAgeFilter>,
  val icon: ImageVector,
  val iconKind: PediatricIconKind,
  val accentRole: TopicAccentRole,
  @DrawableRes val photoResId: Int? = null,
  val indicationTitleFa: String,
  val indicationFa: String,
  val recommendedDosageFa: String,
  val maxDoseTitleFa: String,
  val maxDoseFa: String,
  val commonInteractionsTitleFa: String,
  val commonInteractionsFa: String,
  val shortHighlightFa: String,
  val howToUseTitleFa: String,
  val howToUsePointsFa: List<String>,
  val cautionPointsFa: List<String>,
  val sourceLabelFa: String,
)

private val CHILD_SUPPLEMENTS_AND_HYGIENE_GUIDES: List<SupplementOrHygieneGuide> =
  listOf(
    // --- SUPPLEMENTS ---
    SupplementOrHygieneGuide(
      id = "supp_vit_ad_d3",
      tab = CareGuideTab.SUPPLEMENTS,
      shortTitleFa = "ویتامین A+D / D3",
      titleFa = "قطره ویتامین A+D یا ویتامین D3",
      subtitleFa = "مکمل پایه رشد استخوانی و ایمنی نوزاد و کودک",
      ageLabelFa = "۱۵ روزگی+",
      ageFilters = setOf(CareAgeFilter.UNDER_6M, CareAgeFilter.MONTHS_6_24, CareAgeFilter.YEARS_2_6),
      icon = Icons.Rounded.WbSunny,
      iconKind = PediatricIconKind.SUPPLEMENTS,
      accentRole = TopicAccentRole.GOLD,
      photoResId = R.drawable.img_supp_3d_vit_d3,
      indicationTitleFa = "کاربرد مکمل",
      indicationFa = "پیشگیری از راشیتیسم، کمک به جذب کلسیم، رشد استخوان و دندان و تقویت ایمنی شیرخوار و کودک.",
      recommendedDosageFa = "راهنمای CDC/AAP برای شیرخواران شیرمادرخوار و تغذیه مختلط، ۴۰۰ IU ویتامین D روزانه از روزهای نخست را مطرح می‌کند؛ برنامه محلی و دریافت شیرخشک باید بررسی شود. تعداد قطره یا mL صرفاً با غلظت و قطره‌چکان همان فرآورده مشخص می‌شود.",
      maxDoseTitleFa = "دوز ماکسیمم مجاز روزانه (سقف ایمنی)",
      maxDoseFa = "ویتامین D: ۰–۶ ماه حداکثر ۱۰۰۰ IU، ۷–۱۲ ماه ۱۵۰۰ IU، ۱–۳ سال ۲۵۰۰ IU و ۴–۸ سال ۳۰۰۰ IU/روز. سقف ویتامین A زیر ۳ سال حدود ۲۰۰۰ IU/روز است.",
      commonInteractionsTitleFa = "تداخل رایج دارویی و غذایی",
      commonInteractionsFa = "هم‌زمانی با شیرخشک غنی‌شده یا مولتی‌ویتامین باعث تجمع بیش از حد ویتامین A و D می‌شود؛ داروهای ضدتشنج (فنوباربیتال، فنی‌توئین) و کورتون‌ها متابولیسم ویتامین D را تغییر می‌دهند.",
      shortHighlightFa = "زمان مصرف: صبح/ظهر همراه شیر یا غذا • سقف: ۱۰۰۰–۳۰۰۰ IU",
      howToUseTitleFa = "اصول مصرف ایمن و روزانه",
      howToUsePointsFa = listOf(
        "طبق برنامه کشوری مراقبت کودک، معمولاً از ۱۵ روزگی شروع می‌شود (نیاز روزانه رایج نوزادان ۴۰۰ واحد ویتامین D).",
        "بهتر است در زمان ثابت روز و همراه وعده شیر یا غذا داده شود تا جذب ویتامین‌های محلول در چربی بهتر باشد.",
        "پیش از انتخاب قطره A+D یا D3 ساده، برچسب غلظت هر میلی‌لیتر را با داروساز یا پزشک کودک تطبیق دهید.",
      ),
      cautionPointsFa = listOf(
        "اگر کودک شیرخشک غنی‌شده یا مولتی‌ویتامین مصرف می‌کند، برای جلوگیری از دریافت مضاعف ویتامین A و D حتماً با داروساز مشورت کنید.",
        "قطره را در جای خشک، خنک و دور از نور مستقیم آفتاب نگهداری کنید.",
      ),
      sourceLabelFa = "دستورالعمل کشوری سلامت کودک • AAP",
    ),
    SupplementOrHygieneGuide(
      id = "supp_iron",
      tab = CareGuideTab.SUPPLEMENTS,
      shortTitleFa = "آهن (قطره و شربت)",
      titleFa = "قطره و شربت آهن کودک (سیدرال، لیپوزوفر، فروفورت، فروگلوبین)",
      subtitleFa = "نحوه و زمان مصرف قطره و شربت آهن و پیشگیری از سیاهی دندان",
      ageLabelFa = "۶ تا ۲۴ ماه+",
      ageFilters = setOf(CareAgeFilter.MONTHS_6_24, CareAgeFilter.YEARS_2_6),
      icon = Icons.Rounded.WaterDrop,
      iconKind = PediatricIconKind.SUPPLEMENTS,
      accentRole = TopicAccentRole.CORAL,
      photoResId = R.drawable.img_supp_3d_iron,
      indicationTitleFa = "کاربرد مکمل",
      indicationFa = "پیشگیری و کمک به درمان کم‌خونی فقر آهن، حمایت از خون‌سازی، اکسیژن‌رسانی و تکامل شناختی کودک.",
      recommendedDosageFa = "مقدار پیشگیری یا درمان باید جداگانه با سن، وزن، تغذیه، نارس‌بودن و دستور معتبر محلی تطبیق داده شود. معیار mg آهن المنتال است، نه وزن نمک آهن یا تعداد عمومی قطره.",
      maxDoseTitleFa = "دوز ماکسیمم مجاز روزانه (سقف ایمنی)",
      maxDoseFa = "سقف ایمنی قابل تحمل (UL) کودکان ۱ ماه تا ۱۳ سال: حداکثر ۴۰ میلی‌گرم آهن المنتال در روز از تمام منابع. مقادیر بالاتر خطر مسمومیت حاد دارد.",
      commonInteractionsTitleFa = "تداخل رایج دارویی و غذایی",
      commonInteractionsFa = "شیر، ماست، کلسیم و چای جذب را کاهش می‌دهند (۱–۲ ساعت فاصله)؛ زینک بالا با جذب آهن رقابت می‌کند؛ با لووتیروکسین، آنتی‌اسیدها و کینولون/تتراسایکلین تداخل دارد (حداقل ۲ ساعت فاصله). ویتامین C جذب را افزایش می‌دهد.",
      shortHighlightFa = "زمان مصرف: قطره بین وعده‌ها (۱–۲ ساعت از شیر) • شربت پس از غذا • سیدرال، لیپوزوفر، فروگلوبین",
      howToUseTitleFa = "نحوه دادن قطره آهن بدون سیاه شدن دندان",
      howToUsePointsFa = listOf(
        "معمولاً هم‌زمان با شروع غذای کمکی (پایان ۶ ماهگی) آغاز می‌شود؛ در نوزادان نارس زمان شروع ممکن است زودتر و با نظر پزشک باشد.",
        "کودک را نیمه‌نشسته نگه دارید و مقدار تجویزی را آهسته با وسیله مدرج اختصاصی به سمت داخل گونه بدهید؛ برای شیرخوار آب یا غذای کمکی صرفاً برای مصرف دارو اضافه نکنید. مراقبت دهان متناسب با سن انجام شود.",
        "انواع ملایم‌تر (مانند فرم‌های لیپوزومال یا سوکروزومیال) معمولاً عارضه گوارشی و لک دندانی کمتری دارند؛ برای تطبیق میزان آهن المنتال از داروساز بپرسید.",
      ),
      cautionPointsFa = listOf(
        "از دادن قطره آهن هم‌زمان با شیر، ماست یا چای خودداری کنید؛ حداقل ۱ تا ۲ ساعت فاصله بگذارید تا جذب آهن کاهش نیابد.",
        "تیره شدن رنگ مدفوع هنگام مصرف قطره آهن طبیعی است؛ اما یبوست شدید یا بی‌قراری را با پزشک یا داروساز مطرح کنید.",
      ),
      sourceLabelFa = "WHO • AAP Pediatric Nutrition",
    ),
    SupplementOrHygieneGuide(
      id = "supp_zinc_multi",
      tab = CareGuideTab.SUPPLEMENTS,
      shortTitleFa = "مولتی‌ویتامین و زینک",
      titleFa = "قطره و شربت مولتی‌ویتامین و زینک (پدیابست، آدزیر، سانستول، میم)",
      subtitleFa = "نحوه و زمان مصرف قطره و شربت‌های مولتی‌ویتامین و روی کودک",
      ageLabelFa = "۶ ماه تا ۶ سال",
      ageFilters = setOf(CareAgeFilter.MONTHS_6_24, CareAgeFilter.YEARS_2_6),
      icon = Icons.Rounded.Medication,
      iconKind = PediatricIconKind.SUPPLEMENTS,
      accentRole = TopicAccentRole.TEAL,
      photoResId = R.drawable.img_supp_3d_zinc_multi,
      indicationTitleFa = "کاربرد مکمل",
      indicationFa = "کاهش طول و شدت اسهال حاد کودک (WHO)، جبران کمبود روی، کمک به ترمیم مخاط و حمایت از رشد و ایمنی.",
      recommendedDosageFa = "در دوره اسهال حاد زیر نظر پزشک یا داروساز: زیر ۶ ماه ۱۰ mg و ۶ ماه تا ۵ سال ۲۰ mg زینک المنتال به مدت ۱۰–۱۴ روز.",
      maxDoseTitleFa = "دوز ماکسیمم مجاز روزانه (سقف ایمنی)",
      maxDoseFa = "سقف ایمنی مصرف مزمن زینک (IOM): ۰–۶ ماه ۴ mg، ۷–۱۲ ماه ۵ mg، ۱–۳ سال ۷ mg و ۴–۸ سال ۱۲ mg/روز (در اسهال حاد کوتاه‌مدت زیر نظر پزشک تا ۲۰ mg/روز).",
      commonInteractionsTitleFa = "تداخل رایج دارویی و غذایی",
      commonInteractionsFa = "هم‌زمانی با قطره آهن یا کلسیم جذب هر دو را کم می‌کند (۱–۲ ساعت فاصله)؛ مصرف طولانی دوز بالای زینک باعث کمبود مس می‌شود؛ با کینولون‌ها و تتراسایکلین تداخل جذب دارد (۲–۴ ساعت فاصله).",
      shortHighlightFa = "زمان مصرف: صبح/ظهر همراه غذا (نه شب) • پدیابست، آدزیر، سانستول، میم",
      howToUseTitleFa = "راهنمای انتخاب آگاهانه",
      howToUsePointsFa = listOf(
        "برای کودکان با رشد طبیعی و تغذیه متنوع، مصرف خودسرانه شربت‌های مولتی‌ویتامین یا اشتهاآور ضروری نیست.",
        "در دوره‌های اسهال حاد یا کمبود تأییدشده، مکمل زینک تنها با مقدار مناسب سن و زیر نظر پزشک یا داروساز مصرف می‌شود.",
        "شربت‌های فاقد قند افزوده، بدون رنگ مصنوعی و با پیمانه مدرج استاندارد انتخاب بهتری هستند.",
      ),
      cautionPointsFa = listOf(
        "هم‌زمان چند مکمل مختلف (مثلاً مولتی‌ویتامین + قطره A+D + زینک پلاس) به کودک ندهید تا دچار دریافت بیش از حد ریزمغذی‌ها نشود.",
        "برای تنظیم ترکیب مکمل‌ها با توجه به وزن و آزمایش کودک، لیست کامل مکمل‌ها را برای داروساز بفرستید.",
      ),
      sourceLabelFa = "WHO Diarrhoea & Micronutrient Guide • AAP",
    ),
    SupplementOrHygieneGuide(
      id = "supp_probiotic",
      tab = CareGuideTab.SUPPLEMENTS,
      shortTitleFa = "پروبیوتیک کودک",
      titleFa = "پروبیوتیک کودک (پدی‌لاکت، بایوکید، پروکید، کیدی‌لاکت)",
      subtitleFa = "نحوه و زمان مصرف قطره و ساشه پروبیوتیک و نکات نگهداری",
      ageLabelFa = "نوزادی تا ۶ سال",
      ageFilters = setOf(CareAgeFilter.UNDER_6M, CareAgeFilter.MONTHS_6_24, CareAgeFilter.YEARS_2_6),
      icon = Icons.Rounded.Science,
      iconKind = PediatricIconKind.SUPPLEMENTS,
      accentRole = TopicAccentRole.SKY,
      photoResId = R.drawable.img_supp_3d_probiotic,
      indicationTitleFa = "کاربرد مکمل",
      indicationFa = "کمک به تعادل میکروبیوم روده، کاهش اسهال ویروسی یا اسهال ناشی از آنتی‌بیوتیک و کمک به آرامش گوارش شیرخوار.",
      recommendedDosageFa = "سویه کامل، CFU در مقدار مصرف، اندیکاسیون، سن و دستور همان فرآورده باید بررسی شود؛ تعداد عمومی قطره یا ساشه تعیین نمی‌شود. نوزاد نارس بدون نظر تیم تخصصی نباید پروبیوتیک دریافت کند؛ FDA درباره عفونت تهاجمی هشدار داده است.",
      maxDoseTitleFa = "دوز ماکسیمم مجاز روزانه (سقف ایمنی)",
      maxDoseFa = "سقف واحد جهانی (UL) تعریف نشده است؛ حداکثر مجاز، رعایت دقیق دوز روی برچسب همان سویه (معمولاً ۱۰⁸ تا ۱۰¹⁰ CFU/روز) و پرهیز از ترکیب چند برند هم‌زمان.",
      commonInteractionsTitleFa = "تداخل رایج دارویی و غذایی",
      commonInteractionsFa = "آنتی‌بیوتیک‌های خوراکی باکتری‌های پروبیوتیک را غیرفعال می‌کنند (حداقل ۲ ساعت فاصله)؛ شیر یا غذای داغ پروبیوتیک را از بین می‌برد؛ سویه‌های مخمری با داروهای ضدقارچ تداخل دارند.",
      shortHighlightFa = "زمان مصرف: همراه شیر/غذای ولرم • ۲ ساعت از آنتی‌بیوتیک • پدی‌لاکت، بایوکید، پروکید",
      howToUseTitleFa = "نکات کلیدی مصرف و نگهداری",
      howToUsePointsFa = listOf(
        "پروبیوتیک‌ها باکتری‌های مفید زنده هستند؛ پیش از دادن، شیشه قطره را به‌آرامی تکان دهید تا سوسپانسیون یکنواخت شود.",
        "قطره را داخل شیر یا غذای داغ نریزید زیرا گرما باکتری‌های مفید را غیرفعال می‌کند.",
        "در صورت مصرف هم‌زمان آنتی‌بیوتیک، معمولاً حداقل ۲ ساعت بین آنتی‌بیوتیک و پروبیوتیک فاصله بگذارید.",
      ),
      cautionPointsFa = listOf(
        "بروشور هر برند را برای دمای نگهداری (یخچالی یا دمای اتاق زیر ۲۵ درجه) و مهلت مصرف پس از باز شدن در بطری بررسی کنید.",
        "در نوزادان نارس یا کودکان با نقص ایمنی، مصرف پروبیوتیک تنها با تأیید مستقیم پزشک مجاز است.",
      ),
      sourceLabelFa = "ESPGHAN • AAP Pediatric Probiotics",
    ),
    SupplementOrHygieneGuide(
      id = "supp_omega3",
      tab = CareGuideTab.SUPPLEMENTS,
      shortTitleFa = "امگا-۳ (DHA)",
      titleFa = "امگا-۳ (DHA) و اسیدهای چرب ضروری کودک",
      subtitleFa = "حمایت از رشد مغز و بینایی در کودکانی که ماهی کم مصرف می‌کنند",
      ageLabelFa = "۲ تا ۶ سال",
      ageFilters = setOf(CareAgeFilter.YEARS_2_6),
      icon = Icons.Rounded.SetMeal,
      iconKind = PediatricIconKind.SUPPLEMENTS,
      accentRole = TopicAccentRole.PLUM,
      photoResId = R.drawable.img_supp_3d_omega3,
      indicationTitleFa = "کاربرد مکمل",
      indicationFa = "تأمین DHA و EPA برای حمایت از رشد مغز، تمرکز و تکامل بینایی در کودکانی که مصرف ماهی پایینی دارند.",
      recommendedDosageFa = "مقدار معمول تغذیه‌ای در کودکان ۲ تا ۶ سال: حدود ۱۰۰ تا ۲۵۰ میلی‌گرم ترکیبی EPA+DHA در روز همراه وعده غذایی.",
      maxDoseTitleFa = "دوز ماکسیمم مجاز روزانه (سقف ایمنی)",
      maxDoseFa = "در کودکان بدون تجویز تخصصی، مجموع EPA+DHA نباید از حدود ۵۰۰ تا ۱۰۰۰ میلی‌گرم در روز فراتر رود؛ از دادن دوز بزرگسالان به کودک خودداری شود.",
      commonInteractionsTitleFa = "تداخل رایج دارویی و غذایی",
      commonInteractionsFa = "مصرف هم‌زمان با داروهای ضدانعقاد، ضدپلاکت (مثل آسپرین) و مصرف طولانی NSAIDها (ایبوپروفن) می‌تواند احتمال کبودی یا خونریزی را افزایش دهد؛ در آلرژی به ماهی منع مصرف دارد.",
      shortHighlightFa = "زمان مصرف: همراه ناهار یا شام • شربت امگا-۳ کودکان • سقف: ۵۰۰–۱۰۰۰ mg",
      howToUseTitleFa = "اصول انتخاب و مصرف ایمن",
      howToUsePointsFa = listOf(
        "بهترین منبع امگا-۳، مصرف هفتگی ماهی‌های کم‌جیوه در برنامه غذایی است؛ مکمل امگا-۳ برای کودکانی مطرح می‌شود که ماهی نمی‌خورند.",
        "مکمل‌های تصفیه‌شده مخصوص کودکان را انتخاب کنید که فاقد فلزات سنگین و بدون قند یا طعم‌دهنده تند باشند.",
        "مصرف همراه وعده غذایی باعث جذب بهتر و کاهش طعم ماهی پس از مصرف می‌شود.",
      ),
      cautionPointsFa = listOf(
        "در کودکان با حساسیت به ماهی یا غذاهای دریایی، پیش از مصرف حتماً با پزشک یا داروساز مشورت کنید.",
      ),
      sourceLabelFa = "AAP Nutrition Handbook",
    ),
    SupplementOrHygieneGuide(
      id = "supp_food_cereal",
      tab = CareGuideTab.SUPPLEMENTS,
      shortTitleFa = "سرلاک و گین‌آپ",
      titleFa = "مکمل غذایی کودک (سرلاک، تروویتال، گین‌آپ و پدیاشور)",
      subtitleFa = "غلات کمکی غنی‌شده از ۶ ماهگی و پودرهای حمایت وزن‌گیری برای ۱ تا ۲ سال به بالا",
      ageLabelFa = "۶ ماه+ (سرلاک) • ۱–۲ سال+ (گین‌آپ)",
      ageFilters = setOf(CareAgeFilter.MONTHS_6_24, CareAgeFilter.YEARS_2_6),
      icon = Icons.Rounded.Restaurant,
      iconKind = PediatricIconKind.FORMULA,
      accentRole = TopicAccentRole.GOLD,
      photoResId = R.drawable.img_supp_3d_food_cereal,
      indicationTitleFa = "کاربرد مکمل غذایی",
      indicationFa = "تأمین بافت نرم و آهن جذب‌پذیر با غلات کمکی از پایان ۶ ماهگی، و کمک به جبران کمبود انرژی و پروتئین با گین‌آپ کودک یا پدیاشور در کودکان بالای ۱–۲ سال زیر نظر پزشک.",
      recommendedDosageFa = "غلات کمکی (سرلاک برنج/تروویتال): فقط از پایان ۶ ماهگی با قاشق؛ پودرهای گین‌آپ کودک و پدیاشور صرفاً از ۱ تا ۲ سال به بالا مطابق برچسب و بررسی منحنی رشد.",
      maxDoseTitleFa = "خط قرمز سنی و سقف ایمنی",
      maxDoseFa = "زیر ۶ ماهگی هیچ غله یا پودر مکملی مجاز نیست. سرلاک حاوی عسل برای زیر ۱۲ ماه اکیداً ممنوع است. مصرف هم‌زمان با مولتی‌ویتامین یا شیرخشک غنی‌شده باید از نظر تجمعی بررسی شود.",
      commonInteractionsTitleFa = "آلرژن‌ها و نکات جذب",
      commonInteractionsFa = "بررسی حساسیت به پروتئین شیر گاو (CMPA)، گلوتن (گندم) و مغزها (بادام) الزامی است؛ پودرهای وزن‌گیری بهتر است بین وعده‌های اصلی داده شوند تا اشتهای غذای سفره کم نشود.",
      shortHighlightFa = "سرلاک برنج/بادام (۶ ماه+) • عسل فقط ۱۲ ماه+ • گین‌آپ و پدیاشور (۱–۲ سال+)",
      howToUseTitleFa = "اصول مصرف ایمن غلات و مکمل غذایی",
      howToUsePointsFa = listOf(
        "غلات کمکی را با آب جوشیده ولرم (~۴۰ درجه) آماده کرده و با قاشق نرم در حالت نشسته به کودک بدهید.",
        "پودرهای وزن‌گیری (گین‌آپ کودک، پدیاشور) جایگزین بررسی پزشکی علت کم‌وزنی نیستند و با آب جوش مخلوط نشوند.",
      ),
      cautionPointsFa = listOf(
        "باقی‌مانده کاسه یا لیوان آماده پس از وعده دور ریخته شود و در قوطی در جای خشک و خنک بسته بماند.",
      ),
      sourceLabelFa = "WHO Complementary Feeding • ESPGHAN",
    ),

    // --- CHILD HYGIENE ---
    SupplementOrHygieneGuide(
      id = "hyg_oral_teeth",
      tab = CareGuideTab.HYGIENE,
      shortTitleFa = "دهان و دندان",
      titleFa = "بهداشت دهان و اولین دندان‌های کودک",
      subtitleFa = "پیشگیری از پوسیدگی زودرس از بدو تولد تا ۶ سالگی",
      ageLabelFa = "بدو تولد تا ۶ سال",
      ageFilters = setOf(CareAgeFilter.UNDER_6M, CareAgeFilter.MONTHS_6_24, CareAgeFilter.YEARS_2_6),
      icon = Icons.Rounded.SentimentSatisfiedAlt,
      iconKind = PediatricIconKind.FAMILY,
      accentRole = TopicAccentRole.TEAL,
      photoResId = R.drawable.img_hyg_oral_teeth,
      indicationTitleFa = "کاربرد مراقبتی",
      indicationFa = "پیشگیری از پوسیدگی زودرس دندان‌های شیری و حفظ سلامت لثه از بدو تولد تا ۶ سالگی.",
      recommendedDosageFa = "تا ۳ سالگی به اندازه «یک دانه برنج» و ۳ تا ۶ سالگی «یک نخود کوچک» خمیردندان فلورایددار، روزی ۲ بار.",
      maxDoseTitleFa = "سقف ایمن مصرف فلوراید",
      maxDoseFa = "تجاوز نکردن از اندازه «دانه برنج» زیر ۳ سال و «یک نخود» در ۳ تا ۶ سالگی برای جلوگیری از بلع اضافی فلوراید.",
      commonInteractionsTitleFa = "تداخل‌ها و موارد پرهیز",
      commonInteractionsFa = "هماهنگی با دندانپزشک در صورت مصرف قطره فلوراید؛ پرهیز از خواباندن کودک با شیشه‌شیر یا آبمیوه.",
      shortHighlightFa = "کاربرد: پیشگیری از پوسیدگی • سقف: دانه برنج تا نخود",
      howToUseTitleFa = "مراقبت سنی مرحله‌به‌مرحله",
      howToUsePointsFa = listOf(
        "پیش از رویش دندان: روزی یک‌بار لثه نوزاد را با گاز استریل مرطوب و تمیز به‌آرامی پاک کنید.",
        "با رویش اولین دندان تا ۳ سالگی: روزی ۲ بار با مسواک بسیار نرم مخصوص کودک و مقدار خمیردندان فلورایددار در حد «یک دانه برنج» مسواک بزنید.",
        "۳ تا ۶ سالگی: مقدار خمیردندان به اندازه «یک نخود کوچک» و با نظارت کامل والدین برای تف کردن کف آن.",
      ),
      cautionPointsFa = listOf(
        "کودک را هرگز با شیشه‌شیر یا آبمیوه در دهان نخوابانید؛ این کار مهم‌ترین علت پوسیدگی شدید دندان‌های شیری است.",
      ),
      sourceLabelFa = "AAPD • AAP Oral Health",
    ),
    SupplementOrHygieneGuide(
      id = "hyg_bath_skin",
      tab = CareGuideTab.HYGIENE,
      shortTitleFa = "حمام و بند ناف",
      titleFa = "اصول حمام نوزاد، پوست حساس و بند ناف",
      subtitleFa = "شست‌وشوی ملایم بدون آسیب به سد محافظتی پوست کودک",
      ageLabelFa = "نوزادی تا ۶ سال",
      ageFilters = setOf(CareAgeFilter.UNDER_6M, CareAgeFilter.MONTHS_6_24, CareAgeFilter.YEARS_2_6),
      icon = Icons.Rounded.Bathtub,
      iconKind = PediatricIconKind.DIAPER,
      accentRole = TopicAccentRole.SKY,
      photoResId = R.drawable.img_hyg_bath_shampoo,
      indicationTitleFa = "کاربرد مراقبتی",
      indicationFa = "شست‌وشوی ملایم پوست حساس کودک بدون آسیب به سد دفاعی پوست و مراقبت خشک از بند ناف.",
      recommendedDosageFa = "مقدار کم شوینده سندت بدون عطر در حمام ۵ تا ۱۰ دقیقه‌ای با آب ولرم حدود ۳۷ درجه (۲ تا ۳ بار در هفته).",
      maxDoseTitleFa = "سقف و تکرار ایمن",
      maxDoseFa = "۲ تا ۳ نوبت حمام در هفته برای نوزاد کافی است؛ آب داغ و شست‌وشوی زیاد خشکی پوست را بیشتر می‌کند.",
      commonInteractionsTitleFa = "تداخل‌ها و موارد پرهیز",
      commonInteractionsFa = "روی بند ناف الکل، بتادین یا پودر نزنید و هم‌زمان از شوینده عطردار یا صابون قلیایی استفاده نکنید.",
      shortHighlightFa = "کاربرد: شست‌وشوی ملایم • سقف: ۲–۳ بار در هفته",
      howToUseTitleFa = "راهنمای حمام ایمن در خانه",
      howToUsePointsFa = listOf(
        "تا پیش از افتادن کامل بند ناف، نوزاد را به‌صورت اسفنجی (Sponge Bath) تمیز کنید و بند ناف را خشک و باز نگه دارید.",
        "دمای آب حمام حدود ۳۷ درجه (ولرم، قابل آزمایش با پشت مچ دست) و مدت حمام ۵ تا ۱۰ دقیقه کافی است.",
        "از شامپو و شوینده ملایم بدون اسانس و سولفات (Syndet) استفاده کنید و ظرف ۳ دقیقه پس از حمام، کرم مرطوب‌کننده کودک بزنید.",
      ),
      cautionPointsFa = listOf(
        "کودک را حتی برای یک لحظه در وان یا حمام تنها نگذارید. روی بند ناف الکل، پودر یا کرم خودسرانه نزنید.",
      ),
      sourceLabelFa = "WHO Newborn Care • AAP",
    ),
    SupplementOrHygieneGuide(
      id = "hyg_diaper",
      tab = CareGuideTab.HYGIENE,
      shortTitleFa = "بهداشت پوشک",
      titleFa = "بهداشت ناحیه پوشک و پیشگیری از التهاب",
      subtitleFa = "روتین خشک و ایمن برای جلوگیری از سوختگی و عفونت",
      ageLabelFa = "بدو تولد تا ۲ سال",
      ageFilters = setOf(CareAgeFilter.UNDER_6M, CareAgeFilter.MONTHS_6_24),
      icon = Icons.Rounded.BabyChangingStation,
      iconKind = PediatricIconKind.DIAPER,
      accentRole = TopicAccentRole.SAGE,
      photoResId = R.drawable.img_hyg_diaper_cream,
      indicationTitleFa = "کاربرد مراقبتی",
      indicationFa = "ایجاد سد فیزیکی محافظ در برابر رطوبت و پیشگیری از التهاب و سوختگی ناحیه پوشک.",
      recommendedDosageFa = "لایه نازک کرم زینک اکساید ساده روی پوست کاملاً خشک در هر تعویض پوشک.",
      maxDoseTitleFa = "سقف مصرف ایمن",
      maxDoseFa = "لایه نازک در هر تعویض؛ از زدن پمادهای کورتونی بدون نسخه در ناحیه پوشک پرهیز شود.",
      commonInteractionsTitleFa = "تداخل‌ها و موارد پرهیز",
      commonInteractionsFa = "از پودر تالک، دستمال‌های الکلی/عطردار و ترکیب خودسرانه پمادهای کورتونی قوی پرهیز کنید.",
      shortHighlightFa = "کاربرد: محافظت پوست پوشک • پرهیز از کورتون و تالک",
      howToUseTitleFa = "گام‌های طلایی تعویض پوشک",
      howToUsePointsFa = listOf(
        "شست‌وشو را همیشه از جلو به عقب با آب ولرم انجام دهید و با حوله نخی نرم (به‌صورت ضربه‌ای، نه کشیدنی) خشک کنید.",
        "روزانه چند نوبت کوتاه بدون پوشک به پوست کودک اجازه هواخوری بدهید.",
        "لایه نازکی از کرم محافظ زینک اکساید ساده بدون عطر روی پوست کاملاً خشک بزنید.",
      ),
      cautionPointsFa = listOf(
        "از پودر تالک (خطر استنشاق ریوی)، دستمال مرطوب عطردار/الکلی و کرم‌های کورتونی بدون نسخه در ناحیه پوشک پرهیز کنید.",
      ),
      sourceLabelFa = "AAP Skin & Diaper Care",
    ),
    SupplementOrHygieneGuide(
      id = "hyg_nose_eye_ear",
      tab = CareGuideTab.HYGIENE,
      shortTitleFa = "بینی، چشم و گوش",
      titleFa = "بهداشت بینی، چشم و گوش کودک",
      subtitleFa = "تمیز کردن اصولی با سرم شست‌وشو و پیشگیری از آسیب پرده گوش",
      ageLabelFa = "نوزادی تا ۶ سال",
      ageFilters = setOf(CareAgeFilter.UNDER_6M, CareAgeFilter.MONTHS_6_24, CareAgeFilter.YEARS_2_6),
      icon = Icons.Rounded.Hearing,
      iconKind = PediatricIconKind.DEVICE,
      accentRole = TopicAccentRole.CORAL,
      photoResId = R.drawable.img_hyg_nose_eye_ear,
      indicationTitleFa = "کاربرد مراقبتی",
      indicationFa = "باز کردن ملایم راه بینی پیش از شیر خوردن و پاکسازی ایمن چشم و لاله گوش.",
      recommendedDosageFa = "۱ تا ۲ قطره سرم نرمال سالین ۰.۹٪ در هر سوراخ بینی پیش از شیر خوردن یا خواب.",
      maxDoseTitleFa = "سقف ایمن مصرف",
      maxDoseFa = "سرم سالین ۰.۹٪ فاقد دارو است؛ اسپری‌های ضداحتقان دارویی در خردسالان بدون تجویز ممنوع هستند.",
      commonInteractionsTitleFa = "تداخل‌ها و موارد پرهیز",
      commonInteractionsFa = "از قطره‌های ضداحتقان بزرگسالان یا گوش‌پاک‌کن داخل مجرای گوش استفاده نکنید.",
      shortHighlightFa = "کاربرد: تنفس راحت‌تر • پرهیز از گوش‌پاک‌کن",
      howToUseTitleFa = "روش بی‌خطر پاکسازی",
      howToUsePointsFa = listOf(
        "گرفتگی بینی شیرخوار: چند قطره سرم کلرید سدیم ۰.۹٪ (نرمال سالین) پیش از شیر خوردن یا خواب و در صورت نیاز مکش بسیار ملایم با پوآر تمیز.",
        "پاکسازی چشم: با گاز استریل مرطوب‌شده با آب جوشیده سردشده، از گوشه داخلی به سمت گوشه خارجی چشم (هر چشم با گاز جداگانه).",
        "بهداشت گوش: فقط لاله بیرونی گوش را با دستمال نرم مرطوب پاک کنید؛ جرم گوش به‌طور طبیعی به بیرون هدایت می‌شود.",
      ),
      cautionPointsFa = listOf(
        "هرگز از گوش‌پاک‌کن (سواب پنبه‌ای) داخل مجرای گوش استفاده نکنید؛ این کار جرم را به عمق می‌راند و خطر پارگی پرده گوش دارد.",
      ),
      sourceLabelFa = "AAP • NHS Baby Care",
    ),
    SupplementOrHygieneGuide(
      id = "hyg_hands_nails_bottles",
      tab = CareGuideTab.HYGIENE,
      shortTitleFa = "دست، ناخن و شیشه",
      titleFa = "بهداشت دست، ناخن و وسایل کودک",
      subtitleFa = "پیشگیری از عفونت‌های گوارشی و تنفسی در منزل و مهد",
      ageLabelFa = "همه سنین",
      ageFilters = setOf(CareAgeFilter.UNDER_6M, CareAgeFilter.MONTHS_6_24, CareAgeFilter.YEARS_2_6),
      icon = Icons.Rounded.CleanHands,
      iconKind = PediatricIconKind.FAMILY,
      accentRole = TopicAccentRole.GOLD,
      photoResId = R.drawable.img_hyg_hands_bottles,
      indicationTitleFa = "کاربرد مراقبتی",
      indicationFa = "قطع زنجیره انتقال عفونت‌های گوارشی و تنفسی و پیشگیری از خراشیدگی پوست نوزاد.",
      recommendedDosageFa = "شستن دست‌ها دست‌کم ۲۰ ثانیه با آب و صابون ملایم پیش از غذا و پس از بازی.",
      maxDoseTitleFa = "حد ایمن ضدعفونی‌کننده‌ها",
      maxDoseFa = "آب و صابون در اولویت است؛ ژل‌های الکلی فقط با نظارت کامل بزرگسال و دور از دسترس کودک نگهداری شوند.",
      commonInteractionsTitleFa = "تداخل‌ها و موارد پرهیز",
      commonInteractionsFa = "استفاده از شوینده قوی بدون آبکشی کامل ظروف شیرخوار یا ژل الکلی پیش از مکیدن انگشت خطرناک است.",
      shortHighlightFa = "کاربرد: پیشگیری از عفونت • اولویت آب و صابون",
      howToUseTitleFa = "عادت‌های ایمن و ساده روزمره",
      howToUsePointsFa = listOf(
        "ناخن‌های نوزاد را هنگام خواب و با ناخن‌گیر یا سوهان نرم مخصوص کودک به شکل صاف و بدون لبه‌های تیز کوتاه کنید.",
        "شیشه‌شیر، سرشیشه و پستانک را پس از هر وعده با برس اختصاصی و آب گرم بشویید و کاملاً خشک کنید.",
        "شستن دست‌ها با آب و صابون به مدت ۲۰ ثانیه پیش از غذا، پس از بازی و پس از برگشت از بیرون را به‌شکل بازی به کودک آموزش دهید.",
      ),
      cautionPointsFa = listOf(
        "ژل‌های ضدعفونی‌کننده الکلی را کاملاً دور از دسترس کودک نگه دارید و در منزل آب و صابون ملایم را در اولویت بگذارید.",
      ),
      sourceLabelFa = "CDC Child Hygiene • WHO",
    ),
    SupplementOrHygieneGuide(
      id = "hyg_sun_eczema_scalp",
      tab = CareGuideTab.HYGIENE,
      shortTitleFa = "ضدآفتاب، اگزما و کلاهک سر",
      titleFa = "ضدآفتاب کودک، پوست خشک/اگزمایی و کلاهک گهواره‌ای",
      subtitleFa = "محافظت در برابر آفتاب، ترمیم سد پوست آتوپیک و کنترل شوره سر کودک",
      ageLabelFa = "۶ ماه به بالا (اگزما از نوزادی)",
      ageFilters = setOf(CareAgeFilter.UNDER_6M, CareAgeFilter.MONTHS_6_24, CareAgeFilter.YEARS_2_6),
      icon = Icons.Rounded.WbSunny,
      iconKind = PediatricIconKind.DIAPER,
      accentRole = TopicAccentRole.GOLD,
      photoResId = R.drawable.img_hyg_babyfirst_sunscreen,
      indicationTitleFa = "کاربرد مراقبتی",
      indicationFa = "پیشگیری از آفتاب‌سوختگی با فیلترهای فیزیکی، کاهش خارش و خشکی پوست آتوپیک و کنترل ایمن پوسته‌ریزی یا کلاهک گهواره‌ای سر کودک.",
      recommendedDosageFa = "ضدآفتاب فیزیکی SPF 30+: ۱۵ دقیقه پیش از خروج و تمدید هر ۲ ساعت (برای بالای ۶ ماه)؛ کرم اگزما/آتوپیک: روزی ۲ بار ظرف ۳ دقیقه پس از حمام.",
      maxDoseTitleFa = "محدودیت سنی و تکرار ایمن",
      maxDoseFa = "در شیرخواران زیر ۶ ماه اولویت با سایه، کلاه لبه‌دار و لباس نخی است و ضدآفتاب فقط در نواحی کوچک غیرقابل پوشش با نظر پزشک زده می‌شود.",
      commonInteractionsTitleFa = "تداخل‌ها و موارد پرهیز",
      commonInteractionsFa = "از ضدآفتاب‌های شیمیایی بزرگسالان، شامپوهای ضدشوره قوی بزرگسالان (مثل کتوکونازول بدون نسخه) و کندن خشک پوسته‌های کلاهک گهواره‌ای پرهیز کنید.",
      shortHighlightFa = "کاربرد: ضدآفتاب فیزیکی + اگزما + کلاهک سر • بالای ۶ ماه",
      howToUseTitleFa = "اصول ایمن مصرف در خانه",
      howToUsePointsFa = listOf(
        "برای کودکان بالای ۶ ماه: ضدآفتاب فیزیکی (تیتانیوم دی‌اکساید / زینک اکساید) بدون عطر را ۱۵ دقیقه پیش از آفتاب بزنید و هر ۲ ساعت یا پس از تعریق و آب‌بازی تمدید کنید.",
        "برای پوست خشک و اگزمایی: بلافاصله پس از حمام ولرم کوتاه (قانون ۳ دقیقه)، کرم نرم‌کننده بدون عطر مثل آتوپیکس را روی پوست کمی مرطوب بمالید.",
        "برای کلاهک گهواره‌ای (پوسته‌های چرب سر نوزاد): پیش از حمام پوست سر را ملایم نرم کرده و با شامپو ضدشوره ملایم مخصوص اطفال بشویید؛ هرگز پوسته‌ها را با ناخن نکنید.",
      ),
      cautionPointsFa = listOf(
        "در صورت ترشح زرد، بوی نامطبوع یا گسترش قرمزی شدید روی پوست سر یا اگزما، برای بررسی عفونت ثانویه به پزشک مراجعه کنید.",
      ),
      sourceLabelFa = "AAP Sun Safety • AAD Pediatric Eczema",
    ),
    SupplementOrHygieneGuide(
      id = "hyg_anti_lice",
      tab = CareGuideTab.HYGIENE,
      shortTitleFa = "ضدشپش ایمن کودکان",
      titleFa = "درمان ایمن شپش سر و رشک کودکان",
      subtitleFa = "محلول‌های فیزیکی غیرسمی (دایمتیکون) و شامپوی گیاهی همراه شانه‌کشی مرطوب",
      ageLabelFa = "بالای ۲ سال (دایمتیکون) • بالای ۳ سال (گیاهی)",
      ageFilters = setOf(CareAgeFilter.YEARS_2_6),
      icon = Icons.Rounded.HealthAndSafety,
      iconKind = PediatricIconKind.MEDICINE,
      accentRole = TopicAccentRole.PLUM,
      photoResId = R.drawable.img_hyg_prime_antilice,
      indicationTitleFa = "کاربرد مراقبتی",
      indicationFa = "حذف ایمن شپش بالغ و کمک به جداسازی رشک (تخم شپش) در کودکان مهدکودکی و مدرسه‌ای بدون استفاده از حشره‌کش‌های شیمیایی خشن.",
      recommendedDosageFa = "آغشته‌کردن کامل ریشه تا ساقه موی خشک طبق بروشور محصول + شانه‌کشی دقیق با شانه فلزی دندانه‌ریز + تکرار الزامی در روز ۷ تا ۱۰.",
      maxDoseTitleFa = "محدودیت سنی و نکات ایمنی",
      maxDoseFa = "سرم دایمتیکون ۹۲٪ (پریم LS) برای کودکان بالای ۲ سال و شامپو گیاهی سیوند معمولاً برای بالای ۳ سال مجاز است؛ در زیر ۲ سال فقط با نظر پزشک.",
      commonInteractionsTitleFa = "تداخل‌ها و موارد پرهیز",
      commonInteractionsFa = "هرگز از حشره‌کش‌های خانگی، نفت، الکل، سس مایونز یا ترکیب هم‌زمان چند محلول شیمیایی ضدشپش (مثل پرمترین + لیندان) استفاده نکنید.",
      shortHighlightFa = "مکانیسم فیزیکی غیرسمی • تکرار الزامی در روز ۷ تا ۱۰",
      howToUseTitleFa = "پروتکل استاندارد درمان ایمن شپش",
      howToUsePointsFa = listOf(
        "سرم دایمتیکون ۹۲٪ را روی موی خشک به‌طور کامل از ریشه تا انتهای مو (به‌ویژه پشت گوش و پشت گردن) پخش کنید و طبق زمان بروشور صبر کنید.",
        "مو را دسته‌بندی کرده و با شانه فلزی دندانه‌ریز، رشک‌ها را به‌آرامی از ریشه به نوک جدا کنید؛ سپس با شامپوی ملایم بشویید.",
        "تکرار درمان در روز ۷ تا ۱۰ حیاتی است تا شپش‌هایی که از تخم‌های باقی‌مانده سر باز کرده‌اند پیش از تخم‌گذاری جدید از بین بروند.",
        "روبالشی، کلاه، شانه و حوله کودک را با آب داغ (بالای ۵۵ درجه) بشویید و موهای سایر اعضای خانواده را هم بررسی کنید.",
      ),
      cautionPointsFa = listOf(
        "محلول‌های حاوی دایمتیکون قابل اشتعال هستند؛ هنگام ماندن محلول روی مو از سشوار، شمع یا شعله کاملاً فاصله بگیرید. در زخم باز سر یا زیر ۲ سال فقط با نظر پزشک.",
      ),
      sourceLabelFa = "AAP Head Lice Clinical Report • CDC",
    ),
    SupplementOrHygieneGuide(
      id = "hyg_feeding_baby_gear",
      tab = CareGuideTab.HYGIENE,
      shortTitleFa = "شیشه‌شیر و پستانک",
      titleFa = "شیشه‌شیر آنتی‌کولیک، پستانک و لوازم مراقبت شیرخوار",
      subtitleFa = "انتخاب سرشیشه مناسب سن، پستانک ایمن BPA-Free و شوینده اسباب‌بازی و لباس نوزاد",
      ageLabelFa = "بدو تولد تا ۲ سال",
      ageFilters = setOf(CareAgeFilter.UNDER_6M, CareAgeFilter.MONTHS_6_24),
      icon = Icons.Rounded.ChildCare,
      iconKind = PediatricIconKind.FORMULA,
      accentRole = TopicAccentRole.TEAL,
      photoResId = R.drawable.img_hyg_babyland_anticolic,
      indicationTitleFa = "کاربرد مراقبتی",
      indicationFa = "کاهش بلع هوا و نفخ شیرخوار با سیستم آنتی‌کولیک، انتخاب ایمن پستانک ارتودنسی و حفظ بهداشت لوازم دهانی و لباس نوزاد.",
      recommendedDosageFa = "انتخاب جریان سرشیشه متناسب با سن (جریان آهسته ۰–۳ ماه، متوسط ۳–۶ ماه، سریع ۶+ ماه) + شست‌وشوی فوری پس از هر وعده.",
      maxDoseTitleFa = "زمان تعویض و ایمنی",
      maxDoseFa = "سرشیشه و پستانک سیلیکونی را هر ۴ تا ۸ هفته یا بلافاصله با کوچک‌ترین ترک، پارگی یا تغییررنگ تعویض کنید.",
      commonInteractionsTitleFa = "تداخل‌ها و موارد پرهیز",
      commonInteractionsFa = "هرگز پستانک را به عسل یا آب‌قند آغشته نکنید (خطر بوتولیسم زیر ۱ سال) و از بند بلند پستانک دور گردن نوزاد پرهیز کنید.",
      shortHighlightFa = "بدون BPA • جریان سرشیشه بر اساس سن • تعویض هر ۱–۲ ماه",
      howToUseTitleFa = "اصول ایمن انتخاب و نگهداری",
      howToUsePointsFa = listOf(
        "در شیرخواران دارای نفخ، شیشه‌شیر آنتی‌کولیک دارای دریچه هوا و بدنه پلی‌پروپیلن بدون BPA انتخاب کنید و حین شیردهی سرشیشه را پر از شیر نگه دارید.",
        "در نوزادان شیرمادرخوار، شروع پستانک بهتر است پس از تثبیت کامل شیردهی (حدود ۳ تا ۴ هفتگی) انجام شود.",
        "اسباب‌بازی‌های دهانی، دندان‌گیر و سطح میز کودک را با شوینده پایه گیاهی بدون عطر بشویید و کاملاً آبکشی کنید.",
        "گوش‌پاک‌کن ایمن کودک (دارای برجستگی مانع) نیز صرفاً برای تمیز کردن لاله بیرونی گوش و ناف است و هرگز نباید وارد مجرای گوش شود.",
      ),
      cautionPointsFa = listOf(
        "گرم‌کردن شیشه‌شیر پلاستیکی در مایکروویو می‌تواند نقاط داغ ایجاد کند؛ از آب گرم یا گرم‌کن استاندارد استفاده کنید و پیش از هر مصرف سلامت سیلیکون را با کشش ملایم بسنجید.",
      ),
      sourceLabelFa = "AAP Safe Infant Feeding • CDC",
    ),
  )

private data class DailyHygieneChecklistItem(
  val id: String,
  val labelFa: String,
)

private val DAILY_HYGIENE_CHECKLIST =
  listOf(
    DailyHygieneChecklistItem("chk_vit_d", "قطره ویتامین D / A+D امروز داده شد"),
    DailyHygieneChecklistItem("chk_iron", "مراقبت دندان پس از قطره آهن / شیر"),
    DailyHygieneChecklistItem("chk_brush", "مسواک یا پاکسازی دهان کودک"),
    DailyHygieneChecklistItem("chk_hands", "شست‌وشوی دست‌ها پیش از وعده غذایی"),
    DailyHygieneChecklistItem("chk_skin", "مرطوب‌کننده ملایم / هواخوری پوست پوشک"),
  )

/**
 * Compact, zero-scroll icon-flowchart screen for Pediatric Supplements & Child Hygiene
 * (مکمل‌ها و بهداشت کودک). Tapping any flowchart icon opens its guided step-by-step sheet.
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun SupplementsHygieneScreen(
  onNavigateAskPharmacist: (categoryId: String) -> Unit,
  onNavigateSkinCare: () -> Unit,
  onNavigateNutrition: () -> Unit,
  childProfile: ChildProfileDemo? = null,
  childBirthDateEpochMs: Long? = null,
  onNavigateMedicationAcademy: (String) -> Unit = {},
) {
  val spacing = ManoTheme.spacing
  var selectedTabIndex by rememberSaveable { mutableIntStateOf(0) }
  var selectedSupplementTopicId by rememberSaveable { mutableStateOf(SupplementTopicFilter.ALL.id) }
  var selectedHygieneTopicId by rememberSaveable { mutableStateOf(HygieneTopicFilter.ALL.id) }
  var selectedAgeFilterId by rememberSaveable { mutableStateOf(CareAgeFilter.ALL.id) }
  var searchQuery by rememberSaveable { mutableStateOf("") }
  var checkedRoutineIds by remember { mutableStateOf(emptySet<String>()) }
  var selectedGuide by remember { mutableStateOf<SupplementOrHygieneGuide?>(null) }
  var showChecklistSheet by remember { mutableStateOf(false) }
  var compareCategoryId by rememberSaveable { mutableStateOf<String?>(null) }
  var compareLeftVariantId by rememberSaveable { mutableStateOf<String?>(null) }
  val listState = rememberLazyListState()
  val coroutineScope = rememberCoroutineScope()

  val effectiveChildAgeMonths = remember(childProfile, childBirthDateEpochMs) {
    LiquidDoseVisualizerEngine.initialAgeMonthsFromProfile(childProfile, childBirthDateEpochMs)
  }
  val recommendedChildBracketId = remember(effectiveChildAgeMonths) {
    SupplementAgeContext.careBracketIdForMonths(effectiveChildAgeMonths)
  }
  val childDisplayName = childProfile?.aliasFa?.takeIf { it.isNotBlank() } ?: "کودک"

  val activeTab = CareGuideTab.entries[selectedTabIndex.coerceIn(0, CareGuideTab.entries.lastIndex)]
  val activeAgeFilter = CareAgeFilter.entries.firstOrNull { it.id == selectedAgeFilterId } ?: CareAgeFilter.ALL

  val visibleGuides =
    remember(activeTab, selectedSupplementTopicId, selectedHygieneTopicId, activeAgeFilter, searchQuery) {
      val normQuery = PersianNormalizer.normalize(searchQuery)
      CHILD_SUPPLEMENTS_AND_HYGIENE_GUIDES.filter { guide ->
        val tabMatch = guide.tab == activeTab
        val topicMatch =
          when (activeTab) {
            CareGuideTab.SUPPLEMENTS ->
              selectedSupplementTopicId == SupplementTopicFilter.ALL.id || guide.id == selectedSupplementTopicId
            CareGuideTab.HYGIENE ->
              selectedHygieneTopicId == HygieneTopicFilter.ALL.id || guide.id == selectedHygieneTopicId
            CareGuideTab.FOOD_SUPPLEMENTS, CareGuideTab.FORMULA -> false
          }
        val ageMatch = activeAgeFilter == CareAgeFilter.ALL || activeAgeFilter in guide.ageFilters
        val queryMatch =
          if (normQuery.isBlank()) {
            true
          } else {
            val catalogText = PediatricSupplementCatalog.forGuideId(guide.id)?.buildSearchableText().orEmpty()
            val haystack =
              PersianNormalizer.normalize(
                "${guide.titleFa} ${guide.shortTitleFa} ${guide.subtitleFa} ${guide.ageLabelFa} " +
                  "${guide.indicationFa} ${guide.maxDoseFa} ${guide.commonInteractionsFa} " +
                  "${guide.howToUsePointsFa.joinToString(" ")} ${guide.cautionPointsFa.joinToString(" ")} $catalogText"
              )
            haystack.contains(normQuery)
          }
        tabMatch && topicMatch && ageMatch && queryMatch
      }
    }

  Box(
    modifier = Modifier.fillMaxSize().testTag("supplements_hygiene_screen"),
    contentAlignment = Alignment.TopCenter,
  ) {
    LazyColumn(
      state = listState,
      modifier = Modifier.fillMaxSize().widthIn(max = 840.dp).testTag("supplements_hygiene_list"),
      contentPadding =
        PaddingValues(
          start = spacing.screenHorizontal,
          end = spacing.screenHorizontal,
          top = spacing.xs,
          bottom = spacing.md,
        ),
      verticalArrangement = Arrangement.spacedBy(8.dp),
    ) {
      // 1. Compact Header with MANO + Direct Pharmacist Pill
      item {
        ManoCompactScreenHeader(
          titleFa = "مکمل‌ها و بهداشت کودک",
          subtitleFa = "فلوچارت تصویری مراقبت • پرسش دارویی با داروساز",
          illustrationResId = R.drawable.mano_orbit_calm,
          accentColor = MaterialTheme.colorScheme.primary,
          modifier = Modifier.testTag("supplements_hygiene_hero_card"),
          trailingAction = {
            Surface(
              onClick = { onNavigateAskPharmacist("otc") },
              color = MaterialTheme.colorScheme.primary,
              shape = RoundedCornerShape(12.dp),
              modifier = Modifier.minimumInteractiveComponentSize().testTag("supplements_ask_pharmacist_btn"),
            ) {
              Row(
                modifier = Modifier.padding(horizontal = 10.dp, vertical = 7.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(4.dp),
              ) {
                Icon(
                  imageVector = Icons.Rounded.LocalPharmacy,
                  contentDescription = "سوال از داروساز",
                  tint = MaterialTheme.colorScheme.onPrimary,
                  modifier = Modifier.size(16.dp),
                )
                Text(
                  text = "داروساز",
                  style = MaterialTheme.typography.labelMedium,
                  fontWeight = FontWeight.Bold,
                  color = MaterialTheme.colorScheme.onPrimary,
                )
              }
            }
          },
        )
      }

      // 2. Clean 4-Tab Category Bar: مکمل‌ها · سرلاک و گین‌آپ · شیرخشک · بهداشت
      item {
        val tabHaptic = LocalHapticFeedback.current
        Surface(
          color = manoCardSurface(),
          shape = RoundedCornerShape(18.dp),
          border = BorderStroke(1.dp, manoBorderColor()),
          modifier = Modifier.fillMaxWidth().testTag("supplements_hygiene_tabs"),
        ) {
          Column(
            modifier = Modifier.fillMaxWidth().padding(6.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp),
          ) {
            val tabRows = CareGuideTab.entries.chunked(2)
            tabRows.forEach { rowTabs ->
              Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(6.dp),
              ) {
                rowTabs.forEach { tab ->
                  val index = CareGuideTab.entries.indexOf(tab)
                  val selected = index == selectedTabIndex
                  val tabAccent =
                    when (tab) {
                      CareGuideTab.SUPPLEMENTS -> TopicAccentRole.GOLD.resolveAccentColor()
                      CareGuideTab.FOOD_SUPPLEMENTS -> TopicAccentRole.CORAL.resolveAccentColor()
                      CareGuideTab.FORMULA -> TopicAccentRole.SKY.resolveAccentColor()
                      CareGuideTab.HYGIENE -> TopicAccentRole.SAGE.resolveAccentColor()
                    }
                  val tabIcon =
                    when (tab) {
                      CareGuideTab.SUPPLEMENTS -> Icons.Rounded.WbSunny
                      CareGuideTab.FOOD_SUPPLEMENTS -> Icons.Rounded.Restaurant
                      CareGuideTab.FORMULA -> Icons.Rounded.ChildCare
                      CareGuideTab.HYGIENE -> Icons.Rounded.CleanHands
                    }
                  val tabBgColor by animateColorAsState(
                    targetValue = if (selected) tabAccent.copy(alpha = 0.15f) else Color.Transparent,
                    animationSpec = ManoMotion.DrawerColorSpec,
                    label = "supp_tab_bg_${tab.id}",
                  )
                  val tabBorderColor by animateColorAsState(
                    targetValue = if (selected) tabAccent else manoBorderColor(),
                    animationSpec = ManoMotion.DrawerColorSpec,
                    label = "supp_tab_border_${tab.id}",
                  )
                  val tabIconScale by animateFloatAsState(
                    targetValue = if (selected) 1.12f else 1f,
                    animationSpec = ManoMotion.TabIconSpring,
                    label = "supp_tab_icon_scale_${tab.id}",
                  )
                  Surface(
                    onClick = {
                      if (selectedTabIndex != index) {
                        tabHaptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                        selectedTabIndex = index
                      }
                    },
                    color = tabBgColor,
                    shape = RoundedCornerShape(13.dp),
                    border = BorderStroke(if (selected) 1.4.dp else 0.75.dp, tabBorderColor),
                    modifier = Modifier.weight(1f).height(48.dp).minimumInteractiveComponentSize().testTag("tab_${tab.id}"),
                  ) {
                    Row(
                      modifier = Modifier.fillMaxSize().padding(horizontal = 10.dp),
                      verticalAlignment = Alignment.CenterVertically,
                      horizontalArrangement = Arrangement.Center,
                    ) {
                      Icon(
                        imageVector = tabIcon,
                        contentDescription = null,
                        tint = if (selected) tabAccent else MaterialTheme.colorScheme.onSurfaceVariant,
                        modifier = Modifier.size(17.dp).scale(tabIconScale),
                      )
                      Spacer(Modifier.width(5.dp))
                      Text(
                        text = tab.labelFa,
                        style = MaterialTheme.typography.labelLarge,
                        fontWeight = if (selected) FontWeight.ExtraBold else FontWeight.Medium,
                        color = if (selected) tabAccent else MaterialTheme.colorScheme.onSurface,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                      )
                    }
                  }
                }
              }
            }
          }
        }
      }

      if (activeTab == CareGuideTab.FOOD_SUPPLEMENTS) {
        item(key = "tab_food_supplements_hub") {
          FoodSupplementsHubSection(
            childAgeMonths = effectiveChildAgeMonths,
            onAskPharmacist = onNavigateAskPharmacist,
          )
        }
      } else if (activeTab == CareGuideTab.FORMULA) {
        item(key = "tab_infant_formula_hub") {
          InfantFormulaHubAndComparatorSection(
            childAgeMonths = effectiveChildAgeMonths,
            childAliasFa = childDisplayName,
            onAskPharmacist = onNavigateAskPharmacist,
          )
        }
      } else {

      if (activeTab == CareGuideTab.SUPPLEMENTS) {
        item(key = "popular_supplements_quick_showcase") {
          PopularSupplementsQuickShowcase(
            onOpenCategoryHub = { categoryId ->
              selectedGuide = CHILD_SUPPLEMENTS_AND_HYGIENE_GUIDES.firstOrNull { it.id == categoryId }
            },
          )
        }
      }

      // 3. Compact Search + Age Filter Strip
      item {
        Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
          ManoInput(
            value = searchQuery,
            onValueChange = { searchQuery = it },
            label = "جست‌وجو در مکمل و بهداشت",
            placeholder = "جست‌وجو: پدی‌لاکت، سیدرال، فیروز، ایروکس، هیدرودرم...",
            leadingIcon = Icons.Rounded.Search,
            trailingIcon = {
              if (searchQuery.isNotEmpty()) {
                ManoIconButton(
                  icon = Icons.Rounded.Close,
                  contentDescription = "پاک کردن جست‌وجو",
                  onClick = { searchQuery = "" },
                )
              }
            },
            singleLine = true,
            testTag = "supplements_hygiene_search_input",
          )

          Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(6.dp),
          ) {
            CareAgeFilter.entries.forEach { age ->
              val selected = activeAgeFilter == age
              Surface(
                onClick = { selectedAgeFilterId = age.id },
                color = if (selected) MaterialTheme.colorScheme.primaryContainer else manoCardSurface(),
                shape = RoundedCornerShape(12.dp),
                border = BorderStroke(1.dp, if (selected) MaterialTheme.colorScheme.primary else manoBorderColor()),
                modifier = Modifier.weight(1f).minimumInteractiveComponentSize().testTag("age_filter_${age.id}"),
              ) {
                  Box(
                  contentAlignment = Alignment.Center,
                  modifier = Modifier.padding(horizontal = 4.dp, vertical = 7.dp),
                ) {
                  Text(
                    text = age.labelFa,
                    style = MaterialTheme.typography.labelSmall,
                    fontWeight = if (selected) FontWeight.Bold else FontWeight.Medium,
                    color = if (selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                  )
                }
              }
            }
          }

          if (activeTab == CareGuideTab.SUPPLEMENTS) {
            FlowRow(
              horizontalArrangement = Arrangement.spacedBy(6.dp),
              verticalArrangement = Arrangement.spacedBy(4.dp),
              modifier = Modifier.fillMaxWidth().testTag("supplements_topic_filters"),
            ) {
              SupplementTopicFilter.entries.forEach { topic ->
                val selected = selectedSupplementTopicId == topic.id
                val topicIcon =
                  when (topic) {
                    SupplementTopicFilter.ALL -> Icons.Rounded.Apps
                    SupplementTopicFilter.VIT_AD_D3 -> Icons.Rounded.WbSunny
                    SupplementTopicFilter.IRON -> Icons.Rounded.WaterDrop
                    SupplementTopicFilter.PROBIOTIC -> Icons.Rounded.Science
                    SupplementTopicFilter.ZINC_MULTI -> Icons.Rounded.Medication
                    SupplementTopicFilter.OMEGA3 -> Icons.Rounded.SetMeal
                  }
                FilterChip(
                  selected = selected,
                  onClick = { selectedSupplementTopicId = topic.id },
                  leadingIcon = { Icon(topicIcon, contentDescription = null, modifier = Modifier.size(16.dp)) },
                  label = { Text(topic.labelFa, style = MaterialTheme.typography.labelSmall, fontWeight = FontWeight.Bold) },
                  modifier = Modifier.minimumInteractiveComponentSize().testTag("supp_topic_chip_${topic.id}"),
                )
              }
            }
          } else {
            FlowRow(
              horizontalArrangement = Arrangement.spacedBy(6.dp),
              verticalArrangement = Arrangement.spacedBy(4.dp),
              modifier = Modifier.fillMaxWidth().testTag("hygiene_topic_filters"),
            ) {
              HygieneTopicFilter.entries.forEach { topic ->
                val selected = selectedHygieneTopicId == topic.id
                val topicIcon =
                  when (topic) {
                    HygieneTopicFilter.ALL -> Icons.Rounded.Apps
                    HygieneTopicFilter.SUN_ECZEMA -> Icons.Rounded.WbSunny
                    HygieneTopicFilter.ANTI_LICE -> Icons.Rounded.HealthAndSafety
                    HygieneTopicFilter.ORAL -> Icons.Rounded.SentimentSatisfiedAlt
                    HygieneTopicFilter.FEEDING_GEAR -> Icons.Rounded.ChildCare
                    HygieneTopicFilter.SKIN_BATH -> Icons.Rounded.Bathtub
                    HygieneTopicFilter.DIAPER -> Icons.Rounded.BabyChangingStation
                    HygieneTopicFilter.EAR_NOSE -> Icons.Rounded.Hearing
                    HygieneTopicFilter.SANITATION -> Icons.Rounded.CleanHands
                  }
                FilterChip(
                  selected = selected,
                  onClick = { selectedHygieneTopicId = topic.id },
                  leadingIcon = { Icon(topicIcon, contentDescription = null, modifier = Modifier.size(16.dp)) },
                  label = { Text(topic.labelFa, style = MaterialTheme.typography.labelSmall, fontWeight = FontWeight.Bold) },
                  modifier = Modifier.minimumInteractiveComponentSize().testTag("hyg_topic_chip_${topic.id}"),
                )
              }
            }
          }

          Surface(
            color = ManoTheme.colors.packshotStage,
            shape = RoundedCornerShape(14.dp),
            border = BorderStroke(1.dp, manoBorderColor()),
            modifier = Modifier.fillMaxWidth().testTag("supplements_academy_quick_links"),
          ) {
            Column(
              modifier = Modifier.padding(10.dp),
              verticalArrangement = Arrangement.spacedBy(6.dp),
            ) {
              Text(
                text = "آموزش تعاملی مصرف (چک‌لیست، زمان‌سنج و تاریخ دورریزی):",
                style = MaterialTheme.typography.labelMedium,
                fontWeight = FontWeight.ExtraBold,
                color = MaterialTheme.colorScheme.primary,
              )
              FlowRow(
                horizontalArrangement = Arrangement.spacedBy(6.dp),
                verticalArrangement = Arrangement.spacedBy(4.dp),
              ) {
                listOf(
                  "inhaler_spacer" to "اسپری تنفسی و دمیار",
                  "nasal_spray" to "اسپری بینی",
                  "antibiotic_suspension" to "تهیه سوسپانسیون",
                  "eye_drops" to "قطره چشمی",
                  "ear_drops" to "قطره گوشی",
                  "multivitamin_drops" to "مولتی‌ویتامین (جدا از زینک)",
                ).forEach { (id, label) ->
                  FilterChip(
                    selected = false,
                    onClick = { onNavigateMedicationAcademy(id) },
                    label = { Text(label, style = MaterialTheme.typography.labelSmall, fontWeight = FontWeight.Bold) },
                    modifier = Modifier.minimumInteractiveComponentSize().testTag("quick_academy_link_$id"),
                  )
                }
              }
            }
          }

          if (recommendedChildBracketId != null) {
            val isChildMatched = selectedAgeFilterId == recommendedChildBracketId
            Surface(
              color = ManoTheme.colors.cyan.container,
              shape = RoundedCornerShape(14.dp),
              border = BorderStroke(1.dp, ManoTheme.colors.cyan.border),
              modifier = Modifier.fillMaxWidth().testTag("supplements_child_age_banner"),
            ) {
              Row(
                modifier = Modifier.fillMaxWidth().padding(horizontal = 10.dp, vertical = 8.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
              ) {
                Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                  Text(
                    text = "پرونده فعال: $childDisplayName · ${SupplementAgeContext.formatAgeLabelFa(effectiveChildAgeMonths)}",
                    style = MaterialTheme.typography.labelMedium,
                    fontWeight = FontWeight.Bold,
                    color = ManoTheme.colors.cyan.accentInk,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                  )
                  val wt = childProfile?.weightKgText?.takeIf { it.isNotBlank() }
                  if (wt != null) {
                    Text(
                      text = "وزن ثبت‌شده: ${PersianNormalizer.toPersianDigits(wt)} کیلوگرم",
                      style = MaterialTheme.typography.labelSmall,
                      color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                  }
                }
                Spacer(Modifier.width(8.dp))
                FilterChip(
                  selected = isChildMatched,
                  onClick = {
                    selectedAgeFilterId = if (isChildMatched) CareAgeFilter.ALL.id else recommendedChildBracketId
                  },
                  label = {
                    Text(
                      text =
                        if (isChildMatched) "نمایش همه سنین"
                        else "متناسب با سن (${SupplementAgeContext.careBracketLabelFa(recommendedChildBracketId)})",
                      style = MaterialTheme.typography.labelSmall,
                      fontWeight = FontWeight.Bold,
                    )
                  },
                  modifier = Modifier.minimumInteractiveComponentSize().testTag("supplements_match_child_age_btn"),
                )
              }
            }
          }
        }
      }

      if (activeTab == CareGuideTab.SUPPLEMENTS) {
        item(key = "supplement_daily_timing_card") {
          SupplementTimingSummaryCard(
            selectedTopicId = selectedSupplementTopicId,
            onSelectTopic = { selectedSupplementTopicId = it },
          )
        }
        item(key = "iron_d3_age_interaction_comparator") {
          IronVitaminD3ComparatorSection(
            childAgeMonths = effectiveChildAgeMonths,
            childAliasFa = childDisplayName,
            onNavigateAskPharmacist = onNavigateAskPharmacist,
          )
        }
      }

      // 4. Visual Flowchart Connector (Step 2 of 3)
      item {
        FlowchartDownConnector(
          labelFa = "گام ۲ از ۳: یک آیکون را برای راهنمای ۴بخشی و فرم‌های ایرانی لمس کنید",
          accentColor = MaterialTheme.colorScheme.primary,
        )
      }

      // 5. Compact 2-Column Icon Flowchart Grid (All 5 guides + Daily Checklist fit above the fold!)
      if (visibleGuides.isEmpty()) {
        item {
          com.example.ui.components.ManoSectionEmptyStateCard(
            domain = com.example.ui.components.ManoEmptyStateDomain.SUPPLEMENTS,
            titleFa = "راهنمای مکمل یا بهداشتی با این فیلتر پیدا نشد",
            subtitleFa = "عبارت جست‌وجو را پاک کنید یا برای انتخاب مکمل و محصول مناسب کودک از داروساز راهنمایی بگیرید.",
            nextStepsFa = listOf(
              "فیلتر سنی و جست‌وجو را بازنشانی کنید تا همه راهنماها برگردند.",
              "در صورت تردید درباره قطره آهن یا ویتامین D با داروساز مشورت کنید.",
            ),
            primaryActionLabelFa = "نمایش همه راهنماها",
            onPrimaryAction = {
              searchQuery = ""
              selectedAgeFilterId = CareAgeFilter.ALL.id
              selectedSupplementTopicId = SupplementTopicFilter.ALL.id
              selectedHygieneTopicId = HygieneTopicFilter.ALL.id
            },
            secondaryActionLabelFa = "پرسش از داروساز",
            onSecondaryAction = { onNavigateAskPharmacist("supplement") },
          )
        }
      } else {
        item(key = "guide_grid_${activeTab.id}") {
          val gridEntries: List<Pair<SupplementOrHygieneGuide?, Boolean>> =
            visibleGuides.map { it to false } + (null to true)
          val rows = gridEntries.chunked(2)

          Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
          rows.forEachIndexed { rowIdx, pair ->
            Row(
              modifier =
                Modifier
                  .fillMaxWidth()
                  .manoSmoothEntrance(
                    staggerIndex = rowIdx.coerceAtMost(5),
                    distanceDp = 14.dp,
                    entranceKey = activeTab.id,
                  ),
              horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
              pair.forEachIndexed { colIdx, (guide, isChecklistTile) ->
                if (isChecklistTile) {
                  ManoFlowchartIconTile(
                    titleFa = "چک‌لیست روزانه",
                    subtitleFa = "مکمل و بهداشت امروز",
                    badgeFa = "${checkedRoutineIds.size} از ${DAILY_HYGIENE_CHECKLIST.size}",
                    icon = Icons.Rounded.CheckCircle,
                    accentColor = TopicAccentRole.TEAL.resolveAccentColor(),
                    selected = checkedRoutineIds.size == DAILY_HYGIENE_CHECKLIST.size,
                    onClick = { showChecklistSheet = true },
                    modifier = Modifier.weight(1f).testTag("daily_hygiene_checklist_card"),
                  )
                } else if (guide != null) {
                  val stepNum = (rowIdx * 2 + colIdx + 1).toString()
                  ManoFlowchartIconTile(
                    titleFa = guide.shortTitleFa,
                    subtitleFa = guide.ageLabelFa,
                    icon = guide.icon,
                    accentColor = guide.accentRole.resolveAccentColor(),
                    photoResId = guide.photoResId,
                    photoTestTag = guide.photoResId?.let { "guide_card_photo_${guide.id}" },
                    stepNumberFa = stepNum,
                    onClick = { selectedGuide = guide },
                    modifier = Modifier.weight(1f).testTag("guide_card_${guide.id}"),
                  )
                }
              }
              if (pair.size == 1) {
                Spacer(Modifier.weight(1f))
              }
            }
          }
          }
        }
      }

      // 5B. Internal Commonly Used Child Supplements Section with "اطلاعات بیشتر" Buttons
      item {
        val popularSupplements =
          remember {
            CHILD_SUPPLEMENTS_AND_HYGIENE_GUIDES.filter { it.tab == CareGuideTab.SUPPLEMENTS }
          }
        CommonlyUsedSupplementsSection(
          supplements = popularSupplements,
          onMoreInfoClick = { guide -> selectedGuide = guide },
        )
      }

      // 5C. Step 3: Interactive Iranian Brand Comparator (Supplements & Hygiene Per-Dose Comparison)
      item(key = "iranian_brand_comparator") {
        Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
          Text(
            text = "گام ۳ از ۳ · مقایسه کنارهم برندهای ایرانی",
            style = MaterialTheme.typography.labelLarge,
            fontWeight = FontWeight.Bold,
            color = MaterialTheme.colorScheme.primary,
          )
          IranianBrandComparatorCard(
            preferredCategoryId = compareCategoryId,
            preferredLeftVariantId = compareLeftVariantId,
            showHygieneByDefault = activeTab == CareGuideTab.HYGIENE,
          )
        }
      }

      item(key = "verified_formula_guide") {
        VerifiedInfantFormulaGuideCard(
          childAgeMonths = effectiveChildAgeMonths,
          childAliasFa = childDisplayName,
        )
      }
      }

      if (BuildConfig.CARE_REVIEW_BUILD) {
        item(key = "catalog_intake_review") {
          CatalogIntakeReviewCard(
            childAgeMonths = effectiveChildAgeMonths,
            childAliasFa = childDisplayName,
          )
        }
      }

      // 6. Compact Bottom 2-Button Quick Strip (Skin & Nutrition)
      item {
        Row(
          modifier = Modifier.fillMaxWidth(),
          horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
          ManoButton(
            text = "پوست و پوشک",
            onClick = onNavigateSkinCare,
            variant = ManoButtonVariant.Secondary,
            leadingIcon = Icons.Rounded.Spa,
            contentPadding = PaddingValues(horizontal = 10.dp, vertical = 10.dp),
            modifier = Modifier.weight(1f),
            testTag = "supplements_open_skin_btn",
          )
          ManoButton(
            text = "تغذیه کودک",
            onClick = onNavigateNutrition,
            variant = ManoButtonVariant.Secondary,
            leadingIcon = Icons.Rounded.Restaurant,
            contentPadding = PaddingValues(horizontal = 10.dp, vertical = 10.dp),
            modifier = Modifier.weight(1f),
            testTag = "supplements_open_nutrition_btn",
          )
        }
      }
    }

    // Dedicated full-page Category Hub View with smooth RTL slide & fade enter/exit
    val activeSupplementHubGuide = selectedGuide?.takeIf { it.tab == CareGuideTab.SUPPLEMENTS }
    var lastSupplementHubGuide by remember { mutableStateOf<SupplementOrHygieneGuide?>(null) }
    if (activeSupplementHubGuide != null) {
      lastSupplementHubGuide = activeSupplementHubGuide
    }
    AnimatedVisibility(
      visible = activeSupplementHubGuide != null,
      enter = ManoMotion.categoryHubEnter(),
      exit = ManoMotion.categoryHubExit(),
    ) {
      (activeSupplementHubGuide ?: lastSupplementHubGuide)?.let { guide ->
        DedicatedSupplementCategoryHubView(
          categoryId = guide.id,
          titleFa = guide.titleFa,
          subtitleFa = guide.subtitleFa,
          ageLabelFa = guide.ageLabelFa,
          photoResId = guide.photoResId,
          indicationTitleFa = guide.indicationTitleFa,
          indicationFa = guide.indicationFa,
          recommendedDosageFa = guide.recommendedDosageFa,
          maxDoseTitleFa = guide.maxDoseTitleFa,
          maxDoseFa = guide.maxDoseFa,
          commonInteractionsTitleFa = guide.commonInteractionsTitleFa,
          commonInteractionsFa = guide.commonInteractionsFa,
          howToUseTitleFa = guide.howToUseTitleFa,
          howToUsePointsFa = guide.howToUsePointsFa,
          cautionPointsFa = guide.cautionPointsFa,
          sourceLabelFa = guide.sourceLabelFa,
          accentRole = guide.accentRole,
          childAgeMonths = effectiveChildAgeMonths,
          onBack = { selectedGuide = null },
          onAskPharmacist = { category ->
            selectedGuide = null
            onNavigateAskPharmacist(category)
          },
        )
      }
    }
  }

  // Detail Flowchart Bottom Sheet for Hygiene guides
  selectedGuide?.takeIf { it.tab == CareGuideTab.HYGIENE }?.let { guide ->
    val accent = guide.accentRole.resolveAccentColor()
    ManoFlowDetailBottomSheet(
      titleFa = guide.titleFa,
      subtitleFa = "${guide.subtitleFa} • ${guide.ageLabelFa}",
      icon = guide.icon,
      accentColor = accent,
      onDismiss = { selectedGuide = null },
    ) {
      if (guide.photoResId != null) {
        Surface(
          shape = RoundedCornerShape(16.dp),
          border = BorderStroke(1.dp, accent.copy(alpha = 0.25f)),
          modifier =
            Modifier
              .fillMaxWidth()
              .height(156.dp)
              .testTag("supplement_guide_sheet_photo_${guide.id}"),
        ) {
          Image(
            painter = painterResource(id = guide.photoResId),
            contentDescription = guide.titleFa,
            contentScale = ContentScale.Crop,
            modifier = Modifier.fillMaxSize(),
          )
        }
      }
      Surface(
        color = manoCardSurface(),
        shape = RoundedCornerShape(16.dp),
        border = BorderStroke(1.dp, accent.copy(alpha = 0.25f)),
        modifier = Modifier.fillMaxWidth().testTag("supplement_guide_detail_sheet"),
      ) {
        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
          Text(
            text = "۱. ${guide.indicationTitleFa}",
            style = MaterialTheme.typography.labelLarge,
            fontWeight = FontWeight.Bold,
            color = accent,
          )
          Text(
            text = guide.indicationFa,
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurface,
          )
        }
      }
      val usageGuide = remember(guide.id) { PediatricSupplementCatalog.forGuideId(guide.id) }
      if (usageGuide != null) {
        PediatricSupplementTimingCard(
          timingHeadlineFa = usageGuide.timingHeadlineFa,
          timingDetailsFa = usageGuide.timingDetailsFa,
          accentColor = accent,
          testTagValue = "supplement_guide_sheet_timing_card",
        )
        PediatricPharmacyProductVariantsCard(
          usageGuide = usageGuide,
          accentColor = accent,
          testTagValue = "supplement_guide_sheet_variants_card",
          childAgeMonths = effectiveChildAgeMonths,
          onCompareVariant = { variant ->
            val cmpCat = PediatricSupplementCatalog.findCompareCategoryForVariant(variant.id)
            if (cmpCat != null) {
              compareCategoryId = cmpCat.id
              compareLeftVariantId = variant.id
              selectedGuide = null
              val targetIndex =
                listState.layoutInfo.visibleItemsInfo
                  .firstOrNull { it.key == "iranian_brand_comparator" }
                  ?.index
                  ?: 6
              coroutineScope.launch {
                listState.animateScrollToItem(index = targetIndex)
              }
            }
          },
        )
      }

      Surface(
        color = accent.copy(alpha = 0.08f),
        shape = RoundedCornerShape(16.dp),
        border = BorderStroke(1.dp, accent.copy(alpha = 0.34f)),
        modifier = Modifier.fillMaxWidth().testTag("supplement_guide_sheet_max_dose_card"),
      ) {
        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
          Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            Icon(Icons.Rounded.MedicalInformation, contentDescription = null, tint = accent, modifier = Modifier.size(18.dp))
            Text(
              text = "۲. دوز مرجع و ${guide.maxDoseTitleFa}",
              style = MaterialTheme.typography.labelLarge,
              fontWeight = FontWeight.Bold,
              color = accent,
            )
          }
          Text(
            text = guide.recommendedDosageFa,
            style = MaterialTheme.typography.bodySmall,
            fontWeight = FontWeight.Medium,
            color = MaterialTheme.colorScheme.onSurface,
          )
          Surface(
            color = manoCardSurface(),
            shape = RoundedCornerShape(12.dp),
            border = BorderStroke(1.dp, ManoTheme.colors.coral.border),
            modifier = Modifier.fillMaxWidth(),
          ) {
            Row(
              modifier = Modifier.padding(horizontal = 10.dp, vertical = 8.dp),
              horizontalArrangement = Arrangement.spacedBy(6.dp),
              verticalAlignment = Alignment.Top,
            ) {
              Icon(
                imageVector = Icons.Rounded.WarningAmber,
                contentDescription = null,
                tint = ManoTheme.colors.coral.accent,
                modifier = Modifier.size(16.dp),
              )
              Text(
                text = guide.maxDoseFa,
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurface,
              )
            }
          }
        }
      }

      Surface(
        color = ManoTheme.colors.gold.container,
        shape = RoundedCornerShape(16.dp),
        border = BorderStroke(1.dp, ManoTheme.colors.gold.border),
        modifier = Modifier.fillMaxWidth().testTag("supplement_guide_sheet_interactions_card"),
      ) {
        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
          Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            Icon(Icons.Rounded.SwapHoriz, contentDescription = null, tint = ManoTheme.colors.gold.accent, modifier = Modifier.size(18.dp))
            Text(
              text = "۳. ${guide.commonInteractionsTitleFa}",
              style = MaterialTheme.typography.labelLarge,
              fontWeight = FontWeight.Bold,
              color = ManoTheme.colors.gold.accentInk,
            )
          }
          Text(
            text = guide.commonInteractionsFa,
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurface,
          )
        }
      }

      Surface(
        color = manoCardSurface(),
        shape = RoundedCornerShape(16.dp),
        border = BorderStroke(1.dp, accent.copy(alpha = 0.25f)),
        modifier = Modifier.fillMaxWidth(),
      ) {
        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
          Text(
            text = "۴. ${guide.howToUseTitleFa}",
            style = MaterialTheme.typography.labelLarge,
            fontWeight = FontWeight.Bold,
            color = accent,
          )
          ClinicalBulletList(items = guide.howToUsePointsFa, bulletColor = accent)
        }
      }

      FlowchartDownConnector(accentColor = accent)

      SeverityAlert(
        severity = AlertSeverity.CAUTION,
        title = "۲. نکات ایمنی و احتیاط",
        body = guide.cautionPointsFa.joinToString("\n• ", prefix = "• "),
      )

      Text(
        text = "منبع علمی: ${guide.sourceLabelFa}",
        style = MaterialTheme.typography.labelSmall,
        color = MaterialTheme.colorScheme.onSurfaceVariant,
      )

      ManoButton(
        text = "سوال از داروساز درباره این مورد",
        onClick = {
          val cat = if (guide.tab == CareGuideTab.SUPPLEMENTS) "supplement" else "skin"
          selectedGuide = null
          onNavigateAskPharmacist(cat)
        },
        leadingIcon = Icons.Rounded.LocalPharmacy,
        fullWidth = true,
      )
    }
  }

  // Interactive Daily Routine Checklist Bottom Sheet
  if (showChecklistSheet) {
    ManoFlowDetailBottomSheet(
      titleFa = "چک‌لیست روزانه مکمل و بهداشت",
      subtitleFa = "${checkedRoutineIds.size} از ${DAILY_HYGIENE_CHECKLIST.size} مورد امروز انجام شده است",
      icon = Icons.Rounded.CheckCircle,
      accentColor = TopicAccentRole.TEAL.resolveAccentColor(),
      onDismiss = { showChecklistSheet = false },
    ) {
      FlowRow(
        horizontalArrangement = Arrangement.spacedBy(8.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp),
      ) {
        DAILY_HYGIENE_CHECKLIST.forEach { item ->
          val checked = item.id in checkedRoutineIds
          FilterChip(
            selected = checked,
            onClick = {
              checkedRoutineIds =
                if (checked) checkedRoutineIds - item.id else checkedRoutineIds + item.id
            },
            leadingIcon =
              if (checked) {
                { Icon(Icons.Rounded.CheckCircle, contentDescription = null, modifier = Modifier.size(16.dp)) }
              } else {
                null
              },
            label = { Text(item.labelFa) },
            modifier = Modifier.minimumInteractiveComponentSize().testTag("routine_${item.id}"),
          )
        }
      }
      ManoButton(
        text = "پرسش از داروساز درباره برنامه روزانه مکمل",
        onClick = {
          showChecklistSheet = false
          onNavigateAskPharmacist("supplement")
        },
        variant = ManoButtonVariant.Secondary,
        fullWidth = true,
      )
    }
  }
}

@Composable
private fun CommonlyUsedSupplementsSection(
  supplements: List<SupplementOrHygieneGuide>,
  onMoreInfoClick: (SupplementOrHygieneGuide) -> Unit,
  modifier: Modifier = Modifier,
) {
  if (supplements.isEmpty()) return
  val primaryAccent = MaterialTheme.colorScheme.primary

  Surface(
    color = manoCardSurface(),
    shape = ManoComponentDefaults.CardShape,
    border = BorderStroke(1.dp, manoBorderColor()),
    shadowElevation = 0.dp,
    modifier = modifier.fillMaxWidth().testTag("popular_supplements_section"),
  ) {
    Column(
      modifier = Modifier.fillMaxWidth().padding(14.dp),
      verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
      Row(
        modifier = Modifier.fillMaxWidth(),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(10.dp),
      ) {
        Surface(
          color = primaryAccent.copy(alpha = 0.12f),
          shape = RoundedCornerShape(12.dp),
          modifier = Modifier.size(38.dp),
        ) {
          Box(contentAlignment = Alignment.Center) {
            Icon(
              imageVector = Icons.Rounded.HealthAndSafety,
              contentDescription = null,
              tint = primaryAccent,
              modifier = Modifier.size(20.dp),
            )
          }
        }
        Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
          Text(
            text = "مکمل‌های پرمصرف کودک",
            style = MaterialTheme.typography.titleMedium,
            fontWeight = FontWeight.Bold,
            color = MaterialTheme.colorScheme.onSurface,
          )
          Text(
            text = "قطره، شربت و ساشه مکمل‌های کودک با نحوه مصرف و زمان مصرف",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
          )
        }
      }

      HorizontalDivider(color = manoBorderColor())

      supplements.forEachIndexed { index, supplement ->
        val accent = supplement.accentRole.resolveAccentColor()
        Row(
          modifier =
            Modifier
              .fillMaxWidth()
              .padding(vertical = 4.dp)
              .testTag("popular_supplement_item_${supplement.id}"),
          verticalAlignment = Alignment.CenterVertically,
          horizontalArrangement = Arrangement.spacedBy(10.dp),
        ) {
          if (supplement.photoResId != null) {
            Surface(
              shape = RoundedCornerShape(13.dp),
              border = BorderStroke(1.dp, accent.copy(alpha = 0.25f)),
              modifier = Modifier.size(48.dp).testTag("popular_supplement_photo_${supplement.id}"),
            ) {
              Image(
                painter = painterResource(id = supplement.photoResId),
                contentDescription = supplement.titleFa,
                contentScale = ContentScale.Crop,
                modifier = Modifier.fillMaxSize().clip(RoundedCornerShape(13.dp)),
              )
            }
          } else {
            Surface(
              color = accent.copy(alpha = 0.14f),
              shape = RoundedCornerShape(12.dp),
              border = BorderStroke(1.dp, accent.copy(alpha = 0.25f)),
              modifier = Modifier.size(48.dp),
            ) {
              Box(contentAlignment = Alignment.Center) {
                Icon(
                  imageVector = supplement.icon,
                  contentDescription = null,
                  tint = accent,
                  modifier = Modifier.size(22.dp),
                )
              }
            }
          }

          Column(
            modifier = Modifier.weight(1f),
            verticalArrangement = Arrangement.spacedBy(3.dp),
          ) {
            Row(
              verticalAlignment = Alignment.CenterVertically,
              horizontalArrangement = Arrangement.spacedBy(6.dp),
            ) {
              Text(
                text = supplement.shortTitleFa,
                style = MaterialTheme.typography.titleSmall,
                fontWeight = FontWeight.Bold,
                color = MaterialTheme.colorScheme.onSurface,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
                modifier = Modifier.weight(1f, fill = false),
              )
              Surface(
                color = accent.copy(alpha = 0.12f),
                shape = RoundedCornerShape(8.dp),
              ) {
                Text(
                  text = supplement.ageLabelFa,
                  style = MaterialTheme.typography.labelSmall,
                  fontWeight = FontWeight.SemiBold,
                  color = accent,
                  modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp),
                  maxLines = 1,
                )
              }
            }
            Text(
              text = supplement.subtitleFa,
              style = MaterialTheme.typography.bodySmall,
              color = MaterialTheme.colorScheme.onSurfaceVariant,
              maxLines = 2,
              overflow = TextOverflow.Ellipsis,
            )
            Text(
              text = supplement.shortHighlightFa,
              style = MaterialTheme.typography.labelSmall,
              fontWeight = FontWeight.Medium,
              color = accent,
              maxLines = 2,
              overflow = TextOverflow.Ellipsis,
            )
          }

          ManoButton(
            text = "اطلاعات بیشتر",
            onClick = { onMoreInfoClick(supplement) },
            variant = ManoButtonVariant.Secondary,
            leadingIcon = Icons.Rounded.Info,
            contentPadding = PaddingValues(horizontal = 10.dp, vertical = 8.dp),
            testTag = "popular_supplement_more_btn_${supplement.id}",
          )
        }

        if (index < supplements.lastIndex) {
          HorizontalDivider(color = manoBorderColor().copy(alpha = 0.7f))
        }
      }
    }
  }
}
