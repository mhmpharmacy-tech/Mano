package com.example.ui.screens

import androidx.compose.animation.AnimatedVisibility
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
import androidx.compose.foundation.layout.heightIn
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
import androidx.compose.material.icons.rounded.ExpandLess
import androidx.compose.material.icons.rounded.ExpandMore
import androidx.compose.material.icons.rounded.HealthAndSafety
import androidx.compose.material.icons.rounded.LocalPharmacy
import androidx.compose.material.icons.rounded.MedicalServices
import androidx.compose.material.icons.rounded.Medication
import androidx.compose.material.icons.rounded.QrCodeScanner
import androidx.compose.material.icons.rounded.Restaurant
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material.icons.rounded.Shield
import androidx.compose.material.icons.rounded.Spa
import androidx.compose.material.icons.rounded.Vaccines
import androidx.compose.material.icons.rounded.VerifiedUser
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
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
import androidx.compose.ui.platform.LocalContext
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
import com.example.domain.util.formatRecordedMassFa
import com.example.domain.util.formatRecordedWeightMassFa
import com.example.ui.components.CatalogCategoryIcon
import com.example.ui.components.CatalogIconSpec
import com.example.ui.components.G6pdActiveShieldEngine
import com.example.ui.components.ManoButton
import com.example.ui.components.ManoButtonVariant
import com.example.ui.components.ManoComponentDefaults
import com.example.ui.components.ManoEditorialBand
import com.example.ui.components.ManoEditorialBandTone
import com.example.ui.components.ManoIconScale
import com.example.ui.components.OfflineEmergencyDialog
import com.example.ui.components.SupplementsHygieneRecommendedCard
import com.example.ui.components.PharmacyClinicSummaryCard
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
  g6pdShieldEnabled: Boolean? = null,
  treatmentPlanMedNamesFa: List<String> = emptyList(),
  onToggleG6pdShield: ((Boolean) -> Unit)? = null,
  scrollToTopTrigger: Int = 0,
) {
  val colors = ManoTheme.colors
  val context = LocalContext.current
  val isDark = LocalManoDarkTheme.current
  val listState = rememberLazyListState()
  val glyphs = rememberManoFeatureGlyphs()
  var showEmergencyDialog by rememberSaveable { mutableStateOf(false) }
  var showMoreTools by rememberSaveable { mutableStateOf(false) }
  val effectiveG6pdEnabled = g6pdShieldEnabled ?: G6pdActiveShieldEngine.isEnabled(context)

  LaunchedEffect(scrollToTopTrigger) {
    if (scrollToTopTrigger > 0) listState.scrollToItem(0)
  }

  val coreTools = listOf(
    HomeCareToolItem(
      titleFa = "ارتباط با داروساز",
      subtitleFa = "ثبت پیش‌نویس پرسش برای داروساز یا پزشک",
      icon = Icons.Rounded.LocalPharmacy,
      glyphKey = "NotebookPen",
      group = "ابزارهای کلیدی",
      family = colors.lavender,
      testTag = "home_ask_pharmacist",
      onClick = onAskPharmacist,
    ),
    HomeCareToolItem(
      titleFa = "بررسی علائم",
      subtitleFa = "مرور آموزشی علائم و نشانه‌های خطر",
      icon = Icons.Rounded.HealthAndSafety,
      glyphKey = "Stethoscope",
      group = "اصلی",
      family = colors.coral,
      testTag = "care_tool_symptoms",
      onClick = onCheckSymptoms,
    ),
    HomeCareToolItem(
      titleFa = "محاسبه آموزشی حجم دارو",
      subtitleFa = "نمایش حجم بر پایه سن، وزن و غلظت",
      icon = Icons.Rounded.Calculate,
      glyphKey = "Calculator",
      group = "اصلی",
      family = colors.sage,
      testTag = "care_tool_fever_syringe",
      onClick = onFeverCalculator,
    ),
    HomeCareToolItem(
      titleFa = "اسکن برچسب دارو",
      subtitleFa = "تطبیق غلظت بطری شربت پیش از مصرف",
      icon = Icons.Rounded.QrCodeScanner,
      glyphKey = "ScanLine",
      group = "اصلی",
      family = colors.sky,
      testTag = "home_menu_scanner",
      onClick = onSyrupScanner,
    ),
    HomeCareToolItem(
      titleFa = "راهنمای داروها و کمد",
      subtitleFa = "اطلاعات داروها و بررسی هم‌پوشانی مواد مؤثره",
      icon = Icons.Rounded.MedicalServices,
      glyphKey = "Pill",
      group = "اصلی",
      family = colors.sky,
      testTag = "home_menu_medicines",
      onClick = onMedicines,
    ),
    HomeCareToolItem(
      titleFa = "برنامه درمانی",
      subtitleFa = if (treatmentPlanMedCount > 0) {
        "پیگیری ${toPersianDigitsHome(treatmentPlanMedCount)} داروی فعال و یادآور نوبت‌ها"
      } else {
        "ثبت نسخه و یادآور نوبت مصرف داروها"
      },
      icon = Icons.AutoMirrored.Rounded.Assignment,
      glyphKey = "ClipboardList",
      group = "اصلی",
      family = colors.sage,
      testTag = "care_tool_treatment_plan",
      onClick = onTreatmentPlan,
    ),
    HomeCareToolItem(
      titleFa = "واکسیناسیون",
      subtitleFa = vaccineBadgeLabelFa.ifBlank { "تقویم ملی واکسن‌ها و موعد نوبت بعدی" },
      icon = Icons.Rounded.Vaccines,
      glyphKey = "Syringe",
      group = "اصلی",
      family = colors.sky,
      testTag = "home_tool_vaccines",
      onClick = onVaccines,
    ),
  )

  val moreTools = buildList {
    add(
      HomeCareToolItem(
        titleFa = "رشد کودک",
        subtitleFa = "ثبت قد و وزن و مرور نقاط عطف رشد",
        icon = Icons.Rounded.ChildCare,
        glyphKey = "Scale",
        group = "بیشتر",
        family = colors.olive,
        testTag = "home_menu_growth",
        onClick = onGrowth,
      )
    )
    add(
      HomeCareToolItem(
        titleFa = "مکمل‌ها و بهداشت کودک",
        subtitleFa = "قطره آهن، ویتامین D، پروبیوتیک و مراقبت روزانه",
        icon = Icons.Rounded.Medication,
        glyphKey = "Droplets",
        group = "بیشتر",
        family = colors.gold,
        testTag = "home_supplements_link",
        onClick = onOpenSupplementsHygiene,
      )
    )
    add(
      HomeCareToolItem(
        titleFa = "تغذیه و شیرخشک",
        subtitleFa = "راهنمای تغذیه سنی و نکات شیرخشک",
        icon = Icons.Rounded.Restaurant,
        glyphKey = "Utensils",
        group = "بیشتر",
        family = colors.olive,
        testTag = "home_menu_nutrition",
        onClick = onNutrition,
      )
    )
    add(
      HomeCareToolItem(
        titleFa = "مراقبت پوست کودک",
        subtitleFa = "ادرارسوختگی، خشکی پوست و ضدآفتاب",
        icon = Icons.Rounded.Spa,
        glyphKey = "Shield",
        group = "بیشتر",
        family = colors.coral,
        testTag = "home_menu_skin",
        onClick = onSkin,
      )
    )
    if (onOpenCareCards != null) {
      add(
        HomeCareToolItem(
          titleFa = "کارت مراقبت داروخانه",
          subtitleFa = "ادامه مراقبت داروخانه و دستور مصرف در خانه",
          icon = Icons.Rounded.Medication,
          glyphKey = "FileText",
          group = "بیشتر",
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
        group = "بیشتر",
        family = colors.lavender,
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
      contentPadding = PaddingValues(top = 0.dp, bottom = 24.dp),
      verticalArrangement = Arrangement.spacedBy(0.dp),
      horizontalAlignment = Alignment.CenterHorizontally,
    ) {
      // 1. Clean, Calm Hero Sanctuary
      item {
        BespokeIllustratedHeroBanner(
          childProfile = childProfile,
          isExpanded = isExpanded,
          contentMaxWidth = contentMaxWidth,
          isDark = isDark,
          g6pdShieldEnabled = effectiveG6pdEnabled,
          glyphs = glyphs,
          onCheckSymptoms = onCheckSymptoms,
          onFeverCalculator = onFeverCalculator,
          onAskPharmacist = onAskPharmacist,
          onOpenChild = onOpenChild,
        )
      }

      // Bold Pharmacist Consultation Spotlight Band
      item {
        PharmacistSpotlightBand(
          isExpanded = isExpanded,
          contentMaxWidth = contentMaxWidth,
          isDark = isDark,
          pharmacistGlyph = glyphs["NotebookPen"],
          onAskPharmacist = onAskPharmacist,
        )
      }

      // Optional Continuity Row if there is a previous care record
      if (previousCare != null) {
        item {
          ManoEditorialBand(
            tone = ManoEditorialBandTone.Open,
            isExpanded = isExpanded,
            contentMaxWidth = contentMaxWidth,
            verticalPadding = 10.dp,
          ) {
            Surface(
              onClick = { onContinueCare(previousCare) },
              shape = RoundedCornerShape(18.dp),
              color = colors.sage.container.copy(alpha = if (isDark) 0.55f else 0.78f),
              modifier =
                Modifier
                  .fillMaxWidth()
                  .minimumInteractiveComponentSize()
                  .testTag("home_continue_care"),
            ) {
              Row(
                modifier = Modifier.fillMaxWidth().padding(horizontal = 14.dp, vertical = 12.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(12.dp),
              ) {
                Box(
                  modifier =
                    Modifier
                      .size(ManoIconScale.MedallionMd)
                      .clip(CircleShape)
                      .background(colors.card),
                  contentAlignment = Alignment.Center,
                ) {
                  Icon(
                    imageVector = Icons.Rounded.DeviceThermostat,
                    contentDescription = null,
                    tint = colors.sage.accent,
                    modifier = Modifier.size(ManoIconScale.Md),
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
                  modifier = Modifier.size(ManoIconScale.Xs),
                )
              }
            }
          }
        }
      }

      // 2. Focused Core Daily Tools + Live Fever Timeline Focal Anchor
      if (isExpanded) {
        item {
          ManoEditorialBand(
            tone = ManoEditorialBandTone.Open,
            isExpanded = isExpanded,
            contentMaxWidth = contentMaxWidth,
            verticalPadding = 22.dp,
          ) {
            Row(
              modifier = Modifier.fillMaxWidth(),
              horizontalArrangement = Arrangement.spacedBy(22.dp),
              verticalAlignment = Alignment.Top,
            ) {
              Column(
                modifier = Modifier.weight(1.6f),
                verticalArrangement = Arrangement.spacedBy(12.dp),
              ) {
                HomeSectionHeader(
                  titleFa = "ابزارهای کلیدی مراقبت",
                  actionLabelFa = "جست‌وجو",
                  onAction = onOpenGlobalSearch,
                )
                Column(
                  modifier = Modifier.fillMaxWidth().testTag("home_specialized_strip"),
                  verticalArrangement = Arrangement.spacedBy(4.dp),
                ) {
                  CoreCareToolList(coreTools, glyphs)
                  MoreToolsExpandableSection(
                    tools = moreTools,
                    glyphs = glyphs,
                    expanded = showMoreTools,
                    onToggle = { showMoreTools = !showMoreTools },
                  )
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
        }
      } else {
        item {
          ManoEditorialBand(
            tone = ManoEditorialBandTone.Open,
            isExpanded = isExpanded,
            contentMaxWidth = contentMaxWidth,
            verticalPadding = 18.dp,
          ) {
            Column(
              modifier = Modifier.fillMaxWidth().testTag("home_specialized_strip"),
              verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
              HomeSectionHeader(
                titleFa = "ابزارهای کلیدی مراقبت",
                actionLabelFa = "جست‌وجو",
                onAction = onOpenGlobalSearch,
              )
              CoreCareToolList(coreTools, glyphs)
              MoreToolsExpandableSection(
                tools = moreTools,
                glyphs = glyphs,
                expanded = showMoreTools,
                onToggle = { showMoreTools = !showMoreTools },
              )
            }
          }
        }

        item {
          ManoEditorialBand(
            tone = ManoEditorialBandTone.Open,
            isExpanded = isExpanded,
            contentMaxWidth = contentMaxWidth,
            verticalPadding = 8.dp,
          ) {
            FeverTimelineOverviewCard(
              snapshot = timelineSnapshot,
              onOpenTimeline = onOpenFeverTimeline,
            )
          }
        }
      }

      // 5. Warm Sand Organic Band: Supplements & Pediatric Hygiene
      item {
        ManoEditorialBand(
          tone = ManoEditorialBandTone.WarmSandWash,
          isExpanded = isExpanded,
          contentMaxWidth = contentMaxWidth,
          showTopHairline = true,
          showBottomHairline = true,
          verticalPadding = 20.dp,
        ) {
          Box(
            modifier =
              Modifier
                .fillMaxWidth()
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
      }

      // 3. Compact Calm Coral Safety & Clinic Summary Band
      item {
        ManoEditorialBand(
          tone = ManoEditorialBandTone.CoralWash,
          isExpanded = isExpanded,
          contentMaxWidth = contentMaxWidth,
          showTopHairline = true,
          showBottomHairline = true,
          verticalPadding = 18.dp,
        ) {
          Surface(
            onClick = onCheckSymptoms,
            shape = RoundedCornerShape(16.dp),
            color = Color.Transparent,
            modifier =
              Modifier
                .fillMaxWidth()
                .testTag("home_safety_notice"),
          ) {
            Column(
              modifier = Modifier.fillMaxWidth(),
              verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
              Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(12.dp),
              ) {
                Box(
                  modifier =
                    Modifier
                      .size(ManoIconScale.MedallionMd)
                      .clip(CircleShape)
                      .background(colors.coral.container),
                  contentAlignment = Alignment.Center,
                ) {
                  Icon(
                    imageVector = Icons.Rounded.VerifiedUser,
                    contentDescription = null,
                    tint = colors.coral.accent,
                    modifier = Modifier.size(ManoIconScale.Md),
                  )
                }
                Column(modifier = Modifier.weight(1f)) {
                  Text(
                    text = "اورژانس و گزارش ویزیت",
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.Bold,
                    color = colors.ink,
                  )
                  Text(
                    text = "تب ۳۸ درجه در نوزاد زیر ۳ ماه یا تنگی نفس، بی‌حالی شدید و تشنج: مراجعه فوری",
                    style = MaterialTheme.typography.bodySmall,
                    color = colors.muted,
                  )
                }
              }
              ManoButton(
                text = "راهنمای علائم خطر و تماس ۱۱۵",
                onClick = { showEmergencyDialog = true },
                variant = ManoButtonVariant.Outlined,
                fullWidth = true,
                leadingIcon = Icons.Rounded.HealthAndSafety,
                testTag = "emergency_crisis_btn",
              )
            }
          }

          HorizontalDivider(
            thickness = 0.75.dp,
            color = colors.coral.border.copy(alpha = 0.45f),
            modifier = Modifier.padding(vertical = 4.dp),
          )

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
  contentMaxWidth: androidx.compose.ui.unit.Dp,
  isDark: Boolean,
  g6pdShieldEnabled: Boolean,
  glyphs: Map<String, CatalogIconSpec>,
  onCheckSymptoms: () -> Unit,
  onFeverCalculator: () -> Unit,
  onAskPharmacist: () -> Unit,
  onOpenChild: () -> Unit,
) {
  val colors = ManoTheme.colors
  val primaryText = if (isDark) colors.heroOnDark else colors.ink
  val secondaryText = if (isDark) colors.heroOnDarkMuted else colors.muted

  Column(
    modifier = Modifier.fillMaxWidth().testTag("home_hero_card"),
  ) {
    Box(
      modifier = Modifier.fillMaxWidth(),
      contentAlignment = Alignment.Center,
    ) {
      Image(
        painter = painterResource(id = R.drawable.img_mano_hero_banner),
        contentDescription = null,
        contentScale = ContentScale.Crop,
        alpha = if (isDark) 0.28f else 0.06f,
        modifier = Modifier.matchParentSize(),
      )

      Box(
        modifier =
          Modifier
            .matchParentSize()
            .background(
              Brush.verticalGradient(
                colors =
                  if (isDark) {
                    listOf(
                      colors.heroDeepEnd.copy(alpha = 0.78f),
                      colors.heroDeepMid.copy(alpha = 0.86f),
                      colors.background,
                    )
                  } else {
                    listOf(
                      colors.sage.container.copy(alpha = 0.90f),
                      colors.elevated.copy(alpha = 0.72f),
                      colors.background,
                    )
                  },
              )
            )
      )

      Box(
        modifier = Modifier.fillMaxWidth().widthIn(max = contentMaxWidth),
      ) {
        if (isExpanded) {
          Row(
            modifier = Modifier.fillMaxWidth().padding(horizontal = 24.dp, vertical = 22.dp),
            horizontalArrangement = Arrangement.spacedBy(24.dp),
            verticalAlignment = Alignment.CenterVertically,
          ) {
            Column(
              modifier = Modifier.weight(1.38f),
              verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
              HeroKickerBadge(isDark = isDark)
              Text(
                text = "همراه دارویی و مراقبت ایمن کودک مانو",
                style = MaterialTheme.typography.displayMedium,
                fontWeight = FontWeight.Bold,
                color = primaryText,
              )
              Text(
                text = "مراقبت آرام‌تر کودک با اطلاعات روشن و ثبت‌های منظم؛ پایش درمان، نمایش آموزشی حجم دارو و بررسی علائم هشدار در کنار پزشک و داروساز.",
                style = MaterialTheme.typography.bodyMedium,
                color = secondaryText,
              )
              Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(12.dp),
              ) {
                HeroPrimaryActionButton(
                  isDark = isDark,
                  glyph = glyphs["Stethoscope"],
                  onClick = onCheckSymptoms,
                  modifier = Modifier.weight(1f),
                )
                HeroSecondaryGlassButton(
                  isDark = isDark,
                  glyph = glyphs["Calculator"],
                  onClick = onFeverCalculator,
                  modifier = Modifier.weight(1f),
                )
              }
              HeroPharmacistActionButton(
                isDark = isDark,
                glyph = glyphs["NotebookPen"],
                onClick = onAskPharmacist,
                modifier = Modifier.fillMaxWidth(),
              )
              HeroGlassChildProfileStrip(
                childProfile = childProfile,
                isDark = isDark,
                g6pdShieldEnabled = g6pdShieldEnabled,
                onOpenChild = onOpenChild,
              )
            }

            Box(
              modifier = Modifier.size(180.dp),
              contentAlignment = Alignment.Center,
            ) {
              Box(
                modifier =
                  Modifier
                    .size(170.dp)
                    .clip(CircleShape)
                    .background(
                      Brush.radialGradient(
                        colors = listOf(
                          colors.heroGlow.copy(alpha = if (isDark) 0.42f else 0.24f),
                          colors.heroWarmHalo.copy(alpha = if (isDark) 0.18f else 0.14f),
                          Color.Transparent,
                        )
                      )
                    )
              )
              Surface(
                shape = CircleShape,
                color = Color.Transparent,
                modifier = Modifier.size(144.dp),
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
          Column(
            modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 16.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
          ) {
            Row(
              modifier = Modifier.fillMaxWidth(),
              horizontalArrangement = Arrangement.spacedBy(12.dp),
              verticalAlignment = Alignment.CenterVertically,
            ) {
              Column(
                modifier = Modifier.weight(1f),
                verticalArrangement = Arrangement.spacedBy(6.dp),
              ) {
                HeroKickerBadge(isDark = isDark)
                Text(
                  text = "همراه دارویی و مراقبت ایمن کودک",
                  style = MaterialTheme.typography.headlineSmall,
                  fontWeight = FontWeight.Bold,
                  color = primaryText,
                )
              }
              Box(
                modifier = Modifier.size(72.dp),
                contentAlignment = Alignment.Center,
              ) {
                Box(
                  modifier =
                    Modifier
                      .size(70.dp)
                      .clip(CircleShape)
                      .background(
                        Brush.radialGradient(
                          colors = listOf(
                            colors.heroGlow.copy(alpha = if (isDark) 0.48f else 0.26f),
                            colors.heroWarmHalo.copy(alpha = if (isDark) 0.22f else 0.14f),
                            Color.Transparent,
                          )
                        )
                      )
                )
                Image(
                  painter = painterResource(R.drawable.img_mano_orbit_hero),
                  contentDescription = "ربات دستیار سلامت کودک مانو کید",
                  contentScale = ContentScale.Fit,
                  modifier = Modifier.size(62.dp),
                )
              }
            }

            Row(
              modifier = Modifier.fillMaxWidth(),
              horizontalArrangement = Arrangement.spacedBy(10.dp),
            ) {
              HeroPrimaryActionButton(
                isDark = isDark,
                glyph = glyphs["Stethoscope"],
                onClick = onCheckSymptoms,
                modifier = Modifier.weight(1f),
              )
              HeroSecondaryGlassButton(
                isDark = isDark,
                glyph = glyphs["Calculator"],
                onClick = onFeverCalculator,
                modifier = Modifier.weight(1f),
              )
            }

            HeroPharmacistActionButton(
              isDark = isDark,
              glyph = glyphs["NotebookPen"],
              onClick = onAskPharmacist,
              modifier = Modifier.fillMaxWidth(),
            )

            HeroGlassChildProfileStrip(
              childProfile = childProfile,
              isDark = isDark,
              g6pdShieldEnabled = g6pdShieldEnabled,
              onOpenChild = onOpenChild,
            )
          }
        }
      }
    }
    HorizontalDivider(thickness = 0.75.dp, color = colors.border.copy(alpha = if (isDark) 0.45f else 0.65f))
  }
}

@Composable
private fun HeroKickerBadge(isDark: Boolean) {
  val colors = ManoTheme.colors
  Surface(
    shape = RoundedCornerShape(50),
    color = if (isDark) colors.heroGlass else colors.card.copy(alpha = 0.88f),
    border = BorderStroke(0.75.dp, if (isDark) colors.heroGlassBorder else colors.sage.border.copy(alpha = 0.7f)),
  ) {
    Row(
      modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp),
      verticalAlignment = Alignment.CenterVertically,
      horizontalArrangement = Arrangement.spacedBy(5.dp),
    ) {
      Icon(
        imageVector = Icons.Rounded.AutoAwesome,
        contentDescription = null,
        tint = if (isDark) colors.heroGlow else colors.sage.accent,
        modifier = Modifier.size(ManoIconScale.Xs),
      )
      Text(
        text = "دستیار سلامت کودک و خانواده مانو",
        style = MaterialTheme.typography.labelSmall,
        fontWeight = FontWeight.Bold,
        color = if (isDark) colors.heroOnDark else colors.sage.accent,
        maxLines = 1,
        overflow = TextOverflow.Ellipsis,
      )
    }
  }
}

@Composable
private fun HeroPrimaryActionButton(
  isDark: Boolean,
  glyph: CatalogIconSpec?,
  onClick: () -> Unit,
  modifier: Modifier = Modifier,
) {
  val colors = ManoTheme.colors
  val fg = if (isDark) colors.heroDeepStart else colors.onPrimary
  Surface(
    onClick = onClick,
    shape = ManoComponentDefaults.ButtonShape,
    color = if (isDark) colors.heroOnDark else colors.sage.accent,
    contentColor = fg,
    shadowElevation = 0.dp,
    modifier =
      modifier
        .heightIn(min = ManoComponentDefaults.ButtonMinHeight)
        .minimumInteractiveComponentSize()
        .testTag("home_menu_fever"),
  ) {
    Row(
      modifier = Modifier.padding(horizontal = 16.dp, vertical = 12.dp),
      verticalAlignment = Alignment.CenterVertically,
      horizontalArrangement = Arrangement.Center,
    ) {
      Box(
        modifier =
          Modifier
            .size(28.dp)
            .clip(RoundedCornerShape(9.dp))
            .background(fg.copy(alpha = 0.14f)),
        contentAlignment = Alignment.Center,
      ) {
        if (glyph != null) {
          CatalogCategoryIcon(glyph, Modifier.size(18.dp), tint = fg)
        } else {
          Icon(
            imageVector = Icons.Rounded.HealthAndSafety,
            contentDescription = null,
            modifier = Modifier.size(18.dp),
          )
        }
      }
      Spacer(Modifier.width(8.dp))
      Text(
        text = "بررسی علائم کودک",
        style = MaterialTheme.typography.titleSmall,
        fontWeight = FontWeight.Bold,
      )
    }
  }
}

@Composable
private fun HeroSecondaryGlassButton(
  isDark: Boolean,
  glyph: CatalogIconSpec?,
  onClick: () -> Unit,
  modifier: Modifier = Modifier,
) {
  val colors = ManoTheme.colors
  val fg = if (isDark) colors.heroOnDark else colors.ink
  val iconTint = if (isDark) colors.heroGlow else colors.sage.accent
  Surface(
    onClick = onClick,
    shape = ManoComponentDefaults.ButtonShape,
    color = if (isDark) colors.heroGlass else colors.card.copy(alpha = 0.88f),
    contentColor = fg,
    border = BorderStroke(1.dp, if (isDark) colors.heroGlassBorder else colors.sage.border),
    modifier =
      modifier
        .heightIn(min = ManoComponentDefaults.ButtonMinHeight)
        .minimumInteractiveComponentSize()
        .testTag("home_fever_dose_quick_card"),
  ) {
    Row(
      modifier = Modifier.padding(horizontal = 16.dp, vertical = 12.dp),
      verticalAlignment = Alignment.CenterVertically,
      horizontalArrangement = Arrangement.Center,
    ) {
      Box(
        modifier =
          Modifier
            .size(28.dp)
            .clip(RoundedCornerShape(9.dp))
            .background(if (isDark) colors.heroGlassBorder.copy(alpha = 0.35f) else colors.sage.container),
        contentAlignment = Alignment.Center,
      ) {
        if (glyph != null) {
          CatalogCategoryIcon(glyph, Modifier.size(18.dp), tint = iconTint)
        } else {
          Icon(
            imageVector = Icons.Rounded.Calculate,
            contentDescription = null,
            tint = iconTint,
            modifier = Modifier.size(18.dp),
          )
        }
      }
      Spacer(Modifier.width(8.dp))
      Text(
        text = "نمایش حجم تب‌بر",
        style = MaterialTheme.typography.titleSmall,
        fontWeight = FontWeight.Bold,
      )
    }
  }
}

@Composable
private fun HeroPharmacistActionButton(
  isDark: Boolean,
  glyph: CatalogIconSpec?,
  onClick: () -> Unit,
  modifier: Modifier = Modifier,
) {
  val colors = ManoTheme.colors
  val containerColor = colors.lavender.accent
  val textColor = if (isDark) colors.heroDeepStart else Color.White
  Surface(
    onClick = onClick,
    shape = ManoComponentDefaults.ButtonShape,
    color = containerColor,
    contentColor = textColor,
    shadowElevation = if (isDark) 0.dp else 2.dp,
    modifier =
      modifier
        .heightIn(min = ManoComponentDefaults.ButtonMinHeight)
        .minimumInteractiveComponentSize()
        .testTag("home_pharmacist_hero_cta"),
  ) {
    Row(
      modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 11.dp),
      verticalAlignment = Alignment.CenterVertically,
      horizontalArrangement = Arrangement.SpaceBetween,
    ) {
      Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(10.dp),
      ) {
        Box(
          modifier =
            Modifier
              .size(28.dp)
              .clip(RoundedCornerShape(9.dp))
              .background(textColor.copy(alpha = 0.16f)),
          contentAlignment = Alignment.Center,
        ) {
          if (glyph != null) {
            CatalogCategoryIcon(glyph, Modifier.size(18.dp), tint = textColor)
          } else {
            Icon(
              imageVector = Icons.Rounded.LocalPharmacy,
              contentDescription = null,
              modifier = Modifier.size(18.dp),
            )
          }
        }
        Text(
          text = "ارتباط با دکتر داروساز",
          style = MaterialTheme.typography.titleSmall,
          fontWeight = FontWeight.ExtraBold,
        )
      }
      Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(4.dp),
      ) {
        Text(
          text = "آماده‌سازی پرسش",
          style = MaterialTheme.typography.labelMedium,
          fontWeight = FontWeight.Bold,
          color = textColor.copy(alpha = 0.88f),
        )
        Icon(
          imageVector = Icons.AutoMirrored.Rounded.KeyboardArrowLeft,
          contentDescription = null,
          modifier = Modifier.size(18.dp),
        )
      }
    }
  }
}

@Composable
private fun PharmacistSpotlightBand(
  isExpanded: Boolean,
  contentMaxWidth: androidx.compose.ui.unit.Dp,
  isDark: Boolean,
  pharmacistGlyph: CatalogIconSpec?,
  onAskPharmacist: () -> Unit,
) {
  val colors = ManoTheme.colors
  val buttonTextColor = if (isDark) colors.heroDeepStart else Color.White
  Column(
    modifier =
      Modifier
        .fillMaxWidth()
        .background(colors.lavender.container.copy(alpha = if (isDark) 0.52f else 0.72f))
        .testTag("home_pharmacist_spotlight"),
    horizontalAlignment = Alignment.CenterHorizontally,
  ) {
    Box(
      modifier =
        Modifier
          .fillMaxWidth()
          .widthIn(max = contentMaxWidth)
          .padding(horizontal = if (isExpanded) 24.dp else 16.dp, vertical = 14.dp),
    ) {
      Column(
        modifier = Modifier.fillMaxWidth(),
        verticalArrangement = Arrangement.spacedBy(10.dp),
      ) {
        Row(
          modifier = Modifier.fillMaxWidth(),
          verticalAlignment = Alignment.CenterVertically,
          horizontalArrangement = Arrangement.spacedBy(12.dp),
        ) {
          Surface(
            shape = RoundedCornerShape(14.dp),
            color = colors.lavender.accent,
            border = BorderStroke(0.75.dp, colors.lavender.border.copy(alpha = 0.65f)),
            shadowElevation = if (isDark) 0.dp else 2.dp,
            modifier = Modifier.size(44.dp),
          ) {
            Box(contentAlignment = Alignment.Center, modifier = Modifier.fillMaxSize()) {
              if (pharmacistGlyph != null) {
                CatalogCategoryIcon(pharmacistGlyph, Modifier.size(22.dp), tint = buttonTextColor)
              } else {
                Icon(
                  imageVector = Icons.Rounded.LocalPharmacy,
                  contentDescription = null,
                  tint = buttonTextColor,
                  modifier = Modifier.size(22.dp),
                )
              }
            }
          }
          Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
            Text(
              text = "ارتباط و مشاوره با دکتر داروساز",
              style = MaterialTheme.typography.titleMedium,
              fontWeight = FontWeight.ExtraBold,
              color = colors.ink,
            )
            Text(
              text = "ثبت پرسش غیرفوری درباره دوز دارو، تداخل‌ها، فاویسم و مکمل‌ها پیش از گفتگو با داروساز",
              style = MaterialTheme.typography.bodySmall,
              color = colors.muted,
              maxLines = 2,
              overflow = TextOverflow.Ellipsis,
            )
          }
        }
        Surface(
          onClick = onAskPharmacist,
          shape = RoundedCornerShape(50),
          color = colors.lavender.accent,
          contentColor = buttonTextColor,
          modifier =
            Modifier
              .fillMaxWidth()
              .minimumInteractiveComponentSize()
              .testTag("home_pharmacist_spotlight_cta"),
        ) {
          Row(
            modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 11.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.Center,
          ) {
            Text(
              text = "شروع ارتباط با داروساز",
              style = MaterialTheme.typography.labelLarge,
              fontWeight = FontWeight.ExtraBold,
            )
            Spacer(Modifier.width(6.dp))
            Icon(
              imageVector = Icons.AutoMirrored.Rounded.KeyboardArrowLeft,
              contentDescription = null,
              modifier = Modifier.size(18.dp),
            )
          }
        }
      }
    }
    HorizontalDivider(thickness = 0.75.dp, color = colors.lavender.border.copy(alpha = 0.75f))
  }
}

@Composable
private fun HeroGlassChildProfileStrip(
  childProfile: ChildProfileDemo?,
  isDark: Boolean,
  g6pdShieldEnabled: Boolean,
  onOpenChild: () -> Unit,
) {
  val colors = ManoTheme.colors
  val titleText =
    if (childProfile == null) {
      "پرونده کودک من — ثبت مشخصات"
    } else {
      "پرونده کودک — ${childProfile.aliasFa.ifBlank { "کودک من" }}"
    }
  val subtitleText =
    if (childProfile == null) {
      "سن، وزن و ایمنی فاویسم را در پرونده مدیریت کنید"
    } else {
      listOfNotNull(
        childProfile.birthDateOrAgeFa.takeIf { it.isNotBlank() },
        childProfile.weightKgText.takeIf { it.isNotBlank() }?.let { "وزن $it کیلوگرم" },
      ).joinToString(" • ").ifBlank { "مشاهده و مدیریت پرونده و ایمنی کودک" }
    }

  Surface(
    onClick = onOpenChild,
    shape = ManoComponentDefaults.ButtonShape,
    color = if (isDark) colors.heroGlass else colors.card.copy(alpha = 0.80f),
    border = BorderStroke(0.75.dp, if (isDark) colors.heroGlassBorder else colors.sage.border.copy(alpha = 0.65f)),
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
            .size(ManoIconScale.MedallionMd)
            .clip(CircleShape)
            .background(if (isDark) colors.heroOnDark.copy(alpha = 0.92f) else colors.sage.container),
        contentAlignment = Alignment.Center,
      ) {
        Image(
          painter = painterResource(R.drawable.img_mano_orbit_hero),
          contentDescription = null,
          contentScale = ContentScale.Fit,
          modifier = Modifier.size(ManoIconScale.Xl),
        )
      }
      Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
        Text(
          text = titleText,
          style = MaterialTheme.typography.titleSmall,
          fontWeight = FontWeight.Bold,
          color = if (isDark) colors.heroOnDark else colors.ink,
          maxLines = 1,
          overflow = TextOverflow.Ellipsis,
          modifier = if (childProfile == null) Modifier.testTag("home_add_child_prompt") else Modifier,
        )
        Text(
          text = subtitleText,
          style = MaterialTheme.typography.labelMedium,
          color = if (isDark) colors.heroOnDarkMuted else colors.muted,
          maxLines = 1,
          overflow = TextOverflow.Ellipsis,
        )
      }
      if (g6pdShieldEnabled) {
        Surface(
          shape = RoundedCornerShape(50),
          color = colors.coral.container,
          border = BorderStroke(0.75.dp, colors.coral.border),
          modifier = Modifier.testTag("home_child_g6pd_indicator"),
        ) {
          Row(
            modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(4.dp),
          ) {
            Icon(
              imageVector = Icons.Rounded.Shield,
              contentDescription = null,
              tint = colors.coral.accent,
              modifier = Modifier.size(13.dp),
            )
            Text(
              text = "فاویسم",
              style = MaterialTheme.typography.labelSmall,
              fontWeight = FontWeight.Bold,
              color = colors.coral.accentInk,
              maxLines = 1,
            )
          }
        }
      }
      Icon(
        imageVector = Icons.AutoMirrored.Rounded.KeyboardArrowLeft,
        contentDescription = "ورود به پرونده کودک",
        tint = if (isDark) colors.heroOnDarkMuted else colors.muted,
        modifier = Modifier.size(ManoIconScale.Xs),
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
        shape = ManoComponentDefaults.ButtonShape,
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
private fun CoreCareToolList(tools: List<HomeCareToolItem>, glyphs: Map<String, CatalogIconSpec>) {
  BoxWithConstraints(modifier = Modifier.fillMaxWidth()) {
    val columns = if (maxWidth >= 520.dp) 3 else 2
    val rows = tools.chunked(columns)
    Column(
      modifier = Modifier.fillMaxWidth(),
      verticalArrangement = Arrangement.spacedBy(8.dp),
    ) {
      rows.forEach { rowTools ->
        Row(
          modifier = Modifier.fillMaxWidth(),
          horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
          rowTools.forEach { tool ->
            PracticalCareToolCard(
              tool = tool,
              glyph = glyphs[tool.glyphKey],
              modifier = Modifier.weight(1f),
            )
          }
          repeat(columns - rowTools.size) {
            Spacer(modifier = Modifier.weight(1f))
          }
        }
      }
    }
  }
}

@Composable
private fun MoreToolsExpandableSection(
  tools: List<HomeCareToolItem>,
  glyphs: Map<String, CatalogIconSpec>,
  expanded: Boolean,
  onToggle: () -> Unit,
) {
  val colors = ManoTheme.colors
  Column(modifier = Modifier.fillMaxWidth().padding(top = 6.dp)) {
    Surface(
      onClick = onToggle,
      shape = RoundedCornerShape(14.dp),
      color = colors.elevated,
      border = BorderStroke(0.75.dp, colors.border.copy(alpha = if (colors.isDark) 0.55f else 0.72f)),
      modifier =
        Modifier
          .fillMaxWidth()
          .minimumInteractiveComponentSize()
          .testTag("home_more_tools_toggle"),
    ) {
      Row(
        modifier = Modifier.fillMaxWidth().padding(horizontal = 14.dp, vertical = 10.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.SpaceBetween,
      ) {
        Row(
          verticalAlignment = Alignment.CenterVertically,
          horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
          Text(
            text = if (expanded) "بستن سایر ابزارها و راهنماها" else "سایر ابزارها و راهنماها",
            style = MaterialTheme.typography.labelLarge,
            fontWeight = FontWeight.Bold,
            color = colors.ink,
          )
          Surface(
            shape = RoundedCornerShape(50),
            color = colors.sage.container,
          ) {
            Text(
              text = toPersianDigitsHome(tools.size),
              style = MaterialTheme.typography.labelSmall,
              fontWeight = FontWeight.Bold,
              color = colors.sage.accent,
              modifier = Modifier.padding(horizontal = 8.dp, vertical = 2.dp),
            )
          }
        }
        Icon(
          imageVector = if (expanded) Icons.Rounded.ExpandLess else Icons.Rounded.ExpandMore,
          contentDescription = if (expanded) "بستن" else "نمایش بیشتر",
          tint = colors.muted,
          modifier = Modifier.size(20.dp),
        )
      }
    }
    AnimatedVisibility(visible = expanded) {
      Column(modifier = Modifier.fillMaxWidth().padding(top = 8.dp)) {
        CoreCareToolList(tools, glyphs)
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
  val isPharmacistTile = tool.testTag == "home_ask_pharmacist"
  Surface(
    onClick = tool.onClick,
    color = if (isPharmacistTile) colors.lavender.container.copy(alpha = if (colors.isDark) 0.72f else 0.90f) else colors.elevated,
    shape = RoundedCornerShape(16.dp),
    border =
      BorderStroke(
        width = if (isPharmacistTile) 1.25.dp else 0.75.dp,
        color = if (isPharmacistTile) colors.lavender.border else colors.border.copy(alpha = if (colors.isDark) 0.55f else 0.72f),
      ),
    modifier = modifier.heightIn(min = 76.dp).minimumInteractiveComponentSize().testTag(tool.testTag),
  ) {
    Column(
      modifier = Modifier.fillMaxWidth().padding(horizontal = 12.dp, vertical = 10.dp),
      verticalArrangement = Arrangement.spacedBy(8.dp),
    ) {
      Row(
        modifier = Modifier.fillMaxWidth(),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.SpaceBetween,
      ) {
        Surface(
          shape = RoundedCornerShape(12.dp),
          color = Color.Transparent,
          border = BorderStroke(0.75.dp, tool.family.border.copy(alpha = if (colors.isDark) 0.55f else 0.72f)),
          shadowElevation = if (colors.isDark) 0.dp else 1.5.dp,
          modifier = Modifier.size(38.dp),
        ) {
          Box(
            modifier =
              Modifier
                .fillMaxSize()
                .background(
                  Brush.linearGradient(
                    colors = listOf(
                      tool.family.container,
                      tool.family.container.copy(alpha = 0.72f),
                    ),
                  ),
                ),
            contentAlignment = Alignment.Center,
          ) {
            if (glyph != null) {
              CatalogCategoryIcon(glyph, Modifier.size(19.dp), tint = tool.family.accent)
            } else {
              Icon(
                imageVector = tool.icon,
                contentDescription = null,
                tint = tool.family.accent,
                modifier = Modifier.size(19.dp),
              )
            }
          }
        }
        Icon(
          imageVector = Icons.AutoMirrored.Rounded.KeyboardArrowLeft,
          contentDescription = null,
          tint = colors.muted.copy(alpha = 0.75f),
          modifier = Modifier.size(16.dp),
        )
      }
      Text(
        text = tool.titleFa,
        style = MaterialTheme.typography.labelLarge,
        fontWeight = FontWeight.Bold,
        color = colors.ink,
        maxLines = 2,
        overflow = TextOverflow.Ellipsis,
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
  val cardShape = ManoComponentDefaults.CardShape
  // Single elevated focal anchor on the Home screen
  Surface(
    color = colors.card,
    shape = cardShape,
    border = BorderStroke(1.dp, colors.sage.border.copy(alpha = if (colors.isDark) 0.72f else 0.88f)),
    shadowElevation = if (colors.isDark) 0.dp else 4.dp,
    modifier = Modifier.fillMaxWidth().testTag("home_fever_timeline_card"),
  ) {
    Column(
      modifier =
        Modifier
          .fillMaxWidth()
          .background(
            Brush.verticalGradient(
              colors = listOf(
                colors.gold.container.copy(alpha = if (colors.isDark) 0.22f else 0.30f),
                colors.card,
              )
            )
          )
          .padding(16.dp),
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
              .size(ManoIconScale.MedallionMd)
              .clip(CircleShape)
              .background(colors.gold.container),
          contentAlignment = Alignment.Center,
        ) {
          Icon(
            imageVector = Icons.Rounded.DeviceThermostat,
            contentDescription = null,
            tint = colors.gold.accent,
            modifier = Modifier.size(ManoIconScale.Md),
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
        ManoButton(
          text = "ثبت دما",
          onClick = onOpenTimeline,
          variant = ManoButtonVariant.Primary,
          leadingIcon = Icons.Rounded.Add,
          contentPadding = PaddingValues(horizontal = 10.dp, vertical = 8.dp),
          modifier = Modifier.weight(1f),
          testTag = "home_timeline_add_temp_btn",
        )
        ManoButton(
          text = "ثبت نوبت دارو",
          onClick = onOpenTimeline,
          variant = ManoButtonVariant.Outlined,
          leadingIcon = Icons.Rounded.Medication,
          contentPadding = PaddingValues(horizontal = 10.dp, vertical = 8.dp),
          modifier = Modifier.weight(1f),
          testTag = "home_timeline_add_dose_btn",
        )
      }

      val cooldowns = FeverDoseTimelineEngine.evaluateCooldownStatuses(snapshot)
      cooldowns.forEach { status ->
        TimelineMedicationTrackRow(
          titleFa = status.medFamilyLabelFa,
          latinSubtitle = if (status.medicationKey == "acetaminophen") "Acetaminophen" else "Ibuprofen",
          doses24h = status.dosesLast24h,
          maxDoses24h = status.maxDoses24h,
          statusMessageFa = status.statusMessageFa + if (status.dosesLast24h > 0) "\n${formatRecordedMassFa(status.recordedMass)}\n${formatRecordedWeightMassFa(status.recordedWeightMass)}" else "",
          isDanger = status.dosesLast24h >= status.maxDoses24h || status.duplicateCaregiverWarningFa != null,
          isWaitActive = status.minutesRemaining > 0,
          family = if (status.medicationKey == "acetaminophen") colors.sage else colors.sky,
        )
      }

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
  statusMessageFa: String,
  isDanger: Boolean,
  isWaitActive: Boolean,
  family: ManoColorFamily,
) {
  val colors = ManoTheme.colors
  val fillFraction =
    if (maxDoses24h > 0) {
      (doses24h.toFloat() / maxDoses24h.toFloat()).coerceIn(0f, 1f)
    } else {
      0f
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
          modifier = Modifier.weight(1f).padding(start = 8.dp),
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
