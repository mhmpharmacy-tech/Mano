package com.example.ui.components

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.R
import com.example.ui.theme.ManoTheme

/**
 * Shared editorial page introduction across all clinical screens.
 * Applies a subtle category-tinted atmospheric wash, vertical accent hairline, Readex Pro
 * heading hierarchy, and framed MANO mascot / icon medallion in both Light and Dark modes.
 */
@Composable
fun ManoCarePageIntro(
  titleFa: String,
  descriptionFa: String,
  icon: ImageVector,
  accent: Color,
  modifier: Modifier = Modifier,
  withMascot: Boolean = true,
) {
  val colors = ManoTheme.colors
  val dark = colors.isDark
  val washShape = RoundedCornerShape(22.dp)

  Column(modifier = modifier.fillMaxWidth()) {
    Box(
      modifier =
        Modifier
          .fillMaxWidth()
          .clip(washShape)
          .background(
            Brush.horizontalGradient(
              colors = listOf(
                accent.copy(alpha = if (dark) 0.16f else 0.11f),
                if (dark) colors.background.copy(alpha = 0.0f) else colors.background.copy(alpha = 0.25f),
              )
            )
          ),
    ) {
      Row(
        modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 16.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(14.dp),
      ) {
        Box(
          modifier =
            Modifier
              .width(3.5.dp)
              .height(44.dp)
              .clip(RoundedCornerShape(50))
              .background(accent),
        )
        Column(
          modifier = Modifier.weight(1f),
          verticalArrangement = Arrangement.spacedBy(4.dp),
        ) {
          Text(
            titleFa,
            style = ManoTheme.typeScale.sectionHeader,
            fontWeight = FontWeight.Bold,
            color = colors.ink,
          )
          Text(
            descriptionFa,
            style = ManoTheme.typeScale.cardSubtitle,
            color = colors.muted,
          )
        }
        if (withMascot) {
          Box(
            modifier =
              Modifier
                .size(56.dp)
                .clip(RoundedCornerShape(16.dp))
                .background(if (dark) colors.elevated.copy(alpha = 0.85f) else accent.copy(alpha = 0.08f)),
            contentAlignment = Alignment.Center,
          ) {
            Image(
              painter = painterResource(R.drawable.img_mano_orbit_hero),
              contentDescription = "مانو، شخصیت اصلی برنامه",
              modifier = Modifier.size(40.dp),
              contentScale = ContentScale.Fit,
            )
          }
        } else {
          Box(
            modifier =
              Modifier
                .size(ManoIconScale.MedallionXl)
                .clip(RoundedCornerShape(15.dp))
                .background(accent.copy(alpha = if (dark) 0.20f else 0.12f)),
            contentAlignment = Alignment.Center,
          ) {
            Icon(icon, contentDescription = null, tint = accent, modifier = Modifier.size(ManoIconScale.Xl))
          }
        }
      }
    }
    androidx.compose.material3.HorizontalDivider(
      thickness = 0.75.dp,
      color = colors.border.copy(alpha = if (dark) 0.55f else 0.72f),
      modifier = Modifier.padding(top = 8.dp),
    )
  }
}
