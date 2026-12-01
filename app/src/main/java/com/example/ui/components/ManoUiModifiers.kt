package com.example.ui.components

import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.State
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector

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
  val staticTilt = remember { mutableStateOf(ManoDeviceTilt()) }
  CompositionLocalProvider(LocalManoDeviceTilt provides staticTilt) {
    content()
  }
}

fun Modifier.manoFloatingGlass(
  intensity: Float = 1f,
  enableSheen: Boolean = false,
  onScrollNormalized: ((Float) -> Unit)? = null,
): Modifier = this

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
