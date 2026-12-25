package com.example.ui.components

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.CompareArrows
import androidx.compose.material.icons.rounded.Science
import androidx.compose.material.icons.rounded.Verified
import androidx.compose.material.icons.rounded.WarningAmber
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
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.ui.theme.ManoTheme
import com.example.ui.theme.manoBorderColor
import com.example.ui.theme.manoCardSurface

/**
 * Interactive side-by-side comparator for popular Iranian pharmacy pediatric supplements and
 * baby hygiene products. Parents pick a category and compare exact per-dose ingredient tables,
 * dosage form, storage/cold-chain needs, and overlap/safety cautions across any two brands.
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun IranianBrandComparatorCard(
  preferredCategoryId: String? = null,
  preferredLeftVariantId: String? = null,
  showHygieneByDefault: Boolean = false,
  lockedCategoryId: String? = null,
  modifier: Modifier = Modifier,
  compareRequestId: Int = 0,
) {
  val categories = remember { PediatricSupplementCatalog.allCompareCategories() }
  val effectivePreferredId = lockedCategoryId ?: preferredCategoryId
  val defaultCategoryId =
    remember(effectivePreferredId, showHygieneByDefault) {
      effectivePreferredId
        ?: if (showHygieneByDefault) "cmp_diaper" else "cmp_iron"
    }

  var activeCategoryId by rememberSaveable(lockedCategoryId) { mutableStateOf(defaultCategoryId) }
  var leftVariantId by rememberSaveable(lockedCategoryId) { mutableStateOf("") }
  var rightVariantId by rememberSaveable(lockedCategoryId) { mutableStateOf("") }

  LaunchedEffect(effectivePreferredId, preferredLeftVariantId, compareRequestId) {
    if (!effectivePreferredId.isNullOrBlank()) {
      activeCategoryId = effectivePreferredId
      val cat = categories.firstOrNull { it.id == effectivePreferredId }
      if (cat != null && cat.variants.size >= 2) {
        val left = cat.variants.firstOrNull { it.id == preferredLeftVariantId } ?: cat.variants[0]
        val right = cat.variants.firstOrNull { it.id != left.id } ?: cat.variants[1]
        leftVariantId = left.id
        rightVariantId = right.id
      }
    }
  }

  val resolvedCategoryId = lockedCategoryId ?: activeCategoryId
  val activeCategory = categories.firstOrNull { it.id == resolvedCategoryId } ?: categories.first()
  val leftVariant =
    activeCategory.variants.firstOrNull { it.id == leftVariantId }
      ?: activeCategory.variants.first()
  val rightVariant =
    activeCategory.variants.firstOrNull { it.id == rightVariantId && it.id != leftVariant.id }
      ?: activeCategory.variants.firstOrNull { it.id != leftVariant.id }
      ?: leftVariant

  val primaryAccent = MaterialTheme.colorScheme.primary

  Surface(
    color = manoCardSurface(),
    shape = ManoComponentDefaults.CardShape,
    border = BorderStroke(1.dp, primaryAccent.copy(alpha = 0.28f)),
    shadowElevation = 0.dp,
    modifier = modifier.fillMaxWidth().testTag("iranian_brand_comparator_card"),
  ) {
    Column(
      modifier = Modifier.fillMaxWidth().padding(14.dp),
      verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
      // Header
      Row(
        modifier = Modifier.fillMaxWidth(),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(10.dp),
      ) {
        Surface(
          color = primaryAccent.copy(alpha = 0.14f),
          shape = RoundedCornerShape(12.dp),
          modifier = Modifier.size(40.dp),
        ) {
          Box(contentAlignment = Alignment.Center) {
            Icon(
              imageVector = Icons.Rounded.CompareArrows,
              contentDescription = null,
              tint = primaryAccent,
              modifier = Modifier.size(22.dp),
            )
          }
        }
        Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
          Text(
            text =
              if (lockedCategoryId != null) {
                "مقایسه برندهای ${activeCategory.labelFa}"
              } else {
                "مقایسه برندهای ایرانی مکمل، شیرخشک و بهداشت"
              },
            style = MaterialTheme.typography.titleMedium,
            fontWeight = FontWeight.ExtraBold,
            color = MaterialTheme.colorScheme.onSurface,
          )
          Text(
            text = "مقایسه دقیق ترکیبات هر وعده، شرایط نگهداری و هشدار هم‌پوشانی",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
          )
        }
      }

      // Horizontal Scrollable Category Pills (hidden when scoped inside a dedicated category hub)
      if (lockedCategoryId == null) {
        Row(
          modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()),
          horizontalArrangement = Arrangement.spacedBy(6.dp),
        ) {
          categories.forEach { cat ->
            val selected = cat.id == activeCategory.id
            val accent =
              if (cat.isHygiene) ManoTheme.colors.sage.accent else ManoTheme.colors.gold.accent
            Surface(
              onClick = {
                activeCategoryId = cat.id
                if (cat.variants.size >= 2) {
                  leftVariantId = cat.variants[0].id
                  rightVariantId = cat.variants[1].id
                }
              },
              color = if (selected) accent.copy(alpha = 0.16f) else MaterialTheme.colorScheme.surfaceContainerLow,
              shape = RoundedCornerShape(12.dp),
              border = BorderStroke(if (selected) 1.4.dp else 1.dp, if (selected) accent else manoBorderColor()),
              modifier = Modifier.minimumInteractiveComponentSize().testTag("compare_cat_${cat.id}"),
            ) {
              Text(
                text = cat.labelFa,
                style = MaterialTheme.typography.labelMedium,
                fontWeight = if (selected) FontWeight.Bold else FontWeight.Medium,
                color = if (selected) accent else MaterialTheme.colorScheme.onSurfaceVariant,
                modifier = Modifier.padding(horizontal = 11.dp, vertical = 8.dp),
                maxLines = 1,
              )
            }
          }
        }
      }

      // Brand A & Brand B Pickers
      Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        BrandSelectorStrip(
          titleFa = "برند اول (ستون راست):",
          variants = activeCategory.variants,
          selectedId = leftVariant.id,
          accentColor = primaryAccent,
          tagPrefix = "compare_left_",
          onSelect = { picked ->
            leftVariantId = picked.id
            if (rightVariantId == picked.id) {
              rightVariantId = activeCategory.variants.firstOrNull { it.id != picked.id }?.id.orEmpty()
            }
          },
        )
        BrandSelectorStrip(
          titleFa = "برند دوم (ستون چپ):",
          variants = activeCategory.variants,
          selectedId = rightVariant.id,
          accentColor = ManoTheme.colors.cyan.accent,
          tagPrefix = "compare_right_",
          onSelect = { picked ->
            rightVariantId = picked.id
            if (leftVariantId == picked.id) {
              leftVariantId = activeCategory.variants.firstOrNull { it.id != picked.id }?.id.orEmpty()
            }
          },
        )
      }

      HorizontalDivider(color = manoBorderColor())

      // Side-by-side Product Headers with 4:3 Studio Photos
      Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.spacedBy(8.dp),
      ) {
        CompareProductHeaderTile(
          variant = leftVariant,
          accentColor = primaryAccent,
          modifier = Modifier.weight(1f).testTag("compare_panel_left_${leftVariant.id}"),
        )
        CompareProductHeaderTile(
          variant = rightVariant,
          accentColor = ManoTheme.colors.cyan.accent,
          modifier = Modifier.weight(1f).testTag("compare_panel_right_${rightVariant.id}"),
        )
      }

      // Pure Elemental Per-mL Comparison Highlight + Concentration Mismatch Alert
      if (!leftVariant.elementalPerMlFa.isNullOrBlank() || !rightVariant.elementalPerMlFa.isNullOrBlank()) {
        val mismatchWarningFa = PediatricSupplementCatalog.detectConcentrationMismatchFa(leftVariant, rightVariant)
        Surface(
          color = ManoTheme.colors.cyan.container,
          shape = RoundedCornerShape(14.dp),
          border = BorderStroke(1.dp, ManoTheme.colors.cyan.border),
          modifier = Modifier.fillMaxWidth().testTag("compare_elemental_per_ml_card"),
        ) {
          Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
              Icon(
                imageVector = Icons.Rounded.Science,
                contentDescription = null,
                tint = ManoTheme.colors.cyan.accentInk,
                modifier = Modifier.size(16.dp),
              )
              Text(
                text = "مقایسه سریع ماده مؤثره خالص در هر ۱ میلی‌لیتر / واحد پایه",
                style = MaterialTheme.typography.labelMedium,
                fontWeight = FontWeight.ExtraBold,
                color = ManoTheme.colors.cyan.accentInk,
              )
            }
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
              Surface(
                color = manoCardSurface(),
                shape = RoundedCornerShape(10.dp),
                border = BorderStroke(1.dp, primaryAccent.copy(alpha = 0.25f)),
                modifier = Modifier.weight(1f),
              ) {
                Column(modifier = Modifier.padding(8.dp), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                  Text(
                    text = leftVariant.nameFa.substringBefore(" ("),
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                  )
                  Text(
                    text = leftVariant.elementalPerMlFa ?: leftVariant.servingUnitFa,
                    style = MaterialTheme.typography.labelMedium,
                    fontWeight = FontWeight.ExtraBold,
                    color = primaryAccent,
                  )
                }
              }
              Surface(
                color = manoCardSurface(),
                shape = RoundedCornerShape(10.dp),
                border = BorderStroke(1.dp, ManoTheme.colors.cyan.accent.copy(alpha = 0.28f)),
                modifier = Modifier.weight(1f),
              ) {
                Column(modifier = Modifier.padding(8.dp), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                  Text(
                    text = rightVariant.nameFa.substringBefore(" ("),
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                  )
                  Text(
                    text = rightVariant.elementalPerMlFa ?: rightVariant.servingUnitFa,
                    style = MaterialTheme.typography.labelMedium,
                    fontWeight = FontWeight.ExtraBold,
                    color = ManoTheme.colors.cyan.accentInk,
                  )
                }
              }
            }
            if (mismatchWarningFa != null) {
              Surface(
                color = ManoTheme.colors.gold.container,
                shape = RoundedCornerShape(10.dp),
                border = BorderStroke(1.dp, ManoTheme.colors.gold.border),
                modifier = Modifier.fillMaxWidth().testTag("compare_concentration_mismatch_banner"),
              ) {
                Row(
                  modifier = Modifier.padding(horizontal = 9.dp, vertical = 7.dp),
                  horizontalArrangement = Arrangement.spacedBy(6.dp),
                  verticalAlignment = Alignment.Top,
                ) {
                  Icon(
                    imageVector = Icons.Rounded.WarningAmber,
                    contentDescription = null,
                    tint = ManoTheme.colors.gold.accentInk,
                    modifier = Modifier.size(15.dp),
                  )
                  Text(
                    text = mismatchWarningFa,
                    style = MaterialTheme.typography.labelSmall,
                    fontWeight = FontWeight.Bold,
                    color = ManoTheme.colors.gold.accentInk,
                  )
                }
              }
            }
          }
        }
      }

      // Serving Unit & Ingredients Comparison
      Surface(
        color = MaterialTheme.colorScheme.surfaceContainerLow,
        shape = RoundedCornerShape(14.dp),
        border = BorderStroke(1.dp, manoBorderColor()),
        modifier = Modifier.fillMaxWidth().testTag("compare_ingredients_table"),
      ) {
        Column(modifier = Modifier.fillMaxWidth()) {
          Row(
            modifier =
              Modifier
                .fillMaxWidth()
                .background(primaryAccent.copy(alpha = 0.10f))
                .padding(horizontal = 10.dp, vertical = 7.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(6.dp),
          ) {
            Icon(
              imageVector = Icons.Rounded.Science,
              contentDescription = null,
              tint = primaryAccent,
              modifier = Modifier.size(16.dp),
            )
            Text(
              text = "مقایسه میزان مواد مؤثره / ترکیبات کلیدی",
              style = MaterialTheme.typography.labelMedium,
              fontWeight = FontWeight.ExtraBold,
              color = primaryAccent,
            )
          }

          Row(
            modifier = Modifier.fillMaxWidth().padding(10.dp),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
          ) {
            CompareIngredientsColumn(variant = leftVariant, modifier = Modifier.weight(1f))
            CompareIngredientsColumn(variant = rightVariant, modifier = Modifier.weight(1f))
          }
        }
      }

      // Structured Comparison Rows (Form/Age, Timing, Storage, Overlap Warning)
      CompareDetailRow(
        labelFa = "شکل دارویی و رده سنی",
        leftText = "${leftVariant.dosageFormFa}\n${leftVariant.ageRangeFa}",
        rightText = "${rightVariant.dosageFormFa}\n${rightVariant.ageRangeFa}",
      )
      CompareDetailRow(
        labelFa = "زمان و روتین مصرف",
        leftText = leftVariant.timingFa,
        rightText = rightVariant.timingFa,
      )
      CompareDetailRow(
        labelFa = "شرایط نگهداری و ایمنی",
        leftText = leftVariant.storageOrSafetyNoteFa,
        rightText = rightVariant.storageOrSafetyNoteFa,
      )

      if (!leftVariant.overlapWarningFa.isNullOrBlank() || !rightVariant.overlapWarningFa.isNullOrBlank()) {
        Surface(
          color = ManoTheme.colors.coral.container,
          shape = RoundedCornerShape(12.dp),
          border = BorderStroke(1.dp, ManoTheme.colors.coral.border),
          modifier = Modifier.fillMaxWidth(),
        ) {
          Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
              Icon(
                imageVector = Icons.Rounded.WarningAmber,
                contentDescription = null,
                tint = ManoTheme.colors.coral.accent,
                modifier = Modifier.size(16.dp),
              )
              Text(
                text = "هشدار هم‌پوشانی و احتیاط ایمنی",
                style = MaterialTheme.typography.labelMedium,
                fontWeight = FontWeight.ExtraBold,
                color = ManoTheme.colors.coral.accentInk,
              )
            }
            Row(
              modifier = Modifier.fillMaxWidth(),
              horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
              Text(
                text = leftVariant.overlapWarningFa ?: "بدون هشدار هم‌پوشانی خاص (برچسب بررسی شود).",
                style = MaterialTheme.typography.labelSmall,
                color = ManoTheme.colors.coral.accentInk,
                modifier = Modifier.weight(1f),
              )
              Text(
                text = rightVariant.overlapWarningFa ?: "بدون هشدار هم‌پوشانی خاص (برچسب بررسی شود).",
                style = MaterialTheme.typography.labelSmall,
                color = ManoTheme.colors.coral.accentInk,
                modifier = Modifier.weight(1f),
              )
            }
          }
        }
      }

      // Non-commercial clinical disclaimer
      Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(6.dp),
      ) {
        Icon(
          imageVector = Icons.Rounded.Verified,
          contentDescription = null,
          tint = primaryAccent,
          modifier = Modifier.size(15.dp),
        )
        Text(
          text = "مقایسه کاملاً غیرتجاری و آموزشی است؛ پیش از تغییر برند یا مقدار مصرف، برچسب سری ساخت روی جعبه را با داروساز یا پزشک کودک تطبیق دهید.",
          style = MaterialTheme.typography.labelSmall,
          color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
      }
    }
  }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun BrandSelectorStrip(
  titleFa: String,
  variants: List<PediatricPharmacyProductVariant>,
  selectedId: String,
  accentColor: androidx.compose.ui.graphics.Color,
  tagPrefix: String,
  onSelect: (PediatricPharmacyProductVariant) -> Unit,
) {
  Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
    Text(
      text = titleFa,
      style = MaterialTheme.typography.labelSmall,
      fontWeight = FontWeight.Bold,
      color = MaterialTheme.colorScheme.onSurfaceVariant,
    )
    FlowRow(
      horizontalArrangement = Arrangement.spacedBy(6.dp),
      verticalArrangement = Arrangement.spacedBy(6.dp),
    ) {
      variants.forEach { variant ->
        val selected = variant.id == selectedId
        val shortLabel = variant.nameFa.substringBefore(" (").take(26)
        Surface(
          onClick = { onSelect(variant) },
          color = if (selected) accentColor.copy(alpha = 0.16f) else manoCardSurface(),
          shape = RoundedCornerShape(10.dp),
          border = BorderStroke(if (selected) 1.4.dp else 1.dp, if (selected) accentColor else manoBorderColor()),
          modifier = Modifier.minimumInteractiveComponentSize().testTag("$tagPrefix${variant.id}"),
        ) {
          Text(
            text = shortLabel,
            style = MaterialTheme.typography.labelSmall,
            fontWeight = if (selected) FontWeight.Bold else FontWeight.Medium,
            color = if (selected) accentColor else MaterialTheme.colorScheme.onSurface,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
            modifier = Modifier.padding(horizontal = 9.dp, vertical = 6.dp),
          )
        }
      }
    }
  }
}

@Composable
private fun CompareProductHeaderTile(
  variant: PediatricPharmacyProductVariant,
  accentColor: androidx.compose.ui.graphics.Color,
  modifier: Modifier = Modifier,
) {
  Surface(
    color = MaterialTheme.colorScheme.surfaceContainerLow,
    shape = RoundedCornerShape(14.dp),
    border = BorderStroke(1.dp, accentColor.copy(alpha = 0.35f)),
    modifier = modifier,
  ) {
    Column(
      modifier = Modifier.padding(8.dp),
      verticalArrangement = Arrangement.spacedBy(6.dp),
    ) {
      Surface(
        color = androidx.compose.ui.graphics.Color.White,
        shape = RoundedCornerShape(10.dp),
        border = BorderStroke(1.dp, manoBorderColor()),
        modifier = Modifier.fillMaxWidth().aspectRatio(4f / 3f),
      ) {
        if (variant.photoResId != 0) {
          Image(
            painter = painterResource(id = variant.photoResId),
            contentDescription = variant.nameFa,
            contentScale = ContentScale.Fit,
            modifier = Modifier.fillMaxSize().padding(6.dp).clip(RoundedCornerShape(8.dp)),
          )
        } else {
          Text(
            text = "بدون تصویر بسته",
            style = MaterialTheme.typography.labelSmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            modifier = Modifier.padding(8.dp),
          )
        }
      }
      Text(
        text = variant.nameFa,
        style = MaterialTheme.typography.labelLarge,
        fontWeight = FontWeight.ExtraBold,
        color = MaterialTheme.colorScheme.onSurface,
        maxLines = 2,
        overflow = TextOverflow.Ellipsis,
      )
      Text(
        text = variant.brandMakerFa,
        style = MaterialTheme.typography.labelSmall,
        color = accentColor,
        maxLines = 1,
        overflow = TextOverflow.Ellipsis,
      )
    }
  }
}

@Composable
private fun CompareIngredientsColumn(
  variant: PediatricPharmacyProductVariant,
  modifier: Modifier = Modifier,
) {
  Column(
    modifier = modifier,
    verticalArrangement = Arrangement.spacedBy(6.dp),
  ) {
    Surface(
      color = ManoTheme.colors.cyan.container,
      shape = RoundedCornerShape(8.dp),
      modifier = Modifier.fillMaxWidth(),
    ) {
      Text(
        text = variant.servingUnitFa,
        style = MaterialTheme.typography.labelSmall,
        fontWeight = FontWeight.Bold,
        color = ManoTheme.colors.cyan.accentInk,
        modifier = Modifier.padding(horizontal = 7.dp, vertical = 4.dp),
      )
    }
    variant.ingredients.forEach { ing ->
      Surface(
        color = manoCardSurface(),
        shape = RoundedCornerShape(9.dp),
        border = BorderStroke(0.8.dp, manoBorderColor()),
        modifier = Modifier.fillMaxWidth(),
      ) {
        Column(modifier = Modifier.padding(7.dp), verticalArrangement = Arrangement.spacedBy(2.dp)) {
          Text(
            text = ing.nameFa,
            style = MaterialTheme.typography.labelSmall,
            fontWeight = FontWeight.Bold,
            color = MaterialTheme.colorScheme.onSurface,
          )
          Text(
            text = ing.amountPerDoseFa,
            style = MaterialTheme.typography.labelMedium,
            fontWeight = FontWeight.ExtraBold,
            color = MaterialTheme.colorScheme.primary,
          )
        }
      }
    }
  }
}

@Composable
private fun CompareDetailRow(
  labelFa: String,
  leftText: String,
  rightText: String,
) {
  Surface(
    color = manoCardSurface(),
    shape = RoundedCornerShape(12.dp),
    border = BorderStroke(1.dp, manoBorderColor()),
    modifier = Modifier.fillMaxWidth(),
  ) {
    Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
      Text(
        text = labelFa,
        style = MaterialTheme.typography.labelSmall,
        fontWeight = FontWeight.ExtraBold,
        color = MaterialTheme.colorScheme.primary,
      )
      Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.spacedBy(8.dp),
      ) {
        Text(
          text = leftText,
          style = MaterialTheme.typography.bodySmall,
          color = MaterialTheme.colorScheme.onSurface,
          modifier = Modifier.weight(1f),
        )
        Box(
          modifier =
            Modifier
              .width(1.dp)
              .height(36.dp)
              .background(manoBorderColor()),
        )
        Text(
          text = rightText,
          style = MaterialTheme.typography.bodySmall,
          color = MaterialTheme.colorScheme.onSurface,
          modifier = Modifier.weight(1f),
        )
      }
    }
  }
}
