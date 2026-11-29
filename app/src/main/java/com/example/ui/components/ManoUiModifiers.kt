package com.example.ui.components

import android.content.Context
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.State
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.composed
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.layout.positionInWindow
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalView
import com.example.ui.theme.LocalManoDarkTheme
import com.example.ui.theme.PureWhite
import com.example.ui.theme.TealGlow

@Immutable
data class ManoDeviceTilt(
  val tiltX: Float = 0f,
  val tiltY: Float = 0f,
)

val LocalManoDeviceTilt = compositionLocalOf<State<ManoDeviceTilt>> {
  mutableStateOf(ManoDeviceTilt())
}

@Composable
fun ManoDeviceTiltProvider(
  content: @Composable () -> Unit,
) {
  val context = LocalContext.current
  val tiltState = remember { mutableStateOf(ManoDeviceTilt()) }

  DisposableEffect(context) {
    val sensorManager =
      runCatching { context.getSystemService(Context.SENSOR_SERVICE) as? SensorManager }.getOrNull()
    val accel = sensorManager?.getDefaultSensor(Sensor.TYPE_ACCELEROMETER)
    val listener =
      if (sensorManager != null && accel != null) {
        object : SensorEventListener {
          override fun onSensorChanged(event: SensorEvent) {
            if (event.values.size >= 2) {
              val nx = (-event.values[0] / 9.81f).coerceIn(-1f, 1f)
              val ny = (event.values[1] / 9.81f - 0.5f).coerceIn(-1f, 1f)
              tiltState.value = ManoDeviceTilt(tiltX = nx, tiltY = ny)
            }
          }

          override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) = Unit
        }
      } else {
        null
      }
    if (listener != null && accel != null) {
      runCatching { sensorManager.registerListener(listener, accel, SensorManager.SENSOR_DELAY_UI) }
    }
    onDispose {
      if (listener != null) {
        runCatching { sensorManager?.unregisterListener(listener) }
      }
    }
  }

  CompositionLocalProvider(LocalManoDeviceTilt provides tiltState) {
    content()
  }
}

fun Modifier.manoFloatingGlass(
  intensity: Float = 1f,
  enableSheen: Boolean = false,
  onScrollNormalized: ((Float) -> Unit)? = null,
): Modifier =
  composed {
    val tiltState = LocalManoDeviceTilt.current
    val isDark = LocalManoDarkTheme.current
    val viewHeight = LocalView.current.height.coerceAtLeast(1)
    val clamped = intensity.coerceIn(0f, 1.5f)

    this
      .then(
        if (onScrollNormalized != null) {
          Modifier.onGloballyPositioned { coords ->
            val y = coords.positionInWindow().y
            val norm = ((y / viewHeight.toFloat()) - 0.5f).coerceIn(-1f, 1f)
            onScrollNormalized(norm)
          }
        } else {
          Modifier
        },
      )
      .graphicsLayer {
        val tilt = tiltState.value
        translationX = tilt.tiltX * 2.4f * clamped
        translationY = tilt.tiltY * 1.8f * clamped
      }
      .then(
        if (enableSheen) {
          Modifier.drawWithContent {
            drawContent()
            val tilt = tiltState.value
            val sheenAlpha = if (isDark) 0.055f else 0.11f
            val shift = (tilt.tiltX + 1f) * 0.5f * size.width
            drawRect(
              brush =
                Brush.linearGradient(
                  colors = listOf(Color.Transparent, PureWhite.copy(alpha = sheenAlpha), TealGlow.copy(alpha = sheenAlpha * 0.6f), Color.Transparent),
                  start = Offset(shift - size.width * 0.45f, 0f),
                  end = Offset(shift + size.width * 0.45f, size.height),
                ),
            )
          }
        } else {
          Modifier
        },
      )
  }

data class OrbitalMenuItem(
  val id: String,
  val testTag: String,
  val titleFa: String,
  val contentDescriptionFa: String,
  val icon: ImageVector,
  val accentRole: TopicAccentRole,
  val iconKind: PediatricIconKind,
  val onClick: () -> Unit,
)

enum class ManoEcosystemPillar(val id: String) {
  DOCUMENTED_QA("documented_qa"),
  MANO_SAFETY("mano_safety"),
  PRODUCT_COMPARISON("product_comparison"),
  MANO_CONNECT("mano_connect"),
  MANO_FOLLOW_UP("mano_followup"),
  MANO_PHARMACY("mano_pharmacy"),
}
