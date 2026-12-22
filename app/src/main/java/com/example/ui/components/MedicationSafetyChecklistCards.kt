package com.example.ui.components

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.ExpandLess
import androidx.compose.material.icons.rounded.ExpandMore
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material.icons.rounded.Shield
import androidx.compose.material3.Checkbox
import androidx.compose.material3.Icon
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.domain.model.ChildProfileDemo
import com.example.domain.model.MedicationCheckCategory
import com.example.domain.model.MedicationSafetyChecklistCatalog
import com.example.domain.model.MedicationSafetyChecklistItem
import com.example.domain.util.FeverDoseTimelineSnapshot
import com.example.domain.util.PersianNormalizer
import com.example.ui.theme.CautionAmber
import com.example.ui.theme.DarkGold
import com.example.ui.theme.DarkPrimary
import com.example.ui.theme.DarkSage
import com.example.ui.theme.DeepTeal
import com.example.ui.theme.SuccessEmerald
import com.example.ui.theme.manoBorderColor
import com.example.ui.theme.manoCardSurface
import com.example.ui.theme.manoSemanticAccent

@Composable
fun MedicationChecklistHeaderCard(
  checkedIds: Set<String>,
  childProfile: ChildProfileDemo?,
  timelineSnapshot: FeverDoseTimelineSnapshot,
  modifier: Modifier = Modifier,
) {
  val progress = MedicationSafetyChecklistCatalog.evaluateProgress(checkedIds)
  val accent =
    if (progress.isAllCriticalReady) manoSemanticAccent(SuccessEmerald, DarkSage)
    else manoSemanticAccent(CautionAmber, DarkGold)

  SectionCard(modifier = modifier.testTag("med_checklist_header_card")) {
    Row(
      modifier = Modifier.fillMaxWidth(),
      verticalAlignment = Alignment.CenterVertically,
      horizontalArrangement = Arrangement.spacedBy(10.dp),
    ) {
      Icon(
        imageVector = if (progress.isAllCriticalReady) Icons.Rounded.CheckCircle else Icons.Rounded.Shield,
        contentDescription = null,
        tint = accent,
        modifier = Modifier.size(26.dp),
      )
      Column(modifier = Modifier.weight(1f)) {
        Text(
          text = "چک‌لیست ایمنی پیش از مصرف دارو",
          style = MaterialTheme.typography.titleMedium,
          fontWeight = FontWeight.Bold,
        )
        Text(
          text =
            "${PersianNormalizer.toPersianDigits(progress.checkedCount.toString())} از ${PersianNormalizer.toPersianDigits(progress.totalCount.toString())} مورد بررسی شده" +
              (childProfile?.aliasFa?.takeIf { it.isNotBlank() }?.let { " • $it" } ?: "") +
              " • نوبت‌های ۲۴س: ${PersianNormalizer.toPersianDigits(timelineSnapshot.doseCount24h.toString())}",
          style = MaterialTheme.typography.bodySmall,
          color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
      }
    }
    val ratio =
      if (progress.totalCount > 0) (progress.checkedCount.toFloat() / progress.totalCount).coerceIn(0f, 1f)
      else 0f
    LinearProgressIndicator(
      progress = { ratio },
      color = accent,
      trackColor = accent.copy(alpha = 0.18f),
      modifier = Modifier.fillMaxWidth().clip(RoundedCornerShape(50)),
    )
  }
}

@Composable
fun MedicationChecklistCategoryHeader(
  category: MedicationCheckCategory,
  checkedIds: Set<String>,
  modifier: Modifier = Modifier,
) {
  val itemsInCat = MedicationSafetyChecklistCatalog.items.filter { it.category == category }
  val checkedInCat = itemsInCat.count { it.id in checkedIds }
  val tealAccent = manoSemanticAccent(DeepTeal, DarkPrimary)

  Row(
    modifier = modifier.fillMaxWidth().padding(top = 6.dp, bottom = 2.dp),
    horizontalArrangement = Arrangement.SpaceBetween,
    verticalAlignment = Alignment.CenterVertically,
  ) {
    Column(modifier = Modifier.weight(1f)) {
      Text(
        text = category.titleFa,
        style = MaterialTheme.typography.titleSmall,
        fontWeight = FontWeight.Bold,
        color = tealAccent,
      )
      Text(
        text = category.subtitleFa,
        style = MaterialTheme.typography.labelSmall,
        color = MaterialTheme.colorScheme.onSurfaceVariant,
      )
    }
    Surface(
      color = tealAccent.copy(alpha = 0.12f),
      shape = RoundedCornerShape(999.dp),
    ) {
      Text(
        text = "${PersianNormalizer.toPersianDigits(checkedInCat.toString())}/${PersianNormalizer.toPersianDigits(itemsInCat.size.toString())}",
        style = MaterialTheme.typography.labelSmall,
        fontWeight = FontWeight.Bold,
        color = tealAccent,
        modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp),
      )
    }
  }
}

@Composable
fun MedicationChecklistStepCard(
  item: MedicationSafetyChecklistItem,
  checked: Boolean,
  onToggle: () -> Unit,
  onOpenDoseLogbook: () -> Unit,
  onOpenSyringeLab: () -> Unit,
  onOpenOverlapChecker: () -> Unit,
  expanded: Boolean,
  onToggleExpanded: () -> Unit,
  modifier: Modifier = Modifier,
) {
  val successAccent = manoSemanticAccent(SuccessEmerald, DarkSage)
  val border = if (checked) successAccent.copy(alpha = 0.45f) else manoBorderColor()

  Surface(
    color = manoCardSurface(),
    shape = RoundedCornerShape(16.dp),
    border = BorderStroke(1.dp, border),
    modifier = modifier.fillMaxWidth().testTag("med_checklist_step_${item.id}"),
  ) {
    Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
      Row(
        modifier = Modifier.fillMaxWidth(),
        verticalAlignment = Alignment.CenterVertically,
      ) {
        Checkbox(
          checked = checked,
          onCheckedChange = { onToggle() },
          modifier = Modifier.minimumInteractiveComponentSize(),
        )
        Column(modifier = Modifier.weight(1f)) {
          Text(
            text = item.titleFa,
            style = MaterialTheme.typography.bodyMedium,
            fontWeight = FontWeight.SemiBold,
          )
          if (item.isCritical) {
            Text(
              text = "گام ضروری ایمنی",
              style = MaterialTheme.typography.labelSmall,
              color = manoSemanticAccent(CautionAmber, DarkGold),
            )
          }
        }
        ManoIconButton(
          icon = if (expanded) Icons.Rounded.ExpandLess else Icons.Rounded.ExpandMore,
          contentDescription = if (expanded) "بستن توضیح" else "نمایش توضیح",
          onClick = onToggleExpanded,
        )
      }

      if (expanded) {
        Text(
          text = item.detailFa,
          style = MaterialTheme.typography.bodySmall,
          color = MaterialTheme.colorScheme.onSurfaceVariant,
          modifier = Modifier.padding(horizontal = 8.dp),
        )
      }

      when (item.actionTargetKey) {
        "syringe" -> ManoButton(
          text = "باز کردن تمرین سرنگ و غلظت",
          onClick = onOpenSyringeLab,
          variant = ManoButtonVariant.Outlined,
        )
        "overlap" -> ManoButton(
          text = "باز کردن بررسی تداخل داروها",
          onClick = onOpenOverlapChecker,
          variant = ManoButtonVariant.Outlined,
        )
        "logbook" -> ManoButton(
          text = "ثبت در دفترچه خط زمانی",
          onClick = onOpenDoseLogbook,
          variant = ManoButtonVariant.Outlined,
        )
      }
    }
  }
}

@Composable
fun MedicationChecklistActionsCard(
  checkedIds: Set<String>,
  onResetChecklist: () -> Unit,
  onOpenDoseLogbook: () -> Unit,
  onOpenSyringeLab: () -> Unit,
  onOpenOverlapChecker: () -> Unit,
  modifier: Modifier = Modifier,
) {
  SectionCard(modifier = modifier.testTag("med_checklist_actions_card")) {
    Row(
      modifier = Modifier.fillMaxWidth(),
      horizontalArrangement = Arrangement.spacedBy(8.dp),
    ) {
      ManoButton(
        text = "ثبت نوبت در دفترچه",
        onClick = onOpenDoseLogbook,
        variant = ManoButtonVariant.Primary,
        modifier = Modifier.weight(1f),
      )
      ManoButton(
        text = "محاسبه سرنگ",
        onClick = onOpenSyringeLab,
        variant = ManoButtonVariant.Outlined,
        modifier = Modifier.weight(1f),
      )
    }
    Row(
      modifier = Modifier.fillMaxWidth(),
      horizontalArrangement = Arrangement.SpaceBetween,
      verticalAlignment = Alignment.CenterVertically,
    ) {
      ManoButton(
        text = "بررسی تداخل",
        onClick = onOpenOverlapChecker,
        variant = ManoButtonVariant.Outlined,
      )
      if (checkedIds.isNotEmpty()) {
        ManoButton(
          text = "پاک‌کردن تیک‌ها",
          onClick = onResetChecklist,
          variant = ManoButtonVariant.Outlined,
          leadingIcon = Icons.Rounded.Refresh,
          testTag = "med_checklist_reset_btn",
        )
      }
    }
  }
}
