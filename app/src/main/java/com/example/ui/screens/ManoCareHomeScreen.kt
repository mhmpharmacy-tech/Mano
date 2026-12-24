package com.example.ui.screens

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.animateContentSize
import androidx.compose.animation.core.animateDpAsState
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.hoverable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsHoveredAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.IntrinsicSize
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
import androidx.compose.material.icons.rounded.HealthAndSafety
import androidx.compose.material.icons.rounded.LocalPharmacy
import androidx.compose.material.icons.rounded.MedicalServices
import androidx.compose.material.icons.rounded.Medication
import androidx.compose.material.icons.rounded.QrCodeScanner
import androidx.compose.material.icons.rounded.Restaurant
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material.icons.rounded.Spa
import androidx.compose.material.icons.rounded.Vaccines
import androidx.compose.material.icons.rounded.VerifiedUser
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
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
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.R
import com.example.domain.model.ChildProfileDemo
import com.example.domain.model.PreviousCare
import com.example.domain.util.FeverDoseTimelineEngine
import com.example.domain.util.FeverDoseTimelineSnapshot
import com.example.domain.util.HomePriorityEngine
import com.example.domain.util.PersianNormalizer
import com.example.domain.util.formatRecordedMassFa
import com.example.domain.util.formatRecordedWeightMassFa
import com.example.ui.components.CatalogCategoryIcon
import com.example.ui.components.CatalogIconSpec
import com.example.ui.components.ManoButton
import com.example.ui.components.ManoButtonVariant
import com.example.ui.components.ManoComponentDefaults
import com.example.ui.components.ManoEditorialBand
import com.example.ui.components.ManoEditorialBandTone
import com.example.ui.components.ManoIconScale
import com.example.ui.components.OfflineEmergencyDialog
import com.example.ui.components.SUPPLEMENT_3D_PREVIEW_RES_IDS
import com.example.ui.components.SupplementsHygieneRecommendedCard
import com.example.ui.components.manoSmoothEntrance
import com.example.ui.components.rememberManoFeatureGlyphs
import com.example.ui.theme.LocalManoDarkTheme
import com.example.ui.theme.ManoColorFamily
import com.example.ui.theme.ManoMotion
import com.example.ui.theme.ManoTheme

private enum class HomeToolboxSheet { CORE, SUPPLEMENTS, MORE }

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

private data class HomeCardMotionState(
  val isHovered: Boolean,
  val isPressed: Boolean,
  val scale: Float,
  val translationYPx: Float,
  val shadowElevation: Dp,
  val borderWidth: Dp,
  val iconScale: Float,
  val iconRotationZ: Float,
  val chevronShiftXPx: Float,
)

@Composable
private fun rememberHomeCardMotionState(
  interactionSource: MutableInteractionSource,
  baseElevation: Dp = 0.dp,
  hoverElevationBoost: Dp = 5.dp,
  baseBorderWidth: Dp = 0.85.dp,
  hoverBorderWidth: Dp = 1.4.dp,
  hoverScale: Float = 1.016f,
  pressScale: Float = 0.972f,
  labelPrefix: String = "home_card",
): HomeCardMotionState {
  val isHovered by interactionSource.collectIsHoveredAsState()
  val isPressed by interactionSource.collectIsPressedAsState()
  val density = LocalDensity.current

  val scale by animateFloatAsState(
    targetValue = when {
      isPressed -> pressScale
      isHovered -> hoverScale
      else -> 1f
    },
    animationSpec = if (isPressed) ManoMotion.TactilePressSpring else ManoMotion.HoverScaleSpring,
    label = "${labelPrefix}_scale",
  )
  val liftDp by animateDpAsState(
    targetValue = when {
      isPressed -> 0.5.dp
      isHovered -> (-2.5).dp
      else -> 0.dp
    },
    animationSpec = ManoMotion.HoverLiftDpSpring,
    label = "${labelPrefix}_lift",
  )
  val elevation by animateDpAsState(
    targetValue = when {
      isPressed -> (baseElevation - 1.dp).coerceAtLeast(0.dp)
      isHovered -> baseElevation + hoverElevationBoost
      else -> baseElevation
    },
    animationSpec = ManoMotion.HoverLiftDpSpring,
    label = "${labelPrefix}_elevation",
  )
  val borderWidth by animateDpAsState(
    targetValue = if (isHovered || isPressed) hoverBorderWidth else baseBorderWidth,
    animationSpec = ManoMotion.HoverBorderWidthSpring,
    label = "${labelPrefix}_border_w",
  )
  val iconScale by animateFloatAsState(
    targetValue = when {
      isPressed -> 0.94f
      isHovered -> 1.11f
      else -> 1f
    },
    animationSpec = ManoMotion.HoverTiltSpring,
    label = "${labelPrefix}_icon_scale",
  )
  val iconRotationZ by animateFloatAsState(
    targetValue = when {
      isPressed -> 2f
      isHovered -> -5f
      else -> 0f
    },
    animationSpec = ManoMotion.HoverTiltSpring,
    label = "${labelPrefix}_icon_rot",
  )
  val chevronShiftDp by animateDpAsState(
    targetValue = if (isHovered || isPressed) (-4).dp else 0.dp,
    animationSpec = ManoMotion.HoverLiftDpSpring,
    label = "${labelPrefix}_chevron_shift",
  )

  return HomeCardMotionState(
    isHovered = isHovered,
    isPressed = isPressed,
    scale = scale,
    translationYPx = with(density) { liftDp.toPx() },
    shadowElevation = elevation,
    borderWidth = borderWidth,
    iconScale = iconScale,
    iconRotationZ = iconRotationZ,
    chevronShiftXPx = with(density) { chevronShiftDp.toPx() },
  )
}

/**
 * MANO Kid Care Home — Editorial Pediatric Sanctuary.
 *
 * - Bespoke Illustrated Deep-Gradient Hero Banner with floating MANO robot mascot on BOTH
 *   mobile and tablet/desktop layouts, Readex Pro display typography, frosted glass child
 *   profile strip, and instant clinical action buttons.
 * - Curated 6-family harmonic icon tiles (distinct yet refined — never monochrome, never garish).
 * - Live 24-hour fever & antipyretic timeline card, supplements catalog, and emergency safety summary.
 */
@OptIn(ExperimentalMaterial3Api::class)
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
  onOpenProductAtlas: (() -> Unit)? = null,
) {
  val colors = ManoTheme.colors
  val isDark = LocalManoDarkTheme.current
  val listState = rememberLazyListState()
  val glyphs = rememberManoFeatureGlyphs()
  var showEmergencyDialog by rememberSaveable { mutableStateOf(false) }
  var activeToolboxSheet by rememberSaveable { mutableStateOf<HomeToolboxSheet?>(null) }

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
      onClick = {
        activeToolboxSheet = null
        onAskPharmacist()
      },
    ),
    HomeCareToolItem(
      titleFa = "بررسی علائم",
      subtitleFa = "مرور آموزشی علائم و نشانه‌های خطر",
      icon = Icons.Rounded.HealthAndSafety,
      glyphKey = "Stethoscope",
      group = "اصلی",
      family = colors.coral,
      testTag = "care_tool_symptoms",
      onClick = {
        activeToolboxSheet = null
        onCheckSymptoms()
      },
    ),
    HomeCareToolItem(
      titleFa = "محاسبه آموزشی حجم دارو",
      subtitleFa = "نمایش حجم بر پایه سن، وزن و غلظت",
      icon = Icons.Rounded.Calculate,
      glyphKey = "Calculator",
      group = "اصلی",
      family = colors.sage,
      testTag = "care_tool_fever_syringe",
      onClick = {
        activeToolboxSheet = null
        onFeverCalculator()
      },
    ),
    HomeCareToolItem(
      titleFa = "اسکن برچسب دارو",
      subtitleFa = "تطبیق غلظت بطری شربت پیش از مصرف",
      icon = Icons.Rounded.QrCodeScanner,
      glyphKey = "ScanLine",
      group = "اصلی",
      family = colors.sky,
      testTag = "home_menu_scanner",
      onClick = {
        activeToolboxSheet = null
        onSyrupScanner()
      },
    ),
    HomeCareToolItem(
      titleFa = "راهنمای داروها و کمد",
      subtitleFa = "اطلاعات داروها و بررسی هم‌پوشانی مواد مؤثره",
      icon = Icons.Rounded.MedicalServices,
      glyphKey = "Pill",
      group = "اصلی",
      family = colors.sky,
      testTag = "home_menu_medicines",
      onClick = {
        activeToolboxSheet = null
        onMedicines()
      },
    ),
    HomeCareToolItem(
      titleFa = "برنامه درمانی",
      subtitleFa = "ثبت نسخه و یادآور نوبت مصرف داروها",
      icon = Icons.AutoMirrored.Rounded.Assignment,
      glyphKey = "ClipboardList",
      group = "اصلی",
      family = colors.sage,
      testTag = "care_tool_treatment_plan",
      onClick = {
        activeToolboxSheet = null
        onTreatmentPlan()
      },
    ),
    HomeCareToolItem(
      titleFa = "واکسیناسیون",
      subtitleFa = "تقویم ملی واکسن‌ها و موعد نوبت بعدی",
      icon = Icons.Rounded.Vaccines,
      glyphKey = "Syringe",
      group = "اصلی",
      family = colors.sky,
      testTag = "home_tool_vaccines",
      onClick = {
        activeToolboxSheet = null
        onVaccines()
      },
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
        onClick = {
          activeToolboxSheet = null
          onGrowth()
        },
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
        onClick = {
          activeToolboxSheet = null
          onOpenSupplementsHygiene()
        },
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
        onClick = {
          activeToolboxSheet = null
          onNutrition()
        },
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
        onClick = {
          activeToolboxSheet = null
          onSkin()
        },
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
          onClick = {
            activeToolboxSheet = null
            onOpenCareCards()
          },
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
        onClick = {
          activeToolboxSheet = null
          onFaq()
        },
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
      // 1. Clean, Calm Hero Sanctuary — Product Introduction & Quick Actions
      item {
        BespokeIllustratedHeroBanner(
          isExpanded = isExpanded,
          contentMaxWidth = contentMaxWidth,
          isDark = isDark,
          glyphs = glyphs,
          onCheckSymptoms = onCheckSymptoms,
          onFeverCalculator = onFeverCalculator,
          onAskPharmacist = onAskPharmacist,
          onOpenEmergencyGuide = { showEmergencyDialog = true },
        )
      }

      // Dynamic Active Fever / Dose Window Priority Strip
      item {
        val homePriority = remember(timelineSnapshot) { HomePriorityEngine.evaluate(timelineSnapshot) }
        if (homePriority.isActiveFeverMode) {
          val colors = ManoTheme.colors
          Surface(
            color = colors.coral.container.copy(alpha = if (isDark) 0.48f else 0.78f),
            shape = RoundedCornerShape(18.dp),
            border = BorderStroke(1.dp, colors.coral.border),
            modifier = Modifier
              .fillMaxWidth()
              .widthIn(max = contentMaxWidth)
              .padding(horizontal = 16.dp, vertical = 10.dp)
              .testTag("home_active_fever_priority"),
          ) {
            Column(
              modifier = Modifier.padding(14.dp),
              verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
              Surface(
                color = colors.coral.accent,
                shape = RoundedCornerShape(999.dp),
              ) {
                Text(
                  text = homePriority.badgeFa,
                  style = MaterialTheme.typography.labelSmall,
                  fontWeight = FontWeight.ExtraBold,
                  color = Color.White,
                  modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp),
                )
              }
              Text(
                text = homePriority.reasonFa,
                style = MaterialTheme.typography.bodySmall,
                color = colors.ink,
              )
              Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
              ) {
                ManoButton(
                  text = "شمارشگر و دوز تب‌بر",
                  onClick = onFeverCalculator,
                  variant = ManoButtonVariant.Primary,
                  modifier = Modifier.weight(1f).testTag("home_priority_dose_btn"),
                )
                ManoButton(
                  text = "علائم خطر تب",
                  onClick = onCheckSymptoms,
                  variant = ManoButtonVariant.Outlined,
                  modifier = Modifier.weight(1f).testTag("home_priority_symptoms_btn"),
                )
              }
            }
          }
        }
      }

      if (onOpenProductAtlas != null) {
        item {
          val atlasInteraction = remember { MutableInteractionSource() }
          val atlasMotion = rememberHomeCardMotionState(
            interactionSource = atlasInteraction,
            hoverScale = 1.012f,
            pressScale = 0.978f,
            hoverElevationBoost = 3.dp,
            labelPrefix = "home_atlas_cta",
          )
          Box(
            modifier =
              Modifier
                .fillMaxWidth()
                .hoverable(atlasInteraction)
                .graphicsLayer {
                  scaleX = atlasMotion.scale
                  scaleY = atlasMotion.scale
                  translationY = atlasMotion.translationYPx
                },
          ) {
            ManoButton(
              text = "اطلس محصولات مانو · شناخت بسته‌بندی",
              onClick = onOpenProductAtlas,
              variant = ManoButtonVariant.Outlined,
              modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 8.dp).testTag("home_product_atlas"),
            )
          }
        }
      }

      // 2. Bold Pharmacist Consultation Spotlight Band
      item {
        PharmacistSpotlightBand(
          isExpanded = isExpanded,
          contentMaxWidth = contentMaxWidth,
          isDark = isDark,
          pharmacistGlyph = glyphs["NotebookPen"],
          onAskPharmacist = onAskPharmacist,
        )
      }

      // 3. Sleek Closed-by-Default Apothecary Toolbox Category Bars (Dedicated Slide-Up Sheet on Tap)
      item {
        ManoEditorialBand(
          tone = ManoEditorialBandTone.Open,
          isExpanded = isExpanded,
          contentMaxWidth = contentMaxWidth,
          verticalPadding = if (isExpanded) 22.dp else 18.dp,
        ) {
          ManoApothecaryToolboxCabinet(
            coreToolsCount = coreTools.size,
            moreToolsCount = moreTools.size,
            glyphs = glyphs,
            isDark = isDark,
            activeSheet = activeToolboxSheet,
            onOpenSheet = { activeToolboxSheet = it },
            onOpenGlobalSearch = onOpenGlobalSearch,
          )
        }
      }

      // 5. General Non-Personal Emergency Reference Band (115)
      item {
        ManoEditorialBand(
          tone = ManoEditorialBandTone.CoralWash,
          isExpanded = isExpanded,
          contentMaxWidth = contentMaxWidth,
          showTopHairline = true,
          showBottomHairline = true,
          verticalPadding = 18.dp,
        ) {
          val safetyInteraction = remember { MutableInteractionSource() }
          val safetyMotion = rememberHomeCardMotionState(
            interactionSource = safetyInteraction,
            baseElevation = 0.dp,
            hoverElevationBoost = 4.dp,
            baseBorderWidth = 0.75.dp,
            hoverBorderWidth = 1.25.dp,
            hoverScale = 1.008f,
            pressScale = 0.985f,
            labelPrefix = "home_safety_notice",
          )
          val safetyBorderColor by animateColorAsState(
            targetValue =
              if (safetyMotion.isHovered || safetyMotion.isPressed) colors.coral.border
              else Color.Transparent,
            animationSpec = ManoMotion.DrawerColorSpec,
            label = "home_safety_border",
          )
          val safetyBgColor by animateColorAsState(
            targetValue =
              if (safetyMotion.isHovered) colors.coral.container.copy(alpha = if (isDark) 0.24f else 0.42f)
              else Color.Transparent,
            animationSpec = ManoMotion.DrawerColorSpec,
            label = "home_safety_bg",
          )
          Surface(
            onClick = onCheckSymptoms,
            interactionSource = safetyInteraction,
            shape = RoundedCornerShape(16.dp),
            color = safetyBgColor,
            border = BorderStroke(safetyMotion.borderWidth, safetyBorderColor),
            shadowElevation = if (isDark) 0.dp else safetyMotion.shadowElevation,
            modifier =
              Modifier
                .fillMaxWidth()
                .hoverable(safetyInteraction)
                .graphicsLayer {
                  scaleX = safetyMotion.scale
                  scaleY = safetyMotion.scale
                  translationY = safetyMotion.translationYPx
                }
                .testTag("home_safety_notice"),
          ) {
            Column(
              modifier = Modifier.fillMaxWidth().padding(if (safetyMotion.isHovered) 4.dp else 0.dp).animateContentSize(ManoMotion.DrawerSizeSpring),
              verticalArrangement = Arrangement.spacedBy(14.dp),
            ) {
              Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(12.dp),
              ) {
                Box(
                  modifier =
                    Modifier
                      .size(ManoIconScale.MedallionMd)
                      .graphicsLayer {
                        scaleX = safetyMotion.iconScale
                        scaleY = safetyMotion.iconScale
                        rotationZ = safetyMotion.iconRotationZ
                      }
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
                Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                  Text(
                    text = "علائم خطر و راهنمای اورژانس",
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
                text = "راهنمای علائم خطر و اقدام فوری",
                onClick = { showEmergencyDialog = true },
                variant = ManoButtonVariant.Outlined,
                fullWidth = true,
                leadingIcon = Icons.Rounded.HealthAndSafety,
                contentPadding = PaddingValues(horizontal = 18.dp, vertical = 13.dp),
                testTag = "emergency_crisis_btn",
              )
            }
          }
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

    val openedSheet = activeToolboxSheet
    if (openedSheet != null) {
      val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
      val sheetFamily =
        when (openedSheet) {
          HomeToolboxSheet.CORE -> colors.sage
          HomeToolboxSheet.SUPPLEMENTS -> colors.gold
          HomeToolboxSheet.MORE -> colors.lavender
        }
      val sheetNumber =
        when (openedSheet) {
          HomeToolboxSheet.CORE -> "۰۱"
          HomeToolboxSheet.SUPPLEMENTS -> "۰۲"
          HomeToolboxSheet.MORE -> "۰۳"
        }
      val sheetTitle =
        when (openedSheet) {
          HomeToolboxSheet.CORE -> "کشوی ابزارهای کلیدی مراقبت"
          HomeToolboxSheet.SUPPLEMENTS -> "کشوی قفسه مکمل‌ها و بهداشت کودک"
          HomeToolboxSheet.MORE -> "کشوی سایر ابزارها و راهنماهای تخصصی"
        }
      val sheetSubtitle =
        when (openedSheet) {
          HomeToolboxSheet.CORE -> "دسترسی فوری به اسکنر شربت، بانک دارو، برنامه درمان و واکسیناسیون"
          HomeToolboxSheet.SUPPLEMENTS -> "انتخاب مکمل‌های پرمصرف کودک با راهنمای سن، زمان مصرف و تداخل‌ها"
          HomeToolboxSheet.MORE -> "رشد کودک، تغذیه، اطلس پوست، کارت مراقبت و پرسش‌های متداول"
        }

      ModalBottomSheet(
        onDismissRequest = { activeToolboxSheet = null },
        sheetState = sheetState,
        containerColor = colors.card,
        contentColor = colors.ink,
        shape = RoundedCornerShape(topStart = 28.dp, topEnd = 28.dp),
        modifier = Modifier.testTag("home_toolbox_sheet_${openedSheet.name.lowercase()}"),
      ) {
        Column(
          modifier =
            Modifier
              .fillMaxWidth()
              .navigationBarsPadding()
              .verticalScroll(rememberScrollState())
              .animateContentSize(animationSpec = ManoMotion.DrawerSizeSpring)
              .padding(start = 16.dp, end = 16.dp, bottom = 24.dp),
          verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
          Row(
            modifier =
              Modifier
                .fillMaxWidth()
                .manoSmoothEntrance(staggerIndex = 0, distanceDp = 10.dp, entranceKey = openedSheet),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(10.dp),
          ) {
            Surface(
              shape = RoundedCornerShape(13.dp),
              color = sheetFamily.accent,
              modifier = Modifier.size(40.dp),
            ) {
              Box(contentAlignment = Alignment.Center, modifier = Modifier.fillMaxSize()) {
                Text(
                  text = sheetNumber,
                  style = MaterialTheme.typography.titleSmall,
                  fontWeight = FontWeight.ExtraBold,
                  color = if (isDark) colors.heroDeepStart else colors.onPrimary,
                )
              }
            }
            Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
              Text(
                text = sheetTitle,
                style = MaterialTheme.typography.titleMedium,
                fontWeight = FontWeight.ExtraBold,
                color = colors.ink,
              )
              Text(
                text = sheetSubtitle,
                style = MaterialTheme.typography.bodySmall,
                color = colors.muted,
              )
            }
            Surface(
              onClick = { activeToolboxSheet = null },
              shape = CircleShape,
              color = colors.elevated,
              border = BorderStroke(0.75.dp, colors.border),
              modifier = Modifier.size(40.dp).minimumInteractiveComponentSize().testTag("toolbox_sheet_close_btn"),
            ) {
              Box(contentAlignment = Alignment.Center, modifier = Modifier.fillMaxSize()) {
                Icon(
                  imageVector = Icons.Rounded.Close,
                  contentDescription = "بستن کشو",
                  tint = colors.muted,
                  modifier = Modifier.size(18.dp),
                )
              }
            }
          }

          HorizontalDivider(color = sheetFamily.border.copy(alpha = 0.55f))

          Box(
            modifier =
              Modifier
                .fillMaxWidth()
                .manoSmoothEntrance(staggerIndex = 1, distanceDp = 16.dp, entranceKey = openedSheet),
          ) {
            when (openedSheet) {
              HomeToolboxSheet.CORE -> {
                CoreCareToolList(coreTools, glyphs)
              }
              HomeToolboxSheet.SUPPLEMENTS -> {
                Box(
                  modifier =
                    Modifier
                      .fillMaxWidth()
                      .testTag("supplements_home_card"),
                ) {
                  SupplementsHygieneRecommendedCard(
                    onAskPharmacist = { category ->
                      activeToolboxSheet = null
                      onAskPharmacistCategory(category)
                    },
                    onOpenAllGuides = {
                      activeToolboxSheet = null
                      onOpenSupplementsHygiene()
                    },
                    onNavigateSkinCare = {
                      activeToolboxSheet = null
                      onSkin()
                    },
                    onNavigateNutrition = {
                      activeToolboxSheet = null
                      onNutrition()
                    },
                    modifier = Modifier.fillMaxWidth(),
                  )
                }
              }
              HomeToolboxSheet.MORE -> {
                MoreToolsExpandableSection(
                  tools = moreTools,
                  glyphs = glyphs,
                )
              }
            }
          }
        }
      }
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
  isExpanded: Boolean,
  contentMaxWidth: androidx.compose.ui.unit.Dp,
  isDark: Boolean,
  glyphs: Map<String, CatalogIconSpec>,
  onCheckSymptoms: () -> Unit,
  onFeverCalculator: () -> Unit,
  onAskPharmacist: () -> Unit,
  onOpenEmergencyGuide: () -> Unit,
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
              Brush.linearGradient(
                colors =
                  if (isDark) {
                    listOf(
                      colors.heroDeepStart.copy(alpha = 0.88f),
                      colors.heroDeepMid.copy(alpha = 0.86f),
                      colors.heroDeepEnd.copy(alpha = 0.82f),
                      colors.background,
                    )
                  } else {
                    listOf(
                      colors.sage.container.copy(alpha = 0.92f),
                      colors.elevated.copy(alpha = 0.82f),
                      colors.sky.container.copy(alpha = 0.45f),
                      colors.background,
                    )
                  },
              )
            )
      )

      Box(
        modifier =
          Modifier
            .matchParentSize()
            .background(
              Brush.radialGradient(
                colors = listOf(
                  colors.heroGlow.copy(alpha = if (isDark) 0.24f else 0.20f),
                  Color.Transparent,
                ),
                radius = 520f,
              )
            )
      )

      Box(
        modifier =
          Modifier
            .matchParentSize()
            .background(
              Brush.verticalGradient(
                colors = listOf(
                  colors.heroWarmHalo.copy(alpha = if (isDark) 0.10f else 0.14f),
                  Color.Transparent,
                  colors.background.copy(alpha = 0.40f),
                ),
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
              verticalArrangement = Arrangement.spacedBy(14.dp),
            ) {
              HeroKickerBadge(isDark = isDark)
              HeroIntroSoftGlassCard(isDark = isDark, isExpanded = true) {
                Text(
                  text = "همراه دارویی و مراقبت ایمن کودک مانو",
                  style = MaterialTheme.typography.displayMedium,
                  fontSize = 25.sp,
                  fontWeight = FontWeight.ExtraBold,
                  lineHeight = 38.sp,
                  letterSpacing = 0.sp,
                  color = primaryText,
                )
                Text(
                  text = "مراقبت آرام‌تر کودک با اطلاعات روشن و ثبت‌های منظم؛ پایش درمان، نمایش آموزشی حجم دارو و بررسی علائم هشدار در کنار پزشک و داروساز.",
                  style = MaterialTheme.typography.bodyMedium,
                  fontSize = 15.5.sp,
                  fontWeight = FontWeight.Medium,
                  lineHeight = 28.sp,
                  letterSpacing = 0.sp,
                  color = primaryText.copy(alpha = if (isDark) 0.94f else 0.92f),
                )
                HeroQuickActionStrip(
                  isDark = isDark,
                  onOpenEmergencyGuide = onOpenEmergencyGuide,
                  onAskPharmacist = onAskPharmacist,
                )
              }
              Row(
                modifier = Modifier.fillMaxWidth().height(IntrinsicSize.Max),
                horizontalArrangement = Arrangement.spacedBy(12.dp),
              ) {
                HeroPrimaryActionButton(
                  isDark = isDark,
                  glyph = glyphs["Stethoscope"],
                  onClick = onCheckSymptoms,
                  modifier = Modifier.weight(1f).fillMaxHeight(),
                )
                HeroSecondaryGlassButton(
                  isDark = isDark,
                  glyph = glyphs["Calculator"],
                  onClick = onFeverCalculator,
                  modifier = Modifier.weight(1f).fillMaxHeight(),
                )
              }
              HeroPharmacistActionButton(
                isDark = isDark,
                glyph = glyphs["NotebookPen"],
                onClick = onAskPharmacist,
                modifier = Modifier.fillMaxWidth(),
              )
              HeroProductHighlightsStrip(isDark = isDark)
            }

            val mascotInteraction = remember { MutableInteractionSource() }
            val mascotHovered by mascotInteraction.collectIsHoveredAsState()
            val mascotScale by animateFloatAsState(
              targetValue = if (mascotHovered) 1.07f else 1f,
              animationSpec = ManoMotion.HoverTiltSpring,
              label = "hero_mascot_expanded_scale",
            )
            val mascotLiftY by animateFloatAsState(
              targetValue = if (mascotHovered) -8f else 0f,
              animationSpec = ManoMotion.HoverScaleSpring,
              label = "hero_mascot_expanded_lift",
            )
            Box(
              modifier =
                Modifier
                  .size(180.dp)
                  .hoverable(mascotInteraction)
                  .graphicsLayer {
                    scaleX = mascotScale
                    scaleY = mascotScale
                    translationY = mascotLiftY
                  },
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
                          colors.heroGlow.copy(alpha = if (isDark) (if (mascotHovered) 0.56f else 0.42f) else (if (mascotHovered) 0.34f else 0.24f)),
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
            modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 18.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
          ) {
            HeroKickerBadge(isDark = isDark)

            HeroIntroSoftGlassCard(isDark = isDark) {
              Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(12.dp),
                verticalAlignment = Alignment.CenterVertically,
              ) {
                Text(
                  text = "همراه دارویی و مراقبت ایمن کودک",
                  style = MaterialTheme.typography.headlineSmall,
                  fontSize = 19.sp,
                  fontWeight = FontWeight.ExtraBold,
                  lineHeight = 30.sp,
                  letterSpacing = 0.sp,
                  color = primaryText,
                  modifier = Modifier.weight(1f),
                )
                val compactMascotInteraction = remember { MutableInteractionSource() }
                val compactMascotHovered by compactMascotInteraction.collectIsHoveredAsState()
                val compactMascotScale by animateFloatAsState(
                  targetValue = if (compactMascotHovered) 1.09f else 1f,
                  animationSpec = ManoMotion.HoverTiltSpring,
                  label = "hero_mascot_compact_scale",
                )
                val compactMascotLiftY by animateFloatAsState(
                  targetValue = if (compactMascotHovered) -5f else 0f,
                  animationSpec = ManoMotion.HoverScaleSpring,
                  label = "hero_mascot_compact_lift",
                )
                Box(
                  modifier =
                    Modifier
                      .size(68.dp)
                      .hoverable(compactMascotInteraction)
                      .graphicsLayer {
                        scaleX = compactMascotScale
                        scaleY = compactMascotScale
                        translationY = compactMascotLiftY
                      },
                  contentAlignment = Alignment.Center,
                ) {
                  Box(
                    modifier =
                      Modifier
                        .size(66.dp)
                        .clip(CircleShape)
                        .background(
                          Brush.radialGradient(
                            colors = listOf(
                              colors.heroGlow.copy(alpha = if (isDark) (if (compactMascotHovered) 0.62f else 0.48f) else (if (compactMascotHovered) 0.36f else 0.26f)),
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
                    modifier = Modifier.size(58.dp),
                  )
                }
              }

              Text(
                text = "راهنمای علمی مراقبت از کودک در خانه؛ بررسی علائم، نمایش آموزشی حجم دارو و مشاوره منظم با داروساز.",
                style = MaterialTheme.typography.bodyMedium,
                fontSize = 14.5.sp,
                fontWeight = FontWeight.Medium,
                lineHeight = 26.sp,
                letterSpacing = 0.sp,
                color = primaryText.copy(alpha = if (isDark) 0.94f else 0.92f),
              )

              HeroQuickActionStrip(
                isDark = isDark,
                onOpenEmergencyGuide = onOpenEmergencyGuide,
                onAskPharmacist = onAskPharmacist,
              )
            }

            Row(
              modifier = Modifier.fillMaxWidth().height(IntrinsicSize.Max),
              horizontalArrangement = Arrangement.spacedBy(12.dp),
            ) {
              HeroPrimaryActionButton(
                isDark = isDark,
                glyph = glyphs["Stethoscope"],
                onClick = onCheckSymptoms,
                modifier = Modifier.weight(1f).fillMaxHeight(),
              )
              HeroSecondaryGlassButton(
                isDark = isDark,
                glyph = glyphs["Calculator"],
                onClick = onFeverCalculator,
                modifier = Modifier.weight(1f).fillMaxHeight(),
              )
            }

            HeroPharmacistActionButton(
              isDark = isDark,
              glyph = glyphs["NotebookPen"],
              onClick = onAskPharmacist,
              modifier = Modifier.fillMaxWidth(),
            )

            HeroProductHighlightsStrip(isDark = isDark)
          }
        }
      }
    }
    HorizontalDivider(thickness = 0.75.dp, color = colors.border.copy(alpha = if (isDark) 0.45f else 0.65f))
  }
}

@Composable
private fun HeroIntroSoftGlassCard(
  isDark: Boolean,
  isExpanded: Boolean = false,
  modifier: Modifier = Modifier,
  content: @Composable androidx.compose.foundation.layout.ColumnScope.() -> Unit,
) {
  val colors = ManoTheme.colors
  val shape = RoundedCornerShape(22.dp)
  val glassFill =
    Brush.linearGradient(
      colors =
        if (isDark) {
          listOf(
            colors.heroGlass.copy(alpha = 0.20f),
            colors.heroDeepMid.copy(alpha = 0.42f),
            colors.heroGlass.copy(alpha = 0.10f),
          )
        } else {
          listOf(
            colors.card.copy(alpha = 0.84f),
            colors.card.copy(alpha = 0.64f),
            colors.sage.container.copy(alpha = 0.56f),
          )
        },
    )
  val glassBorder =
    Brush.linearGradient(
      colors =
        if (isDark) {
          listOf(
            colors.heroGlassBorder.copy(alpha = 0.45f),
            colors.heroGlow.copy(alpha = 0.22f),
            colors.heroGlassBorder.copy(alpha = 0.18f),
          )
        } else {
          listOf(
            colors.card.copy(alpha = 0.95f),
            colors.sage.border.copy(alpha = 0.72f),
            colors.card.copy(alpha = 0.65f),
          )
        },
    )
  Box(
    modifier =
      modifier
        .fillMaxWidth()
        .clip(shape)
        .background(glassFill)
        .border(BorderStroke(1.dp, glassBorder), shape)
  ) {
    Column(
      modifier =
        Modifier
          .fillMaxWidth()
          .padding(
            horizontal = if (isExpanded) 24.dp else 18.dp,
            vertical = if (isExpanded) 20.dp else 16.dp,
          ),
      verticalArrangement = Arrangement.spacedBy(12.dp),
      content = content,
    )
  }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun HeroQuickActionStrip(
  isDark: Boolean,
  onOpenEmergencyGuide: () -> Unit,
  onAskPharmacist: () -> Unit,
  modifier: Modifier = Modifier,
) {
  val colors = ManoTheme.colors

  BoxWithConstraints(
    modifier = modifier.fillMaxWidth().padding(top = 4.dp),
  ) {
    when {
      maxWidth >= 420.dp -> {
        FlowRow(
          modifier = Modifier.fillMaxWidth(),
          horizontalArrangement = Arrangement.spacedBy(10.dp),
          verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
          HeroQuickPillButton(
            label = "راهنمای اورژانس",
            icon = Icons.Rounded.HealthAndSafety,
            iconContentDescription = "راهنمای فوری اورژانس",
            containerColor = colors.coral.container,
            borderColor = colors.coral.border,
            contentColor = colors.coral.accentInk,
            iconTint = colors.coral.accent,
            fontWeight = FontWeight.Bold,
            tag = "hero_quick_emergency_btn",
            onClick = onOpenEmergencyGuide,
          )
          HeroQuickPillButton(
            label = "مشاوره دارویی",
            icon = Icons.Rounded.LocalPharmacy,
            iconContentDescription = "مشاوره دارویی با داروساز",
            containerColor = colors.lavender.container,
            borderColor = colors.lavender.border,
            contentColor = colors.lavender.accentInk,
            iconTint = colors.lavender.accent,
            fontWeight = FontWeight.SemiBold,
            showTrailingChevron = true,
            tag = "hero_quick_pharmacist_btn",
            onClick = onAskPharmacist,
          )
        }
      }

      maxWidth >= 280.dp -> {
        Row(
          modifier = Modifier.fillMaxWidth().height(IntrinsicSize.Max),
          horizontalArrangement = Arrangement.spacedBy(10.dp),
        ) {
          HeroQuickPillButton(
            label = "راهنمای اورژانس",
            icon = Icons.Rounded.HealthAndSafety,
            iconContentDescription = "راهنمای فوری اورژانس",
            containerColor = colors.coral.container,
            borderColor = colors.coral.border,
            contentColor = colors.coral.accentInk,
            iconTint = colors.coral.accent,
            fontWeight = FontWeight.Bold,
            tag = "hero_quick_emergency_btn",
            fillWidth = true,
            onClick = onOpenEmergencyGuide,
            modifier = Modifier.weight(1f).fillMaxHeight(),
          )
          HeroQuickPillButton(
            label = "مشاوره دارویی",
            icon = Icons.Rounded.LocalPharmacy,
            iconContentDescription = "مشاوره دارویی با داروساز",
            containerColor = colors.lavender.container,
            borderColor = colors.lavender.border,
            contentColor = colors.lavender.accentInk,
            iconTint = colors.lavender.accent,
            fontWeight = FontWeight.SemiBold,
            showTrailingChevron = true,
            fillWidth = true,
            tag = "hero_quick_pharmacist_btn",
            onClick = onAskPharmacist,
            modifier = Modifier.weight(1f).fillMaxHeight(),
          )
        }
      }

      else -> {
        Column(
          modifier = Modifier.fillMaxWidth(),
          verticalArrangement = Arrangement.spacedBy(8.dp),
        ) {
          HeroQuickPillButton(
            label = "راهنمای اورژانس",
            icon = Icons.Rounded.HealthAndSafety,
            iconContentDescription = "راهنمای فوری اورژانس",
            containerColor = colors.coral.container,
            borderColor = colors.coral.border,
            contentColor = colors.coral.accentInk,
            iconTint = colors.coral.accent,
            fontWeight = FontWeight.Bold,
            fillWidth = true,
            tag = "hero_quick_emergency_btn",
            onClick = onOpenEmergencyGuide,
            modifier = Modifier.fillMaxWidth(),
          )
          HeroQuickPillButton(
            label = "مشاوره دارویی",
            icon = Icons.Rounded.LocalPharmacy,
            iconContentDescription = "مشاوره دارویی با داروساز",
            containerColor = colors.lavender.container,
            borderColor = colors.lavender.border,
            contentColor = colors.lavender.accentInk,
            iconTint = colors.lavender.accent,
            fontWeight = FontWeight.SemiBold,
            showTrailingChevron = true,
            fillWidth = true,
            tag = "hero_quick_pharmacist_btn",
            onClick = onAskPharmacist,
            modifier = Modifier.fillMaxWidth(),
          )
        }
      }
    }
  }
}

@Composable
private fun HeroQuickPillButton(
  label: String,
  icon: ImageVector,
  iconContentDescription: String,
  containerColor: Color,
  borderColor: Color,
  contentColor: Color,
  iconTint: Color,
  tag: String,
  onClick: () -> Unit,
  fontWeight: FontWeight = FontWeight.Bold,
  tabularNumerals: Boolean = false,
  showTrailingChevron: Boolean = false,
  fillWidth: Boolean = false,
  modifier: Modifier = Modifier,
) {
  val interactionSource = remember { MutableInteractionSource() }
  val haptics = LocalHapticFeedback.current
  val motion = rememberHomeCardMotionState(
    interactionSource = interactionSource,
    baseElevation = 0.dp,
    hoverElevationBoost = 3.dp,
    baseBorderWidth = 1.dp,
    hoverBorderWidth = 1.45.dp,
    hoverScale = 1.032f,
    pressScale = 0.962f,
    labelPrefix = tag,
  )
  val animatedBorder by animateColorAsState(
    targetValue = if (motion.isHovered || motion.isPressed) iconTint.copy(alpha = 0.65f) else borderColor,
    animationSpec = ManoMotion.DrawerColorSpec,
    label = "${tag}_border",
  )
  Surface(
    onClick = {
      haptics.performHapticFeedback(HapticFeedbackType.TextHandleMove)
      onClick()
    },
    interactionSource = interactionSource,
    shape = RoundedCornerShape(999.dp),
    color = containerColor,
    border = BorderStroke(motion.borderWidth, animatedBorder),
    shadowElevation = motion.shadowElevation,
    modifier =
      modifier
        .hoverable(interactionSource)
        .graphicsLayer {
          scaleX = motion.scale
          scaleY = motion.scale
          translationY = motion.translationYPx
        }
        .minimumInteractiveComponentSize()
        .testTag(tag),
  ) {
    Row(
      modifier =
        Modifier
          .then(if (fillWidth) Modifier.fillMaxWidth() else Modifier)
          .padding(horizontal = 14.dp, vertical = 10.dp),
      verticalAlignment = Alignment.CenterVertically,
      horizontalArrangement = Arrangement.spacedBy(8.dp, Alignment.CenterHorizontally),
    ) {
      Icon(
        imageVector = icon,
        contentDescription = iconContentDescription,
        tint = iconTint,
        modifier =
          Modifier
            .size(16.dp)
            .graphicsLayer {
              scaleX = motion.iconScale
              scaleY = motion.iconScale
              rotationZ = motion.iconRotationZ
            },
      )
      Text(
        text = label,
        style =
          MaterialTheme.typography.labelLarge.copy(
            fontSize = 13.5.sp,
            fontWeight = fontWeight,
            lineHeight = 20.sp,
            letterSpacing = 0.sp,
            fontFeatureSettings = if (tabularNumerals) "tnum" else null,
          ),
        color = contentColor,
        maxLines = 1,
        softWrap = false,
        overflow = TextOverflow.Ellipsis,
      )
      if (showTrailingChevron) {
        Icon(
          imageVector = Icons.AutoMirrored.Rounded.KeyboardArrowLeft,
          contentDescription = null,
          tint = iconTint,
          modifier =
            Modifier
              .size(15.dp)
              .graphicsLayer {
                translationX = motion.chevronShiftXPx
              },
        )
      }
    }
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
  val interactionSource = remember { MutableInteractionSource() }
  val haptics = LocalHapticFeedback.current
  val motion = rememberHomeCardMotionState(
    interactionSource = interactionSource,
    baseElevation = 0.dp,
    hoverElevationBoost = 6.dp,
    baseBorderWidth = 0.dp,
    hoverBorderWidth = 1.dp,
    hoverScale = 1.022f,
    pressScale = 0.966f,
    labelPrefix = "hero_primary_cta",
  )
  Surface(
    onClick = {
      haptics.performHapticFeedback(HapticFeedbackType.TextHandleMove)
      onClick()
    },
    interactionSource = interactionSource,
    shape = ManoComponentDefaults.ButtonShape,
    color = if (isDark) colors.heroOnDark else colors.sage.accent,
    contentColor = fg,
    shadowElevation = if (isDark) 0.dp else motion.shadowElevation,
    modifier =
      modifier
        .heightIn(min = 52.dp)
        .hoverable(interactionSource)
        .graphicsLayer {
          scaleX = motion.scale
          scaleY = motion.scale
          translationY = motion.translationYPx
        }
        .minimumInteractiveComponentSize()
        .testTag("home_menu_fever"),
  ) {
    Row(
      modifier = Modifier.padding(horizontal = 14.dp, vertical = 13.dp),
      verticalAlignment = Alignment.CenterVertically,
      horizontalArrangement = Arrangement.Center,
    ) {
      Box(
        modifier =
          Modifier
            .size(28.dp)
            .graphicsLayer {
              scaleX = motion.iconScale
              scaleY = motion.iconScale
              rotationZ = motion.iconRotationZ
            }
            .clip(RoundedCornerShape(9.dp))
            .background(fg.copy(alpha = if (motion.isHovered) 0.22f else 0.14f)),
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
        maxLines = 1,
        softWrap = false,
        overflow = TextOverflow.Ellipsis,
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
  val interactionSource = remember { MutableInteractionSource() }
  val haptics = LocalHapticFeedback.current
  val motion = rememberHomeCardMotionState(
    interactionSource = interactionSource,
    baseElevation = 0.dp,
    hoverElevationBoost = 5.dp,
    baseBorderWidth = 1.dp,
    hoverBorderWidth = 1.5.dp,
    hoverScale = 1.022f,
    pressScale = 0.966f,
    labelPrefix = "hero_secondary_cta",
  )
  val borderColor by animateColorAsState(
    targetValue =
      when {
        motion.isHovered || motion.isPressed -> iconTint
        isDark -> colors.heroGlassBorder
        else -> colors.sage.border
      },
    animationSpec = ManoMotion.DrawerColorSpec,
    label = "hero_secondary_border",
  )
  Surface(
    onClick = {
      haptics.performHapticFeedback(HapticFeedbackType.TextHandleMove)
      onClick()
    },
    interactionSource = interactionSource,
    shape = ManoComponentDefaults.ButtonShape,
    color = if (isDark) colors.heroGlass else colors.card.copy(alpha = if (motion.isHovered) 0.98f else 0.88f),
    contentColor = fg,
    border = BorderStroke(motion.borderWidth, borderColor),
    shadowElevation = if (isDark) 0.dp else motion.shadowElevation,
    modifier =
      modifier
        .heightIn(min = 52.dp)
        .hoverable(interactionSource)
        .graphicsLayer {
          scaleX = motion.scale
          scaleY = motion.scale
          translationY = motion.translationYPx
        }
        .minimumInteractiveComponentSize()
        .testTag("home_fever_dose_quick_card"),
  ) {
    Row(
      modifier = Modifier.padding(horizontal = 14.dp, vertical = 13.dp),
      verticalAlignment = Alignment.CenterVertically,
      horizontalArrangement = Arrangement.Center,
    ) {
      Box(
        modifier =
          Modifier
            .size(28.dp)
            .graphicsLayer {
              scaleX = motion.iconScale
              scaleY = motion.iconScale
              rotationZ = motion.iconRotationZ
            }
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
        maxLines = 1,
        softWrap = false,
        overflow = TextOverflow.Ellipsis,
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
  val textColor = if (isDark) colors.heroDeepStart else colors.onPrimary
  val interactionSource = remember { MutableInteractionSource() }
  val haptics = LocalHapticFeedback.current
  val motion = rememberHomeCardMotionState(
    interactionSource = interactionSource,
    baseElevation = if (isDark) 0.dp else 2.dp,
    hoverElevationBoost = 6.dp,
    hoverScale = 1.016f,
    pressScale = 0.974f,
    labelPrefix = "hero_pharmacist_cta",
  )
  Surface(
    onClick = {
      haptics.performHapticFeedback(HapticFeedbackType.TextHandleMove)
      onClick()
    },
    interactionSource = interactionSource,
    shape = ManoComponentDefaults.ButtonShape,
    color = containerColor,
    contentColor = textColor,
    shadowElevation = if (isDark) 0.dp else motion.shadowElevation,
    modifier =
      modifier
        .heightIn(min = 52.dp)
        .hoverable(interactionSource)
        .graphicsLayer {
          scaleX = motion.scale
          scaleY = motion.scale
          translationY = motion.translationYPx
        }
        .minimumInteractiveComponentSize()
        .testTag("home_pharmacist_hero_cta"),
  ) {
    Row(
      modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 13.dp),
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
              .graphicsLayer {
                scaleX = motion.iconScale
                scaleY = motion.iconScale
                rotationZ = motion.iconRotationZ
              }
              .clip(RoundedCornerShape(9.dp))
              .background(textColor.copy(alpha = if (motion.isHovered) 0.26f else 0.16f)),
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
          maxLines = 1,
          overflow = TextOverflow.Ellipsis,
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
          maxLines = 1,
        )
        Icon(
          imageVector = Icons.AutoMirrored.Rounded.KeyboardArrowLeft,
          contentDescription = null,
          modifier =
            Modifier
              .size(18.dp)
              .graphicsLayer {
                translationX = motion.chevronShiftXPx
              },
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
  val buttonTextColor = if (isDark) colors.heroDeepStart else colors.onPrimary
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
          .padding(horizontal = if (isExpanded) 24.dp else 16.dp, vertical = 16.dp),
    ) {
      Column(
        modifier = Modifier.fillMaxWidth(),
        verticalArrangement = Arrangement.spacedBy(12.dp),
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
        val spotInteraction = remember { MutableInteractionSource() }
        val haptics = LocalHapticFeedback.current
        val spotMotion = rememberHomeCardMotionState(
          interactionSource = spotInteraction,
          baseElevation = 0.dp,
          hoverElevationBoost = 6.dp,
          hoverScale = 1.016f,
          pressScale = 0.974f,
          labelPrefix = "home_spotlight_cta",
        )
        Surface(
          onClick = {
            haptics.performHapticFeedback(HapticFeedbackType.TextHandleMove)
            onAskPharmacist()
          },
          interactionSource = spotInteraction,
          shape = RoundedCornerShape(50),
          color = colors.lavender.accent,
          contentColor = buttonTextColor,
          shadowElevation = if (isDark) 0.dp else spotMotion.shadowElevation,
          modifier =
            Modifier
              .fillMaxWidth()
              .heightIn(min = 50.dp)
              .hoverable(spotInteraction)
              .graphicsLayer {
                scaleX = spotMotion.scale
                scaleY = spotMotion.scale
                translationY = spotMotion.translationYPx
              }
              .minimumInteractiveComponentSize()
              .testTag("home_pharmacist_spotlight_cta"),
        ) {
          Row(
            modifier = Modifier.fillMaxWidth().padding(horizontal = 20.dp, vertical = 13.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.Center,
          ) {
            Text(
              text = "شروع ارتباط با داروساز",
              style = MaterialTheme.typography.labelLarge,
              fontWeight = FontWeight.ExtraBold,
            )
            Spacer(Modifier.width(8.dp))
            Icon(
              imageVector = Icons.AutoMirrored.Rounded.KeyboardArrowLeft,
              contentDescription = null,
              modifier =
                Modifier
                  .size(18.dp)
                  .graphicsLayer {
                    translationX = spotMotion.chevronShiftXPx
                  },
            )
          }
        }
      }
    }
    HorizontalDivider(thickness = 0.75.dp, color = colors.lavender.border.copy(alpha = 0.75f))
  }
}

@Composable
private fun HeroProductHighlightsStrip(isDark: Boolean) {
  val colors = ManoTheme.colors
  val highlights = listOf(
    "ارزیابی علائم هشدار" to colors.coral.accent,
    "آموزش دوز تب‌بر" to colors.sage.accent,
    "راهنمای مکمل و بهداشت" to colors.gold.accent,
  )
  Row(
    modifier = Modifier.fillMaxWidth().testTag("home_product_highlights"),
    horizontalArrangement = Arrangement.spacedBy(8.dp),
  ) {
    highlights.forEach { (label, accent) ->
      val pillInteraction = remember(label) { MutableInteractionSource() }
      val pillMotion = rememberHomeCardMotionState(
        interactionSource = pillInteraction,
        baseElevation = 0.dp,
        hoverElevationBoost = 3.dp,
        baseBorderWidth = 0.75.dp,
        hoverBorderWidth = 1.25.dp,
        hoverScale = 1.032f,
        pressScale = 0.97f,
        labelPrefix = "hero_highlight_$label",
      )
      val pillBorder by animateColorAsState(
        targetValue =
          when {
            pillMotion.isHovered -> accent.copy(alpha = 0.68f)
            isDark -> colors.heroGlassBorder
            else -> colors.border.copy(alpha = 0.65f)
          },
        animationSpec = ManoMotion.DrawerColorSpec,
        label = "hero_highlight_border_$label",
      )
      Surface(
        shape = RoundedCornerShape(12.dp),
        color = if (isDark) colors.heroGlass else colors.card.copy(alpha = if (pillMotion.isHovered) 0.96f else 0.84f),
        border = BorderStroke(pillMotion.borderWidth, pillBorder),
        shadowElevation = if (isDark) 0.dp else pillMotion.shadowElevation,
        modifier =
          Modifier
            .weight(1f)
            .hoverable(pillInteraction)
            .graphicsLayer {
              scaleX = pillMotion.scale
              scaleY = pillMotion.scale
              translationY = pillMotion.translationYPx
            },
      ) {
        Row(
          modifier = Modifier.padding(horizontal = 8.dp, vertical = 8.dp),
          verticalAlignment = Alignment.CenterVertically,
          horizontalArrangement = Arrangement.Center,
        ) {
          Box(
            modifier =
              Modifier
                .size(6.dp)
                .graphicsLayer {
                  scaleX = pillMotion.iconScale
                  scaleY = pillMotion.iconScale
                }
                .clip(CircleShape)
                .background(accent),
          )
          Spacer(Modifier.width(5.dp))
          Text(
            text = label,
            style = MaterialTheme.typography.labelSmall,
            fontWeight = FontWeight.Bold,
            color = if (isDark) colors.heroOnDark else colors.ink,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
          )
        }
      }
    }
  }
}

@Composable
private fun ManoApothecaryToolboxCabinet(
  coreToolsCount: Int,
  moreToolsCount: Int,
  glyphs: Map<String, CatalogIconSpec>,
  isDark: Boolean,
  activeSheet: HomeToolboxSheet?,
  onOpenSheet: (HomeToolboxSheet) -> Unit,
  onOpenGlobalSearch: () -> Unit,
) {
  val colors = ManoTheme.colors
  Surface(
    shape = RoundedCornerShape(26.dp),
    color = colors.card,
    border = BorderStroke(1.dp, colors.border.copy(alpha = if (isDark) 0.72f else 0.90f)),
    shadowElevation = if (isDark) 0.dp else 4.dp,
    modifier = Modifier.fillMaxWidth().testTag("home_apothecary_toolbox"),
  ) {
    Column(
      modifier =
        Modifier
          .fillMaxWidth()
          .background(
            Brush.verticalGradient(
              colors = listOf(
                colors.sage.container.copy(alpha = if (isDark) 0.30f else 0.38f),
                colors.card,
                colors.card,
              ),
            ),
          )
          .padding(horizontal = 14.dp, vertical = 14.dp),
      verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
      // Tactile Cabinet Lid Handle Pill
      Box(
        modifier = Modifier.fillMaxWidth(),
        contentAlignment = Alignment.Center,
      ) {
        Box(
          modifier =
            Modifier
              .width(42.dp)
              .height(4.dp)
              .clip(CircleShape)
              .background(colors.sage.border.copy(alpha = if (isDark) 0.8f else 0.95f)),
        )
      }

      // Compact Cabinet Header + Search Action
      Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically,
      ) {
        Row(
          modifier = Modifier.weight(1f),
          verticalAlignment = Alignment.CenterVertically,
          horizontalArrangement = Arrangement.spacedBy(10.dp),
        ) {
          Surface(
            shape = RoundedCornerShape(13.dp),
            color = colors.sage.accent,
            shadowElevation = if (isDark) 0.dp else 2.dp,
            modifier = Modifier.size(38.dp),
          ) {
            Box(contentAlignment = Alignment.Center, modifier = Modifier.fillMaxSize()) {
              Icon(
                imageVector = Icons.Rounded.MedicalServices,
                contentDescription = null,
                tint = if (isDark) colors.heroDeepStart else colors.onPrimary,
                modifier = Modifier.size(20.dp),
              )
            }
          }
          Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
            Text(
              text = "جعبه ابزار مراقبت مانو",
              style = MaterialTheme.typography.titleMedium,
              fontWeight = FontWeight.ExtraBold,
              color = colors.ink,
              maxLines = 1,
              overflow = TextOverflow.Ellipsis,
            )
            Text(
              text = "دسته موردنظر را لمس کنید تا کشوی اختصاصی باز شود",
              style = MaterialTheme.typography.labelSmall,
              color = colors.muted,
              maxLines = 1,
              overflow = TextOverflow.Ellipsis,
            )
          }
        }
        Spacer(Modifier.width(8.dp))
        val searchInteraction = remember { MutableInteractionSource() }
        val haptics = LocalHapticFeedback.current
        val searchMotion = rememberHomeCardMotionState(
          interactionSource = searchInteraction,
          baseElevation = 0.dp,
          hoverElevationBoost = 3.dp,
          baseBorderWidth = 1.dp,
          hoverBorderWidth = 1.4.dp,
          hoverScale = 1.035f,
          pressScale = 0.96f,
          labelPrefix = "care_search_pill",
        )
        Surface(
          onClick = {
            haptics.performHapticFeedback(HapticFeedbackType.TextHandleMove)
            onOpenGlobalSearch()
          },
          interactionSource = searchInteraction,
          color = colors.sage.container,
          shape = ManoComponentDefaults.ButtonShape,
          border = BorderStroke(searchMotion.borderWidth, if (searchMotion.isHovered) colors.sage.accent else colors.sage.border),
          shadowElevation = searchMotion.shadowElevation,
          modifier =
            Modifier
              .hoverable(searchInteraction)
              .graphicsLayer {
                scaleX = searchMotion.scale
                scaleY = searchMotion.scale
                translationY = searchMotion.translationYPx
              }
              .minimumInteractiveComponentSize()
              .testTag("care_section_more"),
        ) {
          Row(
            modifier = Modifier.padding(horizontal = 12.dp, vertical = 9.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(5.dp),
          ) {
            Icon(
              imageVector = Icons.Rounded.Search,
              contentDescription = null,
              tint = colors.sage.accent,
              modifier =
                Modifier
                  .size(16.dp)
                  .graphicsLayer {
                    scaleX = searchMotion.iconScale
                    scaleY = searchMotion.iconScale
                    rotationZ = searchMotion.iconRotationZ
                  },
            )
            Text(
              text = "جست‌وجو",
              style = MaterialTheme.typography.labelMedium,
              fontWeight = FontWeight.Bold,
              color = colors.sage.accent,
            )
          }
        }
      }

      // 3 Sleek Closed-by-Default Horizontal Category Bars with Self-Explanatory Previews
      Column(
        modifier = Modifier.fillMaxWidth().testTag("home_specialized_strip"),
        verticalArrangement = Arrangement.spacedBy(8.dp),
      ) {
        // BAR 01: Core Care Tools
        ApothecaryCategoryBar(
          drawerNumber = "۰۱",
          titleFa = "ابزارهای کلیدی مراقبت",
          badgeFa = "${toPersianDigitsHome(coreToolsCount)} ابزار",
          previewTags = listOf("اسکنر شربت", "بانک دارو", "برنامه درمان", "واکسن"),
          family = colors.sage,
          isSelected = activeSheet == HomeToolboxSheet.CORE,
          leadingGlyph = glyphs["Stethoscope"],
          previewDrawables = emptyList(),
          onClick = { onOpenSheet(HomeToolboxSheet.CORE) },
          testTag = "home_drawer_core_toggle",
        )

        // BAR 02: Supplements & Hygiene Shelf (with live miniature 3D bottle preview stack!)
        ApothecaryCategoryBar(
          drawerNumber = "۰۲",
          titleFa = "قفسه مکمل‌ها و بهداشت کودک",
          badgeFa = "۵ مکمل",
          previewTags = listOf("ویتامین D3", "آهن", "زینک", "پروبیوتیک", "امگا-۳"),
          family = colors.gold,
          isSelected = activeSheet == HomeToolboxSheet.SUPPLEMENTS,
          leadingGlyph = glyphs["Droplets"],
          previewDrawables = SUPPLEMENT_3D_PREVIEW_RES_IDS,
          onClick = { onOpenSheet(HomeToolboxSheet.SUPPLEMENTS) },
          testTag = "home_drawer_supplements_toggle",
        )

        // BAR 03: Extended Guides & Specialist Tools
        ApothecaryCategoryBar(
          drawerNumber = "۰۳",
          titleFa = "سایر ابزارها و راهنماهای تخصصی",
          badgeFa = "${toPersianDigitsHome(moreToolsCount)} بخش",
          previewTags = listOf("رشد کودک", "تغذیه", "اطلس پوست", "پرسش متداول"),
          family = colors.lavender,
          isSelected = activeSheet == HomeToolboxSheet.MORE,
          leadingGlyph = glyphs["Scale"],
          previewDrawables = emptyList(),
          onClick = { onOpenSheet(HomeToolboxSheet.MORE) },
          testTag = "home_more_tools_toggle",
        )
      }
    }
  }
}

@Composable
private fun ApothecaryCategoryBar(
  drawerNumber: String,
  titleFa: String,
  badgeFa: String,
  previewTags: List<String>,
  family: ManoColorFamily,
  isSelected: Boolean,
  leadingGlyph: CatalogIconSpec?,
  previewDrawables: List<Int>,
  onClick: () -> Unit,
  testTag: String,
) {
  val colors = ManoTheme.colors
  val interactionSource = remember { MutableInteractionSource() }
  val haptics = LocalHapticFeedback.current
  val motion = rememberHomeCardMotionState(
    interactionSource = interactionSource,
    baseElevation = if (isSelected) 3.dp else 0.dp,
    hoverElevationBoost = 5.dp,
    baseBorderWidth = if (isSelected) 1.35.dp else 0.85.dp,
    hoverBorderWidth = 1.5.dp,
    hoverScale = 1.014f,
    pressScale = 0.978f,
    labelPrefix = "apothecary_bar",
  )
  val animatedBgColor by animateColorAsState(
    targetValue =
      when {
        isSelected -> family.container.copy(alpha = if (colors.isDark) 0.44f else 0.72f)
        motion.isHovered -> family.container.copy(alpha = if (colors.isDark) 0.24f else 0.36f)
        else -> colors.elevated
      },
    animationSpec = ManoMotion.DrawerColorSpec,
    label = "apothecary_bar_bg",
  )
  val animatedBorderColor by animateColorAsState(
    targetValue =
      when {
        isSelected || motion.isHovered -> family.accent
        else -> family.border.copy(alpha = if (colors.isDark) 0.55f else 0.72f)
      },
    animationSpec = ManoMotion.DrawerColorSpec,
    label = "apothecary_bar_border",
  )
  val chevronRotation by animateFloatAsState(
    targetValue = if (isSelected) -90f else 0f,
    animationSpec = ManoMotion.DrawerFloatSpring,
    label = "apothecary_bar_chevron_rot",
  )

  Surface(
    onClick = {
      haptics.performHapticFeedback(HapticFeedbackType.TextHandleMove)
      onClick()
    },
    interactionSource = interactionSource,
    shape = RoundedCornerShape(18.dp),
    color = animatedBgColor,
    border = BorderStroke(width = motion.borderWidth, color = animatedBorderColor),
    shadowElevation = if (colors.isDark) 0.dp else motion.shadowElevation,
    modifier =
      Modifier
        .fillMaxWidth()
        .hoverable(interactionSource)
        .graphicsLayer {
          scaleX = motion.scale
          scaleY = motion.scale
          translationY = motion.translationYPx
        }
        .minimumInteractiveComponentSize()
        .testTag(testTag),
  ) {
    Column(
      modifier =
        Modifier
          .fillMaxWidth()
          .animateContentSize(animationSpec = ManoMotion.DrawerSizeSpring)
          .padding(horizontal = 12.dp, vertical = 10.dp),
      verticalArrangement = Arrangement.spacedBy(8.dp),
    ) {
      Row(
        modifier = Modifier.fillMaxWidth(),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(10.dp),
      ) {
        // Sculpted Category Emblem with Number Badge
        Box(
          modifier =
            Modifier
              .size(40.dp)
              .graphicsLayer {
                scaleX = motion.iconScale
                scaleY = motion.iconScale
                rotationZ = motion.iconRotationZ
              },
          contentAlignment = Alignment.Center,
        ) {
          Surface(
            shape = RoundedCornerShape(13.dp),
            color = family.container,
            border = BorderStroke(0.75.dp, family.border),
            modifier = Modifier.fillMaxSize(),
          ) {
            Box(contentAlignment = Alignment.Center, modifier = Modifier.fillMaxSize()) {
              if (leadingGlyph != null) {
                CatalogCategoryIcon(leadingGlyph, Modifier.size(19.dp), tint = family.accent)
              } else {
                Text(
                  text = drawerNumber,
                  style = MaterialTheme.typography.labelLarge,
                  fontWeight = FontWeight.ExtraBold,
                  color = family.accentInk,
                )
              }
            }
          }
          Surface(
            shape = RoundedCornerShape(6.dp),
            color = family.accent,
            modifier = Modifier.align(Alignment.TopEnd).offset(x = 3.dp, y = (-3).dp),
          ) {
            Text(
              text = drawerNumber,
              style = MaterialTheme.typography.labelSmall,
              fontWeight = FontWeight.ExtraBold,
              color = if (colors.isDark) colors.heroDeepStart else colors.onPrimary,
              modifier = Modifier.padding(horizontal = 4.dp, vertical = 1.dp),
            )
          }
        }

        Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
          Text(
            text = titleFa,
            style = MaterialTheme.typography.titleSmall,
            fontWeight = FontWeight.ExtraBold,
            color = colors.ink,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
          )
          // Compact Capability Preview Row so the closed bar communicates everything inside
          Row(
            modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(5.dp),
          ) {
            if (previewDrawables.isNotEmpty()) {
              Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy((-6).dp),
              ) {
                previewDrawables.forEach { resId ->
                  Surface(
                    shape = RoundedCornerShape(8.dp),
                    border = BorderStroke(1.dp, colors.card),
                    modifier = Modifier.size(22.dp),
                  ) {
                    Image(
                      painter = painterResource(id = resId),
                      contentDescription = null,
                      contentScale = ContentScale.Crop,
                      modifier = Modifier.fillMaxSize(),
                    )
                  }
                }
              }
              Spacer(Modifier.width(3.dp))
            }
            previewTags.forEach { tag ->
              Surface(
                shape = RoundedCornerShape(7.dp),
                color = colors.card.copy(alpha = if (colors.isDark) 0.72f else 0.92f),
                border = BorderStroke(0.5.dp, colors.border.copy(alpha = 0.65f)),
              ) {
                Text(
                  text = tag,
                  style = MaterialTheme.typography.labelSmall,
                  fontWeight = FontWeight.Medium,
                  color = colors.muted,
                  modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp),
                  maxLines = 1,
                )
              }
            }
          }
        }

        Surface(
          shape = RoundedCornerShape(50),
          color = family.container,
          border = BorderStroke(0.75.dp, family.border),
        ) {
          Text(
            text = badgeFa,
            style = MaterialTheme.typography.labelSmall,
            fontWeight = FontWeight.Bold,
            color = family.accentInk,
            modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp),
            maxLines = 1,
          )
        }

        Box(
          modifier =
            Modifier
              .size(28.dp)
              .clip(CircleShape)
              .background(colors.card.copy(alpha = 0.90f)),
          contentAlignment = Alignment.Center,
        ) {
          Icon(
            imageVector = Icons.AutoMirrored.Rounded.KeyboardArrowLeft,
            contentDescription = "باز کردن کشوی $titleFa",
            tint = family.accent,
            modifier =
              Modifier
                .size(18.dp)
                .graphicsLayer {
                  rotationZ = chevronRotation
                  translationX = if (isSelected) motion.chevronShiftXPx - 2f else motion.chevronShiftXPx
                },
          )
        }
      }
    }
  }
}

@Composable
private fun CoreCareToolList(
  tools: List<HomeCareToolItem>,
  glyphs: Map<String, CatalogIconSpec>,
  onBeforeNavigate: () -> Unit = {},
) {
  BoxWithConstraints(modifier = Modifier.fillMaxWidth()) {
    val columns = if (maxWidth >= 520.dp) 3 else 2
    val rows = tools.chunked(columns)
    Column(
      modifier = Modifier.fillMaxWidth(),
      verticalArrangement = Arrangement.spacedBy(8.dp),
    ) {
      rows.forEach { rowTools ->
        Row(
          modifier = Modifier.fillMaxWidth().height(IntrinsicSize.Max),
          horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
          rowTools.forEach { tool ->
            PracticalCareToolCard(
              tool = tool.copy(onClick = { onBeforeNavigate(); tool.onClick() }),
              glyph = glyphs[tool.glyphKey],
              modifier = Modifier.weight(1f).fillMaxHeight(),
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
  onBeforeNavigate: () -> Unit = {},
) {
  CoreCareToolList(tools, glyphs, onBeforeNavigate = onBeforeNavigate)
}

@Composable
private fun PracticalCareToolCard(
  tool: HomeCareToolItem,
  glyph: CatalogIconSpec?,
  modifier: Modifier = Modifier,
) {
  val colors = ManoTheme.colors
  val isPharmacistTile = tool.testTag == "home_ask_pharmacist"
  val interactionSource = remember { MutableInteractionSource() }
  val haptics = LocalHapticFeedback.current
  val motion = rememberHomeCardMotionState(
    interactionSource = interactionSource,
    baseElevation = if (colors.isDark) 0.dp else 1.dp,
    hoverElevationBoost = 6.dp,
    baseBorderWidth = if (isPharmacistTile) 1.25.dp else 0.75.dp,
    hoverBorderWidth = 1.5.dp,
    hoverScale = 1.028f,
    pressScale = 0.964f,
    labelPrefix = tool.testTag,
  )
  val animatedCardBg by animateColorAsState(
    targetValue =
      when {
        isPharmacistTile && motion.isHovered -> colors.lavender.container.copy(alpha = if (colors.isDark) 0.90f else 1f)
        isPharmacistTile -> colors.lavender.container.copy(alpha = if (colors.isDark) 0.72f else 0.92f)
        motion.isHovered -> tool.family.container.copy(alpha = if (colors.isDark) 0.24f else 0.34f)
        else -> colors.card
      },
    animationSpec = ManoMotion.DrawerColorSpec,
    label = "${tool.testTag}_bg",
  )
  val animatedCardBorder by animateColorAsState(
    targetValue =
      when {
        motion.isHovered || motion.isPressed -> tool.family.accent
        isPharmacistTile -> colors.lavender.border
        else -> colors.border.copy(alpha = if (colors.isDark) 0.55f else 0.78f)
      },
    animationSpec = ManoMotion.DrawerColorSpec,
    label = "${tool.testTag}_border",
  )
  val chevronTint by animateColorAsState(
    targetValue = if (motion.isHovered || motion.isPressed) tool.family.accent else colors.muted.copy(alpha = 0.75f),
    animationSpec = ManoMotion.DrawerColorSpec,
    label = "${tool.testTag}_chevron_tint",
  )
  Surface(
    onClick = {
      haptics.performHapticFeedback(HapticFeedbackType.TextHandleMove)
      tool.onClick()
    },
    interactionSource = interactionSource,
    color = animatedCardBg,
    shape = RoundedCornerShape(16.dp),
    border = BorderStroke(width = motion.borderWidth, color = animatedCardBorder),
    shadowElevation = if (colors.isDark) 0.dp else motion.shadowElevation,
    modifier =
      modifier
        .heightIn(min = 96.dp)
        .hoverable(interactionSource)
        .graphicsLayer {
          scaleX = motion.scale
          scaleY = motion.scale
          translationY = motion.translationYPx
        }
        .minimumInteractiveComponentSize()
        .testTag(tool.testTag),
  ) {
    Column(
      modifier = Modifier.fillMaxWidth().padding(horizontal = 12.dp, vertical = 11.dp),
      verticalArrangement = Arrangement.spacedBy(7.dp),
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
          shadowElevation = if (colors.isDark) 0.dp else (if (motion.isHovered) 3.dp else 1.5.dp),
          modifier =
            Modifier
              .size(38.dp)
              .graphicsLayer {
                scaleX = motion.iconScale
                scaleY = motion.iconScale
                rotationZ = motion.iconRotationZ
              },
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
          tint = chevronTint,
          modifier =
            Modifier
              .size(16.dp)
              .graphicsLayer {
                translationX = motion.chevronShiftXPx
              },
        )
      }
      Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
        Text(
          text = tool.titleFa,
          style = MaterialTheme.typography.labelLarge,
          fontWeight = FontWeight.Bold,
          color = colors.ink,
          maxLines = 1,
          overflow = TextOverflow.Ellipsis,
        )
        Text(
          text = tool.subtitleFa,
          style = MaterialTheme.typography.labelSmall,
          color = colors.muted,
          maxLines = 2,
          overflow = TextOverflow.Ellipsis,
        )
      }
    }
  }
}

@Composable
internal fun FeverTimelineOverviewCard(
  snapshot: FeverDoseTimelineSnapshot,
  onOpenTimeline: () -> Unit,
  cardTestTag: String = "profile_fever_timeline_card",
) {
  val colors = ManoTheme.colors
  val cardShape = ManoComponentDefaults.CardShape
  val cardInteraction = remember { MutableInteractionSource() }
  val cardMotion = rememberHomeCardMotionState(
    interactionSource = cardInteraction,
    baseElevation = if (colors.isDark) 0.dp else 4.dp,
    hoverElevationBoost = 5.dp,
    baseBorderWidth = 1.dp,
    hoverBorderWidth = 1.4.dp,
    hoverScale = 1.008f,
    pressScale = 0.992f,
    labelPrefix = cardTestTag,
  )
  val cardBorderColor by animateColorAsState(
    targetValue =
      if (cardMotion.isHovered) colors.sage.accent.copy(alpha = 0.8f)
      else colors.sage.border.copy(alpha = if (colors.isDark) 0.72f else 0.88f),
    animationSpec = ManoMotion.DrawerColorSpec,
    label = "${cardTestTag}_border",
  )
  Surface(
    color = colors.card,
    shape = cardShape,
    border = BorderStroke(cardMotion.borderWidth, cardBorderColor),
    shadowElevation = if (colors.isDark) 0.dp else cardMotion.shadowElevation,
    modifier =
      Modifier
        .fillMaxWidth()
        .hoverable(cardInteraction)
        .graphicsLayer {
          scaleX = cardMotion.scale
          scaleY = cardMotion.scale
          translationY = cardMotion.translationYPx
        }
        .testTag(cardTestTag),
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
        modifier = Modifier.fillMaxWidth().height(IntrinsicSize.Max),
        horizontalArrangement = Arrangement.spacedBy(12.dp),
      ) {
        ManoButton(
          text = "ثبت دما",
          onClick = onOpenTimeline,
          variant = ManoButtonVariant.Primary,
          leadingIcon = Icons.Rounded.Add,
          contentPadding = PaddingValues(horizontal = 14.dp, vertical = 12.dp),
          modifier = Modifier.weight(1f).fillMaxHeight(),
          testTag = "home_timeline_add_temp_btn",
        )
        ManoButton(
          text = "ثبت نوبت دارو",
          onClick = onOpenTimeline,
          variant = ManoButtonVariant.Outlined,
          leadingIcon = Icons.Rounded.Medication,
          contentPadding = PaddingValues(horizontal = 14.dp, vertical = 12.dp),
          modifier = Modifier.weight(1f).fillMaxHeight(),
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
