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
  val cardShape = RoundedCornerShape(topStart = 22.dp, topEnd = 22.dp, bottomEnd = 36.dp, bottomStart = 22.dp)
  val borderColor = accent.copy(alpha = if (dark) 0.36f else 0.26f)

  Surface(
    color = colors.card,
    shape = cardShape,
    border = BorderStroke(1.dp, borderColor),
    shadowElevation = if (dark) 0.dp else 2.dp,
    modifier = modifier.fillMaxWidth(),
  ) {
    Box(
      modifier =
        Modifier
          .fillMaxWidth()
          .background(
            Brush.horizontalGradient(
              colors = listOf(
                accent.copy(alpha = if (dark) 0.16f else 0.10f),
                colors.card,
              )
            )
          ),
    ) {
      Row(
        modifier = Modifier.fillMaxWidth().padding(horizontal = 15.dp, vertical = 14.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(12.dp),
      ) {
        Box(
          modifier =
            Modifier
              .width(4.dp)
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
                .size(64.dp)
                .clip(RoundedCornerShape(18.dp))
                .background(if (dark) colors.elevated else accent.copy(alpha = 0.08f))
                .border(1.2.dp, accent.copy(alpha = if (dark) 0.45f else 0.28f), RoundedCornerShape(18.dp)),
          ) {
            Image(
              painter = painterResource(R.drawable.img_mano_orbit_hero),
              contentDescription = "مانو، شخصیت اصلی برنامه",
              modifier = Modifier.fillMaxSize().padding(4.dp),
              contentScale = ContentScale.Fit,
            )
          }
        } else {
          Box(
            modifier =
              Modifier
                .size(48.dp)
                .clip(RoundedCornerShape(15.dp))
                .background(accent.copy(alpha = if (dark) 0.22f else 0.12f))
                .border(1.dp, accent.copy(alpha = if (dark) 0.40f else 0.24f), RoundedCornerShape(15.dp)),
            contentAlignment = Alignment.Center,
          ) {
            Icon(icon, contentDescription = null, tint = accent, modifier = Modifier.size(24.dp))
          }
        }
      }
    }
  }
}
