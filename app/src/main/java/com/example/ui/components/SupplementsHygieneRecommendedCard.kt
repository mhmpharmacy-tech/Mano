package com.example.ui.components

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.togetherWith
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
import androidx.compose.material.icons.rounded.Verified
import androidx.compose.material.icons.rounded.WaterDrop
import androidx.compose.material.icons.rounded.WbSunny
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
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
  val accentRole: TopicAccentRole,
  val recommendedDosageTitleFa: String,
  val recommendedDosageFa: String,
  val dosageTimingFa: String,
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
      accentRole = TopicAccentRole.GOLD,
      recommendedDosageTitleFa = "دوز مرجع پیشنهادی (کشوری / AAP)",
      recommendedDosageFa = "نیاز روزانه رایج از ۱۵ روزگی تا ۲ سالگی: ۴۰۰ واحد بین‌المللی (IU) ویتامین D در روز (معمولاً ۲۵ قطره یا ۱ میلی‌لیتر بسته به غلظت روی بطری).",
      dosageTimingFa = "یک‌بار در روز، در ساعت ثابت همراه وعده شیر یا غذا",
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
      titleFa = "قطره آهن ملایم (پیشگیری از کم‌خونی)",
      subtitleFa = "فرم‌های لیپوزومال/سوکروزومیال با کمترین لک دندانی و جذب بهتر",
      categoryTagFa = "مکمل آهن",
      ageHintFa = "۶ تا ۲۴ ماه",
      ageFilters = setOf(ChildCareAgeFilter.MONTHS_6_24, ChildCareAgeFilter.YEARS_2_6),
      pharmacistCategoryId = "supplement",
      icon = Icons.Rounded.WaterDrop,
      duoArt = DuoProductArt.IRON_DROPS,
      accentRole = TopicAccentRole.CORAL,
      recommendedDosageTitleFa = "دوز مرجع پیشنهادی (بر اساس وزن و غلظت)",
      recommendedDosageFa = "دوز رایج پیشگیری در شیرخوار تمام‌مدت (۶ تا ۲۴ ماه): حدود ۱ میلی‌گرم آهن المنتال به ازای هر کیلوگرم وزن در روز (حداکثر حدود ۱۵ میلی‌گرم/روز). تعداد قطره بسته به غلظت برند متفاوت است.",
      dosageTimingFa = "روزانه با ۱ تا ۲ ساعت فاصله از شیر و لبنیات",
      howToUseTitleFa = "نحوه دادن قطره آهن بدون سیاه شدن دندان",
      howToUsePointsFa = listOf(
        "معمولاً هم‌زمان با شروع غذای کمکی (پایان ۶ ماهگی) آغاز می‌شود؛ در نوزادان نارس زمان شروع ممکن است زودتر (معمولاً ۲ میلی‌گرم/کیلوگرم) و با نظر پزشک باشد.",
        "قطره را در عقب زبان بچکانید، بلافاصله چند قاشق آب یا کمی پوره میوه حاوی ویتامین C بدهید و دندان‌ها را با دستمال مرطوب یا مسواک نرم تمیز کنید.",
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
      titleFa = "مکمل زینک (روی) و مولتی‌ویتامین کودکان",
      subtitleFa = "مصرف هدفمند در کمبود تغذیه‌ای یا اسهال حاد • پرهیز از تداخل",
      categoryTagFa = "ریزمغذی‌ها",
      ageHintFa = "۶ ماه تا ۶ سال",
      ageFilters = setOf(ChildCareAgeFilter.MONTHS_6_24, ChildCareAgeFilter.YEARS_2_6),
      pharmacistCategoryId = "supplement",
      icon = Icons.Rounded.HealthAndSafety,
      duoArt = DuoProductArt.ZINC_MULTI,
      accentRole = TopicAccentRole.TEAL,
      recommendedDosageTitleFa = "دوز مرجع پیشنهادی (WHO / AAP)",
      recommendedDosageFa = "در دوره اسهال حاد با نظر پزشک یا داروساز: زیر ۶ ماه معمولاً ۱۰ میلی‌گرم و ۶ ماه تا ۵ سال ۲۰ میلی‌گرم زینک المنتال روزانه به مدت ۱۰ تا ۱۴ روز. مصرف روزمره مولتی‌ویتامین در کودک سالم ضروری نیست.",
      dosageTimingFa = "با پیمانه مدرج استاندارد؛ پرهیز از هم‌پوشانی با سایر مکمل‌ها",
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
      titleFa = "قطره پروبیوتیک شیرخوار و کودک",
      subtitleFa = "کمک به تعادل فلور روده و آرامش گوارش • نگهداری حساس به دما",
      categoryTagFa = "گوارش کودک",
      ageHintFa = "نوزادی تا ۶ سال",
      ageFilters = setOf(ChildCareAgeFilter.UNDER_6M, ChildCareAgeFilter.MONTHS_6_24, ChildCareAgeFilter.YEARS_2_6),
      pharmacistCategoryId = "supplement",
      icon = Icons.Rounded.ChildCare,
      duoArt = DuoProductArt.PROBIOTIC,
      accentRole = TopicAccentRole.SKY,
      recommendedDosageTitleFa = "مقدار مصرف مرجع (وابسته به سویه و برند)",
      recommendedDosageFa = "بسته به سویه باکتریایی روی بروشور محصول: در بسیاری از قطره‌های استاندارد شیرخواران ۵ قطره (حدود ۱۰۰ میلیون تا ۱ میلیارد CFU) یک‌بار در روز توصیه می‌شود.",
      dosageTimingFa = "یک‌بار در روز در دمای ولرم یا خنک؛ حداقل ۲ ساعت فاصله از آنتی‌بیوتیک",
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
      titleFa = "امگا-۳ (DHA) و اسیدهای چرب ضروری",
      subtitleFa = "حمایت از رشد مغز و بینایی در کودکانی که ماهی کم می‌خورند",
      categoryTagFa = "رشد و بینایی",
      ageHintFa = "۲ تا ۶ سال",
      ageFilters = setOf(ChildCareAgeFilter.YEARS_2_6),
      pharmacistCategoryId = "supplement",
      icon = Icons.Rounded.Spa,
      duoArt = DuoProductArt.OMEGA3,
      accentRole = TopicAccentRole.PLUM,
      recommendedDosageTitleFa = "مقدار مرجع پیشنهادی (AAP Nutrition)",
      recommendedDosageFa = "در کودکان ۲ تا ۶ سال که ماهی کم مصرف می‌کنند: حدود ۱۰۰ تا ۲۵۰ میلی‌گرم ترکیبی EPA+DHA در روز طبق برچسب فرآورده مخصوص کودک و تأیید داروساز.",
      dosageTimingFa = "همراه وعده اصلی غذا برای جذب بهتر و کاهش طعم ماهی",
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
      accentRole = TopicAccentRole.SAGE,
      recommendedDosageTitleFa = "میزان و تواتر مصرف موضعی",
      recommendedDosageFa = "در هر نوبت تعویض پوشک، پس از شست‌وشو و خشک‌کردن کامل پوست، لایه نازک و یکنواخت از کرم محافظ فاقد عطر استفاده شود.",
      dosageTimingFa = "در هر تعویض پوشک + نوبت‌های کوتاه هواخوری روزانه",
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
      accentRole = TopicAccentRole.TEAL,
      recommendedDosageTitleFa = "مقدار و برنامه حمام ایمن",
      recommendedDosageFa = "مقدار کم شوینده سندت بدون عطر در حمام ۵ تا ۱۰ دقیقه‌ای با آب ولرم حدود ۳۷ درجه؛ برای نوزاد ۲ تا ۳ بار در هفته کافی است.",
      dosageTimingFa = "ظرف ۳ دقیقه پس از حمام، کرم مرطوب‌کننده ساده زده شود",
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
      accentRole = TopicAccentRole.PLUM,
      recommendedDosageTitleFa = "مقدار استاندارد خمیردندان فلورایددار",
      recommendedDosageFa = "رویش اولین دندان تا ۳ سالگی: به اندازه «یک دانه برنج»؛ ۳ تا ۶ سالگی: به اندازه «یک نخود کوچک» با نظارت والدین.",
      dosageTimingFa = "روزی ۲ بار (صبح و پیش از خواب شبانه)",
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
      accentRole = TopicAccentRole.CORAL,
      recommendedDosageTitleFa = "مقدار استاندارد محلول شست‌وشو",
      recommendedDosageFa = "در گرفتگی بینی شیرخوار: ۱ تا ۲ قطره سرم کلرید سدیم ۰.۹٪ (نرمال سالین) در هر سوراخ بینی و در صورت نیاز مکش بسیار ملایم.",
      dosageTimingFa = "پیش از شیر خوردن یا خواب؛ در صورت نیاز تکرار ایمن",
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
      accentRole = TopicAccentRole.GOLD,
      recommendedDosageTitleFa = "استاندارد زمانی شست‌وشو و نگهداری",
      recommendedDosageFa = "شستن دست‌ها با آب و صابون ملایم دست‌کم ۲۰ ثانیه؛ شست‌وشوی کامل شیشه‌شیر و سرشیشه بلافاصله پس از هر وعده و خشک‌کردن در هوای آزاد.",
      dosageTimingFa = "پیش از غذا، پس از بازی و پس از بازگشت به منزل",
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
            val haystack =
              PersianNormalizer.normalize(
                "${product.titleFa} ${product.subtitleFa} ${product.categoryTagFa} ${product.ageHintFa} " +
                  "${product.howToUsePointsFa.joinToString(" ")} ${product.cautionPointsFa.joinToString(" ")}",
              )
            haystack.contains(normQuery)
          }
        groupMatch && ageMatch && queryMatch
      }
    }

  Surface(
    color = palette.surface,
    shape = RoundedCornerShape(22.dp),
    border = BorderStroke(1.dp, palette.border),
    shadowElevation = 2.dp,
    modifier = modifier.fillMaxWidth().testTag("supplements_hygiene_recommended_card"),
  ) {
    Column(modifier = Modifier.fillMaxWidth()) {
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
            text = "راهنمای سنی، روش مصرف ایمن و نکات احتیاطی",
            style = MaterialTheme.typography.labelSmall,
            color = palette.muted,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
          )
        }
        IconButton(
          onClick = {
            searchExpanded = !searchExpanded
            if (!searchExpanded) searchQuery = ""
          },
          modifier = Modifier.minimumInteractiveComponentSize().testTag("recommended_card_search_toggle"),
        ) {
          Icon(
            imageVector = if (searchExpanded) Icons.Rounded.Close else Icons.Rounded.Search,
            contentDescription = if (searchExpanded) "بستن جست‌وجو" else "جست‌وجوی مکمل و بهداشت",
            tint = palette.forest,
            modifier = Modifier.size(20.dp),
          )
        }
        if (onOpenAllGuides != null) {
          TextButton(
            onClick = onOpenAllGuides,
            modifier = Modifier.minimumInteractiveComponentSize().testTag("recommended_card_view_all_btn"),
          ) {
            Text(
              text = "همه راهنماها",
              style = MaterialTheme.typography.labelMedium,
              fontWeight = FontWeight.Bold,
              color = palette.forest,
              maxLines = 1,
            )
          }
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
              shadowElevation = if (isSelected) 1.dp else 0.dp,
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
      AnimatedVisibility(visible = searchExpanded) {
        OutlinedTextField(
          value = searchQuery,
          onValueChange = { searchQuery = it },
          placeholder = {
            Text(
              text = "جست‌وجو: ویتامین D، آهن، زینک، پروبیوتیک، مسواک...",
              maxLines = 1,
              overflow = TextOverflow.Ellipsis,
            )
          },
          leadingIcon = { Icon(Icons.Rounded.Search, contentDescription = null, modifier = Modifier.size(18.dp)) },
          trailingIcon = {
            if (searchQuery.isNotEmpty()) {
              IconButton(
                onClick = { searchQuery = "" },
                modifier = Modifier.minimumInteractiveComponentSize(),
              ) {
                Icon(Icons.Rounded.Close, contentDescription = "پاک کردن جست‌وجو", modifier = Modifier.size(18.dp))
              }
            }
          },
          singleLine = true,
          shape = RoundedCornerShape(14.dp),
          modifier =
            Modifier
              .fillMaxWidth()
              .padding(horizontal = 13.dp, vertical = 6.dp)
              .testTag("recommended_search_input"),
        )
      }

      // 3. Organized Rows for Active Category & Age Filter
      AnimatedContent(
        targetState = visibleProducts,
        transitionSpec = {
          fadeIn(animationSpec = tween(180)) togetherWith fadeOut(animationSpec = tween(130))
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
              TextButton(
                onClick = {
                  searchQuery = ""
                  selectedAgeFilterId = ChildCareAgeFilter.ALL.id
                },
                modifier = Modifier.minimumInteractiveComponentSize().testTag("recommended_reset_filters_btn"),
              ) {
                Text("نمایش همه موارد", fontWeight = FontWeight.Bold, color = palette.forest)
              }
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
                SupplementsHygieneDuoIcon(
                  art = product.duoArt,
                  size = 42.dp,
                  contentDescription = product.titleFa,
                )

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

                FilledTonalButton(
                  onClick = { selectedProduct = product },
                  shape = RoundedCornerShape(11.dp),
                  colors =
                    ButtonDefaults.filledTonalButtonColors(
                      containerColor = palette.sageChip,
                      contentColor = palette.forest,
                    ),
                  contentPadding = androidx.compose.foundation.layout.PaddingValues(horizontal = 9.dp, vertical = 5.dp),
                  modifier =
                    Modifier
                      .minimumInteractiveComponentSize()
                      .testTag("recommended_more_info_btn_${product.id}"),
                ) {
                  Text(
                    text = "اطلاعات بیشتر",
                    style = MaterialTheme.typography.labelSmall,
                    fontWeight = FontWeight.Bold,
                    maxLines = 1,
                  )
                }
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
            OutlinedButton(
              onClick = onNavigateSkinCare,
              shape = RoundedCornerShape(13.dp),
              modifier = Modifier.weight(1f).minimumInteractiveComponentSize().testTag("recommended_open_skin_btn"),
            ) {
              Icon(Icons.Rounded.Spa, contentDescription = null, modifier = Modifier.size(16.dp))
              Spacer(Modifier.width(5.dp))
              Text("پوست و پوشک", maxLines = 1, overflow = TextOverflow.Ellipsis)
            }
          }
          if (onNavigateNutrition != null) {
            OutlinedButton(
              onClick = onNavigateNutrition,
              shape = RoundedCornerShape(13.dp),
              modifier = Modifier.weight(1f).minimumInteractiveComponentSize().testTag("recommended_open_nutrition_btn"),
            ) {
              Icon(Icons.Rounded.Restaurant, contentDescription = null, modifier = Modifier.size(16.dp))
              Spacer(Modifier.width(5.dp))
              Text("تغذیه کودک", maxLines = 1, overflow = TextOverflow.Ellipsis)
            }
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
        Button(
          onClick = { onAskPharmacist(activeGroup.defaultPharmacistCategory) },
          shape = RoundedCornerShape(15.dp),
          colors =
            ButtonDefaults.buttonColors(
              containerColor = palette.forest,
              contentColor = palette.onForest,
            ),
          modifier =
            Modifier
              .fillMaxWidth()
              .heightIn(min = 50.dp)
              .minimumInteractiveComponentSize()
              .testTag("recommended_card_ask_pharmacist_btn"),
        ) {
          Icon(
            imageVector = Icons.Rounded.LocalPharmacy,
            contentDescription = null,
            modifier = Modifier.size(19.dp),
          )
          Spacer(Modifier.width(8.dp))
          Text(
            text = "پرسش از داروساز",
            style = MaterialTheme.typography.labelLarge,
            fontWeight = FontWeight.ExtraBold,
          )
        }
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
        Column(
          modifier =
            Modifier
              .fillMaxWidth()
              .weight(1f, fill = false)
              .verticalScroll(rememberScrollState()),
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
            IconButton(
              onClick = { selectedProduct = null },
              modifier = Modifier.minimumInteractiveComponentSize().testTag("recommended_sheet_close_btn"),
            ) {
              Icon(Icons.Rounded.Close, contentDescription = "بستن", tint = palette.muted)
            }
          }

          Text(
            text = product.subtitleFa,
            style = MaterialTheme.typography.bodyMedium,
            fontWeight = FontWeight.SemiBold,
            color = palette.ink,
          )

          // Recommended Dosage / Reference Intake Card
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
                text = "برند تجاری یا دوز اختصاصی در این کارت تعیین نمی‌شود؛ پیش از شروع یا ترکیب مکمل‌ها با داروساز مشورت کنید.",
                style = MaterialTheme.typography.labelSmall,
                color = palette.muted,
              )
            }
          }
        }

        Button(
          onClick = {
            val category = product.pharmacistCategoryId
            selectedProduct = null
            onAskPharmacist(category)
          },
          shape = RoundedCornerShape(15.dp),
          colors =
            ButtonDefaults.buttonColors(
              containerColor = palette.forest,
              contentColor = palette.onForest,
            ),
          modifier =
            Modifier
              .fillMaxWidth()
              .heightIn(min = 50.dp)
              .minimumInteractiveComponentSize()
              .testTag("recommended_sheet_ask_pharmacist_btn"),
        ) {
          Icon(Icons.Rounded.LocalPharmacy, contentDescription = null, modifier = Modifier.size(19.dp))
          Spacer(Modifier.width(8.dp))
          Text(
            text = "پرسش از داروساز درباره این محصول",
            style = MaterialTheme.typography.labelLarge,
            fontWeight = FontWeight.ExtraBold,
          )
        }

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
      OutlinedButton(
        onClick = {
          showChecklistSheet = false
          onAskPharmacist("supplement")
        },
        modifier = Modifier.fillMaxWidth().minimumInteractiveComponentSize(),
      ) {
        Text("پرسش از داروساز درباره برنامه روزانه مکمل")
      }
    }
  }
}
