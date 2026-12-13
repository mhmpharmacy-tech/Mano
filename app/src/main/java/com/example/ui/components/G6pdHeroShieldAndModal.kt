package com.example.ui.components

import android.content.Intent
import android.net.Uri
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.spring
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.animation.togetherWith
import com.example.ui.theme.ManoMotion
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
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
import androidx.compose.material.icons.rounded.Medication
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material.icons.rounded.Shield
import androidx.compose.material.icons.rounded.WarningAmber
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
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
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import com.example.domain.model.ChildProfileDemo
import com.example.domain.util.HomeReadinessStatus
import com.example.domain.util.HomeReadinessSummary
import com.example.ui.theme.ManoTheme
import com.example.ui.theme.manoBorderColor
import com.example.ui.theme.manoCardSurface

/**
 * Adaptive Home Hero G6PD Favism Shield strip:
 * - When Active: Prominent high-contrast alert banner with saved-medication flag count, quick-check CTA, and toggle.
 * - When Inactive: Compact frosted pill with quick toggle, optional profile-history nudge, and quick-check action.
 */
@Composable
fun HeroG6pdShieldStrip(
  shieldEnabled: Boolean,
  profileHintDetected: Boolean,
  flaggedSavedCount: Int,
  isDark: Boolean,
  onToggleShield: (Boolean) -> Unit,
  onOpenQuickCheck: () -> Unit,
  homeReadinessSummary: HomeReadinessSummary? = null,
  onOpenHouseholdAudit: (() -> Unit)? = null,
  modifier: Modifier = Modifier,
) {
  val colors = ManoTheme.colors
  val toFa = SuspensionDiscardTrackerEngine::toPersianDigits
  val hasHouseholdDanger = homeReadinessSummary?.status == HomeReadinessStatus.ACTION_REQUIRED

  AnimatedContent(
    targetState = shieldEnabled,
    transitionSpec = {
      (fadeIn(animationSpec = ManoMotion.fadeEnterSpec(260)) +
        scaleIn(animationSpec = ManoMotion.scaleEnterSpec(280), initialScale = 0.984f)) togetherWith
        fadeOut(animationSpec = ManoMotion.fadeExitSpec(160))
    },
    label = "hero_g6pd_shield_state",
    modifier = modifier.fillMaxWidth(),
  ) { isActive ->
    if (isActive) {
      val hasCriticalOrCaution = flaggedSavedCount > 0 || hasHouseholdDanger
      val containerColor =
        if (hasCriticalOrCaution) {
          colors.coral.container.copy(alpha = if (isDark) 0.92f else 0.96f)
        } else {
          colors.lavender.container.copy(alpha = if (isDark) 0.88f else 0.96f)
        }
      val borderColor = if (hasCriticalOrCaution) colors.coral.accent else colors.lavender.accent
      val accentColor = if (hasCriticalOrCaution) colors.coral.accent else colors.lavender.accent
      val accentInk = if (hasCriticalOrCaution) colors.coral.accentInk else colors.lavender.accentInk

      Surface(
        shape = RoundedCornerShape(18.dp),
        color = containerColor,
        border = BorderStroke(1.5.dp, borderColor),
        modifier = Modifier.fillMaxWidth().testTag("hero_g6pd_active_banner"),
      ) {
        Column(
          modifier = Modifier.fillMaxWidth().padding(horizontal = 14.dp, vertical = 12.dp),
          verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
          Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(10.dp),
          ) {
            Surface(
              shape = CircleShape,
              color = accentColor,
              modifier = Modifier.size(38.dp),
            ) {
              Box(contentAlignment = Alignment.Center) {
                Icon(
                  imageVector = if (hasCriticalOrCaution) Icons.Rounded.WarningAmber else Icons.Rounded.Shield,
                  contentDescription = "سپر فعال فاویسم",
                  tint = colors.onPrimary,
                  modifier = Modifier.size(20.dp),
                )
              }
            }

            Column(
              modifier = Modifier.weight(1f),
              verticalArrangement = Arrangement.spacedBy(2.dp),
            ) {
              Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(6.dp),
              ) {
                Text(
                  text = "سپر فاویسم (G6PD) فعال است",
                  style = MaterialTheme.typography.titleSmall,
                  fontWeight = FontWeight.ExtraBold,
                  color = accentInk,
                  maxLines = 1,
                  overflow = TextOverflow.Ellipsis,
                  modifier = Modifier.weight(1f, fill = false),
                )
                Surface(
                  shape = RoundedCornerShape(6.dp),
                  color = manoCardSurface(),
                  border = BorderStroke(1.dp, borderColor.copy(alpha = 0.6f)),
                ) {
                  Box(modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp)) {
                    LtrText(
                      text = "G6PD ACTIVE",
                      color = accentInk,
                    )
                  }
                }
              }
              Text(
                text = when {
                  hasHouseholdDanger && homeReadinessSummary != null ->
                    homeReadinessSummary.modalHeadlineFa
                  flaggedSavedCount > 0 ->
                    "${toFa(flaggedSavedCount.toString())} داروی ثبت‌شده نیازمند بررسی فاویسم است — پرهیز از باقلا، نفتالین و حنا"
                  else ->
                    "پایش خودکار در خانه، کمد دارویی و برگه چاپی ویزیت پزشک روشن است"
                },
                style = MaterialTheme.typography.bodySmall,
                color = colors.ink,
                maxLines = 2,
                overflow = TextOverflow.Ellipsis,
              )
            }

            Switch(
              checked = true,
              onCheckedChange = onToggleShield,
              modifier = Modifier
                .minimumInteractiveComponentSize()
                .semantics { contentDescription = "تغییر وضعیت سپر فاویسم G6PD" }
                .testTag("hero_g6pd_toggle_switch"),
            )
          }

          if (homeReadinessSummary != null) {
            HeroHomeReadinessBadge(summary = homeReadinessSummary)
          }

          Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
          ) {
            Surface(
              onClick = onOpenQuickCheck,
              shape = RoundedCornerShape(14.dp),
              color = accentColor,
              contentColor = colors.onPrimary,
              modifier = Modifier
                .weight(1f)
                .heightIn(min = 48.dp)
                .minimumInteractiveComponentSize()
                .testTag("hero_g6pd_quick_check_btn"),
            ) {
              Row(
                modifier = Modifier.fillMaxWidth().padding(horizontal = 10.dp, vertical = 10.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.Center,
              ) {
                Icon(
                  imageVector = Icons.Rounded.Search,
                  contentDescription = null,
                  modifier = Modifier.size(18.dp),
                )
                Text(
                  text = "بررسی دارو",
                  style = MaterialTheme.typography.labelLarge,
                  fontWeight = FontWeight.ExtraBold,
                  maxLines = 1,
                  overflow = TextOverflow.Ellipsis,
                  modifier = Modifier.padding(start = 6.dp),
                )
              }
            }

            if (onOpenHouseholdAudit != null) {
              Surface(
                onClick = onOpenHouseholdAudit,
                shape = RoundedCornerShape(14.dp),
                color = manoCardSurface(),
                contentColor = accentInk,
                border = BorderStroke(1.25.dp, borderColor),
                modifier = Modifier
                  .weight(1f)
                  .heightIn(min = 48.dp)
                  .minimumInteractiveComponentSize()
                  .testTag("hero_g6pd_household_audit_btn"),
              ) {
                Row(
                  modifier = Modifier.fillMaxWidth().padding(horizontal = 10.dp, vertical = 10.dp),
                  verticalAlignment = Alignment.CenterVertically,
                  horizontalArrangement = Arrangement.Center,
                ) {
                  Icon(
                    imageVector = Icons.Rounded.Home,
                    contentDescription = null,
                    tint = accentColor,
                    modifier = Modifier.size(18.dp),
                  )
                  Text(
                    text = "پایش خانه و خوراکی",
                    style = MaterialTheme.typography.labelLarge,
                    fontWeight = FontWeight.ExtraBold,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                    modifier = Modifier.padding(start = 6.dp),
                  )
                }
              }
            }
          }
        }
      }
    } else {
      val pillBg = when {
        hasHouseholdDanger -> colors.coral.container.copy(alpha = if (isDark) 0.85f else 0.94f)
        profileHintDetected -> colors.gold.container.copy(alpha = if (isDark) 0.85f else 0.94f)
        isDark -> colors.heroGlass
        else -> colors.card.copy(alpha = 0.88f)
      }
      val pillBorder = when {
        hasHouseholdDanger -> colors.coral.accent
        profileHintDetected -> colors.gold.accent
        isDark -> colors.heroGlassBorder
        else -> colors.lavender.border.copy(alpha = 0.8f)
      }
      val primaryInk = when {
        hasHouseholdDanger -> colors.coral.accentInk
        profileHintDetected -> colors.gold.accentInk
        isDark -> colors.heroOnDark
        else -> colors.ink
      }
      val secondaryInk = when {
        hasHouseholdDanger || profileHintDetected -> colors.ink
        isDark -> colors.heroOnDarkMuted
        else -> colors.muted
      }

      Surface(
        shape = RoundedCornerShape(16.dp),
        color = pillBg,
        border = BorderStroke(1.dp, pillBorder),
        modifier = Modifier.fillMaxWidth().testTag("hero_g6pd_compact_pill"),
      ) {
        Column(
          modifier = Modifier.fillMaxWidth().padding(horizontal = 12.dp, vertical = 10.dp),
          verticalArrangement = Arrangement.spacedBy(8.dp),
        ) {
          Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp),
          ) {
            Surface(
              shape = CircleShape,
              color = when {
                hasHouseholdDanger -> colors.coral.accent.copy(alpha = 0.16f)
                profileHintDetected -> colors.gold.accent.copy(alpha = 0.16f)
                else -> colors.lavender.container
              },
              modifier = Modifier.size(34.dp),
            ) {
              Box(contentAlignment = Alignment.Center) {
                Icon(
                  imageVector = if (profileHintDetected || hasHouseholdDanger) {
                    Icons.Rounded.WarningAmber
                  } else {
                    Icons.Rounded.Shield
                  },
                  contentDescription = null,
                  tint = when {
                    hasHouseholdDanger -> colors.coral.accent
                    profileHintDetected -> colors.gold.accent
                    else -> colors.lavender.accent
                  },
                  modifier = Modifier.size(18.dp),
                )
              }
            }

            Column(
              modifier = Modifier.weight(1f),
              verticalArrangement = Arrangement.spacedBy(1.dp),
            ) {
              Text(
                text = if (profileHintDetected) "سابقه فاویسم در پرونده — فعال‌سازی سپر" else "سپر فاویسم (G6PD): غیرفعال",
                style = MaterialTheme.typography.labelLarge,
                fontWeight = FontWeight.Bold,
                color = primaryInk,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
              )
              Text(
                text = homeReadinessSummary?.heroBadgeLabelFa ?: "بررسی سریع داروهای ممنوع و محرک‌های خانگی",
                style = MaterialTheme.typography.labelSmall,
                color = secondaryInk,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
              )
            }

            Switch(
              checked = false,
              onCheckedChange = onToggleShield,
              modifier = Modifier
                .minimumInteractiveComponentSize()
                .semantics { contentDescription = "فعال‌سازی سپر فاویسم G6PD" }
                .testTag("hero_g6pd_toggle_switch"),
            )
          }

          Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
          ) {
            Surface(
              onClick = onOpenQuickCheck,
              shape = RoundedCornerShape(12.dp),
              color = if (isDark) colors.card.copy(alpha = 0.18f) else colors.lavender.container,
              border = BorderStroke(1.dp, if (isDark) colors.heroGlassBorder else colors.lavender.border),
              modifier = Modifier
                .weight(1f)
                .heightIn(min = 48.dp)
                .minimumInteractiveComponentSize()
                .testTag("hero_g6pd_quick_check_btn"),
            ) {
              Row(
                modifier = Modifier.fillMaxWidth().padding(horizontal = 10.dp, vertical = 8.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.Center,
              ) {
                Icon(
                  imageVector = Icons.Rounded.Search,
                  contentDescription = null,
                  tint = if (isDark) colors.heroOnDark else colors.lavender.accentInk,
                  modifier = Modifier.size(16.dp),
                )
                Text(
                  text = "بررسی دارو",
                  style = MaterialTheme.typography.labelMedium,
                  fontWeight = FontWeight.ExtraBold,
                  color = if (isDark) colors.heroOnDark else colors.lavender.accentInk,
                  maxLines = 1,
                  overflow = TextOverflow.Ellipsis,
                  modifier = Modifier.padding(start = 4.dp),
                )
              }
            }

            if (onOpenHouseholdAudit != null) {
              Surface(
                onClick = onOpenHouseholdAudit,
                shape = RoundedCornerShape(12.dp),
                color = if (hasHouseholdDanger) {
                  colors.coral.accent
                } else if (isDark) {
                  colors.card.copy(alpha = 0.14f)
                } else {
                  manoCardSurface()
                },
                border = BorderStroke(
                  1.dp,
                  if (hasHouseholdDanger) colors.coral.accent else if (isDark) colors.heroGlassBorder else colors.sage.border,
                ),
                modifier = Modifier
                  .weight(1f)
                  .heightIn(min = 48.dp)
                  .minimumInteractiveComponentSize()
                  .testTag("hero_g6pd_household_audit_btn"),
              ) {
                Row(
                  modifier = Modifier.fillMaxWidth().padding(horizontal = 10.dp, vertical = 8.dp),
                  verticalAlignment = Alignment.CenterVertically,
                  horizontalArrangement = Arrangement.Center,
                ) {
                  Icon(
                    imageVector = Icons.Rounded.Home,
                    contentDescription = null,
                    tint = if (hasHouseholdDanger) {
                      colors.onPrimary
                    } else if (isDark) {
                      colors.heroOnDark
                    } else {
                      colors.sage.accent
                    },
                    modifier = Modifier.size(16.dp),
                  )
                  Text(
                    text = "پایش خانه و خوراکی",
                    style = MaterialTheme.typography.labelMedium,
                    fontWeight = FontWeight.ExtraBold,
                    color = if (hasHouseholdDanger) {
                      colors.onPrimary
                    } else if (isDark) {
                      colors.heroOnDark
                    } else {
                      colors.ink
                    },
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                    modifier = Modifier.padding(start = 4.dp),
                  )
                }
              }
            }
          }
        }
      }
    }
  }
}

private data class HeroReadinessTone(
  val bg: androidx.compose.ui.graphics.Color,
  val border: androidx.compose.ui.graphics.Color,
  val ink: androidx.compose.ui.graphics.Color,
  val icon: androidx.compose.ui.graphics.vector.ImageVector,
)

@Composable
private fun HeroHomeReadinessBadge(summary: HomeReadinessSummary) {
  val colors = ManoTheme.colors
  val tone = when (summary.status) {
    HomeReadinessStatus.ACTION_REQUIRED ->
      HeroReadinessTone(manoCardSurface(), colors.coral.accent, colors.coral.accentInk, Icons.Rounded.WarningAmber)
    HomeReadinessStatus.READY ->
      HeroReadinessTone(colors.sage.container, colors.sage.border, colors.sage.accentInk, Icons.Rounded.CheckCircle)
    HomeReadinessStatus.IN_PROGRESS ->
      HeroReadinessTone(colors.gold.container, colors.gold.border, colors.gold.accentInk, Icons.Rounded.Home)
    HomeReadinessStatus.UNAUDITED ->
      HeroReadinessTone(manoCardSurface().copy(alpha = 0.88f), manoBorderColor(), colors.muted, Icons.Rounded.Home)
  }
  Surface(
    color = tone.bg,
    shape = RoundedCornerShape(10.dp),
    border = BorderStroke(1.dp, tone.border),
    modifier = Modifier.testTag("hero_g6pd_home_readiness_badge"),
  ) {
    Row(
      modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp),
      verticalAlignment = Alignment.CenterVertically,
      horizontalArrangement = Arrangement.spacedBy(6.dp),
    ) {
      Icon(
        imageVector = tone.icon,
        contentDescription = null,
        tint = tone.ink,
        modifier = Modifier.size(15.dp),
      )
      Text(
        text = summary.heroBadgeLabelFa,
        style = MaterialTheme.typography.labelSmall,
        fontWeight = FontWeight.ExtraBold,
        color = tone.ink,
      )
    }
  }
}

/**
 * Deterministic Offline Quick-Check Drug Trigger Modal:
 * - Instant search (Persian/English normalized)
 * - 10 quick trigger chips (fava beans, naphthalene, henna, priority drugs)
 * - Fail-closed verdict card with CPIC 2023 / WHO / AAP citations
 * - Automatic multi-source audit of saved child medications (Home Cabinet + Treatment Plan + Profile)
 * - Acute hemolysis red flags + direct 115 dialer action
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun G6pdQuickCheckModal(
  shieldEnabled: Boolean,
  childProfile: ChildProfileDemo?,
  treatmentPlanMedNamesFa: List<String>,
  onToggleShield: (Boolean) -> Unit,
  onDismiss: () -> Unit,
) {
  val colors = ManoTheme.colors
  val context = LocalContext.current
  val toFa = SuspensionDiscardTrackerEngine::toPersianDigits

  var query by rememberSaveable { mutableStateOf("") }
  val lookup = remember(query) { G6pdActiveShieldEngine.evaluateQuery(query) }

  val savedAuditItems = remember(childProfile?.currentMedsFa, treatmentPlanMedNamesFa) {
    val cabinetItems = HomeMedicineCabinetEngine.loadFromPreferences(context)
    G6pdActiveShieldEngine.auditSavedMedications(
      cabinetItems = cabinetItems,
      treatmentPlanMedNamesFa = treatmentPlanMedNamesFa,
      currentMedsFa = childProfile?.currentMedsFa,
    )
  }

  val flaggedCount = remember(savedAuditItems) {
    savedAuditItems.count {
      it.severity == G6pdAuditSeverity.CRITICAL ||
        it.severity == G6pdAuditSeverity.CAUTION ||
        it.severity == G6pdAuditSeverity.UNKNOWN
    }
  }

  val (resBg, resBorder, resInk) = when (lookup.tier) {
    G6pdShieldRiskTier.HIGH_AVOID, G6pdShieldRiskTier.HOUSEHOLD_TRIGGER_AVOID ->
      Triple(colors.coral.container, colors.coral.border, colors.coral.accentInk)
    G6pdShieldRiskTier.CAUTION_REGIMEN_DEPENDENT, G6pdShieldRiskTier.UNKNOWN_REQUIRE_REVIEW ->
      Triple(colors.gold.container, colors.gold.border, colors.gold.accentInk)
    G6pdShieldRiskTier.CPIC_LOW_TO_NO_REVIEW ->
      Triple(colors.cyan.container, colors.cyan.border, colors.cyan.accentInk)
    G6pdShieldRiskTier.STANDARD_ANTIPYRETIC_USUAL_DOSE ->
      Triple(colors.sage.container, colors.sage.border, colors.sage.accentInk)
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
        .widthIn(max = 600.dp)
        .heightIn(max = 760.dp)
        .testTag("g6pd_quick_check_modal"),
    ) {
      Column(modifier = Modifier.fillMaxWidth()) {
        // Sticky Header
        Row(
          modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = 16.dp, vertical = 14.dp),
          verticalAlignment = Alignment.CenterVertically,
          horizontalArrangement = Arrangement.spacedBy(10.dp),
        ) {
          Surface(
            color = if (shieldEnabled) colors.coral.container else colors.lavender.container,
            shape = RoundedCornerShape(12.dp),
            modifier = Modifier.size(40.dp),
          ) {
            Box(contentAlignment = Alignment.Center) {
              Icon(
                imageVector = Icons.Rounded.Shield,
                contentDescription = null,
                tint = if (shieldEnabled) colors.coral.accent else colors.lavender.accent,
                modifier = Modifier.size(22.dp),
              )
            }
          }
          Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
            Text(
              text = "بررسی سریع دارو و محرک فاویسم (G6PD)",
              style = MaterialTheme.typography.titleMedium,
              fontWeight = FontWeight.ExtraBold,
              color = colors.ink,
            )
            Text(
              text = "بررسی آفلاین و قطعی بر پایه CPIC 2023 و WHO/AAP",
              style = MaterialTheme.typography.labelSmall,
              color = colors.muted,
            )
          }
          ManoIconButton(
            icon = Icons.Rounded.Close,
            contentDescription = "بستن پنجره بررسی فاویسم",
            onClick = onDismiss,
            testTag = "g6pd_modal_close_btn",
          )
        }

        HorizontalDivider(thickness = 0.75.dp, color = manoBorderColor())

        // Scrollable Modal Body
        Column(
          modifier = Modifier
            .fillMaxWidth()
            .weight(1f, fill = false)
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 16.dp, vertical = 14.dp),
          verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
          // 1. Live Shield Status Toggle Row
          Surface(
            color = if (shieldEnabled) colors.lavender.container else colors.background,
            shape = RoundedCornerShape(14.dp),
            border = BorderStroke(1.dp, if (shieldEnabled) colors.lavender.accent else manoBorderColor()),
            modifier = Modifier
              .fillMaxWidth()
              .heightIn(min = 52.dp)
              .clip(RoundedCornerShape(14.dp))
              .clickable { onToggleShield(!shieldEnabled) }
              .testTag("g6pd_modal_shield_toggle_row"),
          ) {
            Row(
              modifier = Modifier.fillMaxWidth().padding(horizontal = 12.dp, vertical = 8.dp),
              verticalAlignment = Alignment.CenterVertically,
              horizontalArrangement = Arrangement.SpaceBetween,
            ) {
              Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                Text(
                  text = if (shieldEnabled) "سپر فعال فاویسم (G6PD) روشن است" else "فعال‌سازی سپر فاویسم برای کودک",
                  style = MaterialTheme.typography.labelLarge,
                  fontWeight = FontWeight.ExtraBold,
                  color = if (shieldEnabled) colors.lavender.accentInk else colors.ink,
                )
                Text(
                  text = "همگام با صفحه خانه، کمد دارویی و برگه چاپی ویزیت پزشک",
                  style = MaterialTheme.typography.labelSmall,
                  color = colors.muted,
                )
              }
              Switch(
                checked = shieldEnabled,
                onCheckedChange = onToggleShield,
                modifier = Modifier
                  .minimumInteractiveComponentSize()
                  .testTag("g6pd_modal_shield_switch"),
              )
            }
          }

          // 2. Instant Search Input
          ManoInput(
            value = query,
            onValueChange = { query = it },
            label = "نام دارو، ماده مؤثره یا محرک خانگی",
            placeholder = "باقلا، نفتالین، حنا، داپسون، نیتروفورانتوئین، کوتریموکسازول، آسپرین...",
            leadingIcon = Icons.Rounded.Search,
            trailingIcon = {
              if (query.isNotEmpty()) {
                ManoIconButton(
                  icon = Icons.Rounded.Close,
                  contentDescription = "پاک کردن جست‌وجوی فاویسم",
                  onClick = { query = "" },
                  testTag = "g6pd_modal_search_clear",
                )
              }
            },
            testTag = "g6pd_modal_search_input",
          )

          // 3. Quick Trigger Chips
          FlowRow(
            horizontalArrangement = Arrangement.spacedBy(6.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp),
          ) {
            G6pdActiveShieldEngine.QUICK_CHIPS_FA.forEach { chip ->
              val isSelected = G6pdActiveShieldEngine.normalize(query) == G6pdActiveShieldEngine.normalize(chip)
              Surface(
                color = if (isSelected) colors.lavender.container else colors.background,
                shape = RoundedCornerShape(12.dp),
                border = BorderStroke(1.dp, if (isSelected) colors.lavender.accent else manoBorderColor()),
                modifier = Modifier
                  .heightIn(min = 48.dp)
                  .clip(RoundedCornerShape(12.dp))
                  .clickable { query = chip }
                  .testTag("g6pd_modal_chip_$chip"),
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

          // 4. Deterministic Verdict Card (when query entered)
          if (query.isNotBlank()) {
            Surface(
              color = resBg,
              shape = RoundedCornerShape(16.dp),
              border = BorderStroke(1.25.dp, resBorder),
              modifier = Modifier.fillMaxWidth().testTag("g6pd_modal_result_${lookup.tier.name}"),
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
                    text = lookup.headlineFa,
                    style = MaterialTheme.typography.titleSmall,
                    fontWeight = FontWeight.ExtraBold,
                    color = resInk,
                    modifier = Modifier.weight(1f),
                  )
                  Surface(color = manoCardSurface(), shape = RoundedCornerShape(8.dp)) {
                    Text(
                      text = lookup.badgeFa,
                      style = MaterialTheme.typography.labelSmall,
                      fontWeight = FontWeight.ExtraBold,
                      color = resInk,
                      modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp),
                    )
                  }
                }
                Text(
                  text = lookup.guidanceFa,
                  style = MaterialTheme.typography.bodySmall,
                  color = colors.ink,
                )
                LtrText(text = lookup.citationFa, color = colors.muted)
              }
            }
          }

          // 5. Saved Child Medications & Home Cabinet Audit Section
          Surface(
            color = colors.background,
            shape = RoundedCornerShape(16.dp),
            border = BorderStroke(1.dp, manoBorderColor()),
            modifier = Modifier.fillMaxWidth().testTag("g6pd_modal_saved_meds_section"),
          ) {
            Column(
              modifier = Modifier.padding(14.dp),
              verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
              Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp),
              ) {
                Icon(
                  imageVector = Icons.Rounded.Medication,
                  contentDescription = null,
                  tint = colors.lavender.accent,
                  modifier = Modifier.size(20.dp),
                )
                Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(1.dp)) {
                  Text(
                    text = "بررسی خودکار داروهای ثبت‌شده کودک و کمد خانگی",
                    style = MaterialTheme.typography.labelLarge,
                    fontWeight = FontWeight.ExtraBold,
                    color = colors.ink,
                  )
                  Text(
                    text = if (savedAuditItems.isEmpty()) {
                      "هنوز دارویی در کمد خانگی، برنامه درمانی یا پرونده کودک ثبت نشده است."
                    } else {
                      "${toFa(savedAuditItems.size.toString())} قلم بررسی شد (${toFa(flaggedCount.toString())} مورد نیازمند توجه یا تأیید داروساز)"
                    },
                    style = MaterialTheme.typography.labelSmall,
                    color = colors.muted,
                  )
                }
              }

              if (savedAuditItems.isEmpty()) {
                Text(
                  text = "با ثبت داروهای کودک در پرونده، برنامه درمانی یا کمد دارویی، وضعیت فاویسم آن‌ها به‌طور خودکار در این بخش بررسی می‌شود.",
                  style = MaterialTheme.typography.bodySmall,
                  color = colors.muted,
                )
              } else {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                  savedAuditItems.forEach { item ->
                    val (itemBg, itemBorder, itemInk) = when (item.severity) {
                      G6pdAuditSeverity.CRITICAL ->
                        Triple(colors.coral.container, colors.coral.border, colors.coral.accentInk)
                      G6pdAuditSeverity.CAUTION, G6pdAuditSeverity.UNKNOWN ->
                        Triple(colors.gold.container, colors.gold.border, colors.gold.accentInk)
                      G6pdAuditSeverity.INFO ->
                        Triple(colors.cyan.container, colors.cyan.border, colors.cyan.accentInk)
                      G6pdAuditSeverity.STANDARD ->
                        Triple(colors.sage.container, colors.sage.border, colors.sage.accentInk)
                    }
                    Surface(
                      color = itemBg.copy(alpha = 0.72f),
                      shape = RoundedCornerShape(12.dp),
                      border = BorderStroke(1.dp, itemBorder),
                      modifier = Modifier
                        .fillMaxWidth()
                        .heightIn(min = 48.dp)
                        .clip(RoundedCornerShape(12.dp))
                        .clickable { query = item.medicationLabelFa }
                        .testTag("g6pd_modal_audit_item_${item.id}"),
                    ) {
                      Row(
                        modifier = Modifier.fillMaxWidth().padding(horizontal = 12.dp, vertical = 10.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                      ) {
                        Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                          Text(
                            text = item.medicationLabelFa,
                            style = MaterialTheme.typography.labelLarge,
                            fontWeight = FontWeight.ExtraBold,
                            color = colors.ink,
                          )
                          Text(
                            text = item.sourceLabelFa,
                            style = MaterialTheme.typography.labelSmall,
                            color = colors.muted,
                          )
                        }
                        Surface(
                          color = manoCardSurface(),
                          shape = RoundedCornerShape(8.dp),
                          border = BorderStroke(0.75.dp, itemBorder),
                        ) {
                          Text(
                            text = item.badgeFa,
                            style = MaterialTheme.typography.labelSmall,
                            fontWeight = FontWeight.ExtraBold,
                            color = itemInk,
                            modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp),
                          )
                        }
                      }
                    }
                  }
                }
              }
            }
          }

          // 6. Acute Hemolysis Red Flags + Emergency 115 Call
          Surface(
            color = colors.coral.container.copy(alpha = 0.78f),
            shape = RoundedCornerShape(16.dp),
            border = BorderStroke(1.dp, colors.coral.border),
            modifier = Modifier.fillMaxWidth().testTag("g6pd_modal_red_flags"),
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
                  text = "علائم خطر حمله همولیز حاد — مراجعه فوری به اورژانس",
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
                modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp).testTag("g6pd_modal_call_115_btn"),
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
              text = "نبودن دارو در این فهرست به‌معنی بی‌خطر بودن آن نیست؛ پیش از مصرف هر دارو با پزشک یا داروساز تطبیق دهید.",
              style = MaterialTheme.typography.labelSmall,
              color = colors.muted,
            )
          }
        }
      }
    }
  }
}
