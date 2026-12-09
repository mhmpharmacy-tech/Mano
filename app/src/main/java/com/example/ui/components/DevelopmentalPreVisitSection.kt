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
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.DirectionsRun
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.Checklist
import androidx.compose.material.icons.rounded.Favorite
import androidx.compose.material.icons.rounded.Forum
import androidx.compose.material.icons.rounded.PictureAsPdf
import androidx.compose.material.icons.rounded.Psychology
import androidx.compose.material.icons.rounded.WarningAmber
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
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
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.domain.util.CheckpointObservationStatus
import com.example.domain.util.DevelopmentalCheckpoints
import com.example.domain.util.DevelopmentalDomainId
import com.example.domain.util.DevelopmentalPreVisitState
import com.example.ui.theme.ManoTheme
import com.example.ui.theme.manoBorderColor
import com.example.ui.theme.manoCardSurface

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun DevelopmentalPreVisitSection(
  childAgeMonths: Double?,
  state: DevelopmentalPreVisitState,
  onSetStatus: (itemId: String, status: CheckpointObservationStatus?) -> Unit,
  onSetRegressionConcern: (Boolean) -> Unit,
  onSetParentNotes: (String) -> Unit,
  onAttachToVisitPdf: (digestTitleFa: String, linesFa: List<String>) -> Unit,
  modifier: Modifier = Modifier,
) {
  if (childAgeMonths == null || !childAgeMonths.isFinite() || childAgeMonths < 2.0 || childAgeMonths >= 72.0) {
    Text("برای چک‌لیست تکامل، سن معتبر ۲ ماه تا پایان ۵ سالگی لازم است. در صورت نگرانی از تکامل یا از دست رفتن مهارت، هرچه زودتر با پزشک اطفال تماس بگیرید.", style = MaterialTheme.typography.bodySmall, modifier = modifier)
    return
  }
  val recommendedWindow = remember(childAgeMonths) { DevelopmentalCheckpoints.recommendWindow(childAgeMonths) }
  var selectedWindowId by rememberSaveable(recommendedWindow.id) { mutableStateOf(recommendedWindow.id) }
  val activeWindow = remember(selectedWindowId) { DevelopmentalCheckpoints.windowById(selectedWindowId) }
  val summary = remember(activeWindow, state) { DevelopmentalCheckpoints.summarize(activeWindow, state) }

  SectionCard(modifier = modifier.testTag("developmental_previsit_section")) {
    Row(
      modifier = Modifier.fillMaxWidth(),
      verticalAlignment = Alignment.CenterVertically,
      horizontalArrangement = Arrangement.spacedBy(8.dp),
    ) {
      Icon(
        imageVector = Icons.Rounded.Checklist,
        contentDescription = null,
        tint = ManoTheme.colors.cyan.accent,
        modifier = Modifier.size(22.dp),
      )
      Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
        Text(
          text = "چک‌لیست تکامل سنی پیش از ویزیت پزشک",
          style = MaterialTheme.typography.titleMedium,
          fontWeight = FontWeight.ExtraBold,
        )
        Text(
          text = summary.nonDiagnosticDisclaimerFa + " برای کودکی که بیش از سه هفته زودتر متولد شده، سن اصلاح‌شده باید با پزشک تعیین شود. این فهرست گزیده است و معادل ابزار استاندارد غربالگری نیست.",
          style = MaterialTheme.typography.bodySmall,
          color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
      }
    }

    Text(
      text =
        if (childAgeMonths != null) {
          "پنجره پیشنهادی بر اساس سن کودک: ${recommendedWindow.labelFa}"
        } else {
          "پنجره سنی معاینه پیش از ویزیت را انتخاب کنید:"
        },
      style = MaterialTheme.typography.labelLarge,
      color = ManoTheme.colors.cyan.accentInk,
    )

    LazyRow(
      horizontalArrangement = Arrangement.spacedBy(8.dp),
      modifier = Modifier.fillMaxWidth(),
    ) {
      items(DevelopmentalCheckpoints.WINDOWS, key = { it.id }) { win ->
        val selected = win.id == activeWindow.id
        val recommended = win.id == recommendedWindow.id
        FilterChip(
          selected = selected,
          onClick = { selectedWindowId = win.id },
          label = { Text(win.labelFa) },
          leadingIcon =
            if (recommended) {
              { Icon(Icons.Rounded.AutoAwesome, contentDescription = null, modifier = Modifier.size(16.dp)) }
            } else {
              null
            },
          colors =
            FilterChipDefaults.filterChipColors(
              selectedContainerColor = ManoTheme.colors.cyan.container,
              selectedLabelColor = ManoTheme.colors.cyan.accentInk,
            ),
          modifier = Modifier.minimumInteractiveComponentSize().testTag("checkpoint_window_${win.id}"),
        )
      }
    }

    Surface(
      color = ManoTheme.colors.sage.container,
      shape = RoundedCornerShape(14.dp),
      border = BorderStroke(1.dp, ManoTheme.colors.sage.border),
      modifier = Modifier.fillMaxWidth(),
    ) {
      Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
        Text(
          text = "راهنمای ویزیت کودک سالم ایران (${activeWindow.labelFa})",
          style = MaterialTheme.typography.labelLarge,
          fontWeight = FontWeight.Bold,
          color = ManoTheme.colors.sage.accentInk,
        )
        Text(
          text = activeWindow.iranWellChildNoteFa,
          style = MaterialTheme.typography.bodySmall,
          color = MaterialTheme.colorScheme.onSurface,
        )
        FlowRow(
          horizontalArrangement = Arrangement.spacedBy(6.dp),
          verticalArrangement = Arrangement.spacedBy(6.dp),
        ) {
          Surface(color = ManoTheme.colors.sage.container, shape = RoundedCornerShape(999.dp)) {
            Row(
              modifier = Modifier.padding(horizontal = 9.dp, vertical = 4.dp),
              verticalAlignment = Alignment.CenterVertically,
              horizontalArrangement = Arrangement.spacedBy(4.dp),
            ) {
              Icon(Icons.Rounded.CheckCircle, contentDescription = null, tint = ManoTheme.colors.sage.accentInk, modifier = Modifier.size(14.dp))
              Text(
                text = "مشاهده‌شده: ${summary.observedCount}/${summary.totalCount}",
                style = MaterialTheme.typography.labelSmall,
                color = ManoTheme.colors.sage.accentInk,
              )
            }
          }
          Surface(color = ManoTheme.colors.cyan.container, shape = RoundedCornerShape(999.dp)) {
            Text(
              text = "هنوز ندیده‌ام: ${summary.notYetCount}",
              style = MaterialTheme.typography.labelSmall,
              color = ManoTheme.colors.cyan.accentInk,
              modifier = Modifier.padding(horizontal = 9.dp, vertical = 4.dp),
            )
          }
          Surface(color = ManoTheme.colors.gold.container, shape = RoundedCornerShape(999.dp)) {
            Text(
              text = "طرح در ویزیت: ${summary.discussCount}",
              style = MaterialTheme.typography.labelSmall,
              color = ManoTheme.colors.gold.accentInk,
              modifier = Modifier.padding(horizontal = 9.dp, vertical = 4.dp),
            )
          }
        }
      }
    }

    // Regression alert toggle
    Surface(
      color = if (state.regressionConcern) ManoTheme.colors.coral.container else ManoTheme.colors.gold.container,
      shape = RoundedCornerShape(14.dp),
      border =
        BorderStroke(
          1.dp,
          if (state.regressionConcern) ManoTheme.colors.coral.border else ManoTheme.colors.gold.border,
        ),
      modifier = Modifier.fillMaxWidth(),
    ) {
      Row(
        modifier = Modifier.fillMaxWidth().padding(12.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(10.dp),
      ) {
        Icon(
          imageVector = Icons.Rounded.WarningAmber,
          contentDescription = null,
          tint = if (state.regressionConcern) ManoTheme.colors.coral.accentInk else ManoTheme.colors.gold.accentInk,
        )
        Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
          Text(
            text = "آیا مهارت قبلی کودک از دست رفته یا پسرفت کرده است؟",
            style = MaterialTheme.typography.labelLarge,
            fontWeight = FontWeight.ExtraBold,
            color = if (state.regressionConcern) ManoTheme.colors.coral.accentInk else ManoTheme.colors.gold.accentInk,
          )
          Text(
            text = "کاهش تماس چشمی، توقف گفتار یا افت توانایی حرکتی قبلی نیازمند معاینه زودتر پزشک است.",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
          )
        }
        Switch(
          checked = state.regressionConcern,
          onCheckedChange = onSetRegressionConcern,
          modifier = Modifier.testTag("developmental_regression_switch"),
        )
      }
    }

    if (state.regressionConcern) {
      SeverityAlert(
        severity = AlertSeverity.DANGER,
        title = "اولویت طرح در ویزیت پزشک ثبت شد",
        body = "از دست رفتن مهارت قبلی با تأخیر معمول متفاوت است؛ هرچه زودتر با پزشک اطفال تماس بگیرید و منتظر ویزیت دوره‌ای بعدی نمانید.",
        modifier = Modifier.testTag("developmental_regression_alert"),
      )
    }

    activeWindow.items.forEach { item ->
      val currentStatus = state.statuses[item.id]
      val domainIcon =
        when (item.domain) {
          DevelopmentalDomainId.SOCIAL_EMOTIONAL -> Icons.Rounded.Favorite
          DevelopmentalDomainId.LANGUAGE_COMM -> Icons.Rounded.Forum
          DevelopmentalDomainId.COGNITIVE -> Icons.Rounded.Psychology
          DevelopmentalDomainId.MOTOR -> Icons.AutoMirrored.Rounded.DirectionsRun
        }
      Surface(
        color = manoCardSurface(),
        shape = RoundedCornerShape(14.dp),
        border = BorderStroke(1.dp, manoBorderColor()),
        modifier = Modifier.fillMaxWidth().testTag("checkpoint_item_${item.id}"),
      ) {
        Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
          Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(6.dp),
          ) {
            Icon(domainIcon, contentDescription = null, tint = ManoTheme.colors.cyan.accentInk, modifier = Modifier.size(16.dp))
            Text(
              text = item.domain.labelFa,
              style = MaterialTheme.typography.labelLarge,
              color = ManoTheme.colors.cyan.accentInk,
            )
          }
          Text(text = item.promptFa, style = MaterialTheme.typography.bodyMedium, fontWeight = FontWeight.Bold)
          Text(text = item.watchHintFa, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
          FlowRow(
            horizontalArrangement = Arrangement.spacedBy(6.dp),
            verticalArrangement = Arrangement.spacedBy(4.dp),
          ) {
            CheckpointObservationStatus.entries.forEach { option ->
              val selected = currentStatus == option
              val chipContainer =
                when (option) {
                  CheckpointObservationStatus.OBSERVED -> ManoTheme.colors.sage.container
                  CheckpointObservationStatus.NOT_YET -> ManoTheme.colors.cyan.container
                  CheckpointObservationStatus.DISCUSS_WITH_DOCTOR -> ManoTheme.colors.gold.container
                }
              val chipInk =
                when (option) {
                  CheckpointObservationStatus.OBSERVED -> ManoTheme.colors.sage.accentInk
                  CheckpointObservationStatus.NOT_YET -> ManoTheme.colors.cyan.accentInk
                  CheckpointObservationStatus.DISCUSS_WITH_DOCTOR -> ManoTheme.colors.gold.accentInk
                }
              FilterChip(
                selected = selected,
                onClick = { onSetStatus(item.id, if (selected) null else option) },
                label = { Text(option.labelFa) },
                colors =
                  FilterChipDefaults.filterChipColors(
                    selectedContainerColor = chipContainer,
                    selectedLabelColor = chipInk,
                  ),
                modifier =
                  Modifier
                    .minimumInteractiveComponentSize()
                    .testTag("checkpoint_status_${item.id}_${option.name}"),
              )
            }
          }
        }
      }
    }

    ManoInput(
      value = state.parentNotesFa,
      onValueChange = onSetParentNotes,
      label = "یادداشت مشاهده والد برای ویزیت پزشک (اختیاری)",
      placeholder = "مثلاً: واکنش به صدا، نحوه اشاره یا پرسش درباره گفتار...",
      singleLine = false,
      modifier = Modifier.fillMaxWidth(),
      testTag = "developmental_parent_notes",
    )

    ManoButton(
      text = "افزودن به برگه ویزیت و PDF پزشک",
      onClick = { onAttachToVisitPdf(summary.digestTitleFa, summary.summaryLinesFa) },
      variant = ManoButtonVariant.Primary,
      leadingIcon = Icons.Rounded.PictureAsPdf,
      fullWidth = true,
      testTag = "developmental_attach_visit_btn",
    )
  }
}
