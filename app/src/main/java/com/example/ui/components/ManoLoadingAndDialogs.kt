package com.example.ui.components

import android.content.Intent
import android.net.Uri
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Call
import androidx.compose.material.icons.rounded.NotificationsActive
import androidx.compose.material.icons.rounded.WarningAmber
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.example.domain.util.FeverDoseTimelineEngine
import com.example.domain.util.HighFeverClinicalAlert
import com.example.ui.theme.CautionAmber
import com.example.ui.theme.CoralCare
import com.example.ui.theme.DarkCoral
import com.example.ui.theme.DarkGold
import com.example.ui.theme.DarkPrimary
import com.example.ui.theme.DarkSage
import com.example.ui.theme.DeepTeal
import com.example.ui.theme.ManoTheme
import com.example.ui.theme.SuccessEmerald
import com.example.ui.theme.manoSemanticAccent

enum class ManoCircularProgressSize(val sizeDp: Int, val strokeDp: Float) {
  COMPACT(20, 2.4f),
  SMALL(28, 3.0f),
  MEDIUM(40, 3.6f),
  LARGE(56, 4.4f),
}

enum class ManoHealthRingTone {
  TURQUOISE,
  EMERALD,
  ON_PRIMARY,
  CORAL,
  GOLD,
}

@Composable
fun ManoTurquoiseLoadingRing(
  size: ManoCircularProgressSize = ManoCircularProgressSize.COMPACT,
  tone: ManoHealthRingTone = ManoHealthRingTone.TURQUOISE,
  contentDescriptionFa: String = "",
  modifier: Modifier = Modifier,
  diameter: Dp? = null,
  strokeWidth: Dp? = null,
) {
  val ringColor =
    when (tone) {
      ManoHealthRingTone.TURQUOISE -> manoSemanticAccent(DeepTeal, DarkPrimary)
      ManoHealthRingTone.EMERALD -> manoSemanticAccent(SuccessEmerald, DarkSage)
      ManoHealthRingTone.ON_PRIMARY -> MaterialTheme.colorScheme.onPrimary
      ManoHealthRingTone.CORAL -> manoSemanticAccent(CoralCare, DarkCoral)
      ManoHealthRingTone.GOLD -> manoSemanticAccent(CautionAmber, DarkGold)
    }

  Box(
    contentAlignment = Alignment.Center,
    modifier =
      modifier.semantics {
        if (contentDescriptionFa.isNotBlank()) contentDescription = contentDescriptionFa
      },
  ) {
    CircularProgressIndicator(
      color = ringColor,
      trackColor = ringColor.copy(alpha = 0.18f),
      strokeWidth = strokeWidth ?: size.strokeDp.dp,
      modifier = Modifier.size(diameter ?: size.sizeDp.dp),
    )
  }
}

@Composable
fun HighFeverUrgentAlertDialog(
  alert: HighFeverClinicalAlert,
  canRequestSystemNotifications: Boolean,
  onRequestSystemNotifications: () -> Unit,
  onOpenWhenToSeeDoctor: () -> Unit,
  onDismiss: () -> Unit,
) {
  val context = LocalContext.current
  val dangerAccent = manoSemanticAccent(CoralCare, DarkCoral)

  AlertDialog(
    onDismissRequest = onDismiss,
    shape = ManoComponentDefaults.CardShape,
    containerColor = ManoTheme.colors.card,
    icon = {
      Icon(
        imageVector = Icons.Rounded.WarningAmber,
        contentDescription = "هشدار پزشکی تب بالا",
        tint = dangerAccent,
        modifier = Modifier.size(32.dp),
      )
    },
    title = {
      Text(
        text = alert.titleFa,
        style = MaterialTheme.typography.titleMedium,
        fontWeight = FontWeight.Bold,
        color = dangerAccent,
      )
    },
    text = {
      Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
        Surface(
          color = dangerAccent.copy(alpha = 0.10f),
          shape = RoundedCornerShape(14.dp),
          border = BorderStroke(1.dp, dangerAccent.copy(alpha = 0.35f)),
          modifier = Modifier.fillMaxWidth(),
        ) {
          Text(
            text = "دمای ثبت‌شده: ${FeverDoseTimelineEngine.formatTempC(alert.tempCelsius)}",
            style = MaterialTheme.typography.titleSmall,
            fontWeight = FontWeight.Bold,
            color = dangerAccent,
            modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp),
          )
        }
        Text(
          text = alert.bodyFa,
          style = MaterialTheme.typography.bodyMedium,
        )
        if (alert.isNewbornEmergency) {
          Surface(
            color = dangerAccent,
            shape = RoundedCornerShape(12.dp),
            modifier = Modifier.fillMaxWidth().testTag("high_fever_er_referral_banner"),
          ) {
            Text(
              text = "بلافاصله نوزاد را به نزدیک‌ترین مرکز اورژانس اطفال یا بیمارستان برسانید.",
              style = MaterialTheme.typography.labelLarge,
              fontWeight = FontWeight.ExtraBold,
              color = MaterialTheme.colorScheme.onError,
              modifier = Modifier.padding(12.dp),
            )
          }
        }
        if (canRequestSystemNotifications) {
          ManoButton(
            text = "فعال‌سازی اعلان هشدار سیستم",
            onClick = onRequestSystemNotifications,
            variant = ManoButtonVariant.Outlined,
            fullWidth = true,
            leadingIcon = Icons.Rounded.NotificationsActive,
            testTag = "high_fever_enable_notif_btn",
          )
        }
      }
    },
    confirmButton = {
      ManoButton(
        text = "راهنمای مراجعه فوری به پزشک",
        onClick = {
          onDismiss()
          onOpenWhenToSeeDoctor()
        },
        variant = ManoButtonVariant.Primary,
        testTag = "high_fever_doctor_guide_btn",
      )
    },
    dismissButton = {
      ManoButton(
        text = "متوجه شدم",
        onClick = onDismiss,
        variant = ManoButtonVariant.Outlined,
        testTag = "high_fever_dismiss_btn",
      )
    },
  )
}
