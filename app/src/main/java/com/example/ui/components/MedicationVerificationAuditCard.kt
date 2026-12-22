package com.example.ui.components

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.ContentCopy
import androidx.compose.material.icons.rounded.FactCheck
import androidx.compose.material.icons.rounded.WarningAmber
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.domain.util.MedicationVerificationAudit
import com.example.domain.util.PersianNormalizer
import com.example.domain.util.VerificationAuditFilter
import com.example.domain.util.VerificationAuditStatus
import com.example.ui.theme.ManoTheme
import com.example.ui.theme.manoBorderColor
import com.example.ui.theme.manoCardSurface
import com.example.ui.util.ManoLinkShareHelper

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun MedicationVerificationAuditCard(
  onShowFeedback: (String) -> Unit = {},
  modifier: Modifier = Modifier,
) {
  val context = LocalContext.current
  val colors = ManoTheme.colors
  var filter by rememberSaveable { mutableStateOf(VerificationAuditFilter.ALL) }
  val items = remember(filter) { MedicationVerificationAudit.filter(filter) }
  val m = MedicationVerificationAudit.METRICS

  SectionCard(modifier = modifier.testTag("medication_verification_audit_desk")) {
    Row(
      modifier = Modifier.fillMaxWidth(),
      verticalAlignment = Alignment.CenterVertically,
      horizontalArrangement = Arrangement.spacedBy(8.dp),
    ) {
      Icon(
        imageVector = Icons.Rounded.FactCheck,
        contentDescription = null,
        tint = colors.cyan.accent,
        modifier = Modifier.size(22.dp),
      )
      Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
        Text(
          text = "میز ممیزی نهایی بانک دارویی و بروشورهای ایران",
          style = MaterialTheme.typography.titleMedium,
          fontWeight = FontWeight.ExtraBold,
        )
        Text(
          text = "ردیابی اقلام REVIEW_ONLY، تعارض‌های غلظت/نگهداری و قرنطینه تصاویر؛ صرفاً ویژه داروساز تأییدشده.",
          style = MaterialTheme.typography.bodySmall,
          color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
      }
    }

    FlowRow(
      horizontalArrangement = Arrangement.spacedBy(8.dp),
      verticalArrangement = Arrangement.spacedBy(6.dp),
      modifier = Modifier.fillMaxWidth(),
    ) {
      AuditMetricPill(
        labelFa = "مرز خانواده / KB",
        valueFa = "${PersianNormalizer.toPersianDigits(m.familyMonographsCount.toString())} تایید · ${PersianNormalizer.toPersianDigits(m.pharmacistKbCount.toString())} KB",
        bg = colors.sage.container,
        ink = colors.sage.accentInk,
      )
      AuditMetricPill(
        labelFa = "بروشور رقیق‌سازی",
        valueFa = "${PersianNormalizer.toPersianDigits(m.reconstitutionLeafletsPending.toString())} از ${PersianNormalizer.toPersianDigits(m.reconstitutionTotalSkus.toString())} در انتظار",
        bg = colors.gold.container,
        ink = colors.gold.accentInk,
      )
      AuditMetricPill(
        labelFa = "نگهداری موقت",
        valueFa = "${PersianNormalizer.toPersianDigits(m.provisionalStorageCount.toString())} مورد (۰ بروشور ایران)",
        bg = colors.gold.container,
        ink = colors.gold.accentInk,
      )
      AuditMetricPill(
        labelFa = "قرنطینه تصویر",
        valueFa = "${PersianNormalizer.toPersianDigits(m.quarantinedWatermarkPhotos.toString())} واترمارک · ${PersianNormalizer.toPersianDigits(m.blockedFormulaAssets.toString())} مسدود",
        bg = colors.coral.container,
        ink = colors.coral.accentInk,
      )
    }

    FlowRow(
      horizontalArrangement = Arrangement.spacedBy(6.dp),
      verticalArrangement = Arrangement.spacedBy(4.dp),
      modifier = Modifier.fillMaxWidth(),
    ) {
      VerificationAuditFilter.entries.forEach { f ->
        FilterChip(
          selected = filter == f,
          onClick = { filter = f },
          label = { Text(f.labelFa) },
          modifier = Modifier.testTag("audit_filter_${f.name.lowercase()}"),
        )
      }
    }

    Column(verticalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
      items.forEach { item ->
        val (badgeBg, badgeInk) =
          when (item.status) {
            VerificationAuditStatus.FAMILY_VERIFIED -> colors.sage.container to colors.sage.accentInk
            VerificationAuditStatus.IRAN_LEAFLET_PENDING -> colors.gold.container to colors.gold.accentInk
            VerificationAuditStatus.CONFLICT_HOLD,
            VerificationAuditStatus.PHOTO_QUARANTINE -> colors.coral.container to colors.coral.accentInk
          }
        Surface(
          color = manoCardSurface(),
          shape = RoundedCornerShape(14.dp),
          border = BorderStroke(1.dp, manoBorderColor()),
          modifier = Modifier.fillMaxWidth().testTag("audit_item_${item.id}"),
        ) {
          Column(
            modifier = Modifier.padding(12.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp),
          ) {
            Row(
              modifier = Modifier.fillMaxWidth(),
              horizontalArrangement = Arrangement.SpaceBetween,
              verticalAlignment = Alignment.CenterVertically,
            ) {
              Text(
                text = item.titleFa,
                style = MaterialTheme.typography.labelLarge,
                fontWeight = FontWeight.Bold,
                modifier = Modifier.weight(1f),
              )
              Surface(color = badgeBg, shape = RoundedCornerShape(50)) {
                Text(
                  text = item.statusBadgeFa,
                  style = MaterialTheme.typography.labelSmall,
                  fontWeight = FontWeight.Bold,
                  color = badgeInk,
                  modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp),
                )
              }
            }
            Text(
              text = item.scopeNoteFa,
              style = MaterialTheme.typography.bodySmall,
              color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
            Row(
              horizontalArrangement = Arrangement.spacedBy(6.dp),
              verticalAlignment = Alignment.Top,
            ) {
              Icon(
                imageVector = Icons.Rounded.WarningAmber,
                contentDescription = null,
                tint = colors.gold.accent,
                modifier = Modifier.size(16.dp),
              )
              Text(
                text = "اقدام لازم: ${item.requiredActionFa}",
                style = MaterialTheme.typography.labelMedium,
                fontWeight = FontWeight.SemiBold,
                color = colors.ink,
              )
            }
            LtrText(
              text = "Ref: ${item.evidenceRef} · publishToFamily=${item.publishToFamilyAllowed}",
              color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
          }
        }
      }
    }

    ManoButton(
      text = "کپی چک‌لیست ممیزی بانک دارویی",
      onClick = {
        val ok = ManoLinkShareHelper.copyToClipboard(
          context = context,
          label = "گزارش ممیزی بانک دارویی مانوکید",
          text = MedicationVerificationAudit.buildDigestFa(),
        )
        onShowFeedback(
          if (ok) "گزارش ممیزی بانک دارویی و بروشورهای ایران کپی شد."
          else "امکان کپی خودکار نبود."
        )
      },
      variant = ManoButtonVariant.Secondary,
      fullWidth = true,
      leadingIcon = Icons.Rounded.ContentCopy,
      testTag = "audit_desk_copy_btn",
    )
  }
}

@Composable
private fun AuditMetricPill(
  labelFa: String,
  valueFa: String,
  bg: androidx.compose.ui.graphics.Color,
  ink: androidx.compose.ui.graphics.Color,
) {
  Surface(
    color = bg,
    shape = RoundedCornerShape(12.dp),
  ) {
    Column(modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp)) {
      Text(text = labelFa, style = MaterialTheme.typography.labelSmall, color = ink)
      Text(text = valueFa, style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.ExtraBold, color = ink)
    }
  }
}
