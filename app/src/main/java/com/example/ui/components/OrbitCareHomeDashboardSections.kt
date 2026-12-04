package com.example.ui.components

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.KeyboardArrowLeft
import androidx.compose.material.icons.automirrored.rounded.MenuBook
import androidx.compose.material.icons.rounded.Air
import androidx.compose.material.icons.rounded.Bolt
import androidx.compose.material.icons.rounded.Check
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.EventNote
import androidx.compose.material.icons.rounded.Flag
import androidx.compose.material.icons.rounded.GridView
import androidx.compose.material.icons.rounded.HealthAndSafety
import androidx.compose.material.icons.rounded.LocalPharmacy
import androidx.compose.material.icons.rounded.MedicalServices
import androidx.compose.material.icons.rounded.Medication
import androidx.compose.material.icons.rounded.MonitorHeart
import androidx.compose.material.icons.rounded.QrCodeScanner
import androidx.compose.material.icons.rounded.Restaurant
import androidx.compose.material.icons.rounded.Spa
import androidx.compose.material.icons.rounded.Vaccines
import androidx.compose.material.icons.rounded.VerifiedUser
import androidx.compose.material.icons.rounded.WarningAmber
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.domain.model.PreviousCare
import com.example.domain.util.PersianNormalizer
import com.example.ui.theme.ManoColorFamily
import com.example.ui.theme.ManoTheme

/**
 * 3-pill clinical trust strip inside the Orbit Care Plus Hero Banner.
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun OrbitCareHeroTrustStrip(
  modifier: Modifier = Modifier,
  isDark: Boolean = com.example.ui.theme.LocalManoDarkTheme.current,
) {
  val colors = ManoTheme.colors
  Surface(
    shape = RoundedCornerShape(14.dp),
    color = if (isDark) colors.heroGlass else colors.card.copy(alpha = 0.86f),
    border = BorderStroke(1.dp, if (isDark) colors.heroGlassBorder else colors.sage.border),
    modifier = modifier.testTag("orbit_hero_trust_strip"),
  ) {
    FlowRow(
      modifier = Modifier.padding(horizontal = 12.dp, vertical = 7.dp),
      horizontalArrangement = Arrangement.spacedBy(12.dp),
      verticalArrangement = Arrangement.spacedBy(6.dp),
    ) {
      TrustStripPill(icon = Icons.Rounded.VerifiedUser, labelFa = "ایمنی مصرف", isDark = isDark)
      TrustStripPill(icon = Icons.AutoMirrored.Rounded.MenuBook, labelFa = "برپایه منابع معتبر", isDark = isDark)
      TrustStripPill(icon = Icons.Rounded.Bolt, labelFa = "پاسخ سریع و مستند", isDark = isDark)
    }
  }
}

@Composable
private fun TrustStripPill(
  icon: ImageVector,
  labelFa: String,
  isDark: Boolean,
) {
  val colors = ManoTheme.colors
  Row(
    verticalAlignment = Alignment.CenterVertically,
    horizontalArrangement = Arrangement.spacedBy(5.dp),
  ) {
    Icon(
      imageVector = icon,
      contentDescription = null,
      tint = if (isDark) colors.heroGlow else colors.sage.accent,
      modifier = Modifier.size(14.dp),
    )
    Text(
      text = labelFa,
      style = MaterialTheme.typography.labelSmall,
      fontWeight = FontWeight.Bold,
      color = if (isDark) colors.heroOnDark else colors.ink,
      maxLines = 1,
    )
  }
}

private data class OrbitActionCardSpec(
  val id: String,
  val titleFa: String,
  val subtitleFa: String,
  val icon: ImageVector,
  val family: ManoColorFamily,
  val featured: Boolean = false,
  val onClick: () -> Unit,
)

/**
 * 5-Card Orbit Care Plus Core Action Strip.
 * - Expanded (>= 720dp): 5 equal-width cards in a single row.
 * - Compact (< 720dp): Full-width featured emerald "مشاوره با داروساز" card + clean 2x2 grid below.
 */
@Composable
fun OrbitCareFiveActionStrip(
  isExpanded: Boolean,
  onAskPharmacist: () -> Unit,
  onFeverCalculator: () -> Unit,
  onSyrupScanner: () -> Unit = onFeverCalculator,
  onMedicines: () -> Unit,
  onTreatmentPlan: () -> Unit,
  modifier: Modifier = Modifier,
) {
  val colors = ManoTheme.colors
  val cards = listOf(
    OrbitActionCardSpec(
      id = "pharmacist",
      titleFa = "مشاوره با داروساز",
      subtitleFa = "آماده‌سازی و پیگیری پرسش دارویی",
      icon = Icons.Rounded.LocalPharmacy,
      family = colors.sage,
      featured = true,
      onClick = onAskPharmacist,
    ),
    OrbitActionCardSpec(
      id = "syrup_scanner",
      titleFa = "اسکن برچسب دارو",
      subtitleFa = "تطبیق غلظت بطری پیش از مصرف",
      icon = Icons.Rounded.QrCodeScanner,
      family = colors.sage,
      onClick = onSyrupScanner,
    ),
    OrbitActionCardSpec(
      id = "medicines",
      titleFa = "راهنمای دارویی",
      subtitleFa = "دوزینگ، هشدارها و سوسپانسیون",
      icon = Icons.AutoMirrored.Rounded.MenuBook,
      family = colors.sky,
      onClick = onMedicines,
    ),
    OrbitActionCardSpec(
      id = "interactions",
      titleFa = "تداخلات و فاویسم",
      subtitleFa = "هم‌پوشانی، کمد خانگی و G6PD",
      icon = Icons.Rounded.Medication,
      family = colors.olive,
      onClick = onMedicines,
    ),
    OrbitActionCardSpec(
      id = "reminders",
      titleFa = "پیگیری و یادآوری",
      subtitleFa = "مصرف، ارزیابی و ادامه مراقبت",
      icon = Icons.Rounded.EventNote,
      family = colors.cyan,
      onClick = onTreatmentPlan,
    ),
  )

  Column(
    modifier = modifier.fillMaxWidth().testTag("orbit_five_action_strip"),
    verticalArrangement = Arrangement.spacedBy(10.dp),
  ) {
    OrbitStripSectionHeader(
      titleFa = "اقدام‌های کلیدی و فوری",
      subtitleFa = "دسترسی سریع",
    )
    if (isExpanded) {
      Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.spacedBy(10.dp),
      ) {
        cards.forEach { spec ->
          OrbitActionTile(
            spec = spec,
            modifier = Modifier.weight(1f),
          )
        }
      }
    } else {
      Column(
        modifier = Modifier.fillMaxWidth(),
        verticalArrangement = Arrangement.spacedBy(10.dp),
      ) {
        // Featured emerald banner card on compact phones
        OrbitFeaturedCompactActionCard(
          spec = cards.first(),
          modifier = Modifier.fillMaxWidth(),
        )
        // 2x2 grid for remaining 4 core action cards
        val secondary = cards.drop(1)
        secondary.chunked(2).forEach { pair ->
          Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(10.dp),
          ) {
            pair.forEach { spec ->
              OrbitActionTile(
                spec = spec,
                modifier = Modifier.weight(1f),
              )
            }
          }
        }
      }
    }
  }
}

@Composable
private fun OrbitStripSectionHeader(
  titleFa: String,
  subtitleFa: String,
) {
  val colors = ManoTheme.colors
  Row(
    modifier = Modifier.fillMaxWidth().padding(horizontal = 2.dp),
    horizontalArrangement = Arrangement.SpaceBetween,
    verticalAlignment = Alignment.CenterVertically,
  ) {
    Text(
      text = titleFa,
      style = MaterialTheme.typography.titleSmall,
      fontWeight = FontWeight.Bold,
      color = colors.ink,
    )
    Text(
      text = subtitleFa,
      style = MaterialTheme.typography.labelSmall,
      color = colors.muted,
    )
  }
}

@Composable
private fun OrbitFeaturedCompactActionCard(
  spec: OrbitActionCardSpec,
  modifier: Modifier = Modifier,
) {
  val colors = ManoTheme.colors
  val shape = ManoComponentDefaults.CardShape
  Surface(
    onClick = spec.onClick,
    shape = shape,
    color = colors.heroDeepStart,
    border = BorderStroke(1.dp, colors.heroGlow.copy(alpha = 0.35f)),
    shadowElevation = 0.dp,
    modifier = modifier.minimumInteractiveComponentSize().testTag("orbit_action_card_${spec.id}"),
  ) {
    Row(
      modifier =
        Modifier
          .fillMaxWidth()
          .background(
            Brush.horizontalGradient(
              colors = listOf(colors.heroDeepMid, colors.heroDeepStart),
            ),
          )
          .padding(horizontal = 16.dp, vertical = 14.dp),
      verticalAlignment = Alignment.CenterVertically,
      horizontalArrangement = Arrangement.spacedBy(12.dp),
    ) {
      Box(
        modifier =
          Modifier
            .size(46.dp)
            .clip(RoundedCornerShape(15.dp))
            .background(colors.heroGlass)
            .border(1.dp, colors.heroGlassBorder, RoundedCornerShape(15.dp)),
        contentAlignment = Alignment.Center,
      ) {
        Icon(
          imageVector = spec.icon,
          contentDescription = spec.titleFa,
          tint = colors.heroOnDark,
          modifier = Modifier.size(24.dp),
        )
      }
      Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
        Text(
          text = spec.titleFa,
          style = MaterialTheme.typography.titleSmall,
          fontWeight = FontWeight.Bold,
          color = colors.heroOnDark,
          maxLines = 1,
          overflow = TextOverflow.Ellipsis,
        )
        Text(
          text = spec.subtitleFa,
          style = MaterialTheme.typography.bodySmall,
          color = colors.heroOnDarkMuted,
          maxLines = 1,
          overflow = TextOverflow.Ellipsis,
        )
      }
      Box(
        modifier = Modifier.size(30.dp).clip(CircleShape).background(colors.heroOnDark),
        contentAlignment = Alignment.Center,
      ) {
        Icon(
          imageVector = Icons.AutoMirrored.Rounded.KeyboardArrowLeft,
          contentDescription = null,
          tint = colors.heroDeepStart,
          modifier = Modifier.size(20.dp),
        )
      }
    }
  }
}

@Composable
private fun OrbitActionTile(
  spec: OrbitActionCardSpec,
  modifier: Modifier = Modifier,
) {
  val colors = ManoTheme.colors
  val shape = ManoComponentDefaults.CardShape
  Surface(
    onClick = spec.onClick,
    shape = shape,
    color = if (spec.featured) colors.heroDeepStart else colors.card,
    border = BorderStroke(1.dp, if (spec.featured) colors.heroGlow.copy(alpha = 0.35f) else colors.border),
    shadowElevation = 0.dp,
    modifier = modifier.heightIn(min = 136.dp).minimumInteractiveComponentSize().testTag("orbit_action_card_${spec.id}"),
  ) {
    Column(
      modifier =
        Modifier
          .fillMaxWidth()
          .then(
            if (spec.featured) {
              Modifier.background(
                Brush.verticalGradient(
                  colors = listOf(colors.heroDeepMid, colors.heroDeepStart),
                ),
              )
            } else {
              Modifier
            },
          )
          .padding(horizontal = 12.dp, vertical = 14.dp),
      horizontalAlignment = Alignment.CenterHorizontally,
      verticalArrangement = Arrangement.SpaceBetween,
    ) {
      Box(
        modifier =
          Modifier
            .size(44.dp)
            .clip(RoundedCornerShape(14.dp))
            .background(if (spec.featured) colors.heroGlass else spec.family.container)
            .border(
              1.dp,
              if (spec.featured) colors.heroGlassBorder else spec.family.border,
              RoundedCornerShape(14.dp),
            ),
        contentAlignment = Alignment.Center,
      ) {
        Icon(
          imageVector = spec.icon,
          contentDescription = spec.titleFa,
          tint = if (spec.featured) colors.heroOnDark else spec.family.accent,
          modifier = Modifier.size(22.dp),
        )
      }

      Spacer(Modifier.height(8.dp))

      Text(
        text = spec.titleFa,
        style = MaterialTheme.typography.labelLarge,
        fontWeight = FontWeight.Bold,
        color = if (spec.featured) colors.heroOnDark else colors.ink,
        textAlign = TextAlign.Center,
        maxLines = 1,
        overflow = TextOverflow.Ellipsis,
      )

      Spacer(Modifier.height(2.dp))

      Text(
        text = spec.subtitleFa,
        style = MaterialTheme.typography.bodySmall,
        color = if (spec.featured) colors.heroOnDarkMuted else colors.muted,
        textAlign = TextAlign.Center,
        maxLines = 2,
        overflow = TextOverflow.Ellipsis,
      )

      Spacer(Modifier.height(10.dp))

      Box(
        modifier =
          Modifier
            .size(26.dp)
            .clip(CircleShape)
            .background(if (spec.featured) colors.heroOnDark else colors.background)
            .border(1.dp, if (spec.featured) colors.heroOnDark else colors.border, CircleShape),
        contentAlignment = Alignment.Center,
      ) {
        Icon(
          imageVector = Icons.AutoMirrored.Rounded.KeyboardArrowLeft,
          contentDescription = null,
          tint = if (spec.featured) colors.heroDeepStart else spec.family.accent,
          modifier = Modifier.size(16.dp),
        )
      }
    }
  }
}

/**
 * 3-Card Orbit Care Plus Status Row:
 * 1) نکات ایمنی امروز + 1-tap emergency 115 trigger
 * 2) وضعیت مراقبت (Corrected 4-step Persian progress timeline: روز ۱ ← روز ۲ ← روز ۳ ← روز ۵)
 * 3) آخرین پیگیری و توصیه
 */
@Composable
fun OrbitCareThreeStatusCards(
  isExpanded: Boolean,
  treatmentPlanMedCount: Int,
  recentTimelineCount: Int,
  vaccineBadgeLabelFa: String,
  previousCare: PreviousCare?,
  onOpenEmergency: () -> Unit,
  onOpenTreatmentPlan: () -> Unit,
  onContinueCare: (PreviousCare) -> Unit,
  modifier: Modifier = Modifier,
) {
  Column(
    modifier = modifier.fillMaxWidth().testTag("orbit_three_status_row"),
    verticalArrangement = Arrangement.spacedBy(10.dp),
  ) {
    OrbitStripSectionHeader(
      titleFa = "وضعیت پایش امروز و هشدارهای فوری",
      subtitleFa = "اولویت ایمنی",
    )
    if (isExpanded) {
      Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.spacedBy(12.dp),
        verticalAlignment = Alignment.Top,
      ) {
        OrbitDailySafetyTipsCard(
          onOpenEmergency = onOpenEmergency,
          modifier = Modifier.weight(1f),
        )
        OrbitCareProgressStepperCard(
          treatmentPlanMedCount = treatmentPlanMedCount,
          recentTimelineCount = recentTimelineCount,
          onOpenTreatmentPlan = onOpenTreatmentPlan,
          modifier = Modifier.weight(1f),
        )
        OrbitLatestGuidanceCard(
          treatmentPlanMedCount = treatmentPlanMedCount,
          vaccineBadgeLabelFa = vaccineBadgeLabelFa,
          previousCare = previousCare,
          onOpenTreatmentPlan = onOpenTreatmentPlan,
          onContinueCare = onContinueCare,
          modifier = Modifier.weight(1f),
        )
      }
    } else {
      Column(
        modifier = Modifier.fillMaxWidth(),
        verticalArrangement = Arrangement.spacedBy(10.dp),
      ) {
        OrbitDailySafetyTipsCard(
          onOpenEmergency = onOpenEmergency,
          modifier = Modifier.fillMaxWidth(),
        )
        OrbitCareProgressStepperCard(
          treatmentPlanMedCount = treatmentPlanMedCount,
          recentTimelineCount = recentTimelineCount,
          onOpenTreatmentPlan = onOpenTreatmentPlan,
          modifier = Modifier.fillMaxWidth(),
        )
        OrbitLatestGuidanceCard(
          treatmentPlanMedCount = treatmentPlanMedCount,
          vaccineBadgeLabelFa = vaccineBadgeLabelFa,
          previousCare = previousCare,
          onOpenTreatmentPlan = onOpenTreatmentPlan,
          onContinueCare = onContinueCare,
          modifier = Modifier.fillMaxWidth(),
        )
      }
    }
  }
}

@Composable
private fun OrbitDailySafetyTipsCard(
  onOpenEmergency: () -> Unit,
  modifier: Modifier = Modifier,
) {
  val colors = ManoTheme.colors
  Surface(
    shape = ManoComponentDefaults.CardShape,
    color = colors.card,
    border = BorderStroke(1.dp, colors.coral.border),
    shadowElevation = 0.dp,
    modifier = modifier.testTag("orbit_safety_tips_card"),
  ) {
    Column(
      modifier = Modifier.fillMaxWidth().padding(14.dp),
      verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
      Row(
        modifier = Modifier.fillMaxWidth(),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.SpaceBetween,
      ) {
        Row(
          verticalAlignment = Alignment.CenterVertically,
          horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
          Box(
            modifier = Modifier.size(32.dp).clip(RoundedCornerShape(10.dp)).background(colors.coral.container),
            contentAlignment = Alignment.Center,
          ) {
            Icon(
              imageVector = Icons.Rounded.WarningAmber,
              contentDescription = null,
              tint = colors.coral.accent,
              modifier = Modifier.size(18.dp),
            )
          }
          Text(
            text = "هشدارهای فوری و ایمنی",
            style = MaterialTheme.typography.titleSmall,
            fontWeight = FontWeight.Bold,
            color = colors.ink,
          )
        }
        Surface(
          shape = RoundedCornerShape(50),
          color = colors.coral.container,
        ) {
          Text(
            text = "اولویت فوری",
            style = MaterialTheme.typography.labelSmall,
            fontWeight = FontWeight.Bold,
            color = colors.coral.accentInk,
            modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp),
          )
        }
      }

      Surface(
        shape = RoundedCornerShape(14.dp),
        color = colors.coral.container.copy(alpha = 0.42f),
        border = BorderStroke(1.dp, colors.coral.border.copy(alpha = 0.7f)),
        modifier = Modifier.fillMaxWidth(),
      ) {
        Column(
          modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp),
          verticalArrangement = Arrangement.spacedBy(6.dp),
        ) {
          SafetyBulletLine("در تب ۳۸ درجه نوزاد زیر ۳ ماه یا تنگی نفس، بی‌حالی و تشنج معطل نکنید")
          SafetyBulletLine("دوز دارو را فقط با وزن کودک و سرنگ مدرج (میلی‌لیتر) بررسی کنید")
          SafetyBulletLine("پیش از مصرف هر دارو، هم‌پوشانی مواد مؤثره و سپر فاویسم را چک کنید")
        }
      }

      Surface(
        onClick = onOpenEmergency,
        shape = RoundedCornerShape(13.dp),
        color = colors.coral.container,
        border = BorderStroke(1.dp, colors.coral.border),
        modifier = Modifier.fillMaxWidth().minimumInteractiveComponentSize().testTag("orbit_safety_emergency_btn"),
      ) {
        Row(
          modifier = Modifier.fillMaxWidth().padding(horizontal = 12.dp, vertical = 10.dp),
          verticalAlignment = Alignment.CenterVertically,
          horizontalArrangement = Arrangement.SpaceBetween,
        ) {
          Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(6.dp),
          ) {
            Icon(
              imageVector = Icons.Rounded.WarningAmber,
              contentDescription = null,
              tint = colors.coral.accent,
              modifier = Modifier.size(16.dp),
            )
            Text(
              text = "علائم خطر و تماس فوری ۱۱۵",
              style = MaterialTheme.typography.labelMedium,
              fontWeight = FontWeight.Bold,
              color = colors.coral.accentInk,
            )
          }
          Icon(
            imageVector = Icons.AutoMirrored.Rounded.KeyboardArrowLeft,
            contentDescription = null,
            tint = colors.coral.accent,
            modifier = Modifier.size(18.dp),
          )
        }
      }
    }
  }
}

@Composable
private fun SafetyBulletLine(textFa: String) {
  val colors = ManoTheme.colors
  Row(
    verticalAlignment = Alignment.Top,
    horizontalArrangement = Arrangement.spacedBy(8.dp),
  ) {
    Box(
      modifier =
        Modifier
          .padding(top = 6.dp)
          .size(6.dp)
          .clip(CircleShape)
          .background(colors.coral.accent),
    )
    Text(
      text = textFa,
      style = MaterialTheme.typography.bodySmall,
      color = colors.ink,
    )
  }
}

@Composable
private fun OrbitCareProgressStepperCard(
  treatmentPlanMedCount: Int,
  recentTimelineCount: Int,
  onOpenTreatmentPlan: () -> Unit,
  modifier: Modifier = Modifier,
) {
  val colors = ManoTheme.colors
  val activeStep = when {
    treatmentPlanMedCount == 0 && recentTimelineCount == 0 -> 0
    recentTimelineCount in 1..2 -> 1
    treatmentPlanMedCount > 0 && recentTimelineCount < 5 -> 2
    else -> 3
  }
  val steps = listOf(
    "شروع" to "روز ۱",
    "ارزیابی" to "روز ۲",
    "ادامه" to "روز ۳",
    "پایان دوره" to "روز ۵",
  )

  Surface(
    onClick = onOpenTreatmentPlan,
    shape = ManoComponentDefaults.CardShape,
    color = colors.card,
    border = BorderStroke(1.dp, colors.border),
    shadowElevation = 0.dp,
    modifier = modifier.minimumInteractiveComponentSize().testTag("orbit_care_status_card"),
  ) {
    Column(
      modifier = Modifier.fillMaxWidth().padding(14.dp),
      verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
      Row(
        modifier = Modifier.fillMaxWidth(),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.SpaceBetween,
      ) {
        Row(
          verticalAlignment = Alignment.CenterVertically,
          horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
          Box(
            modifier = Modifier.size(32.dp).clip(RoundedCornerShape(10.dp)).background(colors.sage.container),
            contentAlignment = Alignment.Center,
          ) {
            Icon(
              imageVector = Icons.Rounded.MonitorHeart,
              contentDescription = null,
              tint = colors.sage.accent,
              modifier = Modifier.size(18.dp),
            )
          }
          Text(
            text = "وضعیت مراقبت",
            style = MaterialTheme.typography.titleSmall,
            fontWeight = FontWeight.Bold,
            color = colors.ink,
          )
        }
        Surface(
          shape = RoundedCornerShape(50),
          color = colors.sage.container,
        ) {
          Text(
            text = if (treatmentPlanMedCount > 0) {
              "${PersianNormalizer.toPersianDigits(treatmentPlanMedCount.toString())} داروی فعال"
            } else {
              "آماده شروع"
            },
            style = MaterialTheme.typography.labelSmall,
            fontWeight = FontWeight.Bold,
            color = colors.sage.accent,
            modifier = Modifier.padding(horizontal = 9.dp, vertical = 3.dp),
          )
        }
      }

      Row(
        modifier = Modifier.fillMaxWidth().padding(vertical = 4.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.Top,
      ) {
        steps.forEachIndexed { idx, (label, day) ->
          val isCurrent = idx == activeStep
          val isDone = idx < activeStep
          Column(
            modifier = Modifier.weight(1f),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(4.dp),
          ) {
            Box(
              modifier =
                Modifier
                  .size(30.dp)
                  .clip(CircleShape)
                  .background(
                    when {
                      isCurrent -> colors.sage.accent
                      isDone -> colors.sage.container
                      else -> colors.background
                    },
                  )
                  .border(
                    width = 1.5.dp,
                    color = if (isCurrent || isDone) colors.sage.accent else colors.border,
                    shape = CircleShape,
                  ),
              contentAlignment = Alignment.Center,
            ) {
              when {
                isCurrent -> Icon(
                  imageVector = Icons.Rounded.Check,
                  contentDescription = null,
                  tint = colors.onPrimary,
                  modifier = Modifier.size(16.dp),
                )
                isDone -> Icon(
                  imageVector = Icons.Rounded.Check,
                  contentDescription = null,
                  tint = colors.sage.accent,
                  modifier = Modifier.size(15.dp),
                )
                idx == 0 -> Icon(
                  imageVector = Icons.Rounded.Flag,
                  contentDescription = null,
                  tint = colors.muted,
                  modifier = Modifier.size(14.dp),
                )
                else -> Box(
                  modifier = Modifier.size(7.dp).clip(CircleShape).background(colors.border),
                )
              }
            }
            Text(
              text = label,
              style = MaterialTheme.typography.labelSmall,
              fontWeight = FontWeight.Bold,
              color = if (isCurrent) colors.sage.accent else colors.ink,
              textAlign = TextAlign.Center,
              maxLines = 1,
            )
            Text(
              text = day,
              style = MaterialTheme.typography.labelSmall,
              color = colors.muted,
              textAlign = TextAlign.Center,
              maxLines = 1,
            )
          }
        }
      }

      Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.End,
        verticalAlignment = Alignment.CenterVertically,
      ) {
        Text(
          text = "مدیریت برنامه مراقبت",
          style = MaterialTheme.typography.labelMedium,
          fontWeight = FontWeight.Bold,
          color = colors.sage.accent,
        )
        Icon(
          imageVector = Icons.AutoMirrored.Rounded.KeyboardArrowLeft,
          contentDescription = null,
          tint = colors.sage.accent,
          modifier = Modifier.size(18.dp),
        )
      }
    }
  }
}

@Composable
private fun OrbitLatestGuidanceCard(
  treatmentPlanMedCount: Int,
  vaccineBadgeLabelFa: String,
  previousCare: PreviousCare?,
  onOpenTreatmentPlan: () -> Unit,
  onContinueCare: (PreviousCare) -> Unit,
  modifier: Modifier = Modifier,
) {
  val colors = ManoTheme.colors
  val headline = when {
    treatmentPlanMedCount > 0 ->
      "ادامه مصرف منظم (${PersianNormalizer.toPersianDigits(treatmentPlanMedCount.toString())} داروی ثبت‌شده)"
    previousCare is PreviousCare.Temperature ->
      "آخرین دمای ثبت‌شده پیگیری شود"
    else ->
      "برنامه مراقبت خانگی آماده ثبت است"
  }
  val subline = when {
    vaccineBadgeLabelFa.isNotBlank() ->
      "$vaccineBadgeLabelFa · در صورت تداوم علائم، مجدداً ارزیابی شود."
    else ->
      "در صورت تداوم تب یا علائم هشدار بیش از ۴۸ ساعت، مجدداً توسط پزشک ارزیابی شود."
  }

  Surface(
    onClick = { if (previousCare != null) onContinueCare(previousCare) else onOpenTreatmentPlan() },
    shape = ManoComponentDefaults.CardShape,
    color = colors.card,
    border = BorderStroke(1.dp, colors.border),
    shadowElevation = 0.dp,
    modifier = modifier.minimumInteractiveComponentSize().testTag("orbit_latest_guidance_card"),
  ) {
    Column(
      modifier = Modifier.fillMaxWidth().padding(14.dp),
      verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
      Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(8.dp),
      ) {
        Box(
          modifier = Modifier.size(32.dp).clip(RoundedCornerShape(10.dp)).background(colors.sage.container),
          contentAlignment = Alignment.Center,
        ) {
          Icon(
            imageVector = Icons.Rounded.LocalPharmacy,
            contentDescription = null,
            tint = colors.sage.accent,
            modifier = Modifier.size(18.dp),
          )
        }
        Text(
          text = "آخرین پیگیری و توصیه",
          style = MaterialTheme.typography.titleSmall,
          fontWeight = FontWeight.Bold,
          color = colors.ink,
        )
      }

      Surface(
        shape = RoundedCornerShape(14.dp),
        color = colors.sage.container.copy(alpha = 0.6f),
        border = BorderStroke(1.dp, colors.sage.border),
        modifier = Modifier.fillMaxWidth(),
      ) {
        Row(
          modifier = Modifier.padding(12.dp),
          horizontalArrangement = Arrangement.spacedBy(8.dp),
          verticalAlignment = Alignment.Top,
        ) {
          Icon(
            imageVector = Icons.Rounded.CheckCircle,
            contentDescription = null,
            tint = colors.sage.accent,
            modifier = Modifier.padding(top = 2.dp).size(18.dp),
          )
          Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
            Text(
              text = headline,
              style = MaterialTheme.typography.labelLarge,
              fontWeight = FontWeight.Bold,
              color = colors.ink,
            )
            Text(
              text = subline,
              style = MaterialTheme.typography.bodySmall,
              color = colors.muted,
              maxLines = 3,
              overflow = TextOverflow.Ellipsis,
            )
          }
        }
      }

      Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.End,
        verticalAlignment = Alignment.CenterVertically,
      ) {
        Text(
          text = "مشاهده جزئیات",
          style = MaterialTheme.typography.labelMedium,
          fontWeight = FontWeight.Bold,
          color = colors.sage.accent,
        )
        Icon(
          imageVector = Icons.AutoMirrored.Rounded.KeyboardArrowLeft,
          contentDescription = null,
          tint = colors.sage.accent,
          modifier = Modifier.size(18.dp),
        )
      }
    }
  }
}

private data class OrbitTopicPillSpec(
  val id: String,
  val labelFa: String,
  val icon: ImageVector,
  val onClick: () -> Unit,
)

/**
 * Bottom 7-Topic Quick-Category Pill Bar.
 * Horizontally scrollable on compact mobile; evenly spaced across 7 columns on Expanded screens.
 */
@Composable
fun OrbitCareTopicCategoryBar(
  isExpanded: Boolean,
  onOpenSupplementsHygiene: () -> Unit,
  onCheckSymptoms: () -> Unit,
  onVaccines: () -> Unit,
  onGrowth: () -> Unit,
  onSkin: () -> Unit,
  onFaq: () -> Unit,
  modifier: Modifier = Modifier,
) {
  val colors = ManoTheme.colors
  val topics = listOf(
    OrbitTopicPillSpec("meds_supplements", "داروها و مکمل‌ها", Icons.Rounded.MedicalServices, onOpenSupplementsHygiene),
    OrbitTopicPillSpec("gi_ors", "گوارش و ORS", Icons.Rounded.HealthAndSafety, onCheckSymptoms),
    OrbitTopicPillSpec("respiratory", "سرماخوردگی و تنفس", Icons.Rounded.Air, onCheckSymptoms),
    OrbitTopicPillSpec("vaccines", "ایمنی و واکسن", Icons.Rounded.Vaccines, onVaccines),
    OrbitTopicPillSpec("nutrition_growth", "تغذیه و رشد", Icons.Rounded.Restaurant, onGrowth),
    OrbitTopicPillSpec("skin_allergy", "پوست و حساسیت", Icons.Rounded.Spa, onSkin),
    OrbitTopicPillSpec("more_topics", "سایر موضوعات", Icons.Rounded.GridView, onFaq),
  )

  Surface(
    shape = ManoTheme.shapes.heroCard,
    color = colors.card,
    border = BorderStroke(1.dp, colors.border),
    shadowElevation = 0.dp,
    modifier = modifier.fillMaxWidth().testTag("orbit_topic_category_bar"),
  ) {
    if (isExpanded) {
      Row(
        modifier = Modifier.fillMaxWidth().padding(8.dp),
        horizontalArrangement = Arrangement.spacedBy(6.dp),
      ) {
        topics.forEach { topic ->
          OrbitTopicPillItem(topic = topic, modifier = Modifier.weight(1f))
        }
      }
    } else {
      Row(
        modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()).padding(8.dp),
        horizontalArrangement = Arrangement.spacedBy(6.dp),
      ) {
        topics.forEach { topic ->
          OrbitTopicPillItem(topic = topic, modifier = Modifier.widthIn(min = 98.dp))
        }
      }
    }
  }
}

@Composable
private fun OrbitTopicPillItem(
  topic: OrbitTopicPillSpec,
  modifier: Modifier = Modifier,
) {
  val colors = ManoTheme.colors
  Surface(
    onClick = topic.onClick,
    shape = ManoComponentDefaults.ButtonShape,
    color = colors.background.copy(alpha = 0.55f),
    modifier = modifier.heightIn(min = 64.dp).minimumInteractiveComponentSize().testTag("orbit_topic_pill_${topic.id}"),
  ) {
    Column(
      modifier = Modifier.padding(horizontal = 10.dp, vertical = 9.dp),
      horizontalAlignment = Alignment.CenterHorizontally,
      verticalArrangement = Arrangement.Center,
    ) {
      Icon(
        imageVector = topic.icon,
        contentDescription = topic.labelFa,
        tint = colors.sage.accent,
        modifier = Modifier.size(20.dp),
      )
      Spacer(Modifier.height(5.dp))
      Text(
        text = topic.labelFa,
        style = MaterialTheme.typography.labelMedium,
        fontWeight = FontWeight.Bold,
        color = colors.ink,
        textAlign = TextAlign.Center,
        maxLines = 1,
        overflow = TextOverflow.Ellipsis,
      )
    }
  }
}
