package com.example.ui.components

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.animateContentSize
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.horizontalScroll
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
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.CompareArrows
import androidx.compose.material.icons.rounded.MenuBook
import androidx.compose.material.icons.rounded.Star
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
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.domain.util.PersianNormalizer
import com.example.ui.theme.ManoMotion
import com.example.ui.theme.ManoTheme
import com.example.ui.theme.manoBorderColor
import com.example.ui.theme.manoCardSurface

private val POPULAR_QUICK_CATEGORY_IDS =
  listOf(
    "supp_vit_ad_d3",
    "supp_iron",
    "supp_probiotic",
    "supp_zinc_multi",
    "supp_omega3",
    "supp_food_cereal",
  )

/**
 * Prominent top-of-screen Quick Showcase for the most popular pediatric supplements in Iranian
 * pharmacies, complete with bespoke 3D character mascots, clickable popular brand chips, and an
 * instant inline Brand Comparator panel right on the main Supplements screen.
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun PopularSupplementsQuickShowcase(
  onOpenCategoryHub: (categoryId: String) -> Unit,
  modifier: Modifier = Modifier,
) {
  val colors = ManoTheme.colors
  val popularItems =
    remember {
      POPULAR_QUICK_CATEGORY_IDS.mapNotNull { id ->
        val banner = PediatricCategoryScienceAndFoodCatalog.scienceBannerFor(id)
        val catalog = PediatricSupplementCatalog.forGuideId(id)
        if (banner != null && catalog != null) banner to catalog else null
      }
    }
  if (popularItems.isEmpty()) return

  var activeCompareCategoryId by rememberSaveable { mutableStateOf<String?>(null) }
  var activeCompareLeftVariantId by rememberSaveable { mutableStateOf<String?>(null) }

  val activePair =
    remember(activeCompareCategoryId, popularItems) {
      popularItems.firstOrNull { (banner, _) -> banner.compareCategoryId == activeCompareCategoryId }
    }

  Surface(
    color = manoCardSurface(),
    shape = RoundedCornerShape(22.dp),
    border = BorderStroke(1.dp, colors.gold.border),
    modifier = modifier.fillMaxWidth().testTag("popular_supplements_quick_showcase"),
  ) {
    Column(
      modifier =
        Modifier
          .fillMaxWidth()
          .animateContentSize(animationSpec = ManoMotion.DrawerSizeSpring)
          .background(
            Brush.verticalGradient(
              colors = listOf(colors.gold.container.copy(alpha = 0.42f), manoCardSurface()),
            )
          )
          .padding(vertical = 14.dp),
      verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
      // Header Row
      Row(
        modifier = Modifier.fillMaxWidth().padding(horizontal = 14.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.SpaceBetween,
      ) {
        Row(
          modifier = Modifier.weight(1f),
          verticalAlignment = Alignment.CenterVertically,
          horizontalArrangement = Arrangement.spacedBy(10.dp),
        ) {
          Surface(
            color = colors.gold.accent.copy(alpha = 0.16f),
            shape = RoundedCornerShape(13.dp),
            border = BorderStroke(1.dp, colors.gold.border),
            modifier = Modifier.size(40.dp),
          ) {
            Box(contentAlignment = Alignment.Center) {
              Icon(
                imageVector = Icons.Rounded.Star,
                contentDescription = null,
                tint = colors.gold.accentInk,
                modifier = Modifier.size(20.dp),
              )
            }
          }
          Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
            Text(
              text = "محبوب‌ترین مکمل‌های کودک",
              style = MaterialTheme.typography.titleMedium,
              fontWeight = FontWeight.ExtraBold,
              color = colors.ink,
              maxLines = 1,
              overflow = TextOverflow.Ellipsis,
            )
            Text(
              text = "نمایش سریع برندهای پرمصرف با مقایسه فوری کنارهم",
              style = MaterialTheme.typography.labelSmall,
              color = colors.muted,
              maxLines = 1,
              overflow = TextOverflow.Ellipsis,
            )
          }
        }

        Spacer(Modifier.width(8.dp))

        val isCompareOpen = activeCompareCategoryId != null
        val toggleBgColor by animateColorAsState(
          targetValue = if (isCompareOpen) colors.sage.accent else colors.sage.container,
          animationSpec = ManoMotion.DrawerColorSpec,
          label = "quick_toggle_bg",
        )
        val toggleBorderColor by animateColorAsState(
          targetValue = if (isCompareOpen) colors.sage.accent else colors.sage.border,
          animationSpec = ManoMotion.DrawerColorSpec,
          label = "quick_toggle_border",
        )
        val toggleIconRotation by animateFloatAsState(
          targetValue = if (isCompareOpen) 90f else 0f,
          animationSpec = ManoMotion.DrawerFloatSpring,
          label = "quick_toggle_rot",
        )
        Surface(
          onClick = {
            if (isCompareOpen) {
              activeCompareCategoryId = null
              activeCompareLeftVariantId = null
            } else {
              activeCompareCategoryId = popularItems.first().first.compareCategoryId
              activeCompareLeftVariantId = null
            }
          },
          color = toggleBgColor,
          shape = RoundedCornerShape(999.dp),
          border = BorderStroke(1.dp, toggleBorderColor),
          modifier = Modifier.minimumInteractiveComponentSize().testTag("quick_showcase_toggle_compare_btn"),
        ) {
          Row(
            modifier = Modifier.padding(horizontal = 11.dp, vertical = 8.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(5.dp),
          ) {
            Icon(
              imageVector = if (isCompareOpen) Icons.Rounded.Close else Icons.Rounded.CompareArrows,
              contentDescription = if (isCompareOpen) "بستن مقایسه سریع" else "مقایسه سریع برندها",
              tint = if (isCompareOpen) colors.onPrimary else colors.sage.accentInk,
              modifier = Modifier.size(15.dp).graphicsLayer { rotationZ = toggleIconRotation },
            )
            Text(
              text = if (isCompareOpen) "بستن" else "مقایسه سریع",
              style = MaterialTheme.typography.labelSmall,
              fontWeight = FontWeight.ExtraBold,
              color = if (isCompareOpen) colors.onPrimary else colors.sage.accentInk,
            )
          }
        }
      }

      // Horizontal Carousel of Popular Supplements
      LazyRow(
        contentPadding = PaddingValues(horizontal = 14.dp),
        horizontalArrangement = Arrangement.spacedBy(10.dp),
        modifier = Modifier.fillMaxWidth().testTag("popular_supplements_quick_carousel"),
      ) {
        items(popularItems, key = { (banner, _) -> banner.categoryId }) { (banner, catalog) ->
          val accent = banner.accentRole.resolveAccentColor()
          val isComparingThis = activeCompareCategoryId != null && activeCompareCategoryId == banner.compareCategoryId
          val brandCountFa = PersianNormalizer.toPersianDigits(catalog.variants.size.toString())
          val cardBorderColor by animateColorAsState(
            targetValue = if (isComparingThis) accent else manoBorderColor(),
            animationSpec = ManoMotion.DrawerColorSpec,
            label = "quick_card_border_${banner.categoryId}",
          )
          val cardScale by animateFloatAsState(
            targetValue = if (isComparingThis) 1.015f else 1f,
            animationSpec = ManoMotion.DrawerFloatSpring,
            label = "quick_card_scale_${banner.categoryId}",
          )

          Surface(
            color = colors.card,
            shape = RoundedCornerShape(18.dp),
            border =
              BorderStroke(
                width = if (isComparingThis) 1.7.dp else 1.dp,
                color = cardBorderColor,
              ),
            modifier =
              Modifier
                .width(268.dp)
                .graphicsLayer {
                  scaleX = cardScale
                  scaleY = cardScale
                }
                .testTag("quick_popular_card_${banner.categoryId}"),
          ) {
            Column(
              modifier = Modifier.fillMaxWidth().padding(12.dp),
              verticalArrangement = Arrangement.spacedBy(9.dp),
            ) {
              // Top Character + Title
              Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(10.dp),
              ) {
                Surface(
                  color = accent.copy(alpha = 0.14f),
                  shape = RoundedCornerShape(16.dp),
                  border = BorderStroke(1.2.dp, accent.copy(alpha = 0.4f)),
                  modifier = Modifier.size(62.dp),
                ) {
                  Image(
                    painter = painterResource(id = banner.characterResId),
                    contentDescription = "${banner.characterNameFa} — ${banner.titleFa}",
                    contentScale = ContentScale.Crop,
                    modifier = Modifier.fillMaxSize().clip(RoundedCornerShape(16.dp)),
                  )
                }

                Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(3.dp)) {
                  Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(5.dp),
                  ) {
                    Surface(
                      color = accent.copy(alpha = 0.14f),
                      shape = RoundedCornerShape(999.dp),
                    ) {
                      Row(
                        modifier = Modifier.padding(horizontal = 7.dp, vertical = 2.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(3.dp),
                      ) {
                        Icon(
                          imageVector = Icons.Rounded.AutoAwesome,
                          contentDescription = null,
                          tint = accent,
                          modifier = Modifier.size(11.dp),
                        )
                        Text(
                          text = banner.characterNameFa,
                          style = MaterialTheme.typography.labelSmall,
                          fontWeight = FontWeight.ExtraBold,
                          color = accent,
                          maxLines = 1,
                        )
                      }
                    }
                    Text(
                      text = "$brandCountFa برند",
                      style = MaterialTheme.typography.labelSmall,
                      fontWeight = FontWeight.Bold,
                      color = colors.muted,
                      maxLines = 1,
                    )
                  }

                  Text(
                    text = banner.titleFa,
                    style = MaterialTheme.typography.titleSmall,
                    fontWeight = FontWeight.ExtraBold,
                    color = colors.ink,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                  )
                  Text(
                    text = banner.characterTaglineFa,
                    style = MaterialTheme.typography.labelSmall,
                    color = colors.muted,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                  )
                }
              }

              // Clickable Popular Pharmacy Brand Chips (tapping any chip pre-selects it in comparator!)
              FlowRow(
                horizontalArrangement = Arrangement.spacedBy(5.dp),
                verticalArrangement = Arrangement.spacedBy(5.dp),
                modifier = Modifier.fillMaxWidth(),
              ) {
                catalog.variants.take(3).forEach { variant ->
                  val shortBrand = variant.nameFa.substringBefore("(").trim()
                  val chipSelected = isComparingThis && activeCompareLeftVariantId == variant.id
                  Surface(
                    onClick = {
                      activeCompareCategoryId = banner.compareCategoryId
                      activeCompareLeftVariantId = variant.id
                    },
                    color = if (chipSelected) accent.copy(alpha = 0.18f) else MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.55f),
                    shape = RoundedCornerShape(9.dp),
                    border = BorderStroke(0.85.dp, if (chipSelected) accent else manoBorderColor()),
                    modifier = Modifier.testTag("quick_brand_chip_${variant.id}"),
                  ) {
                    Text(
                      text = shortBrand,
                      style = MaterialTheme.typography.labelSmall,
                      fontWeight = if (chipSelected) FontWeight.ExtraBold else FontWeight.SemiBold,
                      color = if (chipSelected) accent else colors.ink,
                      maxLines = 1,
                      overflow = TextOverflow.Ellipsis,
                      modifier = Modifier.padding(horizontal = 8.dp, vertical = 5.dp),
                    )
                  }
                }
              }

              // Action Row: Compare Brands vs Scientific Category Page
              Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(6.dp),
              ) {
                Surface(
                  onClick = {
                    if (isComparingThis && activeCompareLeftVariantId == null) {
                      activeCompareCategoryId = null
                    } else {
                      activeCompareCategoryId = banner.compareCategoryId
                      activeCompareLeftVariantId = null
                    }
                  },
                  color = if (isComparingThis) accent else accent.copy(alpha = 0.14f),
                  shape = RoundedCornerShape(12.dp),
                  border = BorderStroke(1.dp, accent.copy(alpha = 0.45f)),
                  modifier =
                    Modifier
                      .weight(1.15f)
                      .minimumInteractiveComponentSize()
                      .testTag("quick_compare_btn_${banner.categoryId}"),
                ) {
                  Row(
                    modifier = Modifier.padding(horizontal = 8.dp, vertical = 9.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(4.dp, Alignment.CenterHorizontally),
                  ) {
                    Icon(
                      imageVector = Icons.Rounded.CompareArrows,
                      contentDescription = "مقایسه برندهای ${banner.titleFa}",
                      tint = if (isComparingThis) colors.onPrimary else accent,
                      modifier = Modifier.size(15.dp),
                    )
                    Text(
                      text = if (isComparingThis) "در حال مقایسه" else "مقایسه برندها",
                      style = MaterialTheme.typography.labelSmall,
                      fontWeight = FontWeight.ExtraBold,
                      color = if (isComparingThis) colors.onPrimary else accent,
                      maxLines = 1,
                      overflow = TextOverflow.Ellipsis,
                    )
                  }
                }

                Surface(
                  onClick = { onOpenCategoryHub(banner.categoryId) },
                  color = colors.card,
                  shape = RoundedCornerShape(12.dp),
                  border = BorderStroke(1.dp, manoBorderColor()),
                  modifier =
                    Modifier
                      .weight(0.85f)
                      .minimumInteractiveComponentSize()
                      .testTag("quick_hub_btn_${banner.categoryId}"),
                ) {
                  Row(
                    modifier = Modifier.padding(horizontal = 8.dp, vertical = 9.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(4.dp, Alignment.CenterHorizontally),
                  ) {
                    Icon(
                      imageVector = Icons.Rounded.MenuBook,
                      contentDescription = "صفحه علمی ${banner.titleFa}",
                      tint = colors.muted,
                      modifier = Modifier.size(14.dp),
                    )
                    Text(
                      text = "صفحه دسته",
                      style = MaterialTheme.typography.labelSmall,
                      fontWeight = FontWeight.Bold,
                      color = colors.ink,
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

      // Expandable Inline Quick Brand Comparator Panel with M3 Spring Drawer Motion
      AnimatedVisibility(
        visible = activePair != null,
        enter = ManoMotion.drawerExpandEnter(),
        exit = ManoMotion.drawerCollapseExit(),
      ) {
        activePair?.let { (activeBanner, _) ->
          val activeAccent = activeBanner.accentRole.resolveAccentColor()
          Column(
            modifier =
              Modifier
                .fillMaxWidth()
                .padding(horizontal = 12.dp)
                .testTag("quick_popular_comparator_panel"),
            verticalArrangement = Arrangement.spacedBy(10.dp),
          ) {
            HorizontalDivider(color = colors.gold.border.copy(alpha = 0.7f))

            Row(
              modifier = Modifier.fillMaxWidth(),
              verticalAlignment = Alignment.CenterVertically,
              horizontalArrangement = Arrangement.SpaceBetween,
            ) {
              Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                modifier = Modifier.weight(1f),
              ) {
                Image(
                  painter = painterResource(id = activeBanner.characterResId),
                  contentDescription = activeBanner.characterNameFa,
                  contentScale = ContentScale.Crop,
                  modifier = Modifier.size(34.dp).clip(RoundedCornerShape(10.dp)),
                )
                Column {
                  Text(
                    text = "مقایسه سریع برندهای ${activeBanner.titleFa}",
                    style = MaterialTheme.typography.labelLarge,
                    fontWeight = FontWeight.ExtraBold,
                    color = colors.ink,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                  )
                  Text(
                    text = "ترکیبات هر دوز، سن مجاز و تداخل دو برند کنارهم",
                    style = MaterialTheme.typography.labelSmall,
                    color = colors.muted,
                  )
                }
              }

              Surface(
                onClick = {
                  activeCompareCategoryId = null
                  activeCompareLeftVariantId = null
                },
                color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.55f),
                shape = RoundedCornerShape(10.dp),
                modifier = Modifier.minimumInteractiveComponentSize().testTag("quick_compare_close_btn"),
              ) {
                Box(contentAlignment = Alignment.Center, modifier = Modifier.padding(8.dp)) {
                  Icon(
                    imageVector = Icons.Rounded.Close,
                    contentDescription = "بستن پنل مقایسه سریع",
                    tint = colors.muted,
                    modifier = Modifier.size(16.dp),
                  )
                }
              }
            }

            // Quick Category Switcher Strip inside comparator panel
            Row(
              modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()),
              horizontalArrangement = Arrangement.spacedBy(6.dp),
            ) {
              popularItems.forEach { (banner, _) ->
                val selected = banner.compareCategoryId == activeCompareCategoryId
                val pillAccent = banner.accentRole.resolveAccentColor()
                Surface(
                  onClick = {
                    activeCompareCategoryId = banner.compareCategoryId
                    activeCompareLeftVariantId = null
                  },
                  color = if (selected) pillAccent.copy(alpha = 0.16f) else colors.card,
                  shape = RoundedCornerShape(999.dp),
                  border = BorderStroke(if (selected) 1.3.dp else 0.9.dp, if (selected) pillAccent else manoBorderColor()),
                  modifier = Modifier.minimumInteractiveComponentSize().testTag("quick_compare_cat_pill_${banner.categoryId}"),
                ) {
                  Text(
                    text = banner.characterNameFa,
                    style = MaterialTheme.typography.labelSmall,
                    fontWeight = if (selected) FontWeight.ExtraBold else FontWeight.Medium,
                    color = if (selected) pillAccent else colors.muted,
                    modifier = Modifier.padding(horizontal = 11.dp, vertical = 7.dp),
                  )
                }
              }
            }

            IranianBrandComparatorCard(
              preferredCategoryId = activeBanner.compareCategoryId,
              preferredLeftVariantId = activeCompareLeftVariantId,
              lockedCategoryId = activeBanner.compareCategoryId,
              modifier = Modifier.testTag("quick_popular_comparator_card"),
            )

            ManoButton(
              text = "مشاهده بنر علمی و همه برندهای ${activeBanner.titleFa}",
              onClick = { onOpenCategoryHub(activeBanner.categoryId) },
              variant = ManoButtonVariant.Tonal,
              fullWidth = true,
              leadingIcon = Icons.Rounded.MenuBook,
              contentPadding = PaddingValues(horizontal = 12.dp, vertical = 10.dp),
              testTag = "quick_compare_open_full_hub_btn",
            )
          }
        }
      }
    }
  }
}
