package com.example.ui.components

import androidx.annotation.DrawableRes
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.ArrowDownward
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.domain.util.PersianNormalizer
import com.example.ui.theme.manoBorderColor
import com.example.ui.theme.manoCardSurface
import com.example.ui.theme.manoElevatedSurface

data class FlowchartStepSpec(
  val id: String,
  val labelFa: String,
  val icon: ImageVector,
)

@Composable
fun ManoCompactScreenHeader(
  titleFa: String,
  subtitleFa: String,
  accentColor: Color,
  modifier: Modifier = Modifier,
  @DrawableRes illustrationResId: Int? = null,
  icon: ImageVector? = null,
  trailingAction: @Composable () -> Unit = {},
) {
  Surface(
    color = manoCardSurface(),
    shape = RoundedCornerShape(20.dp),
    border = BorderStroke(1.dp, accentColor.copy(alpha = 0.28f)),
    shadowElevation = 2.dp,
    modifier = modifier.fillMaxWidth(),
  ) {
    Row(
      modifier = Modifier.fillMaxWidth().padding(horizontal = 12.dp, vertical = 10.dp),
      verticalAlignment = Alignment.CenterVertically,
      horizontalArrangement = Arrangement.spacedBy(10.dp),
    ) {
      if (illustrationResId != null) {
        Image(
          painter = painterResource(id = illustrationResId),
          contentDescription = titleFa,
          contentScale = ContentScale.Crop,
          modifier =
            Modifier
              .size(48.dp)
              .clip(RoundedCornerShape(14.dp))
              .border(1.dp, accentColor.copy(alpha = 0.35f), RoundedCornerShape(14.dp)),
        )
      } else if (icon != null) {
        Box(
          contentAlignment = Alignment.Center,
          modifier =
            Modifier
              .size(44.dp)
              .clip(RoundedCornerShape(14.dp))
              .background(accentColor.copy(alpha = 0.14f)),
        ) {
          Icon(
            imageVector = icon,
            contentDescription = titleFa,
            tint = accentColor,
            modifier = Modifier.size(24.dp),
          )
        }
      }
      Column(
        modifier = Modifier.weight(1f),
        verticalArrangement = Arrangement.spacedBy(2.dp),
      ) {
        Text(
          text = titleFa,
          style = MaterialTheme.typography.titleMedium,
          fontWeight = FontWeight.Bold,
          maxLines = 1,
          overflow = TextOverflow.Ellipsis,
        )
        Text(
          text = subtitleFa,
          style = MaterialTheme.typography.bodySmall,
          color = MaterialTheme.colorScheme.onSurfaceVariant,
          maxLines = 2,
          overflow = TextOverflow.Ellipsis,
        )
      }
      trailingAction()
    }
  }
}

@Composable
fun ManoFlowchartStepperBar(
  steps: List<FlowchartStepSpec>,
  activeIndex: Int,
  accentColor: Color,
  modifier: Modifier = Modifier,
) {
  Surface(
    color = manoElevatedSurface(),
    shape = RoundedCornerShape(14.dp),
    border = BorderStroke(1.dp, manoBorderColor()),
    modifier = modifier.fillMaxWidth(),
  ) {
    Row(
      modifier = Modifier.fillMaxWidth().padding(horizontal = 8.dp, vertical = 8.dp),
      horizontalArrangement = Arrangement.spacedBy(6.dp),
      verticalAlignment = Alignment.CenterVertically,
    ) {
      steps.forEachIndexed { idx, step ->
        val active = idx <= activeIndex
        Surface(
          color = if (active) accentColor.copy(alpha = 0.16f) else Color.Transparent,
          shape = RoundedCornerShape(10.dp),
          border = if (active) BorderStroke(1.dp, accentColor.copy(alpha = 0.45f)) else null,
          modifier = Modifier.weight(1f),
        ) {
          Row(
            modifier = Modifier.padding(horizontal = 6.dp, vertical = 6.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.Center,
          ) {
            Icon(
              imageVector = step.icon,
              contentDescription = null,
              tint = if (active) accentColor else MaterialTheme.colorScheme.onSurfaceVariant,
              modifier = Modifier.size(14.dp),
            )
            Spacer(Modifier.width(4.dp))
            Text(
              text = step.labelFa,
              style = MaterialTheme.typography.labelSmall,
              fontWeight = if (active) FontWeight.Bold else FontWeight.Medium,
              color = if (active) accentColor else MaterialTheme.colorScheme.onSurfaceVariant,
              maxLines = 1,
              overflow = TextOverflow.Ellipsis,
            )
          }
        }
      }
    }
  }
}

@Composable
fun FlowchartDownConnector(
  accentColor: Color,
  labelFa: String? = null,
  modifier: Modifier = Modifier,
) {
  Column(
    modifier = modifier.fillMaxWidth(),
    horizontalAlignment = Alignment.CenterHorizontally,
    verticalArrangement = Arrangement.spacedBy(2.dp),
  ) {
    if (!labelFa.isNullOrBlank()) {
      Text(
        text = labelFa,
        style = MaterialTheme.typography.labelSmall,
        color = MaterialTheme.colorScheme.onSurfaceVariant,
      )
    }
    Box(
      modifier =
        Modifier
          .size(26.dp)
          .clip(CircleShape)
          .background(accentColor.copy(alpha = 0.12f)),
      contentAlignment = Alignment.Center,
    ) {
      Icon(
        imageVector = Icons.Rounded.ArrowDownward,
        contentDescription = null,
        tint = accentColor,
        modifier = Modifier.size(16.dp),
      )
    }
  }
}

@Composable
fun ManoFlowchartIconTile(
  titleFa: String,
  subtitleFa: String,
  icon: ImageVector,
  accentColor: Color,
  onClick: () -> Unit,
  modifier: Modifier = Modifier,
  @DrawableRes photoResId: Int? = null,
  photoTestTag: String? = null,
  badgeFa: String? = null,
  stepNumberFa: String? = null,
  selected: Boolean = false,
) {
  val shape = RoundedCornerShape(18.dp)
  Surface(
    color = if (selected) accentColor.copy(alpha = 0.14f) else manoCardSurface(),
    shape = shape,
    border = BorderStroke(if (selected) 1.5.dp else 1.dp, if (selected) accentColor else accentColor.copy(alpha = 0.28f)),
    shadowElevation = 1.dp,
    modifier =
      modifier
        .clip(shape)
        .clickable(onClick = onClick)
        .minimumInteractiveComponentSize(),
  ) {
    Column(
      modifier = Modifier.fillMaxWidth().padding(12.dp),
      verticalArrangement = Arrangement.spacedBy(6.dp),
    ) {
      Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically,
      ) {
        if (photoResId != null) {
          Surface(
            shape = RoundedCornerShape(14.dp),
            border = BorderStroke(1.dp, accentColor.copy(alpha = 0.28f)),
            modifier =
              Modifier
                .size(52.dp)
                .then(if (photoTestTag != null) Modifier.testTag(photoTestTag) else Modifier),
          ) {
            Image(
              painter = painterResource(id = photoResId),
              contentDescription = titleFa,
              contentScale = ContentScale.Crop,
              modifier = Modifier.fillMaxSize().clip(RoundedCornerShape(14.dp)),
            )
          }
        } else {
          Box(
            contentAlignment = Alignment.Center,
            modifier =
              Modifier
                .size(38.dp)
                .clip(RoundedCornerShape(12.dp))
                .background(accentColor.copy(alpha = 0.14f)),
          ) {
            Icon(
              imageVector = icon,
              contentDescription = titleFa,
              tint = accentColor,
              modifier = Modifier.size(22.dp),
            )
          }
        }
        val tagText = badgeFa ?: stepNumberFa?.let { PersianNormalizer.toPersianDigits(it) }
        if (!tagText.isNullOrBlank()) {
          Surface(
            color = accentColor.copy(alpha = 0.14f),
            shape = RoundedCornerShape(999.dp),
          ) {
            Text(
              text = tagText,
              style = MaterialTheme.typography.labelSmall,
              fontWeight = FontWeight.Bold,
              color = accentColor,
              modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp),
            )
          }
        }
      }
      Text(
        text = titleFa,
        style = MaterialTheme.typography.titleSmall,
        fontWeight = FontWeight.Bold,
        maxLines = 2,
        overflow = TextOverflow.Ellipsis,
      )
      Text(
        text = subtitleFa,
        style = MaterialTheme.typography.labelSmall,
        color = MaterialTheme.colorScheme.onSurfaceVariant,
        maxLines = 2,
        overflow = TextOverflow.Ellipsis,
      )
    }
  }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ManoFlowDetailBottomSheet(
  titleFa: String,
  subtitleFa: String,
  icon: ImageVector,
  accentColor: Color,
  onDismiss: () -> Unit,
  content: @Composable ColumnScope.() -> Unit,
) {
  val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
  ModalBottomSheet(
    onDismissRequest = onDismiss,
    sheetState = sheetState,
  ) {
    Column(
      modifier =
        Modifier
          .fillMaxWidth()
          .verticalScroll(rememberScrollState())
          .padding(horizontal = 16.dp, vertical = 8.dp),
      verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
      Row(
        modifier = Modifier.fillMaxWidth(),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(10.dp),
      ) {
        Box(
          contentAlignment = Alignment.Center,
          modifier =
            Modifier
              .size(44.dp)
              .clip(RoundedCornerShape(14.dp))
              .background(accentColor.copy(alpha = 0.16f)),
        ) {
          Icon(
            imageVector = icon,
            contentDescription = titleFa,
            tint = accentColor,
            modifier = Modifier.size(24.dp),
          )
        }
        Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
          Text(
            text = titleFa,
            style = MaterialTheme.typography.titleMedium,
            fontWeight = FontWeight.Bold,
          )
          Text(
            text = subtitleFa,
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
          )
        }
        IconButton(
          onClick = onDismiss,
          modifier = Modifier.minimumInteractiveComponentSize(),
        ) {
          Icon(Icons.Rounded.Close, contentDescription = "بستن")
        }
      }
      content()
      Spacer(Modifier.height(20.dp))
    }
  }
}
