package com.example.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.Assignment
import androidx.compose.material.icons.automirrored.rounded.Help
import androidx.compose.material.icons.automirrored.rounded.KeyboardArrowLeft
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.Calculate
import androidx.compose.material.icons.rounded.ChildCare
import androidx.compose.material.icons.rounded.DeviceThermostat
import androidx.compose.material.icons.rounded.HealthAndSafety
import androidx.compose.material.icons.rounded.LocalPharmacy
import androidx.compose.material.icons.rounded.MedicalServices
import androidx.compose.material.icons.rounded.Medication
import androidx.compose.material.icons.rounded.QrCodeScanner
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material.icons.rounded.Vaccines
import androidx.compose.material.icons.rounded.VerifiedUser
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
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
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.R
import com.example.domain.model.ChildProfileDemo
import com.example.domain.model.PreviousCare
import com.example.domain.util.FeverDoseTimelineEngine
import com.example.domain.util.FeverDoseTimelineSnapshot
import com.example.domain.util.PersianNormalizer
import com.example.ui.components.OfflineEmergencyDialog
import com.example.ui.components.PharmacyClinicSummaryCard
import com.example.ui.components.SupplementsHygieneRecommendedCard
import com.example.ui.components.CatalogCategoryIcon
import com.example.ui.components.CatalogIconSpec
import com.example.ui.components.rememberManoFeatureGlyphs
import com.example.ui.theme.LocalManoDarkTheme
import com.example.ui.theme.ManoColorFamily
import com.example.ui.theme.ManoTheme

private data class HomeCareToolItem(
  val titleFa: String,
  val subtitleFa: String,
  val icon: ImageVector,
  val glyphKey: String,
  val group: String,
  val family: ManoColorFamily,
  val testTag: String,
  val onClick: () -> Unit,
)

/**
 * MANO Kid Care Home — Editorial Pediatric Sanctuary.
 *
 * - Bespoke Illustrated Deep-Gradient Hero Banner with floating MANO robot mascot on BOTH
 *   mobile and tablet/desktop layouts, Readex Pro display typography, frosted glass child
 *   profile strip, and instant clinical action buttons.
 * - Curated 6-family harmonic icon tiles (distinct yet refined — never monochrome, never garish).
 * - Live 24-hour fever & antipyretic timeline card, supplements catalog, and emergency safety summary.
 */
@Composable
fun ManoCareHomeScreen(
  childProfile: ChildProfileDemo?,
  vaccineBadgeLabelFa: String,
  previousCare: PreviousCare?,
  timelineSnapshot: FeverDoseTimelineSnapshot =
    FeverDoseTimelineEngine.buildSnapshot(emptyList(), emptyList(), emptyList(), emptyList()),
  treatmentPlanMedCount: Int = 0,
  onContinueCare: (PreviousCare) -> Unit,
  onOpenCareCards: (() -> Unit)?,
  onOpenChild: () -> Unit,
  onCheckSymptoms: () -> Unit,
  onAskPharmacist: () -> Unit,
  onAskPharmacistCategory: (String) -> Unit = { onAskPharmacist() },
  onOpenSupplementsHygiene: () -> Unit = {},
  onMedicines: () -> Unit,
  onSyrupScanner: () -> Unit,
  onVaccines: () -> Unit,
  onGrowth: () -> Unit,
  onSkin: () -> Unit = {},
  onNutrition: () -> Unit,
  onFeverCalculator: () -> Unit,
  onOpenFeverTimeline: () -> Unit = onMedicines,
  onTreatmentPlan: () -> Unit = onMedicines,
  onFaq: () -> Unit = {},
  onOpenGlobalSearch: () -> Unit,
  scrollToTopTrigger: Int = 0,
) {
  val colors = ManoTheme.colors
  val isDark = LocalManoDarkTheme.current
  val listState = rememberLazyListState()
  val glyphs = rememberManoFeatureGlyphs()
  var showEmergencyDialog by rememberSaveable { mutableStateOf(false) }

  LaunchedEffect(scrollToTopTrigger) {
    if (scrollToTopTrigger > 0) listState.scrollToItem(0)
  }

  val practicalTools = buildList {
    add(
      HomeCareToolItem(
        titleFa = "بررسی علائم",
        subtitleFa = "مرور آموزشی علائم و نشانه‌های خطر",
        icon = Icons.Rounded.HealthAndSafety,
        glyphKey = "Stethoscope",
        group = "مراقبت و دارو",
        family = colors.coral,
        testTag = "care_tool_symptoms",
        onClick = onCheckSymptoms,
      )
    )
    add(
      HomeCareToolItem(
        titleFa = "محاسبه آموزشی حجم دارو",
        subtitleFa = "نمایش حجم بر پایه سن، وزن و غلظت واردشده",
        icon = Icons.Rounded.Calculate,
        glyphKey = "Calculator",
        group = "مراقبت و دارو",
        family = colors.sage,
        testTag = "care_tool_fever_syringe",
        onClick = onFeverCalculator,
      )
    )
    add(
      HomeCareToolItem(
        titleFa = "برچسب دارو",
        subtitleFa = "ورود دستی و تطبیق غلظت",
        icon = Icons.Rounded.QrCodeScanner,
        glyphKey = "ScanLine",
        group = "مراقبت و دارو",
        family = colors.sky,
        testTag = "home_menu_scanner",
        onClick = onSyrupScanner,
      )
    )
    add(
      HomeCareToolItem(
        titleFa = "پرسش دارویی",
        subtitleFa = "ثبت پیش‌نویس؛ ارسال واقعی فقط با اتصال و تأیید دریافت",
        icon = Icons.Rounded.LocalPharmacy,
        glyphKey = "NotebookPen",
        group = "آموزش و پرسش",
        family = colors.lavender,
        testTag = "home_ask_pharmacist",
        onClick = onAskPharmacist,
      )
    )
    add(
      HomeCareToolItem(
        titleFa = "برنامه درمانی",
        subtitleFa = if (treatmentPlanMedCount > 0) {
          "پیگیری ${toPersianDigitsHome(treatmentPlanMedCount)} داروی ثبت‌شده و یادآور نوبت‌ها"
        } else {
          "ثبت نسخه، پیگیری نوبت داروها و یادآور مصرف روزانه"
        },
        icon = Icons.AutoMirrored.Rounded.Assignment,
        glyphKey = "ClipboardList",
        group = "ثبت و پیگیری",
        family = colors.lavender,
        testTag = "care_tool_treatment_plan",
        onClick = onTreatmentPlan,
      )
    )
    add(
      HomeCareToolItem(
        titleFa = "واکسیناسیون",
        subtitleFa = vaccineBadgeLabelFa.ifBlank { "تقویم ملی واکسن‌ها و یادآوری موعد نوبت بعدی" },
        icon = Icons.Rounded.Vaccines,
        glyphKey = "Syringe",
        group = "ثبت و پیگیری",
        family = colors.lavender,
        testTag = "home_tool_vaccines",
        onClick = onVaccines,
      )
    )
    add(
      HomeCareToolItem(
        titleFa = "رشد کودک",
        subtitleFa = "ثبت قد و وزن و مرور نقاط عطف رشد",
        icon = Icons.Rounded.ChildCare,
        glyphKey = "Scale",
        group = "ثبت و پیگیری",
        family = colors.olive,
        testTag = "home_menu_growth",
        onClick = onGrowth,
      )
    )
    add(
      HomeCareToolItem(
        titleFa = "راهنمای داروها",
        subtitleFa = "مرور اطلاعات داروها و هم‌پوشانی مواد مؤثره",
        icon = Icons.Rounded.MedicalServices,
        glyphKey = "Pill",
        group = "مراقبت و دارو",
        family = colors.sky,
        testTag = "home_menu_medicines",
        onClick = onMedicines,
      )
    )
    if (onOpenCareCards != null) {
      add(
        HomeCareToolItem(
          titleFa = "کارت مراقبت داروخانه",
          subtitleFa = "ادامه مراقبت داروخانه، دستور مصرف و پیگیری در خانه",
          icon = Icons.Rounded.Medication,
        glyphKey = "FileText",
        group = "ثبت و پیگیری",
          family = colors.gold,
          testTag = "home_care_card_link",
          onClick = onOpenCareCards,
        )
      )
    }
    add(
      HomeCareToolItem(
        titleFa = "پرسش‌های متداول",
        subtitleFa = "پاسخ‌های مستند و کوتاه به پرسش‌های پرتکرار والدین",
        icon = Icons.AutoMirrored.Rounded.Help,
        glyphKey = "HelpCircle",
        group = "آموزش و پرسش",
        family = colors.gold,
        testTag = "care_tool_faq",
        onClick = onFaq,
      )
    )
  }

  BoxWithConstraints(
    modifier = Modifier.fillMaxSize().background(colors.background),
  ) {
    val isExpanded = maxWidth >= 720.dp
    val contentMaxWidth = if (isExpanded) 1080.dp else 680.dp

    LazyColumn(
      state = listState,
      modifier = Modifier.fillMaxSize().testTag("home_list"),
      contentPadding = PaddingValues(
        horizontal = if (isExpanded) 24.dp else 16.dp,
        vertical = 14.dp,
      ),
      verticalArrangement = Arrangement.spacedBy(16.dp),
      horizontalAlignment = Alignment.CenterHorizontally,
    ) {
      // 1. Bespoke Illustrated Deep-Gradient Hero Banner (Mobile + Expanded Desktop/Tablet)
      item {
        Box(modifier = Modifier.fillMaxWidth().widthIn(max = contentMaxWidth)) {
          BespokeIllustratedHeroBanner(
            childProfile = childProfile,
            isExpanded = isExpanded,
            isDark = isDark,
            onCheckSymptoms = onCheckSymptoms,
            onFeverCalculator = onFeverCalculator,
            onOpenChild = onOpenChild,
          )
        }
      }

      // Optional Continuity Row if there is a previous care record
      if (previousCare != null) {
        item {
          Surface(
            onClick = { onContinueCare(previousCare) },
            shape = RoundedCornerShape(18.dp),
            color = colors.sage.container,
            border = BorderStroke(1.dp, colors.sage.border),
            modifier =
              Modifier
                .fillMaxWidth()
                .widthIn(max = contentMaxWidth)
                .minimumInteractiveComponentSize()
                .testTag("home_continue_care"),
          ) {
            Row(
              modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 13.dp),
              verticalAlignment = Alignment.CenterVertically,
              horizontalArrangement = Arrangement.spacedBy(12.dp),
            ) {
              Box(
                modifier =
                  Modifier
                    .size(42.dp)
                    .clip(RoundedCornerShape(13.dp))
                    .background(colors.card)
                    .border(1.dp, colors.sage.border, RoundedCornerShape(13.dp)),
                contentAlignment = Alignment.Center,
              ) {
                Icon(
                  imageVector = Icons.Rounded.DeviceThermostat,
                  contentDescription = null,
                  tint = colors.sage.accent,
                  modifier = Modifier.size(21.dp),
                )
              }
              Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                Text(
                  text = "ادامه مراقبت قبلی",
                  style = MaterialTheme.typography.titleSmall,
                  fontWeight = FontWeight.Bold,
                  color = colors.ink,
                )
                Text(
                  text = when (previousCare) {
                    is PreviousCare.Temperature ->
                      "آخرین دما: ${measurementNumberFa(previousCare.celsius)} درجه — بازگشت به خط زمانی"
                    is PreviousCare.Growth ->
                      "آخرین پایش رشد: ${previousCare.measurement.summaryFa()}"
                  },
                  style = MaterialTheme.typography.bodySmall,
                  color = colors.muted,
                  maxLines = 2,
                  overflow = TextOverflow.Ellipsis,
                )
              }
              Icon(
                imageVector = Icons.AutoMirrored.Rounded.KeyboardArrowLeft,
                contentDescription = null,
                tint = colors.sage.accent,
                modifier = Modifier.size(22.dp),
              )
            }
          }
        }
      }

      // 2. Practical Care Tools (Curated 6-Family Harmonic Icons) + Live 24h Fever & Dose Timeline
      if (isExpanded) {
        item {
          Row(
            modifier = Modifier.fillMaxWidth().widthIn(max = contentMaxWidth),
            horizontalArrangement = Arrangement.spacedBy(18.dp),
            verticalAlignment = Alignment.Top,
          ) {
            Column(
              modifier = Modifier.weight(1.65f),
              verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
              HomeSectionHeader(
                titleFa = "ابزارهای کاربردی مراقبت امروز",
                actionLabelFa = "جست‌وجو",
                onAction = onOpenGlobalSearch,
              )
              Column(
                modifier = Modifier.fillMaxWidth().testTag("home_specialized_strip"),
                verticalArrangement = Arrangement.spacedBy(10.dp),
              ) {
                PracticalCareToolGroups(practicalTools, glyphs)
              }
            }
            Column(
              modifier = Modifier.weight(1f),
              verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
              FeverTimelineOverviewCard(
                snapshot = timelineSnapshot,
                onOpenTimeline = onOpenFeverTimeline,
              )
            }
          }
        }
      } else {
        item {
          Column(
            modifier =
              Modifier
                .fillMaxWidth()
                .widthIn(max = contentMaxWidth)
                .testTag("home_specialized_strip"),
            verticalArrangement = Arrangement.spacedBy(10.dp),
          ) {
            HomeSectionHeader(
              titleFa = "ابزارهای کاربردی مراقبت امروز",
              actionLabelFa = "جست‌وجو",
              onAction = onOpenGlobalSearch,
            )
            PracticalCareToolGroups(practicalTools, glyphs)
          }
        }

        item {
          Box(modifier = Modifier.fillMaxWidth().widthIn(max = contentMaxWidth)) {
            FeverTimelineOverviewCard(
              snapshot = timelineSnapshot,
              onOpenTimeline = onOpenFeverTimeline,
            )
          }
        }
      }

      // 3. Supplements & Pediatric Hygiene Card
      item {
        Box(
          modifier =
            Modifier
              .fillMaxWidth()
              .widthIn(max = contentMaxWidth)
              .testTag("supplements_home_card"),
        ) {
          SupplementsHygieneRecommendedCard(
            onAskPharmacist = onAskPharmacistCategory,
            onOpenAllGuides = onOpenSupplementsHygiene,
            onNavigateSkinCare = onSkin,
            onNavigateNutrition = onNutrition,
            modifier = Modifier.fillMaxWidth(),
          )
        }
      }

      // 4. Safety Monitoring Summary Card ("خلاصه پایش ایمنی کودک")
      item {
        Surface(
          onClick = onCheckSymptoms,
          shape = RoundedCornerShape(20.dp),
          color = colors.card,
          border = BorderStroke(1.dp, colors.coral.border),
          shadowElevation = 1.dp,
          modifier =
            Modifier
              .fillMaxWidth()
              .widthIn(max = contentMaxWidth)
              .testTag("home_safety_notice"),
        ) {
          Column(
            modifier = Modifier.fillMaxWidth().padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
          ) {
            Row(
              verticalAlignment = Alignment.CenterVertically,
              horizontalArrangement = Arrangement.spacedBy(10.dp),
            ) {
              Box(
                modifier =
                  Modifier
                    .size(42.dp)
                    .clip(RoundedCornerShape(13.dp))
                    .background(colors.coral.container)
                    .border(1.dp, colors.coral.border, RoundedCornerShape(13.dp)),
                contentAlignment = Alignment.Center,
              ) {
                Icon(
                  imageVector = Icons.Rounded.VerifiedUser,
                  contentDescription = null,
                  tint = colors.coral.accent,
                  modifier = Modifier.size(22.dp),
                )
              }
              Column(modifier = Modifier.weight(1f)) {
                Text(
                  text = "خلاصه پایش ایمنی کودک",
                  style = MaterialTheme.typography.titleMedium,
                  fontWeight = FontWeight.Bold,
                  color = colors.ink,
                )
                Text(
                  text = "مرزهای اورژانسی و تصمیم ایمن در خانه",
                  style = MaterialTheme.typography.labelMedium,
                  color = colors.muted,
                )
              }
            }
            Surface(
              shape = RoundedCornerShape(14.dp),
              color = colors.coral.container.copy(alpha = if (isDark) 0.72f else 0.78f),
              border = BorderStroke(1.dp, colors.coral.border),
              modifier = Modifier.fillMaxWidth(),
            ) {
              Text(
                text = "در نوزاد زیر ۳ ماه با تب ۳۸ درجه یا در هر سنی با علائم هشدار (تنگی نفس، بی‌حالی شدید، تشنج یا کم‌آبی)، بدون معطلی به اورژانس مراجعه کنید.",
                style = MaterialTheme.typography.bodySmall,
                color = colors.ink,
                modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp),
              )
            }
            Button(
              onClick = { showEmergencyDialog = true },
              colors =
                ButtonDefaults.buttonColors(
                  containerColor = colors.coral.accent,
                  contentColor = Color.White,
                ),
              shape = RoundedCornerShape(14.dp),
              modifier = Modifier.fillMaxWidth().minimumInteractiveComponentSize().testTag("emergency_crisis_btn"),
            ) {
              Icon(
                imageVector = Icons.Rounded.HealthAndSafety,
                contentDescription = null,
                modifier = Modifier.size(18.dp),
              )
              Spacer(Modifier.width(6.dp))
              Text("حالت بحران آفلاین و تماس فوری ۱۱۵", fontWeight = FontWeight.ExtraBold)
            }
          }
        }
      }

      // 5. One-Tap Pharmacy & Clinic Summary Card
      item {
        Box(
          modifier =
            Modifier
              .fillMaxWidth()
              .widthIn(max = contentMaxWidth),
        ) {
          PharmacyClinicSummaryCard(
            childProfile = childProfile,
            timelineSnapshot = timelineSnapshot,
          )
        }
      }

      item { Spacer(modifier = Modifier.height(12.dp)) }
    }

    if (showEmergencyDialog) {
      OfflineEmergencyDialog(
        childProfile = childProfile,
        childBirthDateEpochMs = null,
        timelineSnapshot = timelineSnapshot,
        onDismiss = { showEmergencyDialog = false },
      )
    }
  }
}

/**
 * Custom Illustrated Atmospheric Deep-Gradient Hero Banner with MANO Mascot.
 * Adapts cleanly between Compact Mobile (mascot medallion + Readex Pro headline + CTAs + glass profile strip)
 * and Expanded Desktop/Tablet (cinematic 2-column hero with radiant floating MANO mascot).
 */
@Composable
private fun BespokeIllustratedHeroBanner(
  childProfile: ChildProfileDemo?,
  isExpanded: Boolean,
  isDark: Boolean,
  onCheckSymptoms: () -> Unit,
  onFeverCalculator: () -> Unit,
  onOpenChild: () -> Unit,
) {
  val colors = ManoTheme.colors
  val heroShape = RoundedCornerShape(24.dp)

  Surface(
    shape = heroShape,
    color = colors.heroDeepStart,
    border = BorderStroke(1.dp, colors.heroGlow.copy(alpha = if (isDark) 0.30f else 0.36f)),
    shadowElevation = 4.dp,
    modifier = Modifier.fillMaxWidth().testTag("home_hero_card"),
  ) {
    Box(modifier = Modifier.fillMaxWidth().clip(heroShape)) {
      // Background Layer 1: Bespoke Generated Editorial Illustration
      Image(
        painter = painterResource(id = R.drawable.img_mano_hero_banner),
        contentDescription = null,
        contentScale = ContentScale.Crop,
        modifier = Modifier.matchParentSize(),
      )

      // Background Layer 2: Atmospheric Deep Emerald-Lagoon-Indigo Gradient Scrim for Crisp WCAG Text Legibility
      Box(
        modifier =
          Modifier
            .matchParentSize()
            .background(
              Brush.horizontalGradient(
                colors = listOf(
                  colors.heroDeepEnd.copy(alpha = if (isDark) 0.72f else 0.52f),
                  colors.heroDeepMid.copy(alpha = if (isDark) 0.80f else 0.68f),
                  colors.heroDeepStart.copy(alpha = if (isDark) 0.92f else 0.88f),
                )
              )
            )
      )

      // Foreground Content
      if (isExpanded) {
        Row(
          modifier = Modifier.fillMaxWidth().padding(horizontal = 26.dp, vertical = 24.dp),
          horizontalArrangement = Arrangement.spacedBy(24.dp),
          verticalAlignment = Alignment.CenterVertically,
        ) {
          Column(
            modifier = Modifier.weight(1.38f),
            verticalArrangement = Arrangement.spacedBy(14.dp),
          ) {
            HeroKickerBadge()
            Text(
              text = "مراقبت آرام‌تر کودک با اطلاعات روشن و ثبت‌های منظم",
              style = MaterialTheme.typography.displayMedium,
              fontWeight = FontWeight.Bold,
              color = colors.heroOnDark,
            )
            Text(
              text = "مرور آموزشی علائم، نمایش حجم دارو بر پایه اطلاعات واردشده و مرور ثبت‌های مصرف کودک.",
              style = MaterialTheme.typography.bodyMedium,
              color = colors.heroOnDarkMuted,
            )
            Row(
              modifier = Modifier.fillMaxWidth(),
              horizontalArrangement = Arrangement.spacedBy(12.dp),
            ) {
              HeroPrimaryActionButton(
                onClick = onCheckSymptoms,
                modifier = Modifier.weight(1f),
              )
              HeroSecondaryGlassButton(
                onClick = onFeverCalculator,
                modifier = Modifier.weight(1f),
              )
            }
            HeroGlassChildProfileStrip(
              childProfile = childProfile,
              onOpenChild = onOpenChild,
            )
          }

          // Radiant Floating MANO Robot Medallion on Expanded Hero
          Box(
            modifier = Modifier.size(196.dp),
            contentAlignment = Alignment.Center,
          ) {
            Box(
              modifier =
                Modifier
                  .size(186.dp)
                  .clip(CircleShape)
                  .background(
                    Brush.radialGradient(
                      colors = listOf(
                        colors.heroGlow.copy(alpha = 0.42f),
                        colors.heroWarmHalo.copy(alpha = 0.18f),
                        Color.Transparent,
                      )
                    )
                  )
            )
            Surface(
              shape = CircleShape,
              color = colors.heroGlass,
              border = BorderStroke(1.25.dp, colors.heroGlassBorder),
              modifier = Modifier.size(156.dp),
            ) {
              Box(contentAlignment = Alignment.Center, modifier = Modifier.fillMaxSize().padding(10.dp)) {
                Image(
                  painter = painterResource(R.drawable.img_mano_orbit_hero),
                  contentDescription = "ربات دستیار سلامت کودک مانو کید",
                  contentScale = ContentScale.Fit,
                  modifier = Modifier.fillMaxSize(),
                )
              }
            }
          }
        }
      } else {
        // Mobile Hero Banner: High-impact illustrated header row with MANO mascot + stacked CTAs + glass profile bar
        Column(
          modifier = Modifier.fillMaxWidth().padding(18.dp),
          verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
          Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(12.dp),
            verticalAlignment = Alignment.CenterVertically,
          ) {
            Column(
              modifier = Modifier.weight(1f),
              verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
              HeroKickerBadge()
              Text(
                text = "مراقبت آرام‌تر کودک با اطلاعات روشن و ثبت‌های منظم",
                style = MaterialTheme.typography.headlineSmall,
                fontWeight = FontWeight.Bold,
                color = colors.heroOnDark,
              )
            }
            Box(
              modifier = Modifier.size(86.dp),
              contentAlignment = Alignment.Center,
            ) {
              Box(
                modifier =
                  Modifier
                    .size(84.dp)
                    .clip(CircleShape)
                    .background(
                      Brush.radialGradient(
                        colors = listOf(
                          colors.heroGlow.copy(alpha = 0.48f),
                          colors.heroWarmHalo.copy(alpha = 0.22f),
                          Color.Transparent,
                        )
                      )
                    )
              )
              Surface(
                shape = CircleShape,
                color = colors.heroGlass,
                border = BorderStroke(1.2.dp, colors.heroGlassBorder),
                modifier = Modifier.size(74.dp),
              ) {
                Box(contentAlignment = Alignment.Center, modifier = Modifier.fillMaxSize().padding(6.dp)) {
                  Image(
                    painter = painterResource(R.drawable.img_mano_orbit_hero),
                    contentDescription = "ربات دستیار سلامت کودک مانو کید",
                    contentScale = ContentScale.Fit,
                    modifier = Modifier.fillMaxSize(),
                  )
                }
              }
            }
          }

          HeroPrimaryActionButton(
            onClick = onCheckSymptoms,
            modifier = Modifier.fillMaxWidth(),
          )

          HeroSecondaryGlassButton(
            onClick = onFeverCalculator,
            modifier = Modifier.fillMaxWidth(),
          )

          HeroGlassChildProfileStrip(
            childProfile = childProfile,
            onOpenChild = onOpenChild,
          )
        }
      }
    }
  }
}

@Composable
private fun HeroKickerBadge() {
  val colors = ManoTheme.colors
  Surface(
    shape = RoundedCornerShape(50),
    color = colors.heroGlass,
    border = BorderStroke(1.dp, colors.heroGlassBorder),
  ) {
    Row(
      modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp),
      verticalAlignment = Alignment.CenterVertically,
      horizontalArrangement = Arrangement.spacedBy(5.dp),
    ) {
      Icon(
        imageVector = Icons.Rounded.AutoAwesome,
        contentDescription = null,
        tint = colors.heroGlow,
        modifier = Modifier.size(14.dp),
      )
      Text(
        text = "همراه مستند سلامت کودک",
        style = MaterialTheme.typography.labelSmall,
        fontWeight = FontWeight.Bold,
        color = colors.heroOnDark,
        maxLines = 1,
      )
    }
  }
}

@Composable
private fun HeroPrimaryActionButton(
  onClick: () -> Unit,
  modifier: Modifier = Modifier,
) {
  val colors = ManoTheme.colors
  Button(
    onClick = onClick,
    shape = RoundedCornerShape(14.dp),
    colors =
      ButtonDefaults.buttonColors(
        containerColor = colors.heroOnDark,
        contentColor = colors.heroDeepStart,
      ),
    contentPadding = PaddingValues(horizontal = 16.dp, vertical = 13.dp),
    modifier =
      modifier
        .minimumInteractiveComponentSize()
        .testTag("home_menu_fever"),
  ) {
    Icon(
      imageVector = Icons.Rounded.HealthAndSafety,
      contentDescription = null,
      modifier = Modifier.size(20.dp),
    )
    Spacer(Modifier.width(8.dp))
    Text(
      text = "بررسی علائم کودک",
      style = MaterialTheme.typography.titleSmall,
      fontWeight = FontWeight.Bold,
    )
  }
}

@Composable
private fun HeroSecondaryGlassButton(
  onClick: () -> Unit,
  modifier: Modifier = Modifier,
) {
  val colors = ManoTheme.colors
  OutlinedButton(
    onClick = onClick,
    shape = RoundedCornerShape(14.dp),
    border = BorderStroke(1.25.dp, colors.heroGlassBorder),
    colors =
      ButtonDefaults.outlinedButtonColors(
        containerColor = colors.heroGlass,
        contentColor = colors.heroOnDark,
      ),
    contentPadding = PaddingValues(horizontal = 16.dp, vertical = 13.dp),
    modifier =
      modifier
        .minimumInteractiveComponentSize()
        .testTag("home_fever_dose_quick_card"),
  ) {
    Icon(
      imageVector = Icons.Rounded.Calculate,
      contentDescription = null,
      modifier = Modifier.size(20.dp),
    )
    Spacer(Modifier.width(8.dp))
    Text(
      text = "نمایش حجم تب‌بر",
      style = MaterialTheme.typography.titleSmall,
      fontWeight = FontWeight.Bold,
    )
  }
}

@Composable
private fun HeroGlassChildProfileStrip(
  childProfile: ChildProfileDemo?,
  onOpenChild: () -> Unit,
) {
  val colors = ManoTheme.colors
  val titleText =
    if (childProfile == null) {
      "پرونده فعال کودک — ثبت مشخصات"
    } else {
      "پرونده فعال کودک — ${childProfile.aliasFa.ifBlank { "کودک من" }}"
    }
  val subtitleText =
    if (childProfile == null) {
      "سن و وزن کودک را ثبت کنید تا محاسبه دوز و واکسن دقیق‌تر شود"
    } else {
      listOfNotNull(
        childProfile.birthDateOrAgeFa.takeIf { it.isNotBlank() },
        childProfile.weightKgText.takeIf { it.isNotBlank() }?.let { "وزن $it کیلوگرم" },
      ).joinToString(" • ").ifBlank { "مشاهده و ویرایش مشخصات کودک" }
    }

  Surface(
    onClick = onOpenChild,
    shape = RoundedCornerShape(16.dp),
    color = colors.heroGlass,
    border = BorderStroke(1.dp, colors.heroGlassBorder),
    modifier =
      Modifier
        .fillMaxWidth()
        .minimumInteractiveComponentSize()
        .testTag("care_child_profile"),
  ) {
    Row(
      modifier = Modifier.fillMaxWidth().padding(horizontal = 12.dp, vertical = 10.dp),
      verticalAlignment = Alignment.CenterVertically,
      horizontalArrangement = Arrangement.spacedBy(10.dp),
    ) {
      Box(
        modifier =
          Modifier
            .size(38.dp)
            .clip(CircleShape)
            .background(colors.heroOnDark.copy(alpha = 0.92f)),
        contentAlignment = Alignment.Center,
      ) {
        Image(
          painter = painterResource(R.drawable.img_mano_orbit_hero),
          contentDescription = null,
          contentScale = ContentScale.Fit,
          modifier = Modifier.size(31.dp),
        )
      }
      Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
        Text(
          text = titleText,
          style = MaterialTheme.typography.titleSmall,
          fontWeight = FontWeight.Bold,
          color = colors.heroOnDark,
          maxLines = 1,
          overflow = TextOverflow.Ellipsis,
          modifier = if (childProfile == null) Modifier.testTag("home_add_child_prompt") else Modifier,
        )
        Text(
          text = subtitleText,
          style = MaterialTheme.typography.labelMedium,
          color = colors.heroOnDarkMuted,
          maxLines = 1,
          overflow = TextOverflow.Ellipsis,
        )
      }
      Icon(
        imageVector = Icons.AutoMirrored.Rounded.KeyboardArrowLeft,
        contentDescription = "ورود به پرونده کودک",
        tint = colors.heroOnDarkMuted,
        modifier = Modifier.size(20.dp),
      )
    }
  }
}

@Composable
private fun HomeSectionHeader(
  titleFa: String,
  actionLabelFa: String? = null,
  onAction: (() -> Unit)? = null,
) {
  val colors = ManoTheme.colors
  Row(
    modifier = Modifier.fillMaxWidth(),
    horizontalArrangement = Arrangement.SpaceBetween,
    verticalAlignment = Alignment.CenterVertically,
  ) {
    Text(
      text = titleFa,
      style = MaterialTheme.typography.titleMedium,
      fontWeight = FontWeight.Bold,
      color = colors.ink,
    )
    if (actionLabelFa != null && onAction != null) {
      Surface(
        onClick = onAction,
        color = colors.sage.container,
        shape = RoundedCornerShape(12.dp),
        border = BorderStroke(1.dp, colors.sage.border),
        modifier = Modifier.minimumInteractiveComponentSize().testTag("care_section_more"),
      ) {
        Row(
          modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp),
          verticalAlignment = Alignment.CenterVertically,
          horizontalArrangement = Arrangement.spacedBy(4.dp),
        ) {
          Icon(
            imageVector = Icons.Rounded.Search,
            contentDescription = null,
            tint = colors.sage.accent,
            modifier = Modifier.size(16.dp),
          )
          Text(
            text = actionLabelFa,
            style = MaterialTheme.typography.labelLarge,
            fontWeight = FontWeight.Bold,
            color = colors.sage.accent,
          )
        }
      }
    }
  }
}

@Composable
private fun PracticalCareToolGroups(tools: List<HomeCareToolItem>, glyphs: Map<String, CatalogIconSpec>) {
  val colors = ManoTheme.colors
  Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
    listOf("مراقبت و دارو", "ثبت و پیگیری", "آموزش و پرسش").forEach { group ->
      val items = tools.filter { it.group == group }
      if (items.isNotEmpty()) {
        Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
          Text(group, style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold, color = colors.ink)
          Surface(shape = RoundedCornerShape(18.dp), color = colors.card, border = BorderStroke(1.dp, colors.border)) {
            Column {
              items.forEachIndexed { index, tool ->
                if (index > 0) HorizontalDivider(color = colors.border, modifier = Modifier.padding(horizontal = 12.dp))
                PracticalCareToolCard(tool, glyphs[tool.glyphKey], Modifier.fillMaxWidth())
              }
            }
          }
        }
      }
    }
  }
}

@Composable
private fun PracticalCareToolCard(
  tool: HomeCareToolItem,
  glyph: CatalogIconSpec?,
  modifier: Modifier = Modifier,
) {
  val colors = ManoTheme.colors
  Surface(
    onClick = tool.onClick,
    color = colors.card,
    modifier = modifier.minimumInteractiveComponentSize().testTag(tool.testTag),
  ) {
    Row(
      modifier = Modifier.fillMaxWidth().padding(horizontal = 14.dp, vertical = 13.dp),
      verticalAlignment = Alignment.CenterVertically,
      horizontalArrangement = Arrangement.spacedBy(12.dp),
    ) {
      Box(
        modifier =
          Modifier
            .size(46.dp)
            .clip(RoundedCornerShape(14.dp))
            .background(tool.family.container)
            .border(1.dp, tool.family.border, RoundedCornerShape(14.dp)),
        contentAlignment = Alignment.Center,
      ) {
        if (glyph != null) {
          CatalogCategoryIcon(glyph, Modifier.size(22.dp), tint = tool.family.accent)
        } else {
          Icon(imageVector = tool.icon, contentDescription = null, tint = tool.family.accent, modifier = Modifier.size(22.dp))
        }
      }
      Column(
        modifier = Modifier.weight(1f),
        verticalArrangement = Arrangement.spacedBy(2.dp),
      ) {
        Text(
          text = tool.titleFa,
          style = MaterialTheme.typography.titleSmall,
          fontWeight = FontWeight.Bold,
          color = colors.ink,
        )
        Text(
          text = tool.subtitleFa,
          style = MaterialTheme.typography.bodySmall,
          color = colors.muted,
        )
      }
      Icon(
        imageVector = Icons.AutoMirrored.Rounded.KeyboardArrowLeft,
        contentDescription = null,
        tint = colors.muted,
        modifier = Modifier.size(20.dp),
      )
    }
  }
}

@Composable
private fun FeverTimelineOverviewCard(
  snapshot: FeverDoseTimelineSnapshot,
  onOpenTimeline: () -> Unit,
) {
  val colors = ManoTheme.colors
  Surface(
    shape = RoundedCornerShape(20.dp),
    color = colors.card,
    border = BorderStroke(1.dp, colors.border),
    shadowElevation = 2.dp,
    modifier = Modifier.fillMaxWidth().testTag("home_fever_timeline_card"),
  ) {
    Column(
      modifier = Modifier.fillMaxWidth().padding(16.dp),
      verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
      Row(
        modifier = Modifier.fillMaxWidth(),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(10.dp),
      ) {
        Box(
          modifier =
            Modifier
              .size(40.dp)
              .clip(RoundedCornerShape(12.dp))
              .background(colors.gold.container)
              .border(1.dp, colors.gold.border, RoundedCornerShape(12.dp)),
          contentAlignment = Alignment.Center,
        ) {
          Icon(
            imageVector = Icons.Rounded.DeviceThermostat,
            contentDescription = null,
            tint = colors.gold.accent,
            modifier = Modifier.size(20.dp),
          )
        }
        Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
          Text(
            text = "خط زمانی ۲۴ ساعته تب و داروها",
            style = MaterialTheme.typography.titleMedium,
            fontWeight = FontWeight.Bold,
            color = colors.ink,
          )
          Text(
            text = "ثبت ساعت دقیق دما و نوبت تب‌بر برای پیشگیری از تداخل و تکرار زودهنگام",
            style = MaterialTheme.typography.bodySmall,
            color = colors.muted,
          )
        }
      }

      Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.spacedBy(8.dp),
      ) {
        Button(
          onClick = onOpenTimeline,
          shape = RoundedCornerShape(13.dp),
          colors =
            ButtonDefaults.buttonColors(
              containerColor = MaterialTheme.colorScheme.primary,
              contentColor = MaterialTheme.colorScheme.onPrimary,
            ),
          contentPadding = PaddingValues(horizontal = 12.dp, vertical = 10.dp),
          modifier = Modifier.weight(1f).minimumInteractiveComponentSize().testTag("home_timeline_add_temp_btn"),
        ) {
          Icon(Icons.Rounded.Add, contentDescription = null, modifier = Modifier.size(17.dp))
          Spacer(Modifier.width(4.dp))
          Text("ثبت دما", style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold)
        }
        OutlinedButton(
          onClick = onOpenTimeline,
          shape = RoundedCornerShape(13.dp),
          border = BorderStroke(1.dp, colors.sky.border),
          colors =
            ButtonDefaults.outlinedButtonColors(
              containerColor = colors.sky.container,
              contentColor = colors.sky.accentInk,
            ),
          contentPadding = PaddingValues(horizontal = 12.dp, vertical = 10.dp),
          modifier = Modifier.weight(1f).minimumInteractiveComponentSize().testTag("home_timeline_add_dose_btn"),
        ) {
          Icon(
            Icons.Rounded.Medication,
            contentDescription = null,
            tint = colors.sky.accent,
            modifier = Modifier.size(17.dp),
          )
          Spacer(Modifier.width(4.dp))
          Text("ثبت نوبت دارو", style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold)
        }
      }

      val nowMs = System.currentTimeMillis()
      val lastAcetMs =
        snapshot.dosePoints.lastOrNull { pt ->
          val n = PersianNormalizer.normalize("${pt.medicationSlug} ${pt.medicationNameFa}")
          n.contains("acetaminophen") || n.contains("استامینوفن")
        }?.timestampMs
      val lastIbuMs =
        snapshot.dosePoints.lastOrNull { pt ->
          val n = PersianNormalizer.normalize("${pt.medicationSlug} ${pt.medicationNameFa}")
          n.contains("ibuprofen") || n.contains("ایبوپروفن")
        }?.timestampMs

      TimelineMedicationTrackRow(
        titleFa = "استامینوفن",
        latinSubtitle = "Acetaminophen",
        doses24h = snapshot.acetaminophenCount24h,
        maxDoses24h = 4,
        minIntervalHours = 4,
        lastDoseMs = lastAcetMs,
        nowMs = nowMs,
        family = colors.sage,
      )
      TimelineMedicationTrackRow(
        titleFa = "ایبوپروفن",
        latinSubtitle = "Ibuprofen",
        doses24h = snapshot.ibuprofenCount24h,
        maxDoses24h = 3,
        minIntervalHours = 6,
        lastDoseMs = lastIbuMs,
        nowMs = nowMs,
        family = colors.sky,
      )

      val latestTemp = snapshot.latestTempCelsius
      val footerText =
        if (latestTemp != null) {
          "آخرین دمای ثبت‌شده در ۲۴ ساعت اخیر: ${measurementNumberFa(latestTemp)} درجه سانتی‌گراد"
        } else {
          "هنوز دما یا دارویی در ۲۴ ساعت گذشته ثبت نشده است؛ از دکمه‌های بالا ثبت کنید."
        }
      Text(
        text = footerText,
        style = MaterialTheme.typography.labelMedium,
        color = colors.muted,
      )
    }
  }
}

@Composable
private fun TimelineMedicationTrackRow(
  titleFa: String,
  latinSubtitle: String,
  doses24h: Int,
  maxDoses24h: Int,
  minIntervalHours: Int,
  lastDoseMs: Long?,
  nowMs: Long,
  family: ManoColorFamily,
) {
  val colors = ManoTheme.colors
  val fillFraction =
    if (maxDoses24h > 0) {
      (doses24h.toFloat() / maxDoses24h.toFloat()).coerceIn(0f, 1f)
    } else {
      0f
    }
  val minIntervalMs = minIntervalHours * 3_600_000L
  val remainingMs = if (lastDoseMs != null) (lastDoseMs + minIntervalMs - nowMs).coerceAtLeast(0L) else 0L
  val isDanger = doses24h >= maxDoses24h
  val isWaitActive = !isDanger && remainingMs > 0L

  val statusMessageFa =
    when {
      isDanger -> "سقف ۲۴ ساعته تکمیل شده"
      isWaitActive -> {
        val remHours = (remainingMs / 3_600_000L).toInt()
        val remMins = ((remainingMs % 3_600_000L) / 60_000L).toInt()
        if (remHours > 0) {
          "فاصله ایمن: ${toPersianDigitsHome(remHours)}س ${toPersianDigitsHome(remMins)}د"
        } else {
          "فاصله ایمن: ${toPersianDigitsHome(remMins.coerceAtLeast(1))} دقیقه"
        }
      }
      lastDoseMs != null -> "فاصله ایمن (${toPersianDigitsHome(minIntervalHours)}س) سپری شده"
      else -> "ثبتی در ۲۴ ساعت اخیر نیست"
    }

  val trackAccent =
    when {
      isDanger -> colors.coral.accent
      isWaitActive -> colors.gold.accent
      else -> family.accent
    }
  val trackBg =
    when {
      isDanger -> colors.coral.container
      isWaitActive -> colors.gold.container
      else -> colors.background
    }
  val trackBorder =
    when {
      isDanger -> colors.coral.border
      isWaitActive -> colors.gold.border
      else -> colors.border
    }

  Surface(
    shape = RoundedCornerShape(14.dp),
    color = trackBg,
    border = BorderStroke(1.dp, trackBorder),
    modifier = Modifier.fillMaxWidth(),
  ) {
    Column(
      modifier = Modifier.fillMaxWidth().padding(horizontal = 12.dp, vertical = 10.dp),
      verticalArrangement = Arrangement.spacedBy(6.dp),
    ) {
      Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically,
      ) {
        Text(
          text = titleFa,
          style = MaterialTheme.typography.labelLarge,
          fontWeight = FontWeight.Bold,
          color = colors.ink,
        )
        Text(
          text = latinSubtitle,
          style = MaterialTheme.typography.labelSmall,
          fontWeight = FontWeight.Medium,
          color = colors.muted,
        )
      }
      Box(
        modifier =
          Modifier
            .fillMaxWidth()
            .height(7.dp)
            .clip(CircleShape)
            .background(family.container),
      ) {
        if (fillFraction > 0f) {
          Box(
            modifier =
              Modifier
                .fillMaxWidth(fillFraction)
                .fillMaxHeight()
                .clip(CircleShape)
                .background(trackAccent),
          )
        }
      }
      Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically,
      ) {
        Text(
          text = "${toPersianDigitsHome(doses24h)} از ${toPersianDigitsHome(maxDoses24h)} نوبت (۲۴س)",
          style = MaterialTheme.typography.labelSmall,
          fontWeight = FontWeight.Bold,
          color = trackAccent,
        )
        Text(
          text = statusMessageFa,
          style = MaterialTheme.typography.labelSmall,
          color = colors.muted,
          maxLines = 1,
          overflow = TextOverflow.Ellipsis,
          modifier = Modifier.padding(start = 8.dp),
        )
      }
    }
  }
}

private fun toPersianDigitsHome(number: Int): String {
  val persian = charArrayOf('۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹')
  return number.toString().map { ch ->
    if (ch in '0'..'9') persian[ch - '0'] else ch
  }.joinToString("")
}
