package com.example.ui.components

import androidx.annotation.DrawableRes
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.animateContentSize
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.animation.togetherWith
import com.example.ui.theme.ManoMotion
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.ChildCare
import androidx.compose.material.icons.rounded.CleanHands
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.HealthAndSafety
import androidx.compose.material.icons.rounded.Info
import androidx.compose.material.icons.rounded.LocalPharmacy
import androidx.compose.material.icons.rounded.MedicalInformation
import androidx.compose.material.icons.rounded.Restaurant
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material.icons.rounded.Shield
import androidx.compose.material.icons.rounded.Spa
import androidx.compose.material.icons.rounded.SwapHoriz
import androidx.compose.material.icons.rounded.Verified
import androidx.compose.material.icons.rounded.WarningAmber
import androidx.compose.material.icons.rounded.WaterDrop
import androidx.compose.material.icons.rounded.WbSunny
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.R
import com.example.domain.util.PersianNormalizer
import com.example.ui.theme.LocalManoDarkTheme
import com.example.ui.theme.ManoTheme

@DrawableRes
fun supplement3dIconRes(productId: String): Int? =
  when (productId) {
    "rec_vit_d3", "supp_vit_ad_d3" -> R.drawable.img_supp_3d_vit_d3
    "rec_iron_drops", "supp_iron" -> R.drawable.img_supp_3d_iron
    "rec_zinc_multi", "supp_zinc_multi" -> R.drawable.img_supp_3d_zinc_multi
    "rec_probiotic", "supp_probiotic" -> R.drawable.img_supp_3d_probiotic
    "rec_omega3", "supp_omega3" -> R.drawable.img_supp_3d_omega3
    "rec_food_cereal", "supp_food_cereal" -> R.drawable.img_supp_3d_food_cereal
    "rec_formula", "supp_formula" -> R.drawable.img_supp_3d_formula
    else -> null
  }

val SUPPLEMENT_3D_PREVIEW_RES_IDS: List<Int> =
  listOf(
    R.drawable.img_supp_3d_vit_d3,
    R.drawable.img_supp_3d_iron,
    R.drawable.img_supp_3d_zinc_multi,
    R.drawable.img_supp_3d_probiotic,
    R.drawable.img_supp_3d_omega3,
    R.drawable.img_supp_3d_food_cereal,
  )

enum class ChildCareProductGroup(
  val id: String,
  val labelFa: String,
  val countLabelFa: String,
  val duoArt: DuoProductArt,
  val defaultPharmacistCategory: String,
) {
  SUPPLEMENTS(
    id = "supplements",
    labelFa = "مکمل‌ها",
    countLabelFa = "۵ مورد",
    duoArt = DuoProductArt.TAB_SUPPLEMENTS,
    defaultPharmacistCategory = "supplement",
  ),
  HYGIENE(
    id = "hygiene",
    labelFa = "بهداشت",
    countLabelFa = "۵ مورد",
    duoArt = DuoProductArt.TAB_HYGIENE,
    defaultPharmacistCategory = "skin",
  ),
}

enum class ChildCareAgeFilter(val id: String, val labelFa: String) {
  ALL("all", "همه"),
  UNDER_6M("0_6m", "۰-۶ ماه"),
  MONTHS_6_24("6_24m", "۶-۲۴ ماه"),
  YEARS_2_6("2_6y", "۲-۶ سال"),
}

data class DailyChildCareRoutineItem(
  val id: String,
  val labelFa: String,
)

val DAILY_CHILD_CARE_ROUTINE: List<DailyChildCareRoutineItem> =
  listOf(
    DailyChildCareRoutineItem("chk_vit_d", "قطره ویتامین D / A+D امروز داده شد"),
    DailyChildCareRoutineItem("chk_iron", "مراقبت دندان پس از قطره آهن / شیر"),
    DailyChildCareRoutineItem("chk_brush", "مسواک یا پاکسازی دهان کودک"),
    DailyChildCareRoutineItem("chk_hands", "شست‌وشوی دست‌ها پیش از وعده غذایی"),
    DailyChildCareRoutineItem("chk_skin", "مرطوب‌کننده ملایم / هواخوری پوست پوشک"),
  )

data class RecommendedChildCareProduct(
  val id: String,
  val group: ChildCareProductGroup,
  val titleFa: String,
  val subtitleFa: String,
  val categoryTagFa: String,
  val ageHintFa: String,
  val ageFilters: Set<ChildCareAgeFilter>,
  val pharmacistCategoryId: String,
  val icon: ImageVector,
  val duoArt: DuoProductArt,
  @DrawableRes val photoResId: Int? = null,
  val accentRole: TopicAccentRole,
  val recommendedDosageTitleFa: String,
  val recommendedDosageFa: String,
  val dosageTimingFa: String,
  val indicationTitleFa: String,
  val indicationFa: String,
  val maxDoseTitleFa: String,
  val maxDoseFa: String,
  val commonInteractionsTitleFa: String,
  val commonInteractionsFa: String,
  val howToUseTitleFa: String,
  val howToUsePointsFa: List<String>,
  val cautionPointsFa: List<String>,
  val sourceLabelFa: String,
) {
  val selectionTipsFa: List<String>
    get() = howToUsePointsFa + cautionPointsFa
}

val RECOMMENDED_SUPPLEMENTS_HYGIENE_PRODUCTS: List<RecommendedChildCareProduct> =
  listOf(
    // --- 5 PEDIATRIC SUPPLEMENTS ---
    RecommendedChildCareProduct(
      id = "rec_vit_d3",
      group = ChildCareProductGroup.SUPPLEMENTS,
      titleFa = "قطره ویتامین A+D یا D3 کودک",
      subtitleFa = "مکمل پایه رشد استخوان و ایمنی • شروع معمولاً از ۱۵ روزگی",
      categoryTagFa = "مکمل پایه",
      ageHintFa = "۱۵ روزگی+",
      ageFilters = setOf(ChildCareAgeFilter.UNDER_6M, ChildCareAgeFilter.MONTHS_6_24, ChildCareAgeFilter.YEARS_2_6),
      pharmacistCategoryId = "supplement",
      icon = Icons.Rounded.WbSunny,
      duoArt = DuoProductArt.VITAMIN_D,
      photoResId = R.drawable.img_supp_vit_d3,
      accentRole = TopicAccentRole.GOLD,
      recommendedDosageTitleFa = "دوز مرجع پیشنهادی (کشوری / AAP)",
      recommendedDosageFa = "راهنمای CDC/AAP برای شیرخواران شیرمادرخوار و تغذیه مختلط، ۴۰۰ IU ویتامین D روزانه از روزهای نخست را مطرح می‌کند؛ برنامه محلی و دریافت شیرخشک باید بررسی شود. تعداد قطره یا mL صرفاً با غلظت و قطره‌چکان همان فرآورده مشخص می‌شود.",
      dosageTimingFa = "یک‌بار در روز، صبح یا ظهر همراه یا بلافاصله پس از وعده شیر یا غذا",
      indicationTitleFa = "کاربرد مکمل",
      indicationFa = "پیشگیری از راشیتیسم (نرمی استخوان)، کمک به جذب کلسیم، رشد استخوان و دندان و تقویت ایمنی شیرخوار و کودک.",
      maxDoseTitleFa = "دوز ماکسیمم مجاز روزانه (سقف ایمنی)",
      maxDoseFa = "ویتامین D: ۰ تا ۶ ماه حداکثر ۱۰۰۰ IU، ۷ تا ۱۲ ماه ۱۵۰۰ IU، ۱ تا ۳ سال ۲۵۰۰ IU و ۴ تا ۸ سال ۳۰۰۰ IU در روز. در قطره A+D، سقف ایمن ویتامین A زیر ۳ سال حدود ۲۰۰۰ IU (۶۰۰ میکروگرم) در روز است.",
      commonInteractionsTitleFa = "تداخل رایج دارویی و غذایی",
      commonInteractionsFa = "هم‌زمانی با شیرخشک غنی‌شده یا مولتی‌ویتامین باعث تجمع بیش از حد ویتامین A و D می‌شود؛ داروهای ضدتشنج (فنوباربیتال، فنی‌توئین) و کورتون‌ها نیاز به ویتامین D را تغییر می‌دهند؛ با دیورتیک‌های تیازیدی و دوز بالای کلسیم نیاز به پایش پزشک دارد.",
      howToUseTitleFa = "اصول مصرف ایمن و روزانه",
      howToUsePointsFa = listOf(
        "طبق برنامه کشوری مراقبت کودک، معمولاً از ۱۵ روزگی شروع می‌شود (نیاز روزانه رایج نوزادان ۴۰۰ واحد ویتامین D).",
        "بهتر است در زمان ثابت روز و همراه وعده شیر یا غذا داده شود تا جذب ویتامین‌های محلول در چربی بهتر باشد.",
        "پیش از انتخاب قطره A+D یا D3 ساده، فرمولاسیون استاندارد با قطره‌چکان مدرج و غلظت هر میلی‌لیتر را با داروساز تطبیق دهید.",
      ),
      cautionPointsFa = listOf(
        "اگر کودک شیرخشک غنی‌شده یا مولتی‌ویتامین مصرف می‌کند، برای جلوگیری از دریافت مضاعف ویتامین A و D حتماً با داروساز مشورت کنید.",
        "بطری را در جای خشک، خنک و دور از نور مستقیم آفتاب نگهداری کنید.",
      ),
      sourceLabelFa = "دستورالعمل کشوری سلامت کودک • AAP",
    ),
    RecommendedChildCareProduct(
      id = "rec_iron_drops",
      group = ChildCareProductGroup.SUPPLEMENTS,
      titleFa = "قطره و شربت آهن کودک (سیدرال، لیپوزوفر، فروگلوبین)",
      subtitleFa = "قطره و شربت • ۱–۲ ساعت فاصله از شیر، شربت پس از غذا",
      categoryTagFa = "قطره و شربت آهن",
      ageHintFa = "۶ ماه تا ۱۲ سال",
      ageFilters = setOf(ChildCareAgeFilter.MONTHS_6_24, ChildCareAgeFilter.YEARS_2_6),
      pharmacistCategoryId = "supplement",
      icon = Icons.Rounded.WaterDrop,
      duoArt = DuoProductArt.IRON_DROPS,
      photoResId = R.drawable.img_supp_iron,
      accentRole = TopicAccentRole.CORAL,
      recommendedDosageTitleFa = "دوز مرجع پیشنهادی (بر اساس وزن و غلظت)",
      recommendedDosageFa = "مقدار پیشگیری یا درمان باید جداگانه با سن، وزن، تغذیه، نارس‌بودن و دستور معتبر محلی تطبیق داده شود. معیار mg آهن المنتال است، نه وزن نمک آهن یا تعداد عمومی قطره.",
      dosageTimingFa = "قطره معمولی بین وعده‌ها (۱–۲ ساعت فاصله از شیر)؛ لیپوزومال در ساعت ثابت؛ شربت پس از ناهار یا شام",
      indicationTitleFa = "کاربرد مکمل",
      indicationFa = "پیشگیری و کمک به درمان کم‌خونی فقر آهن، حمایت از خون‌سازی، اکسیژن‌رسانی، انرژی و تکامل شناختی کودک.",
      maxDoseTitleFa = "دوز ماکسیمم مجاز روزانه (سقف ایمنی)",
      maxDoseFa = "سقف قابل تحمل (UL) آهن المنتال در کودکان ۱ ماه تا ۱۳ سال: حداکثر ۴۰ میلی‌گرم در روز از تمام منابع (غذا و مکمل). مقادیر بالاتر خطر مسمومیت حاد دارد و فقط با تجویز پزشک مجاز است.",
      commonInteractionsTitleFa = "تداخل رایج دارویی و غذایی",
      commonInteractionsFa = "شیر، ماست، مکمل کلسیم و چای جذب آهن را کم می‌کنند (۱ تا ۲ ساعت فاصله)؛ زینک با دوز بالا با جذب آهن رقابت دارد؛ با لووتیروکسین، آنتی‌اسیدها و آنتی‌بیوتیک‌های کینولونی/تتراسایکلینی تداخل دارد (حداقل ۲ ساعت فاصله). ویتامین C جذب آن را بهتر می‌کند.",
      howToUseTitleFa = "نحوه دادن قطره آهن بدون سیاه شدن دندان",
      howToUsePointsFa = listOf(
        "معمولاً هم‌زمان با شروع غذای کمکی (پایان ۶ ماهگی) آغاز می‌شود؛ در نوزادان نارس زمان شروع ممکن است زودتر (معمولاً ۲ میلی‌گرم/کیلوگرم) و با نظر پزشک باشد.",
        "کودک را نیمه‌نشسته نگه دارید و مقدار تجویزی را آهسته با وسیله مدرج اختصاصی به سمت داخل گونه بدهید؛ برای شیرخوار آب یا غذای کمکی صرفاً برای مصرف دارو اضافه نکنید. مراقبت دهان متناسب با سن انجام شود.",
        "غلظت آهن المنتال در هر میلی‌لیتر روی برچسب هر فرآورده متفاوت است؛ پیش از شروع با داروساز بررسی کنید.",
      ),
      cautionPointsFa = listOf(
        "از دادن قطره آهن هم‌زمان با شیر، ماست یا چای خودداری کنید؛ حداقل ۱ تا ۲ ساعت فاصله بگذارید تا جذب آهن کاهش نیابد.",
        "تیره شدن رنگ مدفوع هنگام مصرف قطره آهن طبیعی است؛ اما یبوست شدید یا بی‌قراری را با پزشک یا داروساز مطرح کنید.",
      ),
      sourceLabelFa = "WHO • AAP Pediatric Nutrition",
    ),
    RecommendedChildCareProduct(
      id = "rec_zinc_multi",
      group = ChildCareProductGroup.SUPPLEMENTS,
      titleFa = "قطره و شربت مولتی‌ویتامین و زینک (سانستول، پدیابست، میم)",
      subtitleFa = "قطره و شربت • مصرف صبح یا ظهر همراه غذا (نه شب)",
      categoryTagFa = "مولتی‌ویتامین و زینک",
      ageHintFa = "۶ ماه تا ۶ سال",
      ageFilters = setOf(ChildCareAgeFilter.MONTHS_6_24, ChildCareAgeFilter.YEARS_2_6),
      pharmacistCategoryId = "supplement",
      icon = Icons.Rounded.HealthAndSafety,
      duoArt = DuoProductArt.ZINC_MULTI,
      photoResId = R.drawable.img_supp_zinc_multi,
      accentRole = TopicAccentRole.TEAL,
      recommendedDosageTitleFa = "دوز مرجع پیشنهادی (WHO / AAP)",
      recommendedDosageFa = "در دوره اسهال حاد با نظر پزشک یا داروساز: زیر ۶ ماه معمولاً ۱۰ میلی‌گرم و ۶ ماه تا ۵ سال ۲۰ میلی‌گرم زینک المنتال روزانه به مدت ۱۰ تا ۱۴ روز. مقدار قطره یا شربت مولتی‌ویتامین طبق سن و بروشور برند تعیین می‌شود.",
      dosageTimingFa = "صبح پس از صبحانه یا ظهر همراه ناهار (نه شب)؛ ۱–۲ ساعت فاصله بین زینک و آهن",
      indicationTitleFa = "کاربرد مکمل",
      indicationFa = "کاهش طول و شدت اسهال حاد کودک (پروتکل WHO)، جبران کمبود روی، کمک به ترمیم پوست و مخاط و حمایت از رشد و ایمنی.",
      maxDoseTitleFa = "دوز ماکسیمم مجاز روزانه (سقف ایمنی)",
      maxDoseFa = "سقف ایمنی مصرف مزمن زینک (IOM/NIH): ۰ تا ۶ ماه ۴ میلی‌گرم، ۷ تا ۱۲ ماه ۵ میلی‌گرم، ۱ تا ۳ سال ۷ میلی‌گرم و ۴ تا ۸ سال ۱۲ میلی‌گرم/روز (در اسهال حاد کوتاه‌مدت ۱۰–۱۴ روزه زیر نظر پزشک تا ۲۰ میلی‌گرم/روز).",
      commonInteractionsTitleFa = "تداخل رایج دارویی و غذایی",
      commonInteractionsFa = "مصرف هم‌زمان با قطره آهن یا کلسیم جذب هر دو را کاهش می‌دهد (۱ تا ۲ ساعت فاصله)؛ مصرف طولانی‌مدت دوز بالای زینک جذب مس را مختل می‌کند؛ با آنتی‌بیوتیک‌های کینولونی و تتراسایکلین تداخل جذب دارد (۲ تا ۴ ساعت فاصله).",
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
    RecommendedChildCareProduct(
      id = "rec_probiotic",
      group = ChildCareProductGroup.SUPPLEMENTS,
      titleFa = "پروبیوتیک کودک (پدی‌لاکت، بایوکید، پروکید، کیدی‌لاکت)",
      subtitleFa = "قطره و ساشه • دمای ولرم/خنک، ۲ تا ۳ ساعت فاصله از آنتی‌بیوتیک",
      categoryTagFa = "قطره و ساشه پروبیوتیک",
      ageHintFa = "نوزادی تا ۶ سال",
      ageFilters = setOf(ChildCareAgeFilter.UNDER_6M, ChildCareAgeFilter.MONTHS_6_24, ChildCareAgeFilter.YEARS_2_6),
      pharmacistCategoryId = "supplement",
      icon = Icons.Rounded.ChildCare,
      duoArt = DuoProductArt.PROBIOTIC,
      photoResId = R.drawable.img_supp_probiotic,
      accentRole = TopicAccentRole.SKY,
      recommendedDosageTitleFa = "مقدار مصرف مرجع (وابسته به سویه و برند)",
      recommendedDosageFa = "سویه کامل، CFU در مقدار مصرف، اندیکاسیون، سن و دستور همان فرآورده باید بررسی شود؛ تعداد عمومی قطره یا ساشه تعیین نمی‌شود. نوزاد نارس بدون نظر تیم تخصصی نباید پروبیوتیک دریافت کند؛ FDA درباره عفونت تهاجمی هشدار داده است.",
      dosageTimingFa = "همراه یا پس از شیر/غذای ولرم یا خنک؛ حداقل ۲ تا ۳ ساعت فاصله از آنتی‌بیوتیک",
      indicationTitleFa = "کاربرد مکمل",
      indicationFa = "کمک به حفظ تعادل فلور مفید روده، کاهش اسهال ویروسی یا اسهال ناشی از آنتی‌بیوتیک و کمک به آرامش گوارش شیرخوار با مشورت پزشک یا داروساز.",
      maxDoseTitleFa = "دوز ماکسیمم مجاز روزانه (سقف ایمنی)",
      maxDoseFa = "سقف واحد جهانی (UL) بر حسب CFU تعریف نشده است؛ ایمن‌ترین حد، رعایت دقیق دوز روی برچسب همان سویه (معمولاً ۱۰⁸ تا ۱۰¹⁰ CFU/روز). از ترکیب چند محصول پروبیوتیک هم‌زمان پرهیز شود.",
      commonInteractionsTitleFa = "تداخل رایج دارویی و غذایی",
      commonInteractionsFa = "آنتی‌بیوتیک‌های خوراکی باکتری‌های مفید زنده را غیرفعال می‌کنند (حداقل ۲ ساعت فاصله)؛ شیر یا غذای داغ پروبیوتیک را از بین می‌برد؛ داروهای ضدقارچ برای سویه‌های مخمری (مانند ساکارومایسس بولاردی) تداخل دارند و در نقص ایمنی نباید خودسرانه مصرف شود.",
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
    RecommendedChildCareProduct(
      id = "rec_omega3",
      group = ChildCareProductGroup.SUPPLEMENTS,
      titleFa = "شربت امگا-۳ (DHA) و اسیدهای چرب ضروری",
      subtitleFa = "حمایت از رشد مغز و بینایی • مصرف همراه ناهار یا شام",
      categoryTagFa = "شربت امگا-۳",
      ageHintFa = "۲ تا ۶ سال",
      ageFilters = setOf(ChildCareAgeFilter.YEARS_2_6),
      pharmacistCategoryId = "supplement",
      icon = Icons.Rounded.Spa,
      duoArt = DuoProductArt.OMEGA3,
      photoResId = R.drawable.img_supp_omega3,
      accentRole = TopicAccentRole.PLUM,
      recommendedDosageTitleFa = "مقدار مرجع پیشنهادی (AAP Nutrition)",
      recommendedDosageFa = "در کودکان ۲ تا ۶ سال که ماهی کم مصرف می‌کنند: حدود ۱۰۰ تا ۲۵۰ میلی‌گرم ترکیبی EPA+DHA در روز طبق برچسب فرآورده مخصوص کودک و تأیید داروساز.",
      dosageTimingFa = "همراه یا بلافاصله پس از وعده اصلی غذا (ناهار یا شام)",
      indicationTitleFa = "کاربرد مکمل",
      indicationFa = "تأمین اسیدهای چرب ضروری DHA و EPA برای حمایت از رشد مغز، تمرکز و تکامل بینایی در کودکانی که مصرف ماهی پایینی دارند.",
      maxDoseTitleFa = "دوز ماکسیمم مجاز روزانه (سقف ایمنی)",
      maxDoseFa = "در کودکان بدون تجویز تخصصی، مجموع EPA+DHA نباید از حدود ۵۰۰ تا ۱۰۰۰ میلی‌گرم در روز فراتر رود (بسته به سن و وزن)؛ از دادن دوز یا کپسول بزرگسالان به کودک خودداری شود.",
      commonInteractionsTitleFa = "تداخل رایج دارویی و غذایی",
      commonInteractionsFa = "داروهای رقیق‌کننده خون، ضدپلاکت‌ها (مانند آسپرین) و مصرف مداوم NSAIDها (مثل ایبوپروفن) ممکن است احتمال کبودی یا خونریزی را بیشتر کنند؛ در حساسیت به ماهی و غذاهای دریایی منع مصرف دارد.",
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

    // --- 5 CHILD HYGIENE GUIDES ---
    RecommendedChildCareProduct(
      id = "rec_zinc_cream",
      group = ChildCareProductGroup.HYGIENE,
      titleFa = "بهداشت پوشک و کرم محافظ زینک اکساید",
      subtitleFa = "روتین خشک و بدون عطر برای پیشگیری از سوختگی و التهاب پوشک",
      categoryTagFa = "بهداشت پوست",
      ageHintFa = "بدو تولد تا ۲ سال",
      ageFilters = setOf(ChildCareAgeFilter.UNDER_6M, ChildCareAgeFilter.MONTHS_6_24),
      pharmacistCategoryId = "skin",
      icon = Icons.Rounded.Shield,
      duoArt = DuoProductArt.ZINC_CREAM,
      photoResId = R.drawable.img_hyg_diaper_cream,
      accentRole = TopicAccentRole.SAGE,
      recommendedDosageTitleFa = "میزان و تواتر مصرف موضعی",
      recommendedDosageFa = "در هر نوبت تعویض پوشک، پس از شست‌وشو و خشک‌کردن کامل پوست، لایه نازک و یکنواخت از کرم محافظ فاقد عطر استفاده شود.",
      dosageTimingFa = "در هر تعویض پوشک + نوبت‌های کوتاه هواخوری روزانه",
      indicationTitleFa = "کاربرد مراقبتی",
      indicationFa = "ایجاد سد فیزیکی محافظ در برابر رطوبت و آنزیم‌های ادرار و مدفوع برای پیشگیری از التهاب و سوختگی ناحیه پوشک.",
      maxDoseTitleFa = "سقف مصرف ایمن",
      maxDoseFa = "مصرف لایه نازک در هر تعویض پوشک ایمن است؛ در پوست زخم‌شده یا مشکوک به قارچ، از پوشاندن ضخیم یا افزودن پماد کورتونی بدون نسخه پرهیز شود.",
      commonInteractionsTitleFa = "تداخل‌ها و موارد پرهیز",
      commonInteractionsFa = "از ترکیب هم‌زمان با پودر تالک، دستمال‌های الکلی/عطردار و پمادهای کورتونی قوی بدون تجویز پزشک روی پوست پوشک پرهیز کنید.",
      howToUseTitleFa = "گام‌های طلایی تعویض پوشک",
      howToUsePointsFa = listOf(
        "شست‌وشو را همیشه از جلو به عقب با آب ولرم انجام دهید و با حوله نخی نرم (به‌صورت ضربه‌ای، نه کشیدنی) خشک کنید.",
        "روزانه چند نوبت کوتاه بدون پوشک به پوست کودک اجازه هواخوری بدهید.",
        "محصول فاقد اسانس، الکل و پارابن با زینک اکساید را روی پوست کاملاً خشک به‌صورت لایه نازک بزنید.",
      ),
      cautionPointsFa = listOf(
        "از پودر تالک (خطر استنشاق ریوی)، دستمال مرطوب عطردار/الکلی و کرم‌های کورتونی بدون نسخه در ناحیه پوشک پرهیز کنید.",
        "در صورت قرمزی شدید یا دانه‌های حاشیه‌دار بیش از ۳ روز، برای بررسی قارچ با داروساز یا پزشک مشورت کنید.",
      ),
      sourceLabelFa = "AAP Skin & Diaper Care",
    ),
    RecommendedChildCareProduct(
      id = "rec_gentle_wash",
      group = ChildCareProductGroup.HYGIENE,
      titleFa = "حمام نوزاد، شوینده ملایم و بند ناف",
      subtitleFa = "فرمول سندت بدون سولفات و اشک • شست‌وشوی ملایم پوست حساس",
      categoryTagFa = "حمام و پوست",
      ageHintFa = "نوزادی تا ۶ سال",
      ageFilters = setOf(ChildCareAgeFilter.UNDER_6M, ChildCareAgeFilter.MONTHS_6_24, ChildCareAgeFilter.YEARS_2_6),
      pharmacistCategoryId = "scalp_hair",
      icon = Icons.Rounded.Spa,
      duoArt = DuoProductArt.GENTLE_WASH,
      photoResId = R.drawable.img_hyg_bath_shampoo,
      accentRole = TopicAccentRole.TEAL,
      recommendedDosageTitleFa = "مقدار و برنامه حمام ایمن",
      recommendedDosageFa = "مقدار کم شوینده سندت بدون عطر در حمام ۵ تا ۱۰ دقیقه‌ای با آب ولرم حدود ۳۷ درجه؛ برای نوزاد ۲ تا ۳ بار در هفته کافی است.",
      dosageTimingFa = "ظرف ۳ دقیقه پس از حمام، کرم مرطوب‌کننده ساده زده شود",
      indicationTitleFa = "کاربرد مراقبتی",
      indicationFa = "پاکسازی ملایم پوست و موی حساس نوزاد بدون تخریب سد چربی طبیعی پوست و مراقبت خشک از بند ناف.",
      maxDoseTitleFa = "سقف و تکرار ایمن",
      maxDoseFa = "در نوزادان ۲ تا ۳ حمام ۵ تا ۱۰ دقیقه‌ای در هفته با مقدار کم شوینده بدون سولفات کافی است؛ شست‌وشوی مکرر و داغ خشکی پوست را تشدید می‌کند.",
      commonInteractionsTitleFa = "تداخل‌ها و موارد پرهیز",
      commonInteractionsFa = "روی بند ناف الکل، بتادین یا پودرهای سنتی نزنید و از صابون‌های قلیایی یا شوینده‌های عطردار هم‌زمان با پوست ملتهب پرهیز کنید.",
      howToUseTitleFa = "راهنمای حمام ایمن در خانه",
      howToUsePointsFa = listOf(
        "تا پیش از افتادن کامل بند ناف، نوزاد را به‌صورت اسفنجی (Sponge Bath) تمیز کنید و بند ناف را خشک و باز نگه دارید.",
        "دمای آب حمام حدود ۳۷ درجه (ولرم، قابل آزمایش با پشت مچ دست) و مدت حمام ۵ تا ۱۰ دقیقه کافی است.",
        "از شوینده‌های سندت (Syndet) بدون سولفات و اسانس استفاده کنید و ظرف ۳ دقیقه پس از حمام، مرطوب‌کننده ساده و بدون عطر بزنید.",
      ),
      cautionPointsFa = listOf(
        "کودک را حتی برای یک لحظه در وان یا حمام تنها نگذارید. روی بند ناف الکل، پودر یا کرم خودسرانه نزنید.",
      ),
      sourceLabelFa = "WHO Newborn Care • AAP",
    ),
    RecommendedChildCareProduct(
      id = "rec_oral_care",
      group = ChildCareProductGroup.HYGIENE,
      titleFa = "بهداشت دهان و اولین دندان‌های کودک",
      subtitleFa = "مسواک انگشتی و خمیردندان فلورایددار به اندازه دانه برنج تا نخود",
      categoryTagFa = "دهان و دندان",
      ageHintFa = "بدو تولد تا ۶ سال",
      ageFilters = setOf(ChildCareAgeFilter.UNDER_6M, ChildCareAgeFilter.MONTHS_6_24, ChildCareAgeFilter.YEARS_2_6),
      pharmacistCategoryId = "otc",
      icon = Icons.Rounded.CleanHands,
      duoArt = DuoProductArt.ORAL_CARE,
      photoResId = R.drawable.img_hyg_oral_teeth,
      accentRole = TopicAccentRole.PLUM,
      recommendedDosageTitleFa = "مقدار استاندارد خمیردندان فلورایددار",
      recommendedDosageFa = "رویش اولین دندان تا ۳ سالگی: به اندازه «یک دانه برنج»؛ ۳ تا ۶ سالگی: به اندازه «یک نخود کوچک» با نظارت والدین.",
      dosageTimingFa = "روزی ۲ بار (صبح و پیش از خواب شبانه)",
      indicationTitleFa = "کاربرد مراقبتی",
      indicationFa = "پیشگیری از پوسیدگی زودرس دندان‌های شیری و حفظ سلامت لثه از نوزادی تا ۶ سالگی.",
      maxDoseTitleFa = "سقف ایمن مصرف فلوراید",
      maxDoseFa = "تجاوز نکردن از اندازه «دانه برنج» زیر ۳ سال و «یک نخود» در ۳ تا ۶ سالگی (روزی ۲ بار) برای جلوگیری از بلع اضافی فلوراید و فلوئوروزیس دندانی.",
      commonInteractionsTitleFa = "تداخل‌ها و موارد پرهیز",
      commonInteractionsFa = "در صورت مصرف قطره یا قرص فلوراید یا آب آشامیدنی پرفلوراید، مصرف خمیردندان باید با نظر دندانپزشک هماهنگ شود؛ خوابیدن با شیشه‌شیر با سلامت دندان تداخل جدی دارد.",
      howToUseTitleFa = "مراقبت سنی مرحله‌به‌مرحله",
      howToUsePointsFa = listOf(
        "پیش از رویش دندان: روزی یک‌بار لثه نوزاد را با گاز استریل مرطوب و تمیز به‌آرامی پاک کنید.",
        "با رویش اولین دندان تا ۳ سالگی: روزی ۲ بار با مسواک بسیار نرم و مقدار خمیردندان فلورایددار در حد «یک دانه برنج» مسواک بزنید.",
        "۳ تا ۶ سالگی: مقدار خمیردندان به اندازه «یک نخود کوچک» و با نظارت کامل والدین برای تف کردن کف آن.",
      ),
      cautionPointsFa = listOf(
        "کودک را هرگز با شیشه‌شیر یا آبمیوه در دهان نخوابانید؛ این کار مهم‌ترین علت پوسیدگی شدید دندان‌های شیری است.",
      ),
      sourceLabelFa = "AAPD • AAP Oral Health",
    ),
    RecommendedChildCareProduct(
      id = "rec_nose_eye_ear",
      group = ChildCareProductGroup.HYGIENE,
      titleFa = "بهداشت بینی، چشم و گوش کودک",
      subtitleFa = "پاکسازی بی‌خطر با نرمال سالین ۰.۹٪ بدون آسیب به پرده گوش",
      categoryTagFa = "بینی، چشم و گوش",
      ageHintFa = "نوزادی تا ۶ سال",
      ageFilters = setOf(ChildCareAgeFilter.UNDER_6M, ChildCareAgeFilter.MONTHS_6_24, ChildCareAgeFilter.YEARS_2_6),
      pharmacistCategoryId = "otc",
      icon = Icons.Rounded.ChildCare,
      duoArt = DuoProductArt.NOSE_EYE_EAR,
      photoResId = R.drawable.img_hyg_nose_eye_ear,
      accentRole = TopicAccentRole.CORAL,
      recommendedDosageTitleFa = "مقدار استاندارد محلول شست‌وشو",
      recommendedDosageFa = "در گرفتگی بینی شیرخوار: ۱ تا ۲ قطره سرم کلرید سدیم ۰.۹٪ (نرمال سالین) در هر سوراخ بینی و در صورت نیاز مکش بسیار ملایم.",
      dosageTimingFa = "پیش از شیر خوردن یا خواب؛ در صورت نیاز تکرار ایمن",
      indicationTitleFa = "کاربرد مراقبتی",
      indicationFa = "باز کردن ملایم راه تنفسی بینی پیش از شیر خوردن و پاکسازی بی‌خطر ترشحات چشم و لاله گوش.",
      maxDoseTitleFa = "سقف ایمن مصرف",
      maxDoseFa = "نرمال سالین ۰.۹٪ فاقد دارو است و ۱ تا ۲ قطره پیش از تغذیه یا خواب ایمن است؛ اسپری‌های ضداحتقان دارویی (مثل فنیل‌افرین/اکسی‌متازولین) در خردسالان بدون تجویز ممنوع هستند.",
      commonInteractionsTitleFa = "تداخل‌ها و موارد پرهیز",
      commonInteractionsFa = "از قطره‌های چشمی یا گوشی دارویی باقی‌مانده یا قطره‌های ضداحتقان بزرگسالان همراه سالین استفاده نکنید و هرگز گوش‌پاک‌کن وارد مجرای گوش نکنید.",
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
    RecommendedChildCareProduct(
      id = "rec_hands_nails_bottles",
      group = ChildCareProductGroup.HYGIENE,
      titleFa = "بهداشت دست، ناخن و وسایل کودک",
      subtitleFa = "شست‌وشوی شیشه‌شیر، کوتاهی ایمن ناخن و پیشگیری از عفونت",
      categoryTagFa = "وسایل و ناخن",
      ageHintFa = "همه سنین",
      ageFilters = setOf(ChildCareAgeFilter.UNDER_6M, ChildCareAgeFilter.MONTHS_6_24, ChildCareAgeFilter.YEARS_2_6),
      pharmacistCategoryId = "otc",
      icon = Icons.Rounded.CleanHands,
      duoArt = DuoProductArt.HANDS_BOTTLES,
      photoResId = R.drawable.img_hyg_hands_bottles,
      accentRole = TopicAccentRole.GOLD,
      recommendedDosageTitleFa = "استاندارد زمانی شست‌وشو و نگهداری",
      recommendedDosageFa = "شستن دست‌ها با آب و صابون ملایم دست‌کم ۲۰ ثانیه؛ شست‌وشوی کامل شیشه‌شیر و سرشیشه بلافاصله پس از هر وعده و خشک‌کردن در هوای آزاد.",
      dosageTimingFa = "پیش از غذا، پس از بازی و پس از بازگشت به منزل",
      indicationTitleFa = "کاربرد مراقبتی",
      indicationFa = "قطع زنجیره انتقال ویروس‌ها و باکتری‌های گوارشی و تنفسی و پیشگیری از خراشیدگی پوست با ناخن نوزاد.",
      maxDoseTitleFa = "حد ایمن استفاده از ضدعفونی‌کننده‌ها",
      maxDoseFa = "شست‌وشو با آب و صابون در اولویت است؛ محلول‌های الکلی فقط در نبود آب، با مقدار کم و نظارت مستقیم بزرگسال استفاده شود و هرگز در دسترس بلع کودک قرار نگیرد.",
      commonInteractionsTitleFa = "تداخل‌ها و موارد پرهیز",
      commonInteractionsFa = "به‌کارگیری هم‌زمان مواد سفیدکننده یا شوینده‌های قوی برای ظروف شیرخوار بدون آبکشی کامل یا استفاده از ژل الکلی پیش از مکیدن انگشت توسط نوزاد خطرناک است.",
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
    RecommendedChildCareProduct(
      id = "rec_sun_eczema_scalp",
      group = ChildCareProductGroup.HYGIENE,
      titleFa = "ضدآفتاب کودک، کرم اگزما و شامپو کلاهک سر",
      subtitleFa = "ضدآفتاب بیبی فرست SPF 30، کرم آتوپیکس و شامپو ضدشوره اطفال ایروکس",
      categoryTagFa = "پوست تخصصی و آفتاب",
      ageHintFa = "۶ ماه+ (اگزما از نوزادی)",
      ageFilters = setOf(ChildCareAgeFilter.UNDER_6M, ChildCareAgeFilter.MONTHS_6_24, ChildCareAgeFilter.YEARS_2_6),
      pharmacistCategoryId = "skin",
      icon = Icons.Rounded.WbSunny,
      duoArt = DuoProductArt.ZINC_CREAM,
      photoResId = R.drawable.img_hyg_babyfirst_sunscreen,
      accentRole = TopicAccentRole.GOLD,
      recommendedDosageTitleFa = "روش و تکرار ایمن",
      recommendedDosageFa = "ضدآفتاب فیزیکی از ۶ ماهگی ۱۵ دقیقه قبل از آفتاب (تمدید هر ۲ ساعت)؛ کرم آتوپیکس روزی ۲ بار ظرف ۳ دقیقه پس از حمام ولرم کوتاه.",
      dosageTimingFa = "پیش از خروج در آفتاب و ظرف ۳ دقیقه پس از حمام",
      indicationTitleFa = "کاربرد مراقبتی",
      indicationFa = "محافظت ایمن در برابر آفتاب با فیلتر فیزیکی، ترمیم خشکی و اگزمای آتوپیک کودک و کنترل ملایم شوره سر و کلاهک گهواره‌ای.",
      maxDoseTitleFa = "محدودیت سنی ایمن",
      maxDoseFa = "زیر ۶ ماهگی اولویت با سایه، کلاه لبه‌دار و پوشش فیزیکی است؛ هرگز پوسته‌های کلاهک گهواره‌ای را با ناخن نکنید.",
      commonInteractionsTitleFa = "تداخل‌ها و موارد پرهیز",
      commonInteractionsFa = "از ضدآفتاب شیمیایی بزرگسالان یا شامپوی ضدشوره قوی بزرگسالان برای کودکان استفاده نکنید.",
      howToUseTitleFa = "اصول ایمن مصرف در خانه",
      howToUsePointsFa = listOf(
        "برای کودکان بالای ۶ ماه: ضدآفتاب فیزیکی بدون عطر (مثل بیبی فرست SPF 30) را ۱۵ دقیقه پیش از آفتاب بزنید و هر ۲ ساعت تمدید کنید.",
        "برای پوست خشک و اگزمایی: بلافاصله پس از حمام ولرم کوتاه، کرم آتوپیکس ایروکس (۳٪ اوره + اوسرین) را روی پوست کمی مرطوب بمالید.",
        "برای کلاهک گهواره‌ای: از شامپو ضدشوره ملایم اطفال (Octopirox) استفاده کنید و پوسته‌های نرم‌شده را با برس نرم جدا نمایید.",
      ),
      cautionPointsFa = listOf(
        "در صورت ترشح زرد، بوی نامطبوع یا گسترش قرمزی شدید، برای بررسی عفونت ثانویه به پزشک مراجعه کنید.",
      ),
      sourceLabelFa = "AAP Sun Safety • AAD Pediatric Eczema",
    ),
    RecommendedChildCareProduct(
      id = "rec_anti_lice",
      group = ChildCareProductGroup.HYGIENE,
      titleFa = "درمان ایمن شپش سر و رشک کودکان",
      subtitleFa = "سرم غیرسمی دایمتیکون ۹۲٪ پریم LS و شامپو گیاهی ضدشپش سیوند",
      categoryTagFa = "ضدشپش ایمن",
      ageHintFa = "بالای ۲ تا ۳ سال",
      ageFilters = setOf(ChildCareAgeFilter.YEARS_2_6),
      pharmacistCategoryId = "scalp_hair",
      icon = Icons.Rounded.HealthAndSafety,
      duoArt = DuoProductArt.GENTLE_WASH,
      photoResId = R.drawable.img_hyg_prime_antilice,
      accentRole = TopicAccentRole.PLUM,
      recommendedDosageTitleFa = "پروتکل مصرف استاندارد",
      recommendedDosageFa = "آغشته‌کردن کامل موی خشک طبق بروشور + شانه‌کشی دقیق با شانه فلزی دندانه‌ریز + تکرار الزامی در روز ۷ تا ۱۰.",
      dosageTimingFa = "نوبت اول + تکرار حتمی پس از ۷ تا ۱۰ روز",
      indicationTitleFa = "کاربرد مراقبتی",
      indicationFa = "ریشه‌کنی فیزیکی و بدون سم شپش بالغ و کمک به جداکردن رشک با شانه دندانه‌ریز در کودکان.",
      maxDoseTitleFa = "محدودیت سنی و ایمنی",
      maxDoseFa = "سرم دایمتیکون ۹۲٪ پریم LS برای بالای ۲ سال و شامپو گیاهی سیوند برای بالای ۳ سال است؛ در زیر ۲ سال فقط با نظر پزشک.",
      commonInteractionsTitleFa = "تداخل‌ها و موارد پرهیز",
      commonInteractionsFa = "از سشوار و شعله هنگام استفاده از دایمتیکون فاصله بگیرید و هرگز چند محلول ضدشپش شیمیایی را با هم ترکیب نکنید.",
      howToUseTitleFa = "پروتکل استاندارد درمان ایمن شپش",
      howToUsePointsFa = listOf(
        "سرم غیرسمی دایمتیکون ۹۲٪ (پریم LS) را روی موی خشک به‌طور کامل پخش کنید و زمان بروشور را رعایت نمایید.",
        "با شانه فلزی دندانه‌ریز موها را دسته به دسته شانه بزنید و رشک‌ها را جدا کنید.",
        "تکرار درمان در روز ۷ تا ۱۰ همراه شست‌وشوی روبالشی با آب داغ و بررسی سایر اعضای خانواده ضروری است.",
      ),
      cautionPointsFa = listOf(
        "دایمتیکون قابل اشتعال است؛ تا پیش از شست‌وشوی کامل مو از سشوار یا منبع حرارتی کاملاً فاصله بگیرید.",
      ),
      sourceLabelFa = "AAP Head Lice Report • CDC",
    ),
    RecommendedChildCareProduct(
      id = "rec_feeding_baby_gear",
      group = ChildCareProductGroup.HYGIENE,
      titleFa = "شیشه‌شیر آنتی‌کولیک، پستانک و لوازم شیرخوار",
      subtitleFa = "بیبی‌لند Option+، وی‌کر بدون BPA، پستانک شب‌تاب و شوینده اسباب‌بازی",
      categoryTagFa = "تغذیه و نوزاد",
      ageHintFa = "بدو تولد تا ۲ سال",
      ageFilters = setOf(ChildCareAgeFilter.UNDER_6M, ChildCareAgeFilter.MONTHS_6_24),
      pharmacistCategoryId = "otc",
      icon = Icons.Rounded.ChildCare,
      duoArt = DuoProductArt.HANDS_BOTTLES,
      photoResId = R.drawable.img_hyg_babyland_anticolic,
      accentRole = TopicAccentRole.TEAL,
      recommendedDosageTitleFa = "انتخاب جریان و زمان تعویض",
      recommendedDosageFa = "تطبیق سایز سرشیشه با سن شیرخوار (۰–۳، ۳–۶، +۶ ماه) و تعویض سرشیشه/پستانک هر ۴ تا ۸ هفته یا در صورت ترک.",
      dosageTimingFa = "شست‌وشوی فوری پس از هر وعده + بازبینی روزانه سلامت سیلیکون",
      indicationTitleFa = "کاربرد مراقبتی",
      indicationFa = "کاهش بلع هوا و نفخ شیرخوار با سرشیشه آنتی‌کولیک، انتخاب ایمن پستانک ارتودنسی و حفظ بهداشت لوازم نوزاد.",
      maxDoseTitleFa = "اصول ایمنی نوزاد",
      maxDoseFa = "پستانک هرگز نباید با بند بلند دور گردن بسته شود یا به عسل/قند آغشته گردد (خطر بوتولیسم زیر ۱ سال).",
      commonInteractionsTitleFa = "تداخل‌ها و موارد پرهیز",
      commonInteractionsFa = "گوش‌پاک‌کن ایمن کودک نیز هرگز نباید وارد مجرای گوش شود؛ شیشه‌شیر پلاستیکی در مایکروویو گرم نشود.",
      howToUseTitleFa = "اصول ایمن انتخاب و نگهداری",
      howToUsePointsFa = listOf(
        "بدنه پلی‌پروپیلن بدون BPA و دریچه هوای آنتی‌کولیک به کاهش بلع هوا و نفخ کمک می‌کند.",
        "پستانک شب‌تاب سیلیکونی برای پیداکردن آسان‌تر در شب بدون بیدارکردن نوزاد کاربردی است.",
        "اسباب‌بازی دهانی و لباس نوزاد را با شوینده ملایم کودک بشویید و گوش‌پاک‌کن ایمن را صرفاً برای لاله بیرونی گوش به کار ببرید.",
      ),
      cautionPointsFa = listOf(
        "پیش از هر بار دادن پستانک، با کشش ملایم سلامت سر سیلیکونی را بررسی کنید و شیشه‌شیر را هرگز در مایکروویو گرم نکنید.",
      ),
      sourceLabelFa = "AAP Safe Infant Feeding • CDC",
    ),
  )

private data class CardCarePalette(
  val surface: Color,
  val headerTintTop: Color,
  val headerTintBottom: Color,
  val segmentedTrack: Color,
  val segmentedActiveBg: Color,
  val border: Color,
  val divider: Color,
  val ink: Color,
  val muted: Color,
  val forest: Color,
  val onForest: Color,
  val sageChip: Color,
  val pillBg: Color,
)

@Composable
private fun rememberCardCarePalette(): CardCarePalette {
  val colors = ManoTheme.colors
  return CardCarePalette(
    surface = colors.card,
    headerTintTop = if (colors.isDark) colors.elevated else colors.cyan.container,
    headerTintBottom = if (colors.isDark) colors.card else colors.cream.container,
    segmentedTrack = colors.track,
    segmentedActiveBg = if (colors.isDark) colors.elevated else colors.card,
    border = colors.border,
    divider = colors.divider,
    ink = colors.ink,
    muted = colors.muted,
    forest = colors.cyan.accent,
    onForest = colors.onPrimary,
    sageChip = if (colors.isDark) colors.elevated else colors.cyan.container,
    pillBg = colors.track,
  )
}

@Composable
private fun productPillColors(group: ChildCareProductGroup, isDark: Boolean): Pair<Color, Color> {
  val colors = ManoTheme.colors
  return when (group) {
    ChildCareProductGroup.SUPPLEMENTS -> colors.gold.container to colors.gold.accent
    ChildCareProductGroup.HYGIENE -> colors.cyan.container to colors.cyan.accent
  }
}

/**
 * Care Home card ("مکمل‌ها و بهداشت کودک"):
 * Integrates the full SupplementsHygieneScreen educational content directly on Home
 * (all 5 pediatric supplements & 5 hygiene guides, age filters, search toggle,
 * interactive daily checklist, and full step-by-step + caution bottom sheet).
 */
@OptIn(ExperimentalMaterial3Api::class, ExperimentalLayoutApi::class)
@Composable
fun SupplementsHygieneRecommendedCard(
  onAskPharmacist: (categoryId: String) -> Unit,
  onOpenAllGuides: (() -> Unit)? = null,
  onNavigateSkinCare: (() -> Unit)? = null,
  onNavigateNutrition: (() -> Unit)? = null,
  modifier: Modifier = Modifier,
) {
  val isDark = LocalManoDarkTheme.current
  val palette = rememberCardCarePalette()
  val supplementGlyphs = rememberManoSupplementGlyphs()
  var activeGroupId by rememberSaveable { mutableStateOf(ChildCareProductGroup.SUPPLEMENTS.id) }
  var selectedAgeFilterId by rememberSaveable { mutableStateOf(ChildCareAgeFilter.ALL.id) }
  var searchExpanded by rememberSaveable { mutableStateOf(false) }
  var searchQuery by rememberSaveable { mutableStateOf("") }
  var checkedRoutineIds by rememberSaveable { mutableStateOf(emptyList<String>()) }
  var selectedProduct by remember { mutableStateOf<RecommendedChildCareProduct?>(null) }
  var showChecklistSheet by remember { mutableStateOf(false) }

  val activeGroup =
    ChildCareProductGroup.entries.firstOrNull { it.id == activeGroupId } ?: ChildCareProductGroup.SUPPLEMENTS
  val activeAgeFilter =
    ChildCareAgeFilter.entries.firstOrNull { it.id == selectedAgeFilterId } ?: ChildCareAgeFilter.ALL

  val visibleProducts =
    remember(activeGroup, activeAgeFilter, searchQuery) {
      val normQuery = PersianNormalizer.normalize(searchQuery)
      RECOMMENDED_SUPPLEMENTS_HYGIENE_PRODUCTS.filter { product ->
        val groupMatch = product.group == activeGroup
        val ageMatch = activeAgeFilter == ChildCareAgeFilter.ALL || activeAgeFilter in product.ageFilters
        val queryMatch =
          if (normQuery.isBlank()) {
            true
          } else {
            val catalogText = PediatricSupplementCatalog.forGuideId(product.id)?.buildSearchableText().orEmpty()
            val haystack =
              PersianNormalizer.normalize(
                "${product.titleFa} ${product.subtitleFa} ${product.categoryTagFa} ${product.ageHintFa} " +
                  "${product.indicationFa} ${product.maxDoseFa} ${product.commonInteractionsFa} " +
                  "${product.howToUsePointsFa.joinToString(" ")} ${product.cautionPointsFa.joinToString(" ")} $catalogText",
              )
            haystack.contains(normQuery)
          }
        groupMatch && ageMatch && queryMatch
      }
    }

  Surface(
    color = palette.surface,
    shape = ManoComponentDefaults.CardShape,
    border = BorderStroke(1.dp, palette.border),
    shadowElevation = 0.dp,
    modifier = modifier.fillMaxWidth().testTag("supplements_hygiene_recommended_card"),
  ) {
    Column(modifier = Modifier.fillMaxWidth().animateContentSize(animationSpec = ManoMotion.DrawerSizeSpring)) {
      // 1. Calm Care Home Header Banner with Search Toggle & View-All Link
      Row(
        modifier =
          Modifier
            .fillMaxWidth()
            .background(Brush.verticalGradient(listOf(palette.headerTintTop, palette.headerTintBottom)))
            .padding(horizontal = 14.dp, vertical = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(10.dp),
      ) {
        Box(
          modifier =
            Modifier
              .size(44.dp)
              .clip(RoundedCornerShape(13.dp))
              .background(palette.surface)
              .border(1.dp, palette.forest.copy(alpha = 0.25f), RoundedCornerShape(13.dp)),
          contentAlignment = Alignment.Center,
        ) {
          Image(
            painter = painterResource(id = R.drawable.ic_brand_supplements),
            contentDescription = null,
            contentScale = ContentScale.Crop,
            modifier = Modifier.size(44.dp).clip(RoundedCornerShape(13.dp)),
          )
        }
        Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
          Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(5.dp),
          ) {
            Text(
              text = "مکمل‌ها و بهداشت کودک",
              style = MaterialTheme.typography.titleMedium,
              fontWeight = FontWeight.ExtraBold,
              color = palette.ink,
              maxLines = 1,
              overflow = TextOverflow.Ellipsis,
              modifier = Modifier.weight(1f, fill = false),
            )
            Icon(
              imageVector = Icons.Rounded.Verified,
              contentDescription = "راهنمای علمی داروخانه‌ای",
              tint = ManoTheme.colors.gold.accent,
              modifier = Modifier.size(16.dp),
            )
          }
          Text(
            text = "نحوه مصرف، زمان مصرف، سقف مجاز و تداخل قطره و شربت‌های کودک",
            style = MaterialTheme.typography.labelSmall,
            color = palette.muted,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
          )
        }
        ManoIconButton(
          icon = if (searchExpanded) Icons.Rounded.Close else Icons.Rounded.Search,
          contentDescription = if (searchExpanded) "بستن جست‌وجو" else "جست‌وجوی مکمل و بهداشت",
          onClick = {
            searchExpanded = !searchExpanded
            if (!searchExpanded) searchQuery = ""
          },
          selected = searchExpanded,
          tint = palette.forest,
          testTag = "recommended_card_search_toggle",
        )
        if (onOpenAllGuides != null) {
          ManoButton(
            text = "همه راهنماها",
            onClick = onOpenAllGuides,
            variant = ManoButtonVariant.Outlined,
            contentPadding = androidx.compose.foundation.layout.PaddingValues(horizontal = 14.dp, vertical = 10.dp),
            testTag = "recommended_card_view_all_btn",
          )
        }
      }

      HorizontalDivider(color = palette.divider)

      // 2. Categorized Segmented Switcher: مکمل‌ها (۵ مورد) | بهداشت (۵ مورد)
      Surface(
        color = palette.segmentedTrack,
        shape = RoundedCornerShape(16.dp),
        border = BorderStroke(1.dp, palette.divider),
        modifier =
          Modifier
            .fillMaxWidth()
            .padding(start = 13.dp, end = 13.dp, top = 10.dp, bottom = 6.dp)
            .testTag("recommended_category_tabs"),
      ) {
        Row(
          modifier = Modifier.fillMaxWidth().padding(4.dp),
          horizontalArrangement = Arrangement.spacedBy(6.dp),
        ) {
          ChildCareProductGroup.entries.forEach { group ->
            val isSelected = group == activeGroup
            Surface(
              onClick = { activeGroupId = group.id },
              color = if (isSelected) palette.segmentedActiveBg else Color.Transparent,
              shape = RoundedCornerShape(13.dp),
              border = if (isSelected) BorderStroke(1.dp, palette.border) else null,
              shadowElevation = 0.dp,
              modifier =
                Modifier
                  .weight(1f)
                  .minimumInteractiveComponentSize()
                  .semantics { selected = isSelected }
                  .testTag("recommended_tab_${group.id}"),
            ) {
              Row(
                modifier = Modifier.fillMaxWidth().padding(horizontal = 8.dp, vertical = 6.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.Center,
              ) {
                val tabDrawable =
                  if (group == ChildCareProductGroup.SUPPLEMENTS) R.drawable.ic_brand_supplements
                  else R.drawable.ic_brand_skin
                Image(
                  painter = painterResource(id = tabDrawable),
                  contentDescription = null,
                  contentScale = ContentScale.Crop,
                  modifier = Modifier.size(24.dp).clip(RoundedCornerShape(7.dp)),
                )
                Spacer(Modifier.width(6.dp))
                Text(
                  text = group.labelFa,
                  style = MaterialTheme.typography.labelLarge,
                  fontWeight = if (isSelected) FontWeight.ExtraBold else FontWeight.SemiBold,
                  color = if (isSelected) palette.forest else palette.muted,
                  maxLines = 1,
                  overflow = TextOverflow.Ellipsis,
                )
                Spacer(Modifier.width(5.dp))
                Surface(
                  color = if (isSelected) palette.sageChip else palette.pillBg,
                  shape = RoundedCornerShape(50),
                ) {
                  Text(
                    text = group.countLabelFa,
                    style = MaterialTheme.typography.labelSmall,
                    fontWeight = FontWeight.SemiBold,
                    color = if (isSelected) palette.forest else palette.muted,
                    modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp),
                    maxLines = 1,
                  )
                }
              }
            }
          }
        }
      }

      // 2B. Age-Band Filter Strip from SupplementsHygieneScreen
      Row(
        modifier =
          Modifier
            .fillMaxWidth()
            .padding(horizontal = 13.dp, vertical = 2.dp)
            .testTag("recommended_age_filters"),
        horizontalArrangement = Arrangement.spacedBy(6.dp),
      ) {
        ChildCareAgeFilter.entries.forEach { age ->
          val selected = activeAgeFilter == age
          Surface(
            onClick = { selectedAgeFilterId = age.id },
            color = if (selected) palette.sageChip else palette.pillBg,
            shape = RoundedCornerShape(11.dp),
            border = BorderStroke(1.dp, if (selected) palette.forest else palette.divider),
            modifier =
              Modifier
                .weight(1f)
                .minimumInteractiveComponentSize()
                .semantics { this.selected = selected }
                .testTag("recommended_age_filter_${age.id}"),
          ) {
            Box(
              contentAlignment = Alignment.Center,
              modifier = Modifier.padding(horizontal = 4.dp, vertical = 6.dp),
            ) {
              Text(
                text = age.labelFa,
                style = MaterialTheme.typography.labelSmall,
                fontWeight = if (selected) FontWeight.Bold else FontWeight.Medium,
                color = if (selected) palette.forest else palette.muted,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
              )
            }
          }
        }
      }

      // 2C. Expandable Search Input (collapsed by default to preserve compact Home footprint)
      AnimatedVisibility(
        visible = searchExpanded,
        enter = ManoMotion.drawerExpandEnter(),
        exit = ManoMotion.drawerCollapseExit(),
      ) {
        ManoInput(
          value = searchQuery,
          onValueChange = { searchQuery = it },
          label = "جست‌وجوی مکمل یا بهداشت",
          placeholder = "پدی‌لاکت، بایوکید، پروکید، آهن، مولتی‌ویتامین...",
          leadingIcon = Icons.Rounded.Search,
          trailingIcon = {
            if (searchQuery.isNotEmpty()) {
              ManoIconButton(
                icon = Icons.Rounded.Close,
                contentDescription = "پاک کردن جست‌وجو",
                onClick = { searchQuery = "" },
                testTag = "recommended_search_clear_btn",
              )
            }
          },
          modifier = Modifier.padding(horizontal = 13.dp, vertical = 6.dp),
          testTag = "recommended_search_input",
        )
      }

      // 3. Organized Rows for Active Category & Age Filter
      AnimatedContent(
        targetState = visibleProducts,
        transitionSpec = {
          (fadeIn(animationSpec = ManoMotion.fadeEnterSpec(260)) +
            scaleIn(animationSpec = ManoMotion.scaleEnterSpec(280), initialScale = 0.986f)) togetherWith
            fadeOut(animationSpec = ManoMotion.fadeExitSpec(160))
        },
        label = "recommended_group_rows",
      ) { products ->
        if (products.isEmpty()) {
          Surface(
            color = palette.pillBg,
            shape = RoundedCornerShape(16.dp),
            border = BorderStroke(1.dp, palette.divider),
            modifier =
              Modifier
                .fillMaxWidth()
                .padding(horizontal = 13.dp, vertical = 8.dp)
                .testTag("recommended_empty_state"),
          ) {
            Column(
              modifier = Modifier.padding(14.dp),
              verticalArrangement = Arrangement.spacedBy(8.dp),
              horizontalAlignment = Alignment.CenterHorizontally,
            ) {
              Text(
                text = "موردی برای این فیلتر پیدا نشد",
                style = MaterialTheme.typography.titleSmall,
                fontWeight = FontWeight.Bold,
                color = palette.ink,
              )
              Text(
                text = "عبارت جست‌وجو را تغییر دهید یا فیلتر سنی را به «همه» برگردانید.",
                style = MaterialTheme.typography.bodySmall,
                color = palette.muted,
              )
              ManoButton(
                text = "نمایش همه موارد",
                onClick = {
                  searchQuery = ""
                  selectedAgeFilterId = ChildCareAgeFilter.ALL.id
                },
                variant = ManoButtonVariant.Secondary,
                testTag = "recommended_reset_filters_btn",
              )
            }
          }
        } else {
          Column(
            modifier = Modifier.fillMaxWidth().padding(horizontal = 12.dp, vertical = 2.dp),
          ) {
            products.forEachIndexed { index, product ->
              val (ageBg, ageInk) = productPillColors(product.group, isDark)
              Row(
                modifier =
                  Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(16.dp))
                    .clickable { selectedProduct = product }
                    .minimumInteractiveComponentSize()
                    .padding(horizontal = 6.dp, vertical = 8.dp)
                    .testTag("recommended_product_${product.id}"),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(10.dp),
              ) {
                val supplement3dRes = supplement3dIconRes(product.id)
                val supplementGlyph = supplementGlyphs[product.id]
                if (supplement3dRes != null) {
                  val accent = product.accentRole.resolveAccentColor()
                  Surface(
                    color = accent.copy(alpha = 0.10f),
                    shape = RoundedCornerShape(16.dp),
                    border = BorderStroke(1.dp, accent.copy(alpha = 0.28f)),
                    shadowElevation = 2.dp,
                    modifier = Modifier.size(54.dp).testTag("recommended_product_glyph_${product.id}"),
                  ) {
                    Image(
                      painter = painterResource(id = supplement3dRes),
                      contentDescription = product.titleFa,
                      contentScale = ContentScale.Crop,
                      modifier = Modifier.fillMaxSize().clip(RoundedCornerShape(16.dp)),
                    )
                  }
                } else if (supplementGlyph != null) {
                  val accent = product.accentRole.resolveAccentColor()
                  Surface(
                    color = accent.copy(alpha = 0.10f),
                    shape = RoundedCornerShape(50),
                    modifier = Modifier.size(48.dp).testTag("recommended_product_glyph_${product.id}"),
                  ) {
                    Box(contentAlignment = Alignment.Center) {
                      ManoSupplementCategoryGlyph(supplementGlyph, Modifier.size(43.dp))
                    }
                  }
                } else if (product.photoResId != null) {
                  Surface(
                    shape = RoundedCornerShape(13.dp),
                    border = BorderStroke(1.dp, palette.divider),
                    modifier = Modifier.size(46.dp).testTag("recommended_product_photo_${product.id}"),
                  ) {
                    Image(
                      painter = painterResource(id = product.photoResId),
                      contentDescription = product.titleFa,
                      contentScale = ContentScale.Crop,
                      modifier = Modifier.fillMaxSize().clip(RoundedCornerShape(13.dp)),
                    )
                  }
                } else {
                  SupplementsHygieneDuoIcon(
                    art = product.duoArt,
                    size = 46.dp,
                    contentDescription = product.titleFa,
                  )
                }

                Column(
                  modifier = Modifier.weight(1f),
                  verticalArrangement = Arrangement.spacedBy(3.dp),
                ) {
                  Text(
                    text = product.titleFa,
                    style = MaterialTheme.typography.titleSmall,
                    fontWeight = FontWeight.Bold,
                    color = palette.ink,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                  )
                  Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                  ) {
                    Surface(
                      color = ageBg,
                      shape = RoundedCornerShape(7.dp),
                    ) {
                      Text(
                        text = product.ageHintFa,
                        style = MaterialTheme.typography.labelSmall,
                        fontWeight = FontWeight.Bold,
                        color = ageInk,
                        modifier = Modifier.padding(horizontal = 6.dp, vertical = 1.5.dp),
                        maxLines = 1,
                      )
                    }
                    Text(
                      text = product.subtitleFa,
                      style = MaterialTheme.typography.bodySmall,
                      color = palette.muted,
                      maxLines = 1,
                      overflow = TextOverflow.Ellipsis,
                      modifier = Modifier.weight(1f),
                    )
                  }
                }

                ManoButton(
                  text = "اطلاعات بیشتر",
                  onClick = { selectedProduct = product },
                  variant = ManoButtonVariant.Secondary,
                  contentPadding = androidx.compose.foundation.layout.PaddingValues(horizontal = 10.dp, vertical = 6.dp),
                  testTag = "recommended_more_info_btn_${product.id}",
                )
              }

              if (index < products.lastIndex) {
                HorizontalDivider(
                  color = palette.divider,
                  modifier = Modifier.padding(horizontal = 6.dp),
                )
              }
            }
          }
        }
      }

      // 3B. Interactive Daily Supplement & Hygiene Checklist Trigger Bar
      Surface(
        onClick = { showChecklistSheet = true },
        color = palette.pillBg,
        shape = RoundedCornerShape(14.dp),
        border = BorderStroke(1.dp, palette.divider),
        modifier =
          Modifier
            .fillMaxWidth()
            .padding(horizontal = 13.dp, vertical = 4.dp)
            .minimumInteractiveComponentSize()
            .testTag("recommended_daily_checklist_btn"),
      ) {
        Row(
          modifier = Modifier.fillMaxWidth().padding(horizontal = 12.dp, vertical = 9.dp),
          verticalAlignment = Alignment.CenterVertically,
          horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
          Icon(
            imageVector = Icons.Rounded.CheckCircle,
            contentDescription = null,
            tint = palette.forest,
            modifier = Modifier.size(19.dp),
          )
          Text(
            text = "چک‌لیست روزانه مکمل و بهداشت",
            style = MaterialTheme.typography.labelLarge,
            fontWeight = FontWeight.Bold,
            color = palette.ink,
            modifier = Modifier.weight(1f),
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
          )
          Surface(
            color = palette.sageChip,
            shape = RoundedCornerShape(50),
          ) {
            Text(
              text = "${checkedRoutineIds.size} از ${DAILY_CHILD_CARE_ROUTINE.size}",
              style = MaterialTheme.typography.labelSmall,
              fontWeight = FontWeight.Bold,
              color = palette.forest,
              modifier = Modifier.padding(horizontal = 8.dp, vertical = 2.dp),
            )
          }
        }
      }

      // Optional Skin & Nutrition Cross-Links (wired from Home / Supplements screen when provided)
      if (onNavigateSkinCare != null || onNavigateNutrition != null) {
        Row(
          modifier =
            Modifier
              .fillMaxWidth()
              .padding(start = 13.dp, end = 13.dp, top = 4.dp, bottom = 2.dp),
          horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
          if (onNavigateSkinCare != null) {
            ManoButton(
              text = "پوست و پوشک",
              onClick = onNavigateSkinCare,
              variant = ManoButtonVariant.Outlined,
              leadingIcon = Icons.Rounded.Spa,
              contentPadding = androidx.compose.foundation.layout.PaddingValues(horizontal = 10.dp, vertical = 8.dp),
              modifier = Modifier.weight(1f),
              testTag = "recommended_open_skin_btn",
            )
          }
          if (onNavigateNutrition != null) {
            ManoButton(
              text = "تغذیه کودک",
              onClick = onNavigateNutrition,
              variant = ManoButtonVariant.Outlined,
              leadingIcon = Icons.Rounded.Restaurant,
              contentPadding = androidx.compose.foundation.layout.PaddingValues(horizontal = 10.dp, vertical = 8.dp),
              modifier = Modifier.weight(1f),
              testTag = "recommended_open_nutrition_btn",
            )
          }
        }
      }

      // 4. Dedicated "پرسش از داروساز" CTA Button
      Box(
        modifier =
          Modifier
            .fillMaxWidth()
            .padding(start = 14.dp, end = 14.dp, top = 6.dp, bottom = 14.dp),
      ) {
        ManoButton(
          text = "پرسش از داروساز",
          onClick = { onAskPharmacist(activeGroup.defaultPharmacistCategory) },
          variant = ManoButtonVariant.Primary,
          fullWidth = true,
          leadingIcon = Icons.Rounded.LocalPharmacy,
          testTag = "recommended_card_ask_pharmacist_btn",
        )
      }
    }
  }

  // 5. Full Step-by-Step Guide & Caution Bottom Sheet on Product Tap
  selectedProduct?.let { product ->
    val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
    val (ageBg, ageInk) = productPillColors(product.group, isDark)
    val accentColor = product.accentRole.resolveAccentColor()
    ModalBottomSheet(
      onDismissRequest = { selectedProduct = null },
      sheetState = sheetState,
      containerColor = palette.surface,
    ) {
      Column(
        modifier =
          Modifier
            .fillMaxWidth()
            .navigationBarsPadding()
            .padding(horizontal = 18.dp, vertical = 6.dp)
            .testTag("recommended_product_sheet"),
        verticalArrangement = Arrangement.spacedBy(12.dp),
      ) {
        Row(
          modifier = Modifier.fillMaxWidth(),
          verticalAlignment = Alignment.CenterVertically,
          horizontalArrangement = Arrangement.spacedBy(11.dp),
        ) {
          SupplementsHygieneDuoIcon(
            art = product.duoArt,
            size = 52.dp,
            contentDescription = product.titleFa,
          )
          Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
            Text(
              text = product.titleFa,
              style = MaterialTheme.typography.titleMedium,
              fontWeight = FontWeight.ExtraBold,
              color = palette.ink,
            )
            Row(
              horizontalArrangement = Arrangement.spacedBy(6.dp),
              verticalAlignment = Alignment.CenterVertically,
            ) {
              Surface(color = palette.sageChip, shape = RoundedCornerShape(8.dp)) {
                Text(
                  text = product.categoryTagFa,
                  style = MaterialTheme.typography.labelSmall,
                  fontWeight = FontWeight.Bold,
                  color = palette.forest,
                  modifier = Modifier.padding(horizontal = 7.dp, vertical = 2.dp),
                )
              }
              Surface(color = ageBg, shape = RoundedCornerShape(8.dp)) {
                Text(
                  text = product.ageHintFa,
                  style = MaterialTheme.typography.labelSmall,
                  fontWeight = FontWeight.Bold,
                  color = ageInk,
                  modifier = Modifier.padding(horizontal = 7.dp, vertical = 2.dp),
                )
              }
            }
          }
          ManoIconButton(
            icon = Icons.Rounded.Close,
            contentDescription = "بستن",
            onClick = { selectedProduct = null },
            tint = palette.muted,
            testTag = "recommended_sheet_close_btn",
          )
        }

        Column(
          modifier =
            Modifier
              .fillMaxWidth()
              .weight(1f, fill = false)
              .verticalScroll(rememberScrollState()),
          verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {

          if (product.photoResId != null) {
            Surface(
              shape = RoundedCornerShape(18.dp),
              border = BorderStroke(1.dp, accentColor.copy(alpha = 0.28f)),
              modifier =
                Modifier
                  .fillMaxWidth()
                  .height(176.dp)
                  .testTag("recommended_sheet_photo_${product.id}"),
            ) {
              Image(
                painter = painterResource(id = product.photoResId),
                contentDescription = product.titleFa,
                contentScale = ContentScale.Crop,
                modifier = Modifier.fillMaxSize().clip(RoundedCornerShape(18.dp)),
              )
            }
          }

          Text(
            text = product.subtitleFa,
            style = MaterialTheme.typography.bodyMedium,
            fontWeight = FontWeight.SemiBold,
            color = palette.ink,
          )

          val usageGuide = remember(product.id) { PediatricSupplementCatalog.forGuideId(product.id) }
          if (usageGuide != null) {
            PediatricSupplementTimingCard(
              timingHeadlineFa = usageGuide.timingHeadlineFa,
              timingDetailsFa = usageGuide.timingDetailsFa,
              accentColor = accentColor,
              testTagValue = "recommended_sheet_timing_card",
            )
            PediatricPharmacyProductVariantsCard(
              usageGuide = usageGuide,
              accentColor = accentColor,
              testTagValue = "recommended_sheet_variants_card",
            )
          }

          // Primary Clinical Use / Indication Card
          Surface(
            color = palette.pillBg,
            shape = RoundedCornerShape(16.dp),
            border = BorderStroke(1.dp, palette.divider),
            modifier = Modifier.fillMaxWidth().testTag("recommended_sheet_use_card"),
          ) {
            Column(
              modifier = Modifier.padding(14.dp),
              verticalArrangement = Arrangement.spacedBy(5.dp),
            ) {
              Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(7.dp),
              ) {
                Icon(
                  imageVector = Icons.Rounded.HealthAndSafety,
                  contentDescription = null,
                  tint = palette.forest,
                  modifier = Modifier.size(18.dp),
                )
                Text(
                  text = product.indicationTitleFa,
                  style = MaterialTheme.typography.labelLarge,
                  fontWeight = FontWeight.ExtraBold,
                  color = palette.forest,
                )
              }
              Text(
                text = product.indicationFa,
                style = MaterialTheme.typography.bodySmall,
                color = palette.ink,
              )
            }
          }

          // Recommended Dosage & Maximum Safe Daily Limit Card
          Surface(
            color = accentColor.copy(alpha = if (isDark) 0.14f else 0.08f),
            shape = RoundedCornerShape(16.dp),
            border = BorderStroke(1.dp, accentColor.copy(alpha = 0.36f)),
            modifier = Modifier.fillMaxWidth().testTag("recommended_sheet_dosage_card"),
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
                  imageVector = Icons.Rounded.MedicalInformation,
                  contentDescription = null,
                  tint = accentColor,
                  modifier = Modifier.size(18.dp),
                )
                Text(
                  text = product.recommendedDosageTitleFa,
                  style = MaterialTheme.typography.labelLarge,
                  fontWeight = FontWeight.ExtraBold,
                  color = accentColor,
                )
              }
              Text(
                text = product.recommendedDosageFa,
                style = MaterialTheme.typography.bodySmall,
                fontWeight = FontWeight.Medium,
                color = palette.ink,
              )
              Surface(
                color = palette.surface.copy(alpha = 0.9f),
                shape = RoundedCornerShape(12.dp),
                border = BorderStroke(1.dp, ManoTheme.colors.coral.border),
                modifier = Modifier.fillMaxWidth().testTag("recommended_sheet_max_dose_card"),
              ) {
                Column(
                  modifier = Modifier.padding(horizontal = 10.dp, vertical = 8.dp),
                  verticalArrangement = Arrangement.spacedBy(4.dp),
                ) {
                  Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                  ) {
                    Icon(
                      imageVector = Icons.Rounded.WarningAmber,
                      contentDescription = null,
                      tint = ManoTheme.colors.coral.accent,
                      modifier = Modifier.size(16.dp),
                    )
                    Text(
                      text = product.maxDoseTitleFa,
                      style = MaterialTheme.typography.labelMedium,
                      fontWeight = FontWeight.ExtraBold,
                      color = ManoTheme.colors.coral.accent,
                    )
                  }
                  Text(
                    text = product.maxDoseFa,
                    style = MaterialTheme.typography.bodySmall,
                    color = palette.ink,
                  )
                }
              }
              Surface(
                color = palette.surface.copy(alpha = 0.85f),
                shape = RoundedCornerShape(10.dp),
                border = BorderStroke(0.75.dp, palette.divider),
              ) {
                Text(
                  text = "زمان و روش معمول: ${product.dosageTimingFa}",
                  style = MaterialTheme.typography.labelSmall,
                  fontWeight = FontWeight.SemiBold,
                  color = palette.muted,
                  modifier = Modifier.padding(horizontal = 9.dp, vertical = 5.dp),
                )
              }
            }
          }

          // Common Drug & Food Interactions Card
          Surface(
            color = ManoTheme.colors.gold.container,
            shape = RoundedCornerShape(16.dp),
            border = BorderStroke(1.dp, ManoTheme.colors.gold.border),
            modifier = Modifier.fillMaxWidth().testTag("recommended_sheet_interactions_card"),
          ) {
            Column(
              modifier = Modifier.padding(14.dp),
              verticalArrangement = Arrangement.spacedBy(5.dp),
            ) {
              Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(7.dp),
              ) {
                Icon(
                  imageVector = Icons.Rounded.SwapHoriz,
                  contentDescription = null,
                  tint = ManoTheme.colors.gold.accent,
                  modifier = Modifier.size(18.dp),
                )
                Text(
                  text = product.commonInteractionsTitleFa,
                  style = MaterialTheme.typography.labelLarge,
                  fontWeight = FontWeight.ExtraBold,
                  color = ManoTheme.colors.gold.accentInk,
                )
              }
              Text(
                text = product.commonInteractionsFa,
                style = MaterialTheme.typography.bodySmall,
                color = palette.ink,
              )
            }
          }

          Surface(
            color = palette.pillBg,
            shape = RoundedCornerShape(16.dp),
            border = BorderStroke(1.dp, accentColor.copy(alpha = 0.28f)),
            modifier = Modifier.fillMaxWidth().testTag("recommended_sheet_safety_card"),
          ) {
            Column(
              modifier = Modifier.padding(14.dp),
              verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
              Text(
                text = "۱. ${product.howToUseTitleFa}",
                style = MaterialTheme.typography.labelLarge,
                fontWeight = FontWeight.Bold,
                color = accentColor,
              )
              ClinicalBulletList(
                items = product.howToUsePointsFa,
                bulletColor = accentColor,
              )
            }
          }

          FlowchartDownConnector(accentColor = accentColor)

          SeverityAlert(
            severity = AlertSeverity.CAUTION,
            title = "۲. نکات ایمنی و احتیاط مصرف",
            body = product.cautionPointsFa.joinToString("\n• ", prefix = "• "),
          )

          Text(
            text = "منبع علمی: ${product.sourceLabelFa}",
            style = MaterialTheme.typography.labelSmall,
            color = palette.muted,
          )

          Surface(
            color = palette.sageChip.copy(alpha = 0.72f),
            shape = RoundedCornerShape(14.dp),
            border = BorderStroke(1.dp, palette.border),
            modifier = Modifier.fillMaxWidth(),
          ) {
            Row(
              modifier = Modifier.padding(11.dp),
              horizontalArrangement = Arrangement.spacedBy(8.dp),
              verticalAlignment = Alignment.CenterVertically,
            ) {
              Icon(
                imageVector = Icons.Rounded.Info,
                contentDescription = null,
                tint = palette.forest,
                modifier = Modifier.size(18.dp),
              )
              Text(
                text = "نام محصولات صرفاً جهت آموزش نحوه و زمان مصرف است؛ دوز اختصاصی هر کودک باید با نظر پزشک یا داروساز تعیین شود.",
                style = MaterialTheme.typography.labelSmall,
                color = palette.muted,
              )
            }
          }
        }

        ManoButton(
          text = "پرسش از داروساز درباره این محصول",
          onClick = {
            val category = product.pharmacistCategoryId
            selectedProduct = null
            onAskPharmacist(category)
          },
          variant = ManoButtonVariant.Primary,
          fullWidth = true,
          leadingIcon = Icons.Rounded.LocalPharmacy,
          testTag = "recommended_sheet_ask_pharmacist_btn",
        )

        Spacer(Modifier.height(14.dp))
      }
    }
  }

  // 6. Interactive Daily Supplement & Hygiene Checklist Sheet
  if (showChecklistSheet) {
    ManoFlowDetailBottomSheet(
      titleFa = "چک‌لیست روزانه مکمل و بهداشت",
      subtitleFa = "${checkedRoutineIds.size} از ${DAILY_CHILD_CARE_ROUTINE.size} مورد امروز انجام شده است",
      icon = Icons.Rounded.CheckCircle,
      accentColor = TopicAccentRole.TEAL.resolveAccentColor(),
      onDismiss = { showChecklistSheet = false },
    ) {
      FlowRow(
        horizontalArrangement = Arrangement.spacedBy(8.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp),
        modifier = Modifier.testTag("recommended_checklist_sheet"),
      ) {
        DAILY_CHILD_CARE_ROUTINE.forEach { item ->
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
            modifier = Modifier.minimumInteractiveComponentSize().testTag("recommended_routine_${item.id}"),
          )
        }
      }
      ManoButton(
        text = "پرسش از داروساز درباره برنامه روزانه مکمل",
        onClick = {
          showChecklistSheet = false
          onAskPharmacist("supplement")
        },
        variant = ManoButtonVariant.Outlined,
        fullWidth = true,
        testTag = "recommended_checklist_ask_pharmacist_btn",
      )
    }
  }
}
