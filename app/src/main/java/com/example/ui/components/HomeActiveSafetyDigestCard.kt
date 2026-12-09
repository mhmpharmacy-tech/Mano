package com.example.ui.components

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.MedicalServices
import androidx.compose.material.icons.rounded.Schedule
import androidx.compose.material.icons.rounded.WarningAmber
import androidx.compose.material.icons.rounded.WaterDrop
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.ui.theme.ManoTheme
import com.example.ui.theme.manoBorderColor
import com.example.ui.theme.manoCardSurface

private data class DigestAlertRow(
  val id: String,
  val textFa: String,
  val targetMedicines: Boolean,
)

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun HomeActiveSafetyDigestCard(
  onOpenMedicines: () -> Unit,
  onOpenSymptoms: () -> Unit,
  g6pdShieldEnabledOverride: Boolean? = null,
  modifier: Modifier = Modifier,
) {
  val colors = ManoTheme.colors
  val context = LocalContext.current

  val (urgent, caution, active) = remember(g6pdShieldEnabledOverride) {
    val now = System.currentTimeMillis()
    val toFa = SuspensionDiscardTrackerEngine::toPersianDigits
    val suspensions = SuspensionDiscardTrackerEngine.loadFromPreferences(context)
      .map { SuspensionDiscardTrackerEngine.evaluate(it, now) }
    val cabinetItems = HomeMedicineCabinetEngine.loadFromPreferences(context)
    val cabinetAudit = HomeMedicineCabinetEngine.audit(cabinetItems, now)
    val latestOrs = PediatricOrsEngine.loadLatestFromPreferences(context, now)
    val g6pdEnabled = g6pdShieldEnabledOverride ?: G6pdActiveShieldEngine.isEnabled(context)
    val g6pdFlags = G6pdActiveShieldEngine.auditCabinet(cabinetItems, g6pdEnabled)

    val urgentList = mutableListOf<DigestAlertRow>()
    val cautionList = mutableListOf<DigestAlertRow>()
    val activeList = mutableListOf<DigestAlertRow>()

    if (latestOrs?.tier == DehydrationSeverityTier.SEVERE_RED_FLAG) {
      urgentList.add(DigestAlertRow("ors_urgent", "اورژانس کم‌آبی امروز: ${latestOrs.headlineFa}", false))
    } else if (latestOrs?.tier == DehydrationSeverityTier.MILD_MODERATE) {
      cautionList.add(DigestAlertRow("ors_plan_b", "پایش ORS امروز: ${latestOrs.badgeFa}", false))
    }

    suspensions.forEach { ev ->
      when (ev.status) {
        SuspensionBottleStatus.EXPIRED ->
          urgentList.add(
            DigestAlertRow(
              "susp_${ev.bottle.id}",
              "${ev.bottle.drugNameFa}: مهلت دورریزی گذشته (${ev.discardJalaliFa}) — دور بریزید",
              true,
            ),
          )
        SuspensionBottleStatus.EXPIRING_TODAY, SuspensionBottleStatus.EXPIRING_SOON ->
          cautionList.add(
            DigestAlertRow(
              "susp_${ev.bottle.id}",
              "${ev.bottle.drugNameFa}: ${ev.countdownLabelFa} (دورریزی ${ev.discardJalaliFa})",
              true,
            ),
          )
        SuspensionBottleStatus.ACTIVE ->
          activeList.add(
            DigestAlertRow(
              "susp_${ev.bottle.id}",
              "${ev.bottle.drugNameFa}: ${toFa(ev.remainingDays.toString())} روز باقی‌مانده (تا ${ev.discardJalaliFa})",
              true,
            ),
          )
      }
    }

    cabinetAudit.overlaps.forEach { ov ->
      if (ov.severity == CabinetOverlapSeverity.CRITICAL) {
        urgentList.add(DigestAlertRow(ov.id, ov.titleFa, true))
      } else {
        cautionList.add(DigestAlertRow(ov.id, ov.titleFa, true))
      }
    }

    if (cabinetAudit.expiredCount > 0) {
      urgentList.add(
        DigestAlertRow(
          "cab_exp",
          "${toFa(cabinetAudit.expiredCount.toString())} قلم داروی منقضی در کمد خانگی — بررسی و دورریزی",
          true,
        ),
      )
    } else if (cabinetAudit.expiringSoonCount > 0) {
      cautionList.add(
        DigestAlertRow(
          "cab_soon",
          "${toFa(cabinetAudit.expiringSoonCount.toString())} قلم دارو در کمد خانگی نزدیک انقضا است",
          true,
        ),
      )
    }

    if (g6pdEnabled) {
      g6pdFlags.forEach { flag ->
        if (flag.isCritical) {
          urgentList.add(DigestAlertRow("g6pd_cab_${flag.itemId}", flag.titleFa, true))
        } else {
          cautionList.add(DigestAlertRow("g6pd_cab_${flag.itemId}", flag.titleFa, true))
        }
      }
      activeList.add(
        DigestAlertRow(
          "g6pd_shield_active",
          "سپر فعال فاویسم (G6PD) روشن است — پرهیز از باقلا، نفتالین، حنا و داروهای همولیتیک",
          true,
        ),
      )
    }

    Triple(urgentList.toList(), cautionList.toList(), activeList.toList())
  }

  val hasAlerts = urgent.isNotEmpty() || caution.isNotEmpty() || active.isNotEmpty()
  val cardBg = when {
    urgent.isNotEmpty() -> colors.coral.container.copy(alpha = 0.55f)
    caution.isNotEmpty() -> colors.gold.container.copy(alpha = 0.48f)
    else -> manoCardSurface()
  }
  val cardBorder = when {
    urgent.isNotEmpty() -> colors.coral.border
    caution.isNotEmpty() -> colors.gold.border
    else -> manoBorderColor()
  }

  Surface(
    color = cardBg,
    shape = ManoComponentDefaults.CardShape,
    border = BorderStroke(1.dp, cardBorder),
    modifier = modifier.fillMaxWidth().testTag("home_active_safety_digest"),
  ) {
    Column(
      modifier = Modifier.padding(horizontal = 14.dp, vertical = if (hasAlerts) 14.dp else 12.dp),
      verticalArrangement = Arrangement.spacedBy(if (hasAlerts) 10.dp else 8.dp),
    ) {
      Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(10.dp),
      ) {
        Surface(
          color = when {
            urgent.isNotEmpty() -> colors.coral.container
            caution.isNotEmpty() -> colors.gold.container
            else -> colors.sage.container
          },
          shape = RoundedCornerShape(11.dp),
          modifier = Modifier.size(38.dp),
        ) {
          Icon(
            imageVector = if (urgent.isNotEmpty()) Icons.Rounded.WarningAmber else Icons.Rounded.CheckCircle,
            contentDescription = null,
            tint = when {
              urgent.isNotEmpty() -> colors.coral.accent
              caution.isNotEmpty() -> colors.gold.accent
              else -> colors.sage.accent
            },
            modifier = Modifier.padding(8.dp),
          )
        }
        Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
          Text(
            text = "پایش ایمنی امروز و سوسپانسیون‌های فعال",
            style = MaterialTheme.typography.titleSmall,
            fontWeight = FontWeight.ExtraBold,
            color = colors.ink,
          )
          Text(
            text = if (hasAlerts) {
              "وضعیت زنده سوسپانسیون‌ها، کمد داروی خانگی و کم‌آبی/ORS"
            } else {
              "هشدار منقضی یا هم‌پوشانی فعالی ثبت نشده — دسترسی سریع به ابزارهای پایش"
            },
            style = MaterialTheme.typography.bodySmall,
            color = colors.muted,
          )
        }
      }

      if (hasAlerts) {
        Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
          urgent.forEach { row ->
            DigestRowPill(
              text = row.textFa,
              borderColor = colors.coral.border,
              textColor = colors.coral.accentInk,
              isUrgent = true,
              onClick = { if (row.targetMedicines) onOpenMedicines() else onOpenSymptoms() },
            )
          }
          caution.forEach { row ->
            DigestRowPill(
              text = row.textFa,
              borderColor = colors.gold.border,
              textColor = colors.gold.accentInk,
              isUrgent = false,
              onClick = { if (row.targetMedicines) onOpenMedicines() else onOpenSymptoms() },
            )
          }
          active.forEach { row ->
            DigestRowPill(
              text = row.textFa,
              borderColor = colors.sage.border,
              textColor = colors.sage.accentInk,
              isUrgent = false,
              onClick = { if (row.targetMedicines) onOpenMedicines() else onOpenSymptoms() },
            )
          }
        }
      }

      FlowRow(
        horizontalArrangement = Arrangement.spacedBy(8.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp),
      ) {
        Surface(
          color = manoCardSurface(),
          shape = ManoComponentDefaults.ButtonShape,
          border = BorderStroke(1.dp, manoBorderColor()),
          modifier = Modifier
            .heightIn(min = 48.dp)
            .clip(ManoComponentDefaults.ButtonShape)
            .clickable(onClick = onOpenMedicines)
            .testTag("home_digest_open_medicines"),
        ) {
          Row(
            modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(6.dp),
          ) {
            Icon(Icons.Rounded.MedicalServices, contentDescription = null, tint = colors.sage.accent, modifier = Modifier.size(16.dp))
            Text(
              text = "کمد و سوسپانسیون",
              style = MaterialTheme.typography.labelMedium,
              fontWeight = FontWeight.Bold,
              color = colors.ink,
            )
          }
        }
        Surface(
          color = colors.cyan.container,
          shape = ManoComponentDefaults.ButtonShape,
          border = BorderStroke(1.dp, colors.cyan.border),
          modifier = Modifier
            .heightIn(min = 48.dp)
            .clip(ManoComponentDefaults.ButtonShape)
            .clickable(onClick = onOpenSymptoms)
            .testTag("home_digest_open_ors"),
        ) {
          Row(
            modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(6.dp),
          ) {
            Icon(Icons.Rounded.WaterDrop, contentDescription = null, tint = colors.cyan.accent, modifier = Modifier.size(16.dp))
            Text(
              text = "ارزیاب کم‌آبی / ORS",
              style = MaterialTheme.typography.labelMedium,
              fontWeight = FontWeight.Bold,
              color = colors.cyan.accentInk,
            )
          }
        }
      }
    }
  }
}

@Composable
private fun DigestRowPill(
  text: String,
  borderColor: androidx.compose.ui.graphics.Color,
  textColor: androidx.compose.ui.graphics.Color,
  isUrgent: Boolean,
  onClick: () -> Unit,
) {
  Surface(
    color = manoCardSurface(),
    shape = RoundedCornerShape(12.dp),
    border = BorderStroke(1.dp, borderColor),
    modifier = Modifier
      .fillMaxWidth()
      .heightIn(min = 48.dp)
      .clip(RoundedCornerShape(12.dp))
      .clickable(onClick = onClick),
  ) {
    Row(
      modifier = Modifier.padding(horizontal = 10.dp, vertical = 10.dp),
      verticalAlignment = Alignment.CenterVertically,
      horizontalArrangement = Arrangement.spacedBy(8.dp),
    ) {
      Icon(
        imageVector = if (isUrgent) Icons.Rounded.WarningAmber else Icons.Rounded.Schedule,
        contentDescription = null,
        tint = textColor,
        modifier = Modifier.size(16.dp),
      )
      Text(
        text = text,
        style = MaterialTheme.typography.bodySmall,
        fontWeight = if (isUrgent) FontWeight.ExtraBold else FontWeight.SemiBold,
        color = textColor,
      )
    }
  }
}
