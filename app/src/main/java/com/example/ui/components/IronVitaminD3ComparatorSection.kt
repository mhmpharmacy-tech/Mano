package com.example.ui.components

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.expandVertically
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkVertically
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.ChildCare
import androidx.compose.material.icons.rounded.CompareArrows
import androidx.compose.material.icons.rounded.ErrorOutline
import androidx.compose.material.icons.rounded.ExpandLess
import androidx.compose.material.icons.rounded.ExpandMore
import androidx.compose.material.icons.rounded.Info
import androidx.compose.material.icons.rounded.LocalPharmacy
import androidx.compose.material.icons.rounded.Schedule
import androidx.compose.material.icons.rounded.Shield
import androidx.compose.material.icons.rounded.Verified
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
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.domain.util.DropAgeBand
import com.example.domain.util.DropAlertSeverity
import com.example.domain.util.DropBrandItem
import com.example.domain.util.DropCatalogKind
import com.example.domain.util.DropCoFactor
import com.example.domain.util.DropInteractionAlert
import com.example.domain.util.IronVitaminD3ComparatorEngine
import com.example.ui.theme.ManoTheme
import com.example.ui.theme.manoBorderColor
import com.example.ui.theme.manoCardSurface
import org.json.JSONObject

/**
 * Age-aware Iranian iron & vitamin D3/A+D drops comparator and interaction-prevention section.
 *
 * Strictly grounded in `unified-product-review.json` (unapproved, review-only metadata) with
 * real manufacturer/authorization-holder records, unit/concentration mismatch alerts, duplicate
 * nutrient prevention, drug/food spacing guidance, and child age UL ceilings. Never prescribes doses.
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun IronVitaminD3ComparatorSection(
  childAgeMonths: Int?,
  childAliasFa: String,
  onNavigateAskPharmacist: (categoryId: String) -> Unit,
  defaultExpanded: Boolean = false,
  modifier: Modifier = Modifier,
) {
  val context = LocalContext.current
  val haptic = LocalHapticFeedback.current

  val catalog =
    remember(context) {
      val json =
        runCatching {
          JSONObject(context.assets.open("unified-product-review.json").bufferedReader().use { it.readText() })
        }.getOrNull()
      IronVitaminD3ComparatorEngine.loadCatalogFromUnifiedJson(json)
    }

  val ironItems = remember(catalog) { catalog.filter { it.kind == DropCatalogKind.IRON } }
  val d3Items = remember(catalog) { catalog.filter { it.kind == DropCatalogKind.VITAMIN_D3 } }

  var isExpanded by rememberSaveable(defaultExpanded) { mutableStateOf(defaultExpanded) }
  var activeKindId by rememberSaveable { mutableStateOf(DropCatalogKind.IRON.id) }
  val initialAgeBandId = remember(childAgeMonths) { DropAgeBand.fromMonths(childAgeMonths).id }
  var selectedAgeBandId by rememberSaveable(initialAgeBandId) { mutableStateOf(initialAgeBandId) }

  var leftIronKey by rememberSaveable { mutableStateOf("base:bsk-liposofer") }
  var rightIronKey by rememberSaveable { mutableStateOf("family:bsk-liposofer-forte-30") }
  var leftD3Key by rememberSaveable { mutableStateOf("family:bsk-kid3-15") }
  var rightD3Key by rememberSaveable { mutableStateOf("family:pediabest-d3-30") }

  var regimeIronKey by rememberSaveable { mutableStateOf("family:bsk-adzofer-30") }
  var regimeD3Key by rememberSaveable { mutableStateOf("family:pediabest-d3-30") }
  var selectedCoFactorIds by rememberSaveable { mutableStateOf(listOf(DropCoFactor.CALCIUM_DAIRY.id)) }

  val activeKind =
    if (activeKindId == DropCatalogKind.VITAMIN_D3.id) DropCatalogKind.VITAMIN_D3 else DropCatalogKind.IRON
  val activeAgeBand = DropAgeBand.entries.firstOrNull { it.id == selectedAgeBandId } ?: DropAgeBand.MONTHS_6_12
  val coFactors =
    remember(selectedCoFactorIds) {
      DropCoFactor.entries.filter { it.id in selectedCoFactorIds }.toSet()
    }

  val activeList = if (activeKind == DropCatalogKind.IRON) ironItems else d3Items
  val leftItem =
    if (activeKind == DropCatalogKind.IRON) {
      ironItems.firstOrNull { it.key == leftIronKey } ?: ironItems.firstOrNull()
    } else {
      d3Items.firstOrNull { it.key == leftD3Key } ?: d3Items.firstOrNull()
    }
  val rightItem =
    if (activeKind == DropCatalogKind.IRON) {
      ironItems.firstOrNull { it.key == rightIronKey && it.key != leftItem?.key }
        ?: ironItems.firstOrNull { it.key != leftItem?.key }
        ?: leftItem
    } else {
      d3Items.firstOrNull { it.key == rightD3Key && it.key != leftItem?.key }
        ?: d3Items.firstOrNull { it.key != leftItem?.key }
        ?: leftItem
    }

  val pairComparison =
    remember(leftItem, rightItem) {
      if (leftItem != null && rightItem != null) {
        IronVitaminD3ComparatorEngine.comparePair(leftItem, rightItem)
      } else {
        null
      }
    }

  val regimeIron = ironItems.firstOrNull { it.key == regimeIronKey }
  val regimeD3 = d3Items.firstOrNull { it.key == regimeD3Key }
  val regimenEval =
    remember(activeAgeBand, regimeIron, regimeD3, coFactors) {
      IronVitaminD3ComparatorEngine.evaluateRegimen(activeAgeBand, regimeIron, regimeD3, coFactors)
    }

  val coral = ManoTheme.colors.coral
  val gold = ManoTheme.colors.gold
  val cyan = ManoTheme.colors.cyan
  val sage = ManoTheme.colors.sage

  Surface(
    color = manoCardSurface(),
    shape = ManoComponentDefaults.CardShape,
    border = BorderStroke(1.2.dp, cyan.border),
    modifier = modifier.fillMaxWidth().testTag("iron_d3_comparator_section"),
  ) {
    Column(
      modifier = Modifier.fillMaxWidth().padding(14.dp),
      verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
      // Section Header
      Surface(
        onClick = { isExpanded = !isExpanded },
        color = cyan.container.copy(alpha = 0.55f),
        shape = RoundedCornerShape(14.dp),
        border = BorderStroke(1.dp, cyan.border),
        modifier = Modifier.fillMaxWidth().minimumInteractiveComponentSize().testTag("iron_d3_toggle_header"),
      ) {
        Row(
          modifier = Modifier.fillMaxWidth().padding(horizontal = 12.dp, vertical = 10.dp),
          verticalAlignment = Alignment.CenterVertically,
          horizontalArrangement = Arrangement.spacedBy(10.dp),
        ) {
          Surface(
            color = cyan.accent.copy(alpha = 0.14f),
            shape = RoundedCornerShape(12.dp),
            modifier = Modifier.size(40.dp),
          ) {
            Box(contentAlignment = Alignment.Center) {
              Icon(
                imageVector = Icons.Rounded.Shield,
                contentDescription = null,
                tint = cyan.accentInk,
                modifier = Modifier.size(22.dp),
              )
            }
          }
          Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
            Text(
              text = "مقایسه هوشمند قطره آهن و ویتامین D3",
              style = MaterialTheme.typography.titleMedium,
              fontWeight = FontWeight.ExtraBold,
              color = cyan.accentInk,
            )
            Text(
              text = "کنترل سن کودک، غلظت برندهای ایرانی، هم‌پوشانی و تداخلات",
              style = MaterialTheme.typography.bodySmall,
              color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
          }
          Icon(
            imageVector = if (isExpanded) Icons.Rounded.ExpandLess else Icons.Rounded.ExpandMore,
            contentDescription = if (isExpanded) "بستن بخش مقایسه" else "باز کردن بخش مقایسه",
            tint = cyan.accentInk,
            modifier = Modifier.size(24.dp),
          )
        }
      }

      AnimatedVisibility(
        visible = isExpanded,
        enter = fadeIn() + expandVertically(),
        exit = fadeOut() + shrinkVertically(),
      ) {
        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
          if (catalog.isEmpty()) {
            Surface(
              color = gold.container,
              shape = RoundedCornerShape(12.dp),
              border = BorderStroke(1.dp, gold.border),
              modifier = Modifier.fillMaxWidth(),
            ) {
              Text(
                text = "فهرست مرجع فرآورده‌ها در دسترس نیست؛ برای مقایسه برندهای آهن و ویتامین D3 با داروساز مشورت کنید.",
                style = MaterialTheme.typography.bodySmall,
                color = gold.accentInk,
                modifier = Modifier.padding(12.dp),
              )
            }
          } else {
            // 1. Age Band Selector & Safe Daily Ceilings (UL)
            Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
              Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(6.dp),
              ) {
                Icon(
                  imageVector = Icons.Rounded.ChildCare,
                  contentDescription = null,
                  tint = MaterialTheme.colorScheme.primary,
                  modifier = Modifier.size(18.dp),
                )
                Text(
                  text =
                    if (childAgeMonths != null) {
                      "رده سنی بررسی ($childAliasFa):"
                    } else {
                      "انتخاب رده سنی کودک:"
                    },
                  style = MaterialTheme.typography.labelLarge,
                  fontWeight = FontWeight.Bold,
                  color = MaterialTheme.colorScheme.onSurface,
                )
              }

              Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(6.dp),
              ) {
                DropAgeBand.entries.forEach { band ->
                  val selected = band == activeAgeBand
                  Surface(
                    onClick = {
                      haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                      selectedAgeBandId = band.id
                    },
                    color = if (selected) MaterialTheme.colorScheme.primaryContainer else manoCardSurface(),
                    shape = RoundedCornerShape(11.dp),
                    border = BorderStroke(
                      if (selected) 1.4.dp else 1.dp,
                      if (selected) MaterialTheme.colorScheme.primary else manoBorderColor(),
                    ),
                    modifier = Modifier.weight(1f).minimumInteractiveComponentSize().testTag("iron_d3_age_${band.id}"),
                  ) {
                    Box(
                      contentAlignment = Alignment.Center,
                      modifier = Modifier.padding(horizontal = 4.dp, vertical = 10.dp),
                    ) {
                      Text(
                        text = band.shortLabelFa,
                        style = MaterialTheme.typography.labelSmall,
                        fontWeight = if (selected) FontWeight.ExtraBold else FontWeight.Medium,
                        color = if (selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                      )
                    }
                  }
                }
              }

              // Age Ceiling Info Box
              Surface(
                color = MaterialTheme.colorScheme.surfaceContainerLow,
                shape = RoundedCornerShape(12.dp),
                border = BorderStroke(1.dp, manoBorderColor()),
                modifier = Modifier.fillMaxWidth().testTag("iron_d3_age_summary"),
              ) {
                Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                  Text(
                    text = activeAgeBand.guidanceHeadlineFa,
                    style = MaterialTheme.typography.labelMedium,
                    fontWeight = FontWeight.ExtraBold,
                    color = MaterialTheme.colorScheme.primary,
                  )
                  Text(
                    text = activeAgeBand.guidanceDetailFa,
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                  )
                  FlowRow(
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                    verticalArrangement = Arrangement.spacedBy(6.dp),
                  ) {
                    CeilingPill("سقف ویتامین D: ${activeAgeBand.vitaminDUlFa}", gold.container, gold.accentInk, gold.border)
                    CeilingPill("سقف ویتامین A: ${activeAgeBand.vitaminAUlFa}", gold.container, gold.accentInk, gold.border)
                    CeilingPill("سقف آهن: ${activeAgeBand.ironUlFa}", coral.container, coral.accentInk, coral.border)
                  }
                }
              }
            }

            HorizontalDivider(color = manoBorderColor())

            // 2. Side-by-Side Brand Comparator Mode Switch (Iron vs D3/A+D)
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
              Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(6.dp),
              ) {
                Icon(
                  imageVector = Icons.Rounded.CompareArrows,
                  contentDescription = null,
                  tint = MaterialTheme.colorScheme.primary,
                  modifier = Modifier.size(18.dp),
                )
                Text(
                  text = "۱) مقایسه کنارهم برندهای ایرانی",
                  style = MaterialTheme.typography.labelLarge,
                  fontWeight = FontWeight.ExtraBold,
                  color = MaterialTheme.colorScheme.onSurface,
                )
              }

              Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
              ) {
                ModePill(
                  labelFa = "قطره آهن (${ironItems.size})",
                  icon = Icons.Rounded.WaterDrop,
                  selected = activeKind == DropCatalogKind.IRON,
                  accent = coral.accent,
                  container = coral.container,
                  testTag = "iron_d3_mode_iron",
                  modifier = Modifier.weight(1f),
                  onClick = { activeKindId = DropCatalogKind.IRON.id },
                )
                ModePill(
                  labelFa = "ویتامین D3 / A+D (${d3Items.size})",
                  icon = Icons.Rounded.WbSunny,
                  selected = activeKind == DropCatalogKind.VITAMIN_D3,
                  accent = gold.accentInk,
                  container = gold.container,
                  testTag = "iron_d3_mode_d3",
                  modifier = Modifier.weight(1f),
                  onClick = { activeKindId = DropCatalogKind.VITAMIN_D3.id },
                )
              }

              // Left & Right Brand Pickers
              DropBrandPickerRow(
                titleFa = "برند اول (ستون راست):",
                items = activeList,
                selectedKey = leftItem?.key.orEmpty(),
                accent = MaterialTheme.colorScheme.primary,
                tagPrefix = "iron_d3_left_",
                onSelect = { picked ->
                  if (activeKind == DropCatalogKind.IRON) leftIronKey = picked.key else leftD3Key = picked.key
                },
              )
              DropBrandPickerRow(
                titleFa = "برند دوم (ستون چپ):",
                items = activeList,
                selectedKey = rightItem?.key.orEmpty(),
                accent = cyan.accentInk,
                tagPrefix = "iron_d3_right_",
                onSelect = { picked ->
                  if (activeKind == DropCatalogKind.IRON) rightIronKey = picked.key else rightD3Key = picked.key
                },
              )

              if (leftItem != null && rightItem != null) {
                Row(
                  modifier = Modifier.fillMaxWidth(),
                  horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                  DropComparisonColumnCard(
                    item = leftItem,
                    accent = MaterialTheme.colorScheme.primary,
                    modifier = Modifier.weight(1f).testTag("iron_d3_card_left"),
                  )
                  DropComparisonColumnCard(
                    item = rightItem,
                    accent = cyan.accentInk,
                    modifier = Modifier.weight(1f).testTag("iron_d3_card_right"),
                  )
                }
              }

              // Pair Mismatch / Conflict Alerts
              pairComparison?.mismatchAlerts?.forEach { alert ->
                InteractionAlertCard(alert = alert)
              }
            }

            HorizontalDivider(color = manoBorderColor())

            // 3. Combined Regimen & Interaction Prevention Checker
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
              Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(6.dp),
              ) {
                Icon(
                  imageVector = Icons.Rounded.Shield,
                  contentDescription = null,
                  tint = coral.accent,
                  modifier = Modifier.size(18.dp),
                )
                Text(
                  text = "۲) بررسی هم‌پوشانی و تداخل مصرف هم‌زمان",
                  style = MaterialTheme.typography.labelLarge,
                  fontWeight = FontWeight.ExtraBold,
                  color = MaterialTheme.colorScheme.onSurface,
                )
              }

              Text(
                text = "قطره‌هایی که کودک هم‌زمان مصرف می‌کند و عوامل همراه را انتخاب کنید:",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
              )

              // Active Iron in regimen (optional "none")
              DropBrandPickerRow(
                titleFa = "قطره آهن مصرفی کودک:",
                items = ironItems,
                selectedKey = regimeIronKey,
                includeNoneOption = true,
                accent = coral.accent,
                tagPrefix = "iron_d3_reg_iron_",
                onSelect = { regimeIronKey = it.key },
                onClear = { regimeIronKey = "" },
              )

              // Active D3 / A+D in regimen (optional "none")
              DropBrandPickerRow(
                titleFa = "قطره D3 یا A+D مصرفی کودک:",
                items = d3Items,
                selectedKey = regimeD3Key,
                includeNoneOption = true,
                accent = gold.accentInk,
                tagPrefix = "iron_d3_reg_d3_",
                onSelect = { regimeD3Key = it.key },
                onClear = { regimeD3Key = "" },
              )

              Text(
                text = "داروها، شیرخشک یا عوامل همراه:",
                style = MaterialTheme.typography.labelSmall,
                fontWeight = FontWeight.Bold,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
              )
              FlowRow(
                horizontalArrangement = Arrangement.spacedBy(6.dp),
                verticalArrangement = Arrangement.spacedBy(6.dp),
                modifier = Modifier.fillMaxWidth().testTag("iron_d3_cofactors_row"),
              ) {
                DropCoFactor.entries.forEach { factor ->
                  val checked = factor.id in selectedCoFactorIds
                  FilterChip(
                    selected = checked,
                    onClick = {
                      selectedCoFactorIds =
                        if (checked) selectedCoFactorIds - factor.id
                        else selectedCoFactorIds + factor.id
                    },
                    label = {
                      Text(
                        text = factor.shortLabelFa,
                        style = MaterialTheme.typography.labelSmall,
                        fontWeight = if (checked) FontWeight.Bold else FontWeight.Medium,
                      )
                    },
                    modifier = Modifier.minimumInteractiveComponentSize().testTag("iron_d3_cofactor_${factor.id}"),
                  )
                }
              }

              // Alerts output
              regimenEval.alerts.forEach { alert ->
                InteractionAlertCard(alert = alert)
              }

              // Daily Spacing Timeline
              if (regimenEval.spacingTimeline.isNotEmpty()) {
                Surface(
                  color = cyan.container.copy(alpha = 0.5f),
                  shape = RoundedCornerShape(14.dp),
                  border = BorderStroke(1.dp, cyan.border),
                  modifier = Modifier.fillMaxWidth().testTag("iron_d3_spacing_timeline"),
                ) {
                  Column(
                    modifier = Modifier.padding(10.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                  ) {
                    Row(
                      verticalAlignment = Alignment.CenterVertically,
                      horizontalArrangement = Arrangement.spacedBy(6.dp),
                    ) {
                      Icon(
                        imageVector = Icons.Rounded.Schedule,
                        contentDescription = null,
                        tint = cyan.accentInk,
                        modifier = Modifier.size(16.dp),
                      )
                      Text(
                        text = "الگوی پیشنهادی جداسازی زمانی (بدون تعیین دوز)",
                        style = MaterialTheme.typography.labelMedium,
                        fontWeight = FontWeight.ExtraBold,
                        color = cyan.accentInk,
                      )
                    }
                    regimenEval.spacingTimeline.forEach { slot ->
                      Surface(
                        color = manoCardSurface(),
                        shape = RoundedCornerShape(10.dp),
                        border = BorderStroke(0.8.dp, manoBorderColor()),
                        modifier = Modifier.fillMaxWidth(),
                      ) {
                        Column(
                          modifier = Modifier.padding(horizontal = 10.dp, vertical = 7.dp),
                          verticalArrangement = Arrangement.spacedBy(2.dp),
                        ) {
                          Text(
                            text = "${slot.windowTitleFa} • ${slot.itemsFa}",
                            style = MaterialTheme.typography.labelSmall,
                            fontWeight = FontWeight.ExtraBold,
                            color = MaterialTheme.colorScheme.primary,
                          )
                          Text(
                            text = slot.ruleFa,
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                          )
                        }
                      }
                    }
                  }
                }
              }
            }

            // Action & Safety Footer
            ManoButton(
              text = "بررسی این ترکیب با داروساز",
              onClick = { onNavigateAskPharmacist("supplement") },
              variant = ManoButtonVariant.Primary,
              leadingIcon = Icons.Rounded.LocalPharmacy,
              fullWidth = true,
              testTag = "iron_d3_ask_pharmacist_btn",
            )

            Surface(
              color = sage.container.copy(alpha = 0.45f),
              shape = RoundedCornerShape(10.dp),
              border = BorderStroke(0.8.dp, sage.border),
              modifier = Modifier.fillMaxWidth(),
            ) {
              Row(
                modifier = Modifier.padding(9.dp),
                verticalAlignment = Alignment.Top,
                horizontalArrangement = Arrangement.spacedBy(6.dp),
              ) {
                Icon(
                  imageVector = Icons.Rounded.Verified,
                  contentDescription = null,
                  tint = sage.accent,
                  modifier = Modifier.size(16.dp),
                )
                Text(
                  text = "این بخش کاملاً غیرتجاری و آموزشی است؛ اطلاعات برندها بر پایه گزارش‌های بازار و بدون تأیید بالینی یا برچسب فیزیکی (clinicalApproved: false) نمایش داده می‌شود و جایگزین محاسبه دوز توسط پزشک یا داروساز نیست.",
                  style = MaterialTheme.typography.labelSmall,
                  color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
              }
            }
          }
        }
      }
    }
  }
}

@Composable
private fun ModePill(
  labelFa: String,
  icon: ImageVector,
  selected: Boolean,
  accent: Color,
  container: Color,
  testTag: String,
  modifier: Modifier = Modifier,
  onClick: () -> Unit,
) {
  Surface(
    onClick = onClick,
    color = if (selected) container else manoCardSurface(),
    shape = RoundedCornerShape(12.dp),
    border = BorderStroke(if (selected) 1.5.dp else 1.dp, if (selected) accent else manoBorderColor()),
    modifier = modifier.height(48.dp).minimumInteractiveComponentSize().testTag(testTag),
  ) {
    Row(
      modifier = Modifier.padding(horizontal = 8.dp),
      verticalAlignment = Alignment.CenterVertically,
      horizontalArrangement = Arrangement.Center,
    ) {
      Icon(
        imageVector = icon,
        contentDescription = null,
        tint = if (selected) accent else MaterialTheme.colorScheme.onSurfaceVariant,
        modifier = Modifier.size(17.dp),
      )
      Spacer(Modifier.width(5.dp))
      Text(
        text = labelFa,
        style = MaterialTheme.typography.labelMedium,
        fontWeight = if (selected) FontWeight.ExtraBold else FontWeight.Medium,
        color = if (selected) accent else MaterialTheme.colorScheme.onSurface,
        maxLines = 1,
        overflow = TextOverflow.Ellipsis,
      )
    }
  }
}

@Composable
private fun CeilingPill(
  textFa: String,
  bgColor: Color,
  inkColor: Color,
  borderColor: Color,
) {
  Surface(
    color = bgColor,
    shape = RoundedCornerShape(8.dp),
    border = BorderStroke(0.8.dp, borderColor),
  ) {
    Text(
      text = textFa,
      style = MaterialTheme.typography.labelSmall,
      fontWeight = FontWeight.Bold,
      color = inkColor,
      modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp),
    )
  }
}

@Composable
private fun DropBrandPickerRow(
  titleFa: String,
  items: List<DropBrandItem>,
  selectedKey: String,
  accent: Color,
  tagPrefix: String,
  includeNoneOption: Boolean = false,
  onSelect: (DropBrandItem) -> Unit,
  onClear: (() -> Unit)? = null,
) {
  Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
    Text(
      text = titleFa,
      style = MaterialTheme.typography.labelSmall,
      fontWeight = FontWeight.Bold,
      color = MaterialTheme.colorScheme.onSurfaceVariant,
    )
    Row(
      modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()),
      horizontalArrangement = Arrangement.spacedBy(6.dp),
    ) {
      if (includeNoneOption && onClear != null) {
        val noneSelected = selectedKey.isBlank()
        Surface(
          onClick = onClear,
          color = if (noneSelected) accent.copy(alpha = 0.14f) else manoCardSurface(),
          shape = RoundedCornerShape(10.dp),
          border = BorderStroke(if (noneSelected) 1.4.dp else 1.dp, if (noneSelected) accent else manoBorderColor()),
          modifier = Modifier.minimumInteractiveComponentSize().testTag("${tagPrefix}none"),
        ) {
          Text(
            text = "مصرف نمی‌کند",
            style = MaterialTheme.typography.labelSmall,
            fontWeight = if (noneSelected) FontWeight.Bold else FontWeight.Medium,
            color = if (noneSelected) accent else MaterialTheme.colorScheme.onSurfaceVariant,
            maxLines = 1,
            modifier = Modifier.padding(horizontal = 10.dp, vertical = 10.dp),
          )
        }
      }
      items.forEach { item ->
        val selected = item.key == selectedKey
        Surface(
          onClick = { onSelect(item) },
          color = if (selected) accent.copy(alpha = 0.14f) else manoCardSurface(),
          shape = RoundedCornerShape(10.dp),
          border = BorderStroke(if (selected) 1.4.dp else 1.dp, if (selected) accent else manoBorderColor()),
          modifier = Modifier.minimumInteractiveComponentSize().testTag("$tagPrefix${item.key}"),
        ) {
          Text(
            text = item.shortNameFa,
            style = MaterialTheme.typography.labelSmall,
            fontWeight = if (selected) FontWeight.Bold else FontWeight.Medium,
            color = if (selected) accent else MaterialTheme.colorScheme.onSurface,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
            modifier = Modifier.padding(horizontal = 10.dp, vertical = 10.dp),
          )
        }
      }
    }
  }
}

@Composable
private fun DropComparisonColumnCard(
  item: DropBrandItem,
  accent: Color,
  modifier: Modifier = Modifier,
) {
  val coral = ManoTheme.colors.coral
  val gold = ManoTheme.colors.gold

  Surface(
    color = MaterialTheme.colorScheme.surfaceContainerLow,
    shape = RoundedCornerShape(14.dp),
    border = BorderStroke(1.dp, accent.copy(alpha = 0.42f)),
    modifier = modifier,
  ) {
    Column(
      modifier = Modifier.padding(9.dp),
      verticalArrangement = Arrangement.spacedBy(6.dp),
    ) {
      Surface(
        color = accent.copy(alpha = 0.12f),
        shape = RoundedCornerShape(7.dp),
      ) {
        Text(
          text = item.formTagFa,
          style = MaterialTheme.typography.labelSmall,
          fontWeight = FontWeight.Bold,
          color = accent,
          maxLines = 1,
          overflow = TextOverflow.Ellipsis,
          modifier = Modifier.padding(horizontal = 7.dp, vertical = 3.dp),
        )
      }

      Text(
        text = item.nameFa,
        style = MaterialTheme.typography.labelLarge,
        fontWeight = FontWeight.ExtraBold,
        color = MaterialTheme.colorScheme.onSurface,
        maxLines = 2,
        overflow = TextOverflow.Ellipsis,
      )

      Column(verticalArrangement = Arrangement.spacedBy(3.dp)) {
        Text(
          text = "غلظت گزارش‌شده:",
          style = MaterialTheme.typography.labelSmall,
          color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
        Text(
          text = item.strengthDisplayFa,
          style = MaterialTheme.typography.labelMedium,
          fontWeight = FontWeight.ExtraBold,
          color = if (item.isConflict || item.isPerDropUnit) coral.accent else accent,
        )
      }

      if (!item.packText.isNullOrBlank()) {
        Text(
          text = "بسته‌بندی: ${item.packText}",
          style = MaterialTheme.typography.labelSmall,
          color = MaterialTheme.colorScheme.onSurface,
        )
      }

      if (!item.activeSummary.isNullOrBlank()) {
        Text(
          text = "ترکیب: ${item.activeSummary}",
          style = MaterialTheme.typography.labelSmall,
          color = MaterialTheme.colorScheme.onSurfaceVariant,
          maxLines = 3,
          overflow = TextOverflow.Ellipsis,
        )
      }

      Box(
        modifier = Modifier.fillMaxWidth().height(1.dp).background(manoBorderColor()),
      )

      Text(
        text = item.makerDisplayFa,
        style = MaterialTheme.typography.labelSmall,
        color = MaterialTheme.colorScheme.onSurfaceVariant,
        maxLines = 3,
        overflow = TextOverflow.Ellipsis,
      )

      Surface(
        color = if (item.isConflict) coral.container else gold.container,
        shape = RoundedCornerShape(6.dp),
        border = BorderStroke(0.7.dp, if (item.isConflict) coral.border else gold.border),
      ) {
        Text(
          text = if (item.isConflict) "تعارض منبع • بررسی برچسب" else "گزارش بازار • تأیید نشده",
          style = MaterialTheme.typography.labelSmall,
          fontWeight = FontWeight.Bold,
          color = if (item.isConflict) coral.accentInk else gold.accentInk,
          maxLines = 1,
          overflow = TextOverflow.Ellipsis,
          modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp),
        )
      }
    }
  }
}

@Composable
private fun InteractionAlertCard(alert: DropInteractionAlert) {
  val coral = ManoTheme.colors.coral
  val gold = ManoTheme.colors.gold
  val cyan = ManoTheme.colors.cyan
  val sage = ManoTheme.colors.sage

  val (bg, border, ink, icon) =
    when (alert.severity) {
      DropAlertSeverity.CRITICAL_DUPLICATE -> IronD3AlertStyle(coral.container, coral.border, coral.accentInk, Icons.Rounded.ErrorOutline)
      DropAlertSeverity.CONFLICT_HOLD -> IronD3AlertStyle(gold.container, gold.border, gold.accentInk, Icons.Rounded.WarningAmber)
      DropAlertSeverity.SPACING_REQUIRED -> IronD3AlertStyle(cyan.container, cyan.border, cyan.accentInk, Icons.Rounded.Schedule)
      DropAlertSeverity.INFO_NOTE -> IronD3AlertStyle(sage.container, sage.border, sage.accent, Icons.Rounded.CheckCircle)
    }

  Surface(
    color = bg,
    shape = RoundedCornerShape(12.dp),
    border = BorderStroke(1.dp, border),
    modifier = Modifier.fillMaxWidth().testTag("iron_d3_alert_${alert.id}"),
  ) {
    Row(
      modifier = Modifier.padding(10.dp),
      horizontalArrangement = Arrangement.spacedBy(8.dp),
      verticalAlignment = Alignment.Top,
    ) {
      Icon(
        imageVector = icon,
        contentDescription = alert.severity.labelFa,
        tint = ink,
        modifier = Modifier.size(18.dp).padding(top = 1.dp),
      )
      Column(verticalArrangement = Arrangement.spacedBy(3.dp)) {
        Text(
          text = "${alert.severity.labelFa}: ${alert.titleFa}",
          style = MaterialTheme.typography.labelMedium,
          fontWeight = FontWeight.ExtraBold,
          color = ink,
        )
        Text(
          text = alert.detailFa,
          style = MaterialTheme.typography.bodySmall,
          color = MaterialTheme.colorScheme.onSurface,
        )
        Text(
          text = "اقدام ایمن: ${alert.actionFa}",
          style = MaterialTheme.typography.labelSmall,
          fontWeight = FontWeight.Bold,
          color = ink,
        )
      }
    }
  }
}

private data class IronD3AlertStyle(val bg: Color, val border: Color, val ink: Color, val icon: ImageVector)
