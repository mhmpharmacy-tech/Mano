package com.example.ui.components

import android.content.Intent
import android.net.Uri
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Call
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.HealthAndSafety
import androidx.compose.material.icons.rounded.Home
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material.icons.rounded.WarningAmber
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.LinearProgressIndicator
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
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import com.example.domain.util.G6pdHouseholdAuditEngine
import com.example.domain.util.G6pdHouseholdCategory
import com.example.domain.util.G6pdHouseholdRiskLevel
import com.example.domain.util.HomeAuditItemState
import com.example.domain.util.HomeReadinessStatus
import com.example.domain.util.HomeReadinessSummary
import com.example.ui.theme.ManoTheme
import com.example.ui.theme.manoBorderColor
import com.example.ui.theme.manoCardSurface

/**
 * Interactive Household Triggers & Foods Audit Modal for G6PD Favism Protection.
 * - Instant 4-category search (Foods/Legumes, Home Chemicals, Cosmetics/Topicals, Herbal/Attari)
 * - Fail-closed UNKNOWN_REQUIRE_REVIEW verdicts with safer alternatives and citations
 * - Persisted 8-point 3-state home safety audit checklist (Cleared / Trigger Present / Unchecked)
 * - Always-visible acute hemolysis red flags + zero-permission 115 dialer action
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun G6pdHouseholdAuditModal(
  auditStates: Map<String, HomeAuditItemState>,
  readiness: HomeReadinessSummary,
  onSetItemState: (itemId: String, state: HomeAuditItemState) -> Unit,
  onResetAudit: () -> Unit,
  onDismiss: () -> Unit,
) {
  val colors = ManoTheme.colors
  val context = LocalContext.current
  val toFa = SuspensionDiscardTrackerEngine::toPersianDigits

  var query by rememberSaveable { mutableStateOf("") }
  var selectedCategoryId by rememberSaveable { mutableStateOf<String?>(null) }
  val selectedCategory = remember(selectedCategoryId) {
    G6pdHouseholdCategory.entries.firstOrNull { it.id == selectedCategoryId }
  }
  val scanResult = remember(query, selectedCategory) {
    G6pdHouseholdAuditEngine.scanQuery(query, selectedCategory)
  }
  val browsableEntries = remember(selectedCategory) {
    G6pdHouseholdAuditEngine.entriesForCategory(selectedCategory)
  }
  val animatedProgress by animateFloatAsState(
    targetValue = readiness.progressFraction,
    label = "household_readiness_progress",
  )

  val (readinessBg, readinessBorder, readinessAccent, readinessInk) = when (readiness.status) {
    HomeReadinessStatus.ACTION_REQUIRED ->
      QuadTone(colors.coral.container, colors.coral.border, colors.coral.accent, colors.coral.accentInk)
    HomeReadinessStatus.READY ->
      QuadTone(colors.sage.container, colors.sage.border, colors.sage.accent, colors.sage.accentInk)
    HomeReadinessStatus.IN_PROGRESS ->
      QuadTone(colors.gold.container, colors.gold.border, colors.gold.accent, colors.gold.accentInk)
    HomeReadinessStatus.UNAUDITED ->
      QuadTone(colors.lavender.container, colors.lavender.border, colors.lavender.accent, colors.lavender.accentInk)
  }

  Dialog(
    onDismissRequest = onDismiss,
    properties = DialogProperties(usePlatformDefaultWidth = false),
  ) {
    Surface(
      shape = RoundedCornerShape(24.dp),
      color = manoCardSurface(),
      border = BorderStroke(1.dp, manoBorderColor()),
      modifier = Modifier
        .fillMaxWidth()
        .padding(horizontal = 14.dp, vertical = 20.dp)
        .widthIn(max = 620.dp)
        .heightIn(max = 780.dp)
        .testTag("g6pd_household_audit_modal"),
    ) {
      Column(modifier = Modifier.fillMaxWidth()) {
        // Sticky Modal Header
        Row(
          modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = 16.dp, vertical = 14.dp),
          verticalAlignment = Alignment.CenterVertically,
          horizontalArrangement = Arrangement.spacedBy(10.dp),
        ) {
          Surface(
            color = readinessBg,
            shape = RoundedCornerShape(12.dp),
            modifier = Modifier.size(40.dp),
          ) {
            Box(contentAlignment = Alignment.Center) {
              Icon(
                imageVector = Icons.Rounded.Home,
                contentDescription = null,
                tint = readinessAccent,
                modifier = Modifier.size(22.dp),
              )
            }
          }
          Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
            Text(
              text = "پایش محرک‌های خانگی و خوراکی‌های فاویسم",
              style = MaterialTheme.typography.titleMedium,
              fontWeight = FontWeight.ExtraBold,
              color = colors.ink,
            )
            Text(
              text = "اسکن فوری خوراکی، شوینده، پوستی و گیاهی + چک‌لیست ایمنی منزل",
              style = MaterialTheme.typography.labelSmall,
              color = colors.muted,
            )
          }
          ManoIconButton(
            icon = Icons.Rounded.Close,
            contentDescription = "بستن پنجره پایش محرک‌های خانگی",
            onClick = onDismiss,
            testTag = "g6pd_household_modal_close_btn",
          )
        }

        HorizontalDivider(thickness = 0.75.dp, color = manoBorderColor())

        // Scrollable Body
        Column(
          modifier = Modifier
            .fillMaxWidth()
            .weight(1f, fill = false)
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 16.dp, vertical = 14.dp),
          verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
          // 1. Live Home-Readiness Progress Banner
          Surface(
            color = readinessBg.copy(alpha = 0.85f),
            shape = RoundedCornerShape(16.dp),
            border = BorderStroke(1.25.dp, readinessBorder),
            modifier = Modifier.fillMaxWidth().testTag("g6pd_household_readiness_card"),
          ) {
            Column(
              modifier = Modifier.padding(14.dp),
              verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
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
                  Icon(
                    imageVector = if (readiness.status == HomeReadinessStatus.READY) {
                      Icons.Rounded.CheckCircle
                    } else {
                      Icons.Rounded.WarningAmber
                    },
                    contentDescription = null,
                    tint = readinessAccent,
                    modifier = Modifier.size(20.dp),
                  )
                  Text(
                    text = readiness.heroBadgeLabelFa,
                    style = MaterialTheme.typography.titleSmall,
                    fontWeight = FontWeight.ExtraBold,
                    color = readinessInk,
                  )
                }

                if (readiness.clearedCount > 0 || readiness.presentTriggerCount > 0) {
                  Surface(
                    onClick = onResetAudit,
                    shape = RoundedCornerShape(10.dp),
                    color = manoCardSurface(),
                    border = BorderStroke(1.dp, readinessBorder),
                    modifier = Modifier
                      .heightIn(min = 48.dp)
                      .minimumInteractiveComponentSize()
                      .testTag("g6pd_household_reset_btn"),
                  ) {
                    Row(
                      modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp),
                      verticalAlignment = Alignment.CenterVertically,
                      horizontalArrangement = Arrangement.spacedBy(4.dp),
                    ) {
                      Icon(
                        imageVector = Icons.Rounded.Refresh,
                        contentDescription = null,
                        tint = readinessInk,
                        modifier = Modifier.size(16.dp),
                      )
                      Text(
                        text = "شروع مجدد",
                        style = MaterialTheme.typography.labelSmall,
                        fontWeight = FontWeight.Bold,
                        color = readinessInk,
                      )
                    }
                  }
                }
              }

              Text(
                text = readiness.modalHeadlineFa,
                style = MaterialTheme.typography.bodySmall,
                color = colors.ink,
              )

              LinearProgressIndicator(
                progress = { animatedProgress },
                color = readinessAccent,
                trackColor = manoCardSurface(),
                modifier = Modifier
                  .fillMaxWidth()
                  .height(8.dp)
                  .clip(CircleShape),
              )

              FlowRow(
                horizontalArrangement = Arrangement.spacedBy(6.dp),
                verticalArrangement = Arrangement.spacedBy(6.dp),
              ) {
                ReadinessMetricPill(
                  labelFa = "ایمن‌شده: ${toFa(readiness.clearedCount.toString())}/${toFa(readiness.totalCount.toString())}",
                  bg = manoCardSurface(),
                  ink = colors.sage.accentInk,
                  border = colors.sage.border,
                )
                if (readiness.presentTriggerCount > 0) {
                  ReadinessMetricPill(
                    labelFa = "موجود در منزل: ${toFa(readiness.presentTriggerCount.toString())}",
                    bg = manoCardSurface(),
                    ink = colors.coral.accentInk,
                    border = colors.coral.border,
                  )
                }
                ReadinessMetricPill(
                  labelFa = "بررسی‌نشده: ${toFa(readiness.unauditedCount.toString())}",
                  bg = manoCardSurface(),
                  ink = colors.muted,
                  border = manoBorderColor(),
                )
              }
            }
          }

          // 2. Instant Household & Food Trigger Scanner
          ManoInput(
            value = query,
            onValueChange = { query = it },
            label = "جست‌وجوی فوری خوراکی، شوینده، ماده پوستی یا گیاهی",
            placeholder = "باقلاپلو، فلافل، عدس، نفتالین، بوگیر، حنا، پماد ویکس، دمنوش...",
            leadingIcon = Icons.Rounded.Search,
            trailingIcon = {
              if (query.isNotEmpty()) {
                ManoIconButton(
                  icon = Icons.Rounded.Close,
                  contentDescription = "پاک کردن جست‌وجوی محرک خانگی",
                  onClick = { query = "" },
                  testTag = "g6pd_household_search_clear",
                )
              }
            },
            testTag = "g6pd_household_search_input",
          )

          // Quick-Scan Chips
          FlowRow(
            horizontalArrangement = Arrangement.spacedBy(6.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp),
          ) {
            G6pdHouseholdAuditEngine.QUICK_SCAN_CHIPS_FA.forEach { chip ->
              val isSelected = G6pdHouseholdAuditEngine.normalize(query) == G6pdHouseholdAuditEngine.normalize(chip)
              Surface(
                color = if (isSelected) colors.lavender.container else colors.background,
                shape = RoundedCornerShape(12.dp),
                border = BorderStroke(1.dp, if (isSelected) colors.lavender.accent else manoBorderColor()),
                modifier = Modifier
                  .heightIn(min = 48.dp)
                  .clip(RoundedCornerShape(12.dp))
                  .clickable { query = chip }
                  .testTag("g6pd_household_chip_$chip"),
              ) {
                Box(
                  contentAlignment = Alignment.Center,
                  modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp),
                ) {
                  Text(
                    text = chip,
                    style = MaterialTheme.typography.labelMedium,
                    fontWeight = FontWeight.Bold,
                    color = if (isSelected) colors.lavender.accentInk else colors.ink,
                  )
                }
              }
            }
          }

          // Instant Verdict Card when query entered
          if (query.isNotBlank()) {
            val (vBg, vBorder, _, vInk) = riskPalette(scanResult.riskLevel)
            Surface(
              color = vBg,
              shape = RoundedCornerShape(16.dp),
              border = BorderStroke(1.5.dp, vBorder),
              modifier = Modifier
                .fillMaxWidth()
                .testTag("g6pd_household_scan_result_${scanResult.riskLevel.name}"),
            ) {
              Column(
                modifier = Modifier.padding(14.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
              ) {
                Row(
                  modifier = Modifier.fillMaxWidth(),
                  horizontalArrangement = Arrangement.SpaceBetween,
                  verticalAlignment = Alignment.CenterVertically,
                ) {
                  Text(
                    text = scanResult.headlineFa,
                    style = MaterialTheme.typography.titleSmall,
                    fontWeight = FontWeight.ExtraBold,
                    color = vInk,
                    modifier = Modifier.weight(1f),
                  )
                  Surface(
                    color = manoCardSurface(),
                    shape = RoundedCornerShape(8.dp),
                    border = BorderStroke(0.75.dp, vBorder),
                  ) {
                    Text(
                      text = scanResult.badgeFa,
                      style = MaterialTheme.typography.labelSmall,
                      fontWeight = FontWeight.ExtraBold,
                      color = vInk,
                      modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp),
                    )
                  }
                }
                Text(
                  text = scanResult.guidanceFa,
                  style = MaterialTheme.typography.bodySmall,
                  color = colors.ink,
                )
                Surface(
                  color = manoCardSurface().copy(alpha = 0.85f),
                  shape = RoundedCornerShape(10.dp),
                  border = BorderStroke(0.75.dp, vBorder.copy(alpha = 0.5f)),
                ) {
                  Text(
                    text = "توصیه ایمن‌تر: ${scanResult.saferAlternativeFa}",
                    style = MaterialTheme.typography.bodySmall,
                    fontWeight = FontWeight.SemiBold,
                    color = colors.ink,
                    modifier = Modifier.fillMaxWidth().padding(horizontal = 10.dp, vertical = 8.dp),
                  )
                }
                Row(
                  modifier = Modifier.fillMaxWidth(),
                  horizontalArrangement = Arrangement.SpaceBetween,
                  verticalAlignment = Alignment.CenterVertically,
                ) {
                  LtrText(text = scanResult.riskLevel.codeEn, color = vInk)
                  LtrText(text = scanResult.citationFa, color = colors.muted)
                }
              }
            }
          }

          // 3. 4-Category Reference Filter & Quick Browse
          Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Text(
              text = "مرور سریع بر اساس دسته‌بندی محرک‌ها و خوراکی‌ها",
              style = MaterialTheme.typography.labelLarge,
              fontWeight = FontWeight.ExtraBold,
              color = colors.ink,
            )
            FlowRow(
              horizontalArrangement = Arrangement.spacedBy(6.dp),
              verticalArrangement = Arrangement.spacedBy(6.dp),
            ) {
              CategoryFilterChip(
                labelFa = "همه (${toFa(G6pdHouseholdAuditEngine.ENTRIES.size.toString())})",
                selected = selectedCategory == null,
                testTag = "g6pd_household_cat_all",
                onClick = { selectedCategoryId = null },
              )
              G6pdHouseholdCategory.entries.forEach { cat ->
                CategoryFilterChip(
                  labelFa = cat.labelFa,
                  selected = selectedCategory == cat,
                  testTag = "g6pd_household_cat_${cat.id}",
                  onClick = { selectedCategoryId = cat.id },
                )
              }
            }

            Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
              browsableEntries.forEach { entry ->
                val (eBg, eBorder, _, eInk) = riskPalette(entry.riskLevel)
                Surface(
                  color = eBg.copy(alpha = 0.55f),
                  shape = RoundedCornerShape(12.dp),
                  border = BorderStroke(1.dp, eBorder),
                  modifier = Modifier
                    .fillMaxWidth()
                    .heightIn(min = 48.dp)
                    .clip(RoundedCornerShape(12.dp))
                    .clickable { query = entry.nameFa }
                    .testTag("g6pd_household_entry_${entry.id}"),
                ) {
                  Row(
                    modifier = Modifier.fillMaxWidth().padding(horizontal = 12.dp, vertical = 10.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                  ) {
                    Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                      Text(
                        text = entry.nameFa,
                        style = MaterialTheme.typography.labelLarge,
                        fontWeight = FontWeight.Bold,
                        color = colors.ink,
                        maxLines = 2,
                        overflow = TextOverflow.Ellipsis,
                      )
                      Text(
                        text = entry.category.labelFa,
                        style = MaterialTheme.typography.labelSmall,
                        color = colors.muted,
                      )
                    }
                    Surface(
                      color = manoCardSurface(),
                      shape = RoundedCornerShape(8.dp),
                      border = BorderStroke(0.75.dp, eBorder),
                    ) {
                      Text(
                        text = entry.badgeFa,
                        style = MaterialTheme.typography.labelSmall,
                        fontWeight = FontWeight.ExtraBold,
                        color = eInk,
                        modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp),
                      )
                    }
                  }
                }
              }
            }
          }

          HorizontalDivider(thickness = 0.75.dp, color = manoBorderColor())

          // 4. Persisted 8-Point Interactive Home Safety Audit Checklist
          Column(
            modifier = Modifier.fillMaxWidth().testTag("g6pd_household_checklist_section"),
            verticalArrangement = Arrangement.spacedBy(10.dp),
          ) {
            Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
              Text(
                text = "چک‌لیست ذخیره شونده پایش ایمنی منزل (${toFa(G6pdHouseholdAuditEngine.CHECKLIST_ITEMS.size.toString())} محور)",
                style = MaterialTheme.typography.titleSmall,
                fontWeight = FontWeight.ExtraBold,
                color = colors.ink,
              )
              Text(
                text = "وضعیت هر بخش را ثبت کنید تا نشان آمادگی منزل روی صفحه خانه به‌روزرسانی شود.",
                style = MaterialTheme.typography.labelSmall,
                color = colors.muted,
              )
            }

            G6pdHouseholdAuditEngine.CHECKLIST_ITEMS.forEach { item ->
              val currentState = auditStates[item.id] ?: HomeAuditItemState.UNAUDITED
              val itemBorder = when (currentState) {
                HomeAuditItemState.CLEARED -> colors.sage.border
                HomeAuditItemState.TRIGGER_PRESENT -> colors.coral.accent
                HomeAuditItemState.UNAUDITED -> manoBorderColor()
              }
              val itemBg = when (currentState) {
                HomeAuditItemState.CLEARED -> colors.sage.container.copy(alpha = 0.35f)
                HomeAuditItemState.TRIGGER_PRESENT -> colors.coral.container.copy(alpha = 0.55f)
                HomeAuditItemState.UNAUDITED -> colors.background
              }

              Surface(
                color = itemBg,
                shape = RoundedCornerShape(14.dp),
                border = BorderStroke(1.dp, itemBorder),
                modifier = Modifier.fillMaxWidth().testTag("g6pd_checklist_card_${item.id}"),
              ) {
                Column(
                  modifier = Modifier.padding(12.dp),
                  verticalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                  Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                  ) {
                    Text(
                      text = item.roomLabelFa,
                      style = MaterialTheme.typography.labelSmall,
                      fontWeight = FontWeight.ExtraBold,
                      color = colors.lavender.accentInk,
                    )
                    Text(
                      text = currentState.labelFa,
                      style = MaterialTheme.typography.labelSmall,
                      fontWeight = FontWeight.Bold,
                      color = when (currentState) {
                        HomeAuditItemState.CLEARED -> colors.sage.accentInk
                        HomeAuditItemState.TRIGGER_PRESENT -> colors.coral.accentInk
                        HomeAuditItemState.UNAUDITED -> colors.muted
                      },
                    )
                  }
                  Text(
                    text = item.titleFa,
                    style = MaterialTheme.typography.labelLarge,
                    fontWeight = FontWeight.ExtraBold,
                    color = colors.ink,
                  )
                  Text(
                    text = item.detailFa,
                    style = MaterialTheme.typography.bodySmall,
                    color = colors.muted,
                  )
                  Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                  ) {
                    AuditStateToggleButton(
                      labelFa = "ایمن شد",
                      selected = currentState == HomeAuditItemState.CLEARED,
                      selectedBg = colors.sage.accent,
                      selectedInk = colors.onPrimary,
                      testTag = "g6pd_audit_${item.id}_cleared",
                      onClick = { onSetItemState(item.id, HomeAuditItemState.CLEARED) },
                      modifier = Modifier.weight(1f),
                    )
                    AuditStateToggleButton(
                      labelFa = "در منزل هست",
                      selected = currentState == HomeAuditItemState.TRIGGER_PRESENT,
                      selectedBg = colors.coral.accent,
                      selectedInk = colors.onPrimary,
                      testTag = "g6pd_audit_${item.id}_trigger_present",
                      onClick = { onSetItemState(item.id, HomeAuditItemState.TRIGGER_PRESENT) },
                      modifier = Modifier.weight(1f),
                    )
                    AuditStateToggleButton(
                      labelFa = "بررسی‌نشده",
                      selected = currentState == HomeAuditItemState.UNAUDITED,
                      selectedBg = colors.gold.container,
                      selectedInk = colors.gold.accentInk,
                      testTag = "g6pd_audit_${item.id}_unaudited",
                      onClick = { onSetItemState(item.id, HomeAuditItemState.UNAUDITED) },
                      modifier = Modifier.weight(1f),
                    )
                  }
                }
              }
            }
          }

          // 5. Always-Visible Acute Hemolysis Red Flags + Direct 115 Action
          Surface(
            color = colors.coral.container.copy(alpha = 0.78f),
            shape = RoundedCornerShape(16.dp),
            border = BorderStroke(1.dp, colors.coral.border),
            modifier = Modifier.fillMaxWidth().testTag("g6pd_household_red_flags"),
          ) {
            Column(
              modifier = Modifier.padding(14.dp),
              verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
              Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(6.dp),
              ) {
                Icon(
                  imageVector = Icons.Rounded.WarningAmber,
                  contentDescription = null,
                  tint = colors.coral.accent,
                  modifier = Modifier.size(18.dp),
                )
                Text(
                  text = "علائم خطر حمله همولیز حاد پس از تماس با محرک خانگی",
                  style = MaterialTheme.typography.labelLarge,
                  fontWeight = FontWeight.ExtraBold,
                  color = colors.coral.accentInk,
                )
              }
              G6pdActiveShieldEngine.ACUTE_HEMOLYSIS_RED_FLAGS_FA.forEach { flag ->
                Text(text = "• $flag", style = MaterialTheme.typography.bodySmall, color = colors.ink)
              }
              Button(
                onClick = {
                  val intent = Intent(Intent.ACTION_DIAL, Uri.parse("tel:115"))
                  runCatching { context.startActivity(intent) }
                },
                colors = ButtonDefaults.buttonColors(
                  containerColor = colors.coral.accent,
                  contentColor = MaterialTheme.colorScheme.onError,
                ),
                shape = RoundedCornerShape(12.dp),
                modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp).testTag("g6pd_household_call_115_btn"),
              ) {
                Icon(Icons.Rounded.Call, contentDescription = null, modifier = Modifier.size(18.dp))
                Text(
                  text = "تماس فوری با اورژانس ۱۱۵",
                  fontWeight = FontWeight.ExtraBold,
                  modifier = Modifier.padding(start = 6.dp),
                )
              }
            }
          }

          Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(6.dp),
          ) {
            Icon(
              imageVector = Icons.Rounded.HealthAndSafety,
              contentDescription = null,
              tint = colors.muted,
              modifier = Modifier.size(16.dp),
            )
            Text(
              text = "نبودن محصول یا خوراکی در فهرست به‌معنی ایمنی قطعی نیست؛ همیشه برچسب ترکیبات را بررسی و با پزشک یا داروساز مشورت کنید.",
              style = MaterialTheme.typography.labelSmall,
              color = colors.muted,
            )
          }
        }
      }
    }
  }
}

private data class QuadTone(
  val bg: androidx.compose.ui.graphics.Color,
  val border: androidx.compose.ui.graphics.Color,
  val accent: androidx.compose.ui.graphics.Color,
  val ink: androidx.compose.ui.graphics.Color,
)

@Composable
private fun riskPalette(level: G6pdHouseholdRiskLevel): QuadTone {
  val colors = ManoTheme.colors
  return when (level) {
    G6pdHouseholdRiskLevel.STRICT_AVOID ->
      QuadTone(colors.coral.container, colors.coral.border, colors.coral.accent, colors.coral.accentInk)
    G6pdHouseholdRiskLevel.CAUTION_VERIFY, G6pdHouseholdRiskLevel.UNKNOWN_REQUIRE_REVIEW ->
      QuadTone(colors.gold.container, colors.gold.border, colors.gold.accent, colors.gold.accentInk)
    G6pdHouseholdRiskLevel.USUALLY_TOLERATED ->
      QuadTone(colors.sage.container, colors.sage.border, colors.sage.accent, colors.sage.accentInk)
  }
}

@Composable
private fun ReadinessMetricPill(
  labelFa: String,
  bg: androidx.compose.ui.graphics.Color,
  ink: androidx.compose.ui.graphics.Color,
  border: androidx.compose.ui.graphics.Color,
) {
  Surface(
    color = bg,
    shape = RoundedCornerShape(8.dp),
    border = BorderStroke(0.75.dp, border),
  ) {
    Text(
      text = labelFa,
      style = MaterialTheme.typography.labelSmall,
      fontWeight = FontWeight.Bold,
      color = ink,
      modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp),
    )
  }
}

@Composable
private fun CategoryFilterChip(
  labelFa: String,
  selected: Boolean,
  testTag: String,
  onClick: () -> Unit,
) {
  val colors = ManoTheme.colors
  Surface(
    onClick = onClick,
    shape = RoundedCornerShape(12.dp),
    color = if (selected) colors.lavender.accent else colors.background,
    border = BorderStroke(1.dp, if (selected) colors.lavender.accent else manoBorderColor()),
    modifier = Modifier
      .heightIn(min = 48.dp)
      .minimumInteractiveComponentSize()
      .testTag(testTag),
  ) {
    Box(
      contentAlignment = Alignment.Center,
      modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp),
    ) {
      Text(
        text = labelFa,
        style = MaterialTheme.typography.labelMedium,
        fontWeight = FontWeight.Bold,
        color = if (selected) colors.onPrimary else colors.ink,
      )
    }
  }
}

@Composable
private fun AuditStateToggleButton(
  labelFa: String,
  selected: Boolean,
  selectedBg: androidx.compose.ui.graphics.Color,
  selectedInk: androidx.compose.ui.graphics.Color,
  testTag: String,
  onClick: () -> Unit,
  modifier: Modifier = Modifier,
) {
  val colors = ManoTheme.colors
  Surface(
    onClick = onClick,
    shape = RoundedCornerShape(10.dp),
    color = if (selected) selectedBg else manoCardSurface(),
    border = BorderStroke(1.dp, if (selected) selectedBg else manoBorderColor()),
    modifier = modifier
      .heightIn(min = 48.dp)
      .minimumInteractiveComponentSize()
      .testTag(testTag),
  ) {
    Box(
      contentAlignment = Alignment.Center,
      modifier = Modifier.padding(horizontal = 6.dp, vertical = 8.dp),
    ) {
      Text(
        text = labelFa,
        style = MaterialTheme.typography.labelSmall,
        fontWeight = FontWeight.ExtraBold,
        color = if (selected) selectedInk else colors.ink,
        maxLines = 1,
        overflow = TextOverflow.Ellipsis,
      )
    }
  }
}
