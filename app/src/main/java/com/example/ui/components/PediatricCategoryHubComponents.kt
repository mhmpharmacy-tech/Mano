package com.example.ui.components

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowForward
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.Biotech
import androidx.compose.material.icons.rounded.CompareArrows
import androidx.compose.material.icons.rounded.LocalPharmacy
import androidx.compose.material.icons.rounded.Schedule
import androidx.compose.material.icons.rounded.Science
import androidx.compose.material.icons.rounded.Shield
import androidx.compose.material.icons.rounded.Verified
import androidx.compose.material.icons.rounded.WarningAmber
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.ui.theme.ManoTheme
import com.example.ui.theme.manoBorderColor
import com.example.ui.theme.manoCardSurface
import kotlinx.coroutines.launch

/**
 * Optional guide-specific educational details unified into [CategoryScienceBannerCard]
 * when rendered inside [DedicatedSupplementCategoryHubView] so parents read one cohesive
 * frosted-glass scientific card instead of separate repetitive boxes.
 */
data class UnifiedSupplementGuideDetails(
  val ageLabelFa: String,
  val recommendedDosageFa: String,
  val maxDoseTitleFa: String,
  val maxDoseFa: String,
  val commonInteractionsTitleFa: String,
  val commonInteractionsFa: String,
)

/**
 * Soft Frosted Glass Unified Scientific Education Banner rendered inside every dedicated
 * Supplement, Food Supplement (Cerelac / Gain Up), and Infant Formula category page.
 * Unifies the bespoke 3D character mascot, "این مکمل برای چه خوب است؟", physiological mechanism,
 * age & daily educational baseline, safety ceiling (UL), and key interactions into one airy,
 * luminous glassmorphic card without duplicate boxes.
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun CategoryScienceBannerCard(
  spec: CategoryScienceBannerSpec,
  unifiedGuideDetails: UnifiedSupplementGuideDetails? = null,
  modifier: Modifier = Modifier,
) {
  val colors = ManoTheme.colors
  val accent = spec.accentRole.resolveAccentColor()
  val glassBaseColor = colors.card.copy(alpha = 0.78f)
  val glassInnerColor = colors.card.copy(alpha = 0.84f)
  val glassRimBrush =
    Brush.linearGradient(
      colors =
        listOf(
          colors.onPrimary.copy(alpha = 0.85f),
          accent.copy(alpha = 0.34f),
          colors.onPrimary.copy(alpha = 0.48f),
        ),
    )

  Surface(
    color = Color.Transparent,
    shape = RoundedCornerShape(28.dp),
    border = BorderStroke(1.35.dp, glassRimBrush),
    shadowElevation = 2.dp,
    modifier =
      modifier
        .fillMaxWidth()
        .clip(RoundedCornerShape(28.dp))
        .testTag("category_science_banner_${spec.categoryId}"),
  ) {
    Box(
      modifier =
        Modifier
          .fillMaxWidth()
          .background(
            Brush.linearGradient(
              colors =
                listOf(
                  accent.copy(alpha = 0.16f),
                  glassBaseColor,
                  colors.cyan.container.copy(alpha = 0.24f),
                ),
            ),
          )
          .drawBehind {
            // Soft ambient pastel glass orbs behind the frosted panes
            drawCircle(
              brush =
                Brush.radialGradient(
                  colors = listOf(accent.copy(alpha = 0.26f), Color.Transparent),
                  center = Offset(size.width * 0.86f, size.height * 0.10f),
                  radius = size.width * 0.48f,
                ),
              radius = size.width * 0.48f,
              center = Offset(size.width * 0.86f, size.height * 0.10f),
            )
            drawCircle(
              brush =
                Brush.radialGradient(
                  colors = listOf(colors.cyan.accent.copy(alpha = 0.16f), Color.Transparent),
                  center = Offset(size.width * 0.14f, size.height * 0.84f),
                  radius = size.width * 0.46f,
                ),
              radius = size.width * 0.46f,
              center = Offset(size.width * 0.14f, size.height * 0.84f),
            )
          }
          .padding(16.dp),
    ) {
      Column(
        modifier = Modifier.fillMaxWidth(),
        verticalArrangement = Arrangement.spacedBy(12.dp),
      ) {
        // 1. Luminous Soft-Glass Hero Header: Floating 3D Character Portrait + Identity
        Row(
          modifier = Modifier.fillMaxWidth(),
          verticalAlignment = Alignment.CenterVertically,
          horizontalArrangement = Arrangement.spacedBy(13.dp),
        ) {
          val artTagModifier =
            if (unifiedGuideDetails != null) {
              Modifier
                .size(92.dp)
                .testTag("supplement_guide_sheet_photo_${spec.categoryId}")
            } else {
              Modifier
                .size(90.dp)
                .testTag("category_character_art_${spec.categoryId}")
            }

          Surface(
            shape = RoundedCornerShape(24.dp),
            color = colors.onPrimary.copy(alpha = 0.65f),
            border =
              BorderStroke(
                1.6.dp,
                Brush.linearGradient(
                  colors = listOf(colors.onPrimary.copy(alpha = 0.92f), accent.copy(alpha = 0.48f)),
                ),
              ),
            shadowElevation = 4.dp,
            modifier = artTagModifier,
          ) {
            Box(
              modifier =
                Modifier
                  .fillMaxSize()
                  .padding(3.dp)
                  .clip(RoundedCornerShape(21.dp))
                  .testTag("category_character_art_${spec.categoryId}"),
            ) {
              Image(
                painter = painterResource(id = spec.characterResId),
                contentDescription = "${spec.characterNameFa} — ${spec.titleFa}",
                contentScale = ContentScale.Crop,
                modifier = Modifier.fillMaxSize(),
              )
            }
          }

          Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(5.dp)) {
            FlowRow(
              horizontalArrangement = Arrangement.spacedBy(6.dp),
              verticalArrangement = Arrangement.spacedBy(4.dp),
            ) {
              Surface(
                color = colors.card.copy(alpha = 0.72f),
                shape = RoundedCornerShape(999.dp),
                border = BorderStroke(0.9.dp, accent.copy(alpha = 0.36f)),
              ) {
                Row(
                  modifier = Modifier.padding(horizontal = 9.dp, vertical = 3.dp),
                  verticalAlignment = Alignment.CenterVertically,
                  horizontalArrangement = Arrangement.spacedBy(4.dp),
                ) {
                  Icon(
                    imageVector = Icons.Rounded.AutoAwesome,
                    contentDescription = null,
                    tint = accent,
                    modifier = Modifier.size(13.dp),
                  )
                  Text(
                    text = "کاراکتر ${spec.characterNameFa} • بنر علمی",
                    style = MaterialTheme.typography.labelSmall,
                    fontWeight = FontWeight.ExtraBold,
                    color = accent,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                  )
                }
              }

              if (unifiedGuideDetails != null) {
                Surface(
                  color = colors.sage.container.copy(alpha = 0.72f),
                  shape = RoundedCornerShape(999.dp),
                  border = BorderStroke(0.85.dp, colors.sage.border),
                ) {
                  Text(
                    text = unifiedGuideDetails.ageLabelFa,
                    style = MaterialTheme.typography.labelSmall,
                    fontWeight = FontWeight.Bold,
                    color = colors.sage.accent,
                    maxLines = 1,
                    modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp),
                  )
                }
              }
            }

            Text(
              text = spec.titleFa,
              style = MaterialTheme.typography.titleMedium,
              fontWeight = FontWeight.ExtraBold,
              color = colors.ink,
            )
            Text(
              text = spec.characterTaglineFa,
              style = MaterialTheme.typography.bodySmall,
              color = colors.muted,
            )
          }
        }

        // 2. Unified Frosted Lead Glass Card: "What is this good for?" + Core Educational Dosage
        Surface(
          color = glassInnerColor,
          shape = RoundedCornerShape(20.dp),
          border =
            BorderStroke(
              1.dp,
              Brush.linearGradient(
                colors = listOf(colors.onPrimary.copy(alpha = 0.85f), accent.copy(alpha = 0.30f)),
              ),
            ),
          modifier =
            Modifier
              .fillMaxWidth()
              .then(
                if (unifiedGuideDetails != null) {
                  Modifier.testTag("supplement_guide_detail_sheet")
                } else {
                  Modifier
                },
              ),
        ) {
          Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Row(
              verticalAlignment = Alignment.CenterVertically,
              horizontalArrangement = Arrangement.spacedBy(7.dp),
            ) {
              Surface(
                color = accent.copy(alpha = 0.14f),
                shape = RoundedCornerShape(10.dp),
                modifier = Modifier.size(28.dp),
              ) {
                Box(contentAlignment = Alignment.Center) {
                  Icon(
                    imageVector = Icons.Rounded.Science,
                    contentDescription = null,
                    tint = accent,
                    modifier = Modifier.size(16.dp),
                  )
                }
              }
              Text(
                text = spec.whatIsItGoodForTitleFa,
                style = MaterialTheme.typography.labelLarge,
                fontWeight = FontWeight.ExtraBold,
                color = accent,
              )
            }
            Text(
              text = spec.whatIsItGoodForFa,
              style = MaterialTheme.typography.bodySmall,
              color = colors.ink,
            )

            if (unifiedGuideDetails != null && unifiedGuideDetails.recommendedDosageFa.isNotBlank()) {
              HorizontalDivider(color = accent.copy(alpha = 0.16f))
              Column(verticalArrangement = Arrangement.spacedBy(3.dp)) {
                Text(
                  text = "مقدار مصرف آموزشی پایه",
                  style = MaterialTheme.typography.labelMedium,
                  fontWeight = FontWeight.ExtraBold,
                  color = colors.ink,
                )
                Text(
                  text = unifiedGuideDetails.recommendedDosageFa,
                  style = MaterialTheme.typography.bodySmall,
                  color = colors.muted,
                )
              }
            }
          }
        }

        // 3. Unified Soft-Glass Scientific Pillar Tiles (Mechanism, Age Baseline, Safety Ceiling, Interactions)
        SoftGlassScienceTile(
          icon = Icons.Rounded.Biotech,
          titleFa = "مکانیسم علمی اثر در بدن کودک",
          bodyFa = spec.mechanismFa,
          accentColor = colors.cyan.accent,
          tintColor = colors.cyan.container.copy(alpha = 0.42f),
          borderColor = colors.cyan.border.copy(alpha = 0.78f),
        )

        SoftGlassScienceTile(
          icon = Icons.Rounded.Schedule,
          titleFa = "بازه سنی و نیاز علمی پایه",
          bodyFa = spec.ageAndDailyNeedFa,
          accentColor = colors.sage.accent,
          tintColor = colors.sage.container.copy(alpha = 0.42f),
          borderColor = colors.sage.border.copy(alpha = 0.78f),
        )

        SoftGlassScienceTile(
          icon = Icons.Rounded.Shield,
          titleFa = unifiedGuideDetails?.maxDoseTitleFa ?: "سقف ایمنی و خط قرمزها",
          bodyFa = unifiedGuideDetails?.maxDoseFa ?: spec.safetyCeilingFa,
          accentColor = colors.coral.accent,
          tintColor = colors.coral.container.copy(alpha = 0.42f),
          borderColor = colors.coral.border.copy(alpha = 0.80f),
          modifier =
            if (unifiedGuideDetails != null) {
              Modifier.testTag("supplement_guide_sheet_max_dose_card")
            } else {
              Modifier
            },
        )

        SoftGlassScienceTile(
          icon = Icons.Rounded.WarningAmber,
          titleFa = unifiedGuideDetails?.commonInteractionsTitleFa ?: "تداخل‌های رایج و نکات جذب",
          bodyFa = unifiedGuideDetails?.commonInteractionsFa ?: spec.keyInteractionsFa,
          accentColor = colors.gold.accentInk,
          tintColor = colors.gold.container.copy(alpha = 0.46f),
          borderColor = colors.gold.border.copy(alpha = 0.82f),
          modifier =
            if (unifiedGuideDetails != null) {
              Modifier.testTag("supplement_guide_sheet_interactions_card")
            } else {
              Modifier
            },
        )

        // 4. Frosted Scientific Evidence Strip
        Surface(
          color = colors.card.copy(alpha = 0.68f),
          shape = RoundedCornerShape(14.dp),
          border = BorderStroke(0.85.dp, colors.onPrimary.copy(alpha = 0.65f)),
          modifier = Modifier.fillMaxWidth(),
        ) {
          Row(
            modifier = Modifier.fillMaxWidth().padding(horizontal = 11.dp, vertical = 8.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(7.dp),
          ) {
            Icon(
              imageVector = Icons.Rounded.Verified,
              contentDescription = null,
              tint = colors.sage.accent,
              modifier = Modifier.size(16.dp),
            )
            Text(
              text = "مرجع علمی: ${spec.evidenceSourceFa} (آموزشی — جایگزین تجویز پزشک نیست)",
              style = MaterialTheme.typography.labelSmall,
              color = colors.muted,
            )
          }
        }
      }
    }
  }
}

@Composable
private fun SoftGlassScienceTile(
  icon: ImageVector,
  titleFa: String,
  bodyFa: String,
  accentColor: Color,
  tintColor: Color,
  borderColor: Color,
  modifier: Modifier = Modifier,
) {
  val colors = ManoTheme.colors
  Surface(
    color = colors.card.copy(alpha = 0.68f),
    shape = RoundedCornerShape(18.dp),
    border = BorderStroke(1.dp, borderColor),
    modifier = modifier.fillMaxWidth(),
  ) {
    Column(
      modifier =
        Modifier
          .fillMaxWidth()
          .background(
            Brush.horizontalGradient(
              colors = listOf(tintColor, colors.card.copy(alpha = 0.40f)),
            ),
          )
          .padding(12.dp),
      verticalArrangement = Arrangement.spacedBy(5.dp),
    ) {
      Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(7.dp),
      ) {
        Surface(
          color = accentColor.copy(alpha = 0.14f),
          shape = RoundedCornerShape(9.dp),
          modifier = Modifier.size(26.dp),
        ) {
          Box(contentAlignment = Alignment.Center) {
            Icon(
              imageVector = icon,
              contentDescription = null,
              tint = accentColor,
              modifier = Modifier.size(15.dp),
            )
          }
        }
        Text(
          text = titleFa,
          style = MaterialTheme.typography.labelMedium,
          fontWeight = FontWeight.ExtraBold,
          color = accentColor,
        )
      }
      Text(
        text = bodyFa,
        style = MaterialTheme.typography.bodySmall,
        color = colors.ink,
      )
    }
  }
}

/**
 * Dedicated full-screen Category Hub View opened when a parent selects any supplement category
 * (Vitamin D3, Iron, Zinc/Multi, Probiotic, Omega-3, or Food Supplements/Cerelac & Gain Up).
 * Includes:
 * 1. Top Scientific Education Banner with Character Mascot
 * 2. Core Indication, Dosage, Max Safe Dose, and Interactions cards (preserving testTags)
 * 3. Brand Info Cards for that exact category with one-tap "مقایسه این برند"
 * 4. Built-In Scoped Brand-to-Brand Comparator right inside the category page
 */
@Composable
fun DedicatedSupplementCategoryHubView(
  categoryId: String,
  titleFa: String,
  subtitleFa: String,
  ageLabelFa: String,
  photoResId: Int?,
  indicationTitleFa: String,
  indicationFa: String,
  recommendedDosageFa: String,
  maxDoseTitleFa: String,
  maxDoseFa: String,
  commonInteractionsTitleFa: String,
  commonInteractionsFa: String,
  howToUseTitleFa: String,
  howToUsePointsFa: List<String>,
  cautionPointsFa: List<String>,
  sourceLabelFa: String,
  accentRole: TopicAccentRole,
  childAgeMonths: Int?,
  onBack: () -> Unit,
  onAskPharmacist: (categoryId: String) -> Unit,
) {
  BackHandler(onBack = onBack)

  val colors = ManoTheme.colors
  val accent = accentRole.resolveAccentColor()
  val scienceBanner = remember(categoryId) { PediatricCategoryScienceAndFoodCatalog.scienceBannerFor(categoryId) }
  val usageGuide = remember(categoryId) { PediatricSupplementCatalog.forGuideId(categoryId) }
  val compareCategoryId = scienceBanner?.compareCategoryId
  var selectedCompareLeftId by rememberSaveable(categoryId) { mutableStateOf<String?>(null) }
  val scrollState = rememberScrollState()
  val coroutineScope = rememberCoroutineScope()

  Column(
    modifier =
      Modifier
        .fillMaxSize()
        .background(colors.background)
        .verticalScroll(scrollState)
        .padding(horizontal = 16.dp, vertical = 10.dp)
        .widthIn(max = 840.dp)
        .testTag("dedicated_category_hub_$categoryId"),
    verticalArrangement = Arrangement.spacedBy(12.dp),
  ) {
    // Top Back Navigation Bar
    Row(
      modifier = Modifier.fillMaxWidth(),
      verticalAlignment = Alignment.CenterVertically,
      horizontalArrangement = Arrangement.SpaceBetween,
    ) {
      Surface(
        onClick = onBack,
        color = colors.card,
        shape = RoundedCornerShape(14.dp),
        border = BorderStroke(1.dp, manoBorderColor()),
        modifier = Modifier.minimumInteractiveComponentSize().testTag("category_hub_back_btn"),
      ) {
        Row(
          modifier = Modifier.padding(horizontal = 12.dp, vertical = 9.dp),
          verticalAlignment = Alignment.CenterVertically,
          horizontalArrangement = Arrangement.spacedBy(6.dp),
        ) {
          Icon(
            imageVector = Icons.AutoMirrored.Rounded.ArrowForward,
            contentDescription = "بازگشت به فهرست دسته‌ها",
            tint = colors.ink,
            modifier = Modifier.size(18.dp),
          )
          Text(
            text = "بازگشت به دسته‌بندی‌ها",
            style = MaterialTheme.typography.labelLarge,
            fontWeight = FontWeight.Bold,
            color = colors.ink,
          )
        }
      }

      Surface(
        onClick = { onAskPharmacist("supplement") },
        color = colors.sage.accent,
        shape = RoundedCornerShape(14.dp),
        modifier = Modifier.minimumInteractiveComponentSize().testTag("category_hub_ask_pharmacist_btn"),
      ) {
        Row(
          modifier = Modifier.padding(horizontal = 11.dp, vertical = 9.dp),
          verticalAlignment = Alignment.CenterVertically,
          horizontalArrangement = Arrangement.spacedBy(5.dp),
        ) {
          Icon(
            imageVector = Icons.Rounded.LocalPharmacy,
            contentDescription = "سوال از داروساز",
            tint = colors.onPrimary,
            modifier = Modifier.size(16.dp),
          )
          Text(
            text = "مشورت داروساز",
            style = MaterialTheme.typography.labelMedium,
            fontWeight = FontWeight.Bold,
            color = colors.onPrimary,
          )
        }
      }
    }

    // 1. Unified Soft Frosted Glass Scientific Banner + Core Educational Info (zero duplication!)
    if (scienceBanner != null) {
      CategoryScienceBannerCard(
        spec = scienceBanner,
        unifiedGuideDetails =
          UnifiedSupplementGuideDetails(
            ageLabelFa = ageLabelFa,
            recommendedDosageFa = recommendedDosageFa,
            maxDoseTitleFa = maxDoseTitleFa,
            maxDoseFa = maxDoseFa,
            commonInteractionsTitleFa = commonInteractionsTitleFa,
            commonInteractionsFa = commonInteractionsFa,
          ),
      )
    } else {
      // Fallback for any category without a science banner spec
      Surface(
        color = manoCardSurface(),
        shape = RoundedCornerShape(20.dp),
        border = BorderStroke(1.dp, accent.copy(alpha = 0.25f)),
        modifier = Modifier.fillMaxWidth().testTag("supplement_guide_detail_sheet"),
      ) {
        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
          Text(
            text = "$titleFa ($ageLabelFa)",
            style = MaterialTheme.typography.titleSmall,
            fontWeight = FontWeight.ExtraBold,
            color = colors.ink,
          )
          Text(text = "$indicationTitleFa: $indicationFa", style = MaterialTheme.typography.bodySmall, color = colors.muted)
          Text(text = recommendedDosageFa, style = MaterialTheme.typography.bodySmall, color = colors.ink)
        }
      }
    }

    // 2. Optimal Timing & Pharmacy Brand Info Cards for this category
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
        childAgeMonths = childAgeMonths,
        onCompareVariant = { variant ->
          selectedCompareLeftId = variant.id
          coroutineScope.launch {
            scrollState.animateScrollTo(scrollState.maxValue)
          }
        },
      )
    }

    // 4. Built-In Brand-to-Brand Comparator Scoped to This Category
    if (compareCategoryId != null) {
      Column(
        modifier = Modifier.fillMaxWidth().testTag("category_hub_brand_comparator_$categoryId"),
        verticalArrangement = Arrangement.spacedBy(6.dp),
      ) {
        Row(
          verticalAlignment = Alignment.CenterVertically,
          horizontalArrangement = Arrangement.spacedBy(6.dp),
        ) {
          Icon(
            imageVector = Icons.Rounded.CompareArrows,
            contentDescription = null,
            tint = accent,
            modifier = Modifier.size(18.dp),
          )
          Text(
            text = "مقایسه برندهای این دسته با هم",
            style = MaterialTheme.typography.titleSmall,
            fontWeight = FontWeight.ExtraBold,
            color = colors.ink,
          )
        }
        IranianBrandComparatorCard(
          preferredCategoryId = compareCategoryId,
          preferredLeftVariantId = selectedCompareLeftId,
          lockedCategoryId = compareCategoryId,
        )
      }
    }

    // 5. Practical Usage & Cautions
    if (howToUsePointsFa.isNotEmpty() || cautionPointsFa.isNotEmpty()) {
      Surface(
        color = manoCardSurface(),
        shape = RoundedCornerShape(16.dp),
        border = BorderStroke(1.dp, manoBorderColor()),
        modifier = Modifier.fillMaxWidth(),
      ) {
        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
          Text(
            text = howToUseTitleFa,
            style = MaterialTheme.typography.titleSmall,
            fontWeight = FontWeight.Bold,
            color = colors.ink,
          )
          ClinicalBulletList(items = howToUsePointsFa)
          if (cautionPointsFa.isNotEmpty()) {
            HorizontalDivider(color = manoBorderColor())
            Text(
              text = "نکات احتیاطی کلیدی",
              style = MaterialTheme.typography.labelLarge,
              fontWeight = FontWeight.Bold,
              color = colors.coral.accent,
            )
            ClinicalBulletList(items = cautionPointsFa)
          }
          Text(
            text = "منبع: $sourceLabelFa • $subtitleFa",
            style = MaterialTheme.typography.labelSmall,
            color = colors.muted,
          )
        }
      }
    }

    Spacer(modifier = Modifier.height(16.dp))
  }
}

private enum class FoodSupplementSubFilter(val id: String, val labelFa: String) {
  ALL("all", "همه مکمل‌های غذایی (۶)"),
  CEREALS("cereals", "سرلاک و غلات کمکی (۶ ماه+)"),
  GROWTH_POWDERS("growth", "گین‌آپ و پدیاشور (وزن‌گیری ۱–۲ سال+)"),
}

/**
 * Reusable Food Supplements Hub (Cerelac, TrueVital, Gain Up Pediatric, PediaSure Complete)
 * embedded both as a dedicated tab in SupplementsHygieneScreen and inside NutritionAdvisorScreen.
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun FoodSupplementsHubSection(
  childAgeMonths: Int?,
  onAskPharmacist: (categoryId: String) -> Unit,
  modifier: Modifier = Modifier,
) {
  val colors = ManoTheme.colors
  val scienceBanner =
    remember {
      PediatricCategoryScienceAndFoodCatalog.scienceBannerFor("supp_food_cereal")!!
    }
  val fullCatalog = PediatricCategoryScienceAndFoodCatalog.FOOD_SUPPLEMENTS_CATALOG
  var subFilterId by rememberSaveable { mutableStateOf(FoodSupplementSubFilter.ALL.id) }
  var selectedCompareLeftId by rememberSaveable { mutableStateOf<String?>(null) }

  val filteredCatalog =
    remember(subFilterId) {
      val variants =
        when (subFilterId) {
          FoodSupplementSubFilter.CEREALS.id ->
            fullCatalog.variants.filter {
              it.id.contains("cerelac") || it.id.contains("truevital")
            }
          FoodSupplementSubFilter.GROWTH_POWDERS.id ->
            fullCatalog.variants.filter {
              it.id.contains("gainup") || it.id.contains("pediasure")
            }
          else -> fullCatalog.variants
        }
      fullCatalog.copy(variants = variants)
    }

  Column(
    modifier = modifier.fillMaxWidth().testTag("food_supplements_hub_section"),
    verticalArrangement = Arrangement.spacedBy(12.dp),
  ) {
    CategoryScienceBannerCard(spec = scienceBanner)

    // Deterministic pediatric age safety banners
    if (childAgeMonths != null && childAgeMonths < 6) {
      SeverityAlert(
        severity = AlertSeverity.DANGER,
        title = "قفل ایمنی زیر ۶ ماه: سرلاک و پودر مکمل غذایی مجاز نیست",
        body = "طبق دستورالعمل WHO و وزارت بهداشت، تا پایان ۶ ماهگی تغذیه صرفاً شیر مادر یا شیرخشک استاندارد است. اطلاعات زیر تنها برای آشنایی والدین پیش از شروع ۶ ماهگی نمایش داده می‌شود.",
        modifier = Modifier.testTag("food_supplements_under6m_alert"),
      )
    } else if (childAgeMonths != null && childAgeMonths < 12) {
      SeverityAlert(
        severity = AlertSeverity.CAUTION,
        title = "نکته ایمنی ۶ تا ۱۲ ماه: منع عسل و پودرهای وزن‌گیری بالای ۱ سال",
        body = "در این سن فقط غلات کمکی ساده (مثل سرلاک برنج یا حریره بادام با پایش حساسیت) قابل بررسی است؛ سرلاک حاوی عسل و پودرهای گین‌آپ/پدیاشور برای زیر ۱۲ ماه مجاز نیستند.",
        modifier = Modifier.testTag("food_supplements_under12m_alert"),
      )
    }

    // Sub-group Filter Chips (Cereals vs Gain Up / PediaSure)
    FlowRow(
      modifier = Modifier.fillMaxWidth(),
      horizontalArrangement = Arrangement.spacedBy(8.dp),
      verticalArrangement = Arrangement.spacedBy(8.dp),
    ) {
      FoodSupplementSubFilter.entries.forEach { filter ->
        val selected = subFilterId == filter.id
        Surface(
          onClick = { subFilterId = filter.id },
          color = if (selected) colors.gold.container else colors.card,
          shape = RoundedCornerShape(999.dp),
          border = BorderStroke(if (selected) 1.3.dp else 1.dp, if (selected) colors.gold.accent else manoBorderColor()),
          modifier = Modifier.minimumInteractiveComponentSize().testTag("food_filter_${filter.id}"),
        ) {
          Text(
            text = filter.labelFa,
            style = MaterialTheme.typography.labelMedium,
            fontWeight = if (selected) FontWeight.ExtraBold else FontWeight.SemiBold,
            color = if (selected) colors.gold.accentInk else colors.muted,
            modifier = Modifier.padding(horizontal = 12.dp, vertical = 9.dp),
          )
        }
      }
    }

    // Timing & Brand Cards
    PediatricSupplementTimingCard(
      timingHeadlineFa = fullCatalog.timingHeadlineFa,
      timingDetailsFa = fullCatalog.timingDetailsFa,
      accentColor = colors.gold.accent,
      testTagValue = "food_supplements_timing_card",
    )

    PediatricPharmacyProductVariantsCard(
      usageGuide = filteredCatalog,
      accentColor = colors.gold.accent,
      testTagValue = "food_supplements_variants_card",
      childAgeMonths = childAgeMonths,
      onCompareVariant = { variant -> selectedCompareLeftId = variant.id },
    )

    // Built-In Food Supplements Brand Comparator (Cerelac vs TrueVital vs Gain Up vs PediaSure)
    IranianBrandComparatorCard(
      preferredCategoryId = "cmp_food_cereal",
      preferredLeftVariantId = selectedCompareLeftId,
      lockedCategoryId = "cmp_food_cereal",
      modifier = Modifier.testTag("food_supplements_comparator_card"),
    )

    ManoButton(
      text = "پرسش از داروساز درباره انتخاب سرلاک یا گین‌آپ",
      onClick = { onAskPharmacist("nutrition") },
      variant = ManoButtonVariant.Secondary,
      fullWidth = true,
      leadingIcon = Icons.Rounded.LocalPharmacy,
      contentPadding = PaddingValues(horizontal = 14.dp, vertical = 12.dp),
      testTag = "food_supplements_ask_pharmacist_btn",
    )
  }
}

/**
 * Reusable Infant Formula Hub (Top Scientific Banner with Milk Cloud Character + Structured Stage
 * & Specialty Info Cards + Built-In Side-by-Side Brand Comparator) embedded both in the Formula
 * tab of SupplementsHygieneScreen and inside NutritionAdvisorScreen.
 */
@Composable
fun InfantFormulaHubAndComparatorSection(
  childAgeMonths: Int?,
  childAliasFa: String,
  onAskPharmacist: (categoryId: String) -> Unit,
  modifier: Modifier = Modifier,
) {
  val scienceBanner =
    remember {
      PediatricCategoryScienceAndFoodCatalog.scienceBannerFor("supp_formula")!!
    }

  Column(
    modifier = modifier.fillMaxWidth().testTag("infant_formula_hub_section"),
    verticalArrangement = Arrangement.spacedBy(12.dp),
  ) {
    CategoryScienceBannerCard(spec = scienceBanner)

    VerifiedInfantFormulaGuideCard(
      childAgeMonths = childAgeMonths,
      childAliasFa = childAliasFa,
    )

    IranianBrandComparatorCard(
      preferredCategoryId = "cmp_formula",
      lockedCategoryId = "cmp_formula",
      modifier = Modifier.testTag("infant_formula_comparator_card"),
    )

    ManoButton(
      text = "مشورت با داروساز درباره تفاوت شیرخشک‌ها",
      onClick = { onAskPharmacist("formula") },
      variant = ManoButtonVariant.Secondary,
      fullWidth = true,
      leadingIcon = Icons.Rounded.LocalPharmacy,
      contentPadding = PaddingValues(horizontal = 14.dp, vertical = 12.dp),
      testTag = "infant_formula_ask_pharmacist_btn",
    )
  }
}
