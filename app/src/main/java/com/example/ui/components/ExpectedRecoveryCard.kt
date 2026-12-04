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
import androidx.compose.material.icons.rounded.CheckCircleOutline
import androidx.compose.material.icons.rounded.MonitorHeart
import androidx.compose.material.icons.rounded.Schedule
import androidx.compose.material.icons.rounded.WarningAmber
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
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
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.domain.util.ExpectedRecovery
import com.example.domain.util.RecoveryScenarioId
import com.example.ui.theme.ManoTheme
import com.example.ui.theme.manoBorderColor
import com.example.ui.theme.manoCardSurface

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun ExpectedRecoveryCard(
  contextHint: String? = null,
  modifier: Modifier = Modifier,
) {
  val suggestedIds = remember(contextHint) { ExpectedRecovery.suggestScenarioIds(contextHint) }
  if (suggestedIds.isEmpty()) return
  var selectedIdName by rememberSaveable(contextHint) { mutableStateOf(suggestedIds.first().name) }
  val selectedId =
    remember(selectedIdName) {
      RecoveryScenarioId.entries.firstOrNull { it.name == selectedIdName }
        ?: suggestedIds.first()
    }
  val activeGuide =
    remember(selectedId) {
      ExpectedRecovery.GUIDES.firstOrNull { it.id == selectedId } ?: ExpectedRecovery.GUIDES.first()
    }
  val colors = ManoTheme.colors

  SectionCard(modifier = modifier.testTag("expected_recovery_card")) {
    Row(
      modifier = Modifier.fillMaxWidth(),
      horizontalArrangement = Arrangement.SpaceBetween,
      verticalAlignment = Alignment.CenterVertically,
    ) {
      Row(
        modifier = Modifier.weight(1f),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(8.dp),
      ) {
        Icon(
          imageVector = Icons.Rounded.MonitorHeart,
          contentDescription = null,
          tint = MaterialTheme.colorScheme.primary,
          modifier = Modifier.size(20.dp),
        )
        Text(
          text = "مسیر بهبودی و علائم قابل انتظار پس از نسخه",
          style = MaterialTheme.typography.titleSmall,
          fontWeight = FontWeight.Bold,
          color = MaterialTheme.colorScheme.primary,
        )
      }
    }

    Text(
      text = "راهنمای آموزشی عمومی؛ تشخیص یا پیش‌بینی قطعی نیست. در صورت بدتر شدن علائم یا وجود نشانه خطر، منتظر زمان‌های ذکرشده نمانید.",
      style = MaterialTheme.typography.bodySmall,
      color = colors.muted,
    )

    FlowRow(
      horizontalArrangement = Arrangement.spacedBy(6.dp),
      verticalArrangement = Arrangement.spacedBy(6.dp),
    ) {
      ExpectedRecovery.GUIDES.forEach { guide ->
        val isSuggested = guide.id in suggestedIds
        val isSelected = guide.id == activeGuide.id
        FilterChip(
          selected = isSelected,
          onClick = { selectedIdName = guide.id.name },
          label = {
            Text(
              text = if (isSuggested && !isSelected) "${guide.shortTitleFa} ★" else guide.shortTitleFa,
              style = MaterialTheme.typography.labelMedium,
            )
          },
          colors = FilterChipDefaults.filterChipColors(containerColor = manoCardSurface()),
          modifier =
            Modifier
              .minimumInteractiveComponentSize()
              .testTag("recovery_chip_${guide.id.name}"),
        )
      }
    }

    Surface(
      color = colors.background,
      shape = RoundedCornerShape(14.dp),
      border = BorderStroke(1.dp, manoBorderColor()),
      modifier = Modifier.fillMaxWidth(),
    ) {
      Column(
        modifier = Modifier.padding(12.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp),
      ) {
        Text(
          text = activeGuide.titleFa,
          style = MaterialTheme.typography.titleSmall,
          fontWeight = FontWeight.Bold,
          color = colors.ink,
        )
        Row(
          verticalAlignment = Alignment.CenterVertically,
          horizontalArrangement = Arrangement.spacedBy(6.dp),
        ) {
          Icon(
            imageVector = Icons.Rounded.Schedule,
            contentDescription = null,
            tint = MaterialTheme.colorScheme.primary,
            modifier = Modifier.size(16.dp),
          )
          Text(
            text = activeGuide.typicalTimelineFa,
            style = MaterialTheme.typography.labelMedium,
            fontWeight = FontWeight.Bold,
            color = MaterialTheme.colorScheme.primary,
          )
        }
        ClinicalBulletList(
          items = activeGuide.expectedCourseFa,
          bulletColor = MaterialTheme.colorScheme.primary,
          textStyle = MaterialTheme.typography.bodySmall,
        )

        Surface(
          color = colors.cyan.container,
          shape = RoundedCornerShape(12.dp),
          modifier = Modifier.fillMaxWidth(),
        ) {
          Text(
            text = "قانون تکمیل دوره: ${activeGuide.courseCompletionRuleFa}",
            style = MaterialTheme.typography.bodySmall,
            color = colors.ink,
            modifier = Modifier.padding(10.dp),
          )
        }

        Surface(
          color = colors.sage.container,
          shape = RoundedCornerShape(12.dp),
          modifier = Modifier.fillMaxWidth(),
        ) {
          Row(
            modifier = Modifier.padding(10.dp),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            verticalAlignment = Alignment.Top,
          ) {
            Icon(
              imageVector = Icons.Rounded.CheckCircleOutline,
              contentDescription = null,
              tint = colors.sage.accentInk,
              modifier = Modifier.size(18.dp),
            )
            Text(
              text = "مسیر طبیعی: ${activeGuide.mildExpectedFa}",
              style = MaterialTheme.typography.bodySmall,
              color = colors.ink,
            )
          }
        }

        Surface(
          color = colors.coral.container,
          shape = RoundedCornerShape(12.dp),
          modifier = Modifier.fillMaxWidth(),
        ) {
          Row(
            modifier = Modifier.padding(10.dp),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            verticalAlignment = Alignment.Top,
          ) {
            Icon(
              imageVector = Icons.Rounded.WarningAmber,
              contentDescription = null,
              tint = colors.coral.accentInk,
              modifier = Modifier.size(18.dp),
            )
            Text(
              text = "نیاز به مراجعه مجدد/فوری: ${activeGuide.redFlagEscalationFa}",
              style = MaterialTheme.typography.bodySmall,
              color = colors.coral.accentInk,
            )
          }
        }

        Text(
          text = "پرهیز مهم: ${activeGuide.doNotDoFa}",
          style = MaterialTheme.typography.labelSmall,
          color = colors.muted,
        )
      }
    }
  }
}
