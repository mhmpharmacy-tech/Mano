package com.example.ui.components

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.animation.expandVertically
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkVertically
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.CompareArrows
import androidx.compose.material.icons.rounded.ExpandMore
import androidx.compose.material.icons.rounded.Science
import androidx.compose.material.icons.rounded.Shield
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
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.ui.theme.ManoMotion
import com.example.ui.theme.ManoTheme
import com.example.ui.theme.manoBorderColor
import com.example.ui.theme.manoCardSurface

enum class UnifiedComparisonTab(
  val id: String,
  val labelFa: String,
  val icon: ImageVector,
) {
  BRANDS("brands", "برندهای ایرانی", Icons.Rounded.CompareArrows),
  IRON_D3("iron_d3", "آهن و D3", Icons.Rounded.Shield),
  SCIENTIFIC("scientific", "علمی تب‌بر", Icons.Rounded.Science),
}

/**
 * Single collapsible, tabbed comparison hub uniting Iranian brand comparisons,
 * the age-aware Iron/Vitamin D3 interaction comparator, and scientific antipyretic
 * concentration guidance. Collapses by default to keep parent screens compact.
 */
@Composable
fun UnifiedComparisonHub(
  childAgeMonths: Int?,
  childAliasFa: String,
  onNavigateAskPharmacist: (categoryId: String) -> Unit,
  preferredCategoryId: String? = null,
  preferredLeftVariantId: String? = null,
  showHygieneByDefault: Boolean = false,
  initialTab: UnifiedComparisonTab = UnifiedComparisonTab.BRANDS,
  defaultExpanded: Boolean = false,
  modifier: Modifier = Modifier,
  compareRequestId: Int = 0,
) {
  val hasPreferredVariant = !preferredCategoryId.isNullOrBlank() || !preferredLeftVariantId.isNullOrBlank()
  var isExpanded by rememberSaveable { mutableStateOf(defaultExpanded || hasPreferredVariant) }
  var activeTabId by rememberSaveable { mutableStateOf(initialTab.id) }

  // Open automatically to the Brands tab whenever a user triggers compare on a specific variant.
  LaunchedEffect(preferredCategoryId, preferredLeftVariantId, compareRequestId) {
    if (hasPreferredVariant) {
      activeTabId = UnifiedComparisonTab.BRANDS.id
      isExpanded = true
    }
  }

  val activeTab =
    UnifiedComparisonTab.entries.firstOrNull { it.id == activeTabId } ?: UnifiedComparisonTab.BRANDS
  val chevronRotation by
    animateFloatAsState(
      targetValue = if (isExpanded) 180f else 0f,
      animationSpec = ManoMotion.DrawerFloatSpring,
      label = "comparison_hub_chevron",
    )

  val sage = ManoTheme.colors.sage

  Surface(
    color = manoCardSurface(),
    shape = ManoComponentDefaults.CardShape,
    border = BorderStroke(1.dp, if (isExpanded) sage.border else manoBorderColor()),
    shadowElevation = 0.dp,
    modifier = modifier.fillMaxWidth().testTag("unified_comparison_hub"),
  ) {
    Column(modifier = Modifier.fillMaxWidth()) {
      Surface(
        onClick = { isExpanded = !isExpanded },
        color = if (isExpanded) sage.container.copy(alpha = 0.5f) else manoCardSurface(),
        shape = ManoComponentDefaults.CardShape,
        modifier = Modifier.fillMaxWidth().minimumInteractiveComponentSize().testTag("unified_comparison_hub_toggle"),
      ) {
        Row(
          modifier = Modifier.fillMaxWidth().padding(horizontal = 14.dp, vertical = 12.dp),
          verticalAlignment = Alignment.CenterVertically,
          horizontalArrangement = Arrangement.spacedBy(10.dp),
        ) {
          Surface(
            color = sage.accent.copy(alpha = 0.14f),
            shape = RoundedCornerShape(12.dp),
            modifier = Modifier.size(40.dp),
          ) {
            Box(contentAlignment = Alignment.Center) {
              Icon(
                imageVector = Icons.Rounded.CompareArrows,
                contentDescription = null,
                tint = sage.accentInk,
                modifier = Modifier.size(22.dp),
              )
            }
          }
          Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
            Text(
              text = "مرکز یکپارچه مقایسه محصولات",
              style = MaterialTheme.typography.titleMedium,
              fontWeight = FontWeight.ExtraBold,
              color = MaterialTheme.colorScheme.onSurface,
              maxLines = 1,
              overflow = TextOverflow.Ellipsis,
            )
            Text(
              text = "برندهای ایرانی، قطره آهن و D3 و مقایسه علمی اشکال تب‌بر",
              style = MaterialTheme.typography.bodySmall,
              color = MaterialTheme.colorScheme.onSurfaceVariant,
              maxLines = 2,
              overflow = TextOverflow.Ellipsis,
            )
          }
          Icon(
            imageVector = Icons.Rounded.ExpandMore,
            contentDescription = if (isExpanded) "بستن مرکز مقایسه" else "باز کردن مرکز مقایسه",
            tint = sage.accentInk,
            modifier = Modifier.size(24.dp).rotate(chevronRotation),
          )
        }
      }

      AnimatedVisibility(
        visible = isExpanded,
        enter = expandVertically(animationSpec = ManoMotion.DrawerSizeSpring) + fadeIn(animationSpec = tween(200)),
        exit = shrinkVertically(animationSpec = ManoMotion.DrawerSizeSpring) + fadeOut(animationSpec = tween(150)),
      ) {
        Column(
          modifier = Modifier.fillMaxWidth().padding(start = 12.dp, end = 12.dp, bottom = 12.dp, top = 4.dp),
          verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
          Row(
            modifier =
              Modifier
                .fillMaxWidth()
                .background(
                  color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.65f),
                  shape = RoundedCornerShape(14.dp),
                )
                .padding(4.dp),
            horizontalArrangement = Arrangement.spacedBy(4.dp),
          ) {
            UnifiedComparisonTab.entries.forEach { tab ->
              val selected = tab == activeTab
              val tabBg by
                animateColorAsState(
                  targetValue = if (selected) manoCardSurface() else MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0f),
                  animationSpec = tween(180),
                  label = "comparison_tab_bg_${tab.id}",
                )
              val tabTint by
                animateColorAsState(
                  targetValue = if (selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant,
                  animationSpec = tween(180),
                  label = "comparison_tab_tint_${tab.id}",
                )
              Surface(
                onClick = { activeTabId = tab.id },
                color = tabBg,
                shape = RoundedCornerShape(11.dp),
                border = if (selected) BorderStroke(1.dp, sage.border) else null,
                modifier = Modifier.weight(1f).minimumInteractiveComponentSize().testTag("comparison_hub_tab_${tab.id}"),
              ) {
                Row(
                  modifier = Modifier.fillMaxWidth().padding(horizontal = 6.dp, vertical = 10.dp),
                  verticalAlignment = Alignment.CenterVertically,
                  horizontalArrangement = Arrangement.spacedBy(4.dp, Alignment.CenterHorizontally),
                ) {
                  Icon(
                    imageVector = tab.icon,
                    contentDescription = null,
                    tint = tabTint,
                    modifier = Modifier.size(16.dp),
                  )
                  Text(
                    text = tab.labelFa,
                    style = MaterialTheme.typography.labelMedium,
                    fontWeight = if (selected) FontWeight.ExtraBold else FontWeight.SemiBold,
                    color = tabTint,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                  )
                }
              }
            }
          }

          AnimatedContent(
            targetState = activeTab,
            transitionSpec = {
              ManoMotion.tabContentTransform(movingForward = targetState.ordinal >= initialState.ordinal)
            },
            label = "comparison_hub_content",
          ) { tab ->
            when (tab) {
              UnifiedComparisonTab.BRANDS -> {
                IranianBrandComparatorCard(
                  preferredCategoryId = preferredCategoryId,
                  preferredLeftVariantId = preferredLeftVariantId,
                  compareRequestId = compareRequestId,
                  showHygieneByDefault = showHygieneByDefault,
                )
              }
              UnifiedComparisonTab.IRON_D3 -> {
                IronVitaminD3ComparatorSection(
                  childAgeMonths = childAgeMonths,
                  childAliasFa = childAliasFa,
                  onNavigateAskPharmacist = onNavigateAskPharmacist,
                  defaultExpanded = true,
                )
              }
              UnifiedComparisonTab.SCIENTIFIC -> {
                ScientificHealthProductComparisonSection()
              }
            }
          }
        }
      }
    }
  }
}
