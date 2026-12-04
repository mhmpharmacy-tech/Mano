package com.example.ui.components

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Schedule
import androidx.compose.material.icons.rounded.Science
import androidx.compose.material.icons.rounded.SetMeal
import androidx.compose.material.icons.rounded.WaterDrop
import androidx.compose.material.icons.rounded.WbSunny
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.domain.util.SupplementTimingCatalog
import com.example.domain.util.SupplementTopicFilter
import com.example.ui.theme.ManoTheme
import com.example.ui.theme.manoBorderColor
import com.example.ui.theme.manoCardSurface

@Composable
fun SupplementTimingSummaryCard(
  selectedTopicId: String,
  onSelectTopic: (String) -> Unit,
  modifier: Modifier = Modifier,
) {
  val colors = ManoTheme.colors

  Surface(
    color = colors.cyan.container.copy(alpha = 0.65f),
    shape = ManoComponentDefaults.CardShape,
    border = BorderStroke(1.dp, colors.cyan.border),
    modifier = modifier.fillMaxWidth().testTag("supplement_daily_timing_card"),
  ) {
    Column(
      modifier = Modifier.padding(14.dp),
      verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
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
          Surface(
            color = manoCardSurface(),
            shape = RoundedCornerShape(10.dp),
            modifier = Modifier.size(34.dp),
          ) {
            Icon(
              imageVector = Icons.Rounded.Schedule,
              contentDescription = null,
              tint = colors.cyan.accentInk,
              modifier = Modifier.padding(7.dp),
            )
          }
          Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
            Text(
              text = "برنامه یکپارچه بهترین زمان مصرف مکمل‌ها و فاصله تداخل‌ها",
              style = MaterialTheme.typography.titleSmall,
              fontWeight = FontWeight.ExtraBold,
              color = colors.ink,
            )
            Text(
              text = "با لمس هر نوبت، مکمل‌های همان گروه در پایین فیلتر می‌شوند",
              style = MaterialTheme.typography.labelSmall,
              color = colors.muted,
            )
          }
        }
        if (selectedTopicId != SupplementTopicFilter.ALL.id) {
          Spacer(Modifier.width(6.dp))
          FilterChip(
            selected = false,
            onClick = { onSelectTopic(SupplementTopicFilter.ALL.id) },
            label = { Text("نمایش همه", style = MaterialTheme.typography.labelSmall, fontWeight = FontWeight.Bold) },
            modifier = Modifier.minimumInteractiveComponentSize().testTag("supplement_timing_reset_btn"),
          )
        }
      }

      Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        SupplementTimingCatalog.DAILY_TIMING_SLOTS.forEach { slot ->
          val isActive = selectedTopicId != SupplementTopicFilter.ALL.id && selectedTopicId in slot.relatedTopicIds
          val primaryTopic = slot.relatedTopicIds.first()
          val (slotIcon, slotContainer, slotTint) =
            when (slot.iconKey) {
              "morning_sun" -> Triple(Icons.Rounded.WbSunny, colors.gold.container, colors.gold.accentInk)
              "iron_drop" -> Triple(Icons.Rounded.WaterDrop, colors.coral.container, colors.coral.accent)
              "probiotic_flask" -> Triple(Icons.Rounded.Science, colors.cyan.container, colors.cyan.accentInk)
              else -> Triple(Icons.Rounded.SetMeal, colors.sage.container, colors.sage.accent)
            }
          Surface(
            onClick = { onSelectTopic(if (isActive) SupplementTopicFilter.ALL.id else primaryTopic) },
            color = if (isActive) manoCardSurface() else manoCardSurface().copy(alpha = 0.92f),
            shape = RoundedCornerShape(14.dp),
            border = BorderStroke(
              width = if (isActive) 1.5.dp else 1.dp,
              color = if (isActive) MaterialTheme.colorScheme.primary else manoBorderColor(),
            ),
            modifier =
              Modifier
                .fillMaxWidth()
                .minimumInteractiveComponentSize()
                .testTag("supplement_timing_slot_${slot.id}"),
          ) {
            Column(
              modifier = Modifier.padding(12.dp),
              verticalArrangement = Arrangement.spacedBy(5.dp),
            ) {
              Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp),
              ) {
                Surface(
                  color = slotContainer,
                  shape = RoundedCornerShape(9.dp),
                  modifier = Modifier.size(30.dp),
                ) {
                  Icon(
                    imageVector = slotIcon,
                    contentDescription = null,
                    tint = slotTint,
                    modifier = Modifier.padding(6.dp),
                  )
                }
                Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(1.dp)) {
                  Text(
                    text = slot.windowTitleFa,
                    style = MaterialTheme.typography.labelSmall,
                    fontWeight = FontWeight.ExtraBold,
                    color = colors.cyan.accentInk,
                  )
                  Text(
                    text = slot.supplementsLabelFa,
                    style = MaterialTheme.typography.labelLarge,
                    fontWeight = FontWeight.Bold,
                    color = colors.ink,
                  )
                }
              }
              Text(
                text = slot.interactionRuleFa,
                style = MaterialTheme.typography.bodySmall,
                color = colors.muted,
              )
            }
          }
        }
      }
    }
  }
}
