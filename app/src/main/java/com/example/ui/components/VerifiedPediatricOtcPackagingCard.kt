package com.example.ui.components

import androidx.annotation.DrawableRes
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.LocalPharmacy
import androidx.compose.material.icons.rounded.Verified
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.R
import com.example.ui.theme.ManoTheme
import com.example.ui.theme.manoBorderColor
import com.example.ui.theme.manoCardSurface

data class VerifiedPediatricOtcPackagingItem(
  val id: String,
  val nameFa: String,
  val subtitleFa: String,
  val safetyBadgeFa: String,
  val requiresPrescription: Boolean,
  @DrawableRes val photoResId: Int,
)

object VerifiedPediatricOtcPackagingData {
  val ITEMS: List<VerifiedPediatricOtcPackagingItem> =
    listOf(
      VerifiedPediatricOtcPackagingItem(
        id = "zingavish-syrup",
        nameFa = "شربت زینگاویش (۱۲۰ میلی‌لیتر)",
        subtitleFa = "فرآورده گیاهی تسکین سرفه • تطبیق سن روی جعبه",
        safetyBadgeFa = "مشورت با داروساز / پزشک",
        requiresPrescription = false,
        photoResId = 0,
      ),
      VerifiedPediatricOtcPackagingItem(
        id = "goldaru-tussian-kids",
        nameFa = "شربت توسیان اطفال گل‌دارو (۶۰ میلی‌لیتر)",
        subtitleFa = "فرآورده گیاهی آویشن کودکان • بررسی سن مجاز روی برچسب",
        safetyBadgeFa = "مشورت با داروساز / پزشک",
        requiresPrescription = false,
        photoResId = 0,
      ),
      VerifiedPediatricOtcPackagingItem(
        id = "pediabest-colic-drops",
        nameFa = "قطره کولیک پدیابست (۳۰ میلی‌لیتر)",
        subtitleFa = "ضدنفخ و کولیک شیرخواران • استفاده با قطره‌چکان اختصاصی",
        safetyBadgeFa = "مشورت با داروساز / پزشک",
        requiresPrescription = false,
        photoResId = 0,
      ),
      VerifiedPediatricOtcPackagingItem(
        id = "vitaviva-melatonight",
        nameFa = "قطره ملاتونایت ویتاویوا (۳۰ میلی‌لیتر)",
        subtitleFa = "مکمل خواب کودک • هرگز بدون بررسی پزشک اطفال مصرف نشود",
        safetyBadgeFa = "فقط با نظر پزشک اطفال",
        requiresPrescription = false,
        photoResId = 0,
      ),
      VerifiedPediatricOtcPackagingItem(
        id = "restanex-mometasone-spray",
        nameFa = "اسپری بینی مومتازون رستانکس (۲۰ گرم)",
        subtitleFa = "کورتیکواستروئید موضعی بینی • رینیت آلرژیک با تجویز پزشک",
        safetyBadgeFa = "نیازمند نسخه پزشک (Rx)",
        requiresPrescription = true,
        photoResId = 0,
      ),
      VerifiedPediatricOtcPackagingItem(
        id = "hydrocortisone-1-ointment",
        nameFa = "پماد موضعی هیدروکورتیزون ۱٪ (۱۵ گرم)",
        subtitleFa = "کورتون موضعی ضعیف • مصرف کوتاه‌مدت و محدود با تجویز پزشک",
        safetyBadgeFa = "نیازمند نسخه پزشک (Rx)",
        requiresPrescription = true,
        photoResId = 0,
      ),
      VerifiedPediatricOtcPackagingItem(
        id = "cetadin-dc-solution",
        nameFa = "محلول سیتادین دی‌سی (۲۰۰ میلی‌لیتر)",
        subtitleFa = "محلول موضعی/پاک‌کننده درماتولوژیک • مصرف دقیقاً طبق نسخه",
        safetyBadgeFa = "نیازمند نسخه پزشک (Rx)",
        requiresPrescription = true,
        photoResId = 0,
      ),
    )
}

/**
 * Educational catalog of pediatric OTC and prescription products.
 * Exact packaging photos appear only when a verified local asset exists; missing images remain explicit.
 * Strictly visual identification aid — never recommends or calculates doses from packaging photos.
 */
@Composable
fun VerifiedPediatricOtcPackagingCard(modifier: Modifier = Modifier) {
  val colors = ManoTheme.colors
  val rimBrush =
    Brush.verticalGradient(
      colors = listOf(colors.glassRim, manoBorderColor().copy(alpha = 0.70f)),
    )
  Surface(
    color = colors.glassSurface,
    shape = ManoComponentDefaults.CardShape,
    border = BorderStroke(1.dp, rimBrush),
    shadowElevation = if (colors.isDark) 3.dp else 4.dp,
    modifier = modifier.fillMaxWidth().manoSmoothEntrance(staggerIndex = 0, distanceDp = 12.dp).testTag("verified_otc_packaging_gallery"),
  ) {
    Column(
      modifier = Modifier.padding(16.dp),
      verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
      Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(10.dp),
      ) {
        Surface(
          color = colors.cyan.container,
          shape = RoundedCornerShape(12.dp),
          modifier = Modifier.size(40.dp),
        ) {
          Icon(
            imageVector = Icons.Rounded.LocalPharmacy,
            contentDescription = null,
            tint = colors.cyan.accent,
            modifier = Modifier.padding(8.dp),
          )
        }
        Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
          Text(
            text = "تطبیق ظاهری بسته‌بندی داروهای رایج کودکان",
            style = MaterialTheme.typography.titleSmall,
            fontWeight = FontWeight.ExtraBold,
            color = colors.ink,
          )
          Text(
            text = "تصویر بسته‌بندی فقط در صورت وجود مرجع دقیق و تأییدشده نمایش داده می‌شود.",
            style = MaterialTheme.typography.labelSmall,
            color = colors.muted,
          )
        }
      }

      VerifiedPediatricOtcPackagingData.ITEMS.chunked(2).forEach { rowItems ->
        Row(
          modifier = Modifier.fillMaxWidth(),
          horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
          rowItems.forEach { item ->
            Surface(
              color = colors.glassStrong,
              shape = RoundedCornerShape(18.dp),
              border = BorderStroke(1.dp, if (item.requiresPrescription) colors.coral.border else colors.border.copy(alpha = 0.72f)),
              modifier = Modifier.weight(1f).testTag("otc_packshot_${item.id}"),
            ) {
              Column(
                modifier = Modifier.padding(10.dp),
                verticalArrangement = Arrangement.spacedBy(7.dp),
              ) {
                Surface(
                  color = colors.packshotStage,
                  shape = RoundedCornerShape(14.dp),
                  border = BorderStroke(0.8.dp, manoBorderColor().copy(alpha = 0.65f)),
                  modifier = Modifier.fillMaxWidth().aspectRatio(4f / 3f),
                ) {
                  Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                    if (item.photoResId != 0) {
                      Image(
                        painter = painterResource(id = item.photoResId),
                        contentDescription = item.nameFa,
                        contentScale = ContentScale.Fit,
                        modifier = Modifier.fillMaxSize().padding(6.dp).clip(RoundedCornerShape(8.dp)),
                      )
                    } else {
                      Text(
                        text = "تصویر دقیق بسته‌بندی موجود نیست",
                        style = MaterialTheme.typography.labelSmall,
                        color = colors.muted,
                        textAlign = androidx.compose.ui.text.style.TextAlign.Center,
                        modifier = Modifier.padding(8.dp),
                      )
                    }
                  }
                }
                Text(
                  text = item.nameFa,
                  style = MaterialTheme.typography.labelMedium,
                  fontWeight = FontWeight.Bold,
                  color = colors.ink,
                  maxLines = 2,
                  overflow = TextOverflow.Ellipsis,
                )
                Text(
                  text = item.subtitleFa,
                  style = MaterialTheme.typography.labelSmall,
                  color = colors.muted,
                  maxLines = 2,
                  overflow = TextOverflow.Ellipsis,
                )
                Surface(
                  color = if (item.requiresPrescription) colors.coral.container else colors.gold.container,
                  shape = RoundedCornerShape(50),
                ) {
                  Text(
                    text = item.safetyBadgeFa,
                    style = MaterialTheme.typography.labelSmall,
                    fontWeight = FontWeight.Bold,
                    color = if (item.requiresPrescription) colors.coral.accentInk else colors.gold.accentInk,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                    modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp),
                  )
                }
              }
            }
          }
          if (rowItems.size == 1) {
            Spacer(Modifier.weight(1f))
          }
        }
      }

      Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(6.dp),
      ) {
        Icon(
          imageVector = Icons.Rounded.Verified,
          contentDescription = null,
          tint = MaterialTheme.colorScheme.primary,
          modifier = Modifier.size(15.dp),
        )
        Text(
          text = "نمایش تصویر بسته‌بندی به معنای تجویز یا توصیه مصرف خودسرانه نیست؛ اقلام Rx تنها با نسخه پزشک و بررسی داروساز قابل مصرف‌اند.",
          style = MaterialTheme.typography.labelSmall,
          color = colors.muted,
        )
      }
    }
  }
}
