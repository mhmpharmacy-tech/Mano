package com.example.ui.components

import android.content.Intent
import android.net.Uri
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Block
import androidx.compose.material.icons.rounded.Call
import androidx.compose.material.icons.rounded.Check
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.ContentCopy
import androidx.compose.material.icons.rounded.WarningAmber
import androidx.compose.material.icons.rounded.WifiOff
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import com.example.domain.model.ChildProfileDemo
import com.example.domain.util.FeverDoseTimelineSnapshot
import com.example.ui.theme.ManoTheme
import com.example.ui.theme.manoBorderColor
import com.example.ui.theme.manoCardSurface
import com.example.ui.util.ManoLinkShareHelper

data class OfflineEmergencyProtocol(
  val id: String,
  val titleFa: String,
  val subtitleFa: String,
  val badgeFa: String,
  val isCritical: Boolean,
  val immediateDoFa: List<String>,
  val neverDoFa: List<String>,
)

object OfflineEmergencyGuideCatalog {
  const val BANNER_FA =
    "این راهنما کاملاً آفلاین است و به اینترنت یا هوش مصنوعی وابسته نیست. در خطر فوری، پیش از هر اقدامی با ۱۱۵ تماس بگیرید."

  val protocols: List<OfflineEmergencyProtocol> = listOf(
    OfflineEmergencyProtocol(
      id = "emg_infant_fever_seizure",
      titleFa = "تب نوزاد زیر ۳ ماه یا تشنج ناشی از تب",
      subtitleFa = "تب ≥ ۳۸°C در نوزاد زیر ۳ ماه یا لرزش/قفل شدن اندام و برگشتن چشم‌ها",
      badgeFa = "اورژانس فوری · ۱۱۵",
      isCritical = true,
      immediateDoFa = listOf(
        "کودک را با احتیاط به پهلو بخوابانید و اطراف سر او را از اجسام سخت خالی کنید.",
        "ساعت شروع تشنج را نگاه کنید؛ اگر بیش از ۵ دقیقه طول کشید یا تنفس مختل شد فوراً با ۱۱۵ تماس بگیرید.",
        "در نوزاد زیر ۳ ماه با تب ۳۸ درجه یا بالاتر، بدون تأخیر به اورژانس مراجعه کنید.",
      ),
      neverDoFa = listOf(
        "هرگز قاشق، دستمال یا انگشت را داخل دهان کودک در حال تشنج نگذارید.",
        "حین تشنج یا بی‌حالی شدید هیچ مایعات، شربت یا قرصی به کودک نخورانید.",
        "از پاشویه با الکل یا آب سرد و یخ خودداری کنید.",
      ),
    ),
    OfflineEmergencyProtocol(
      id = "emg_breathing",
      titleFa = "تنگی نفس شدید، خرخر یا کبودی لب‌ها",
      subtitleFa = "تنفس خیلی تند، فرورفتن بین دنده‌ها/گودی گلو، ناله تنفسی یا کبودی دور لب",
      badgeFa = "اورژانس فوری · ۱۱۵",
      isCritical = true,
      immediateDoFa = listOf(
        "فوراً با اورژانس ۱۱۵ تماس بگیرید یا کودک را به نزدیک‌ترین مرکز اورژانس برسانید.",
        "کودک را آرام نگه دارید و اجازه دهید در وضعیت نشسته یا بغل عمودی بماند.",
        "لباس‌های تنگ دور گردن و قفسه سینه را باز کنید و سن/حساسیت را اطلاع دهید.",
      ),
      neverDoFa = listOf(
        "کودک دچار تنگی نفس را به اجبار به پشت نخوابانید.",
        "شربت سرفه، ضداحتقان یا بخور داغِ سوزاننده خودسرانه استفاده نکنید.",
      ),
    ),
    OfflineEmergencyProtocol(
      id = "emg_choking_age_split",
      titleFa = "خفگی و پریدن جسم یا غذا در گلو (تفکیک سن)",
      subtitleFa = "ناتوانی ناگهانی در گریه یا سرفه صدادار، کبود شدن صورت یا گرفتن گلو با دست",
      badgeFa = "اقدام ثانیه‌ای · زیر ۱ سال / بالای ۱ سال",
      isCritical = true,
      immediateDoFa = listOf(
        "اگر کودک سرفه محکم و صدادار می‌کند: مانع سرفه نشوید، در کنار او بمانید و در صورت تشدید با ۱۱۵ تماس بگیرید.",
        "شیرخوار زیر ۱ سال (ناتوان در سرفه): روی ساعد با سر پایین‌تر از تنه، ۵ ضربه بین دو کتف و ۵ فشار با دو انگشت در مرکز قفسه سینه؛ تکرار تا خروج جسم یا رسیدن ۱۱۵.",
        "کودک بالای ۱ سال (هوشیار و ناتوان در سرفه): ۵ ضربه بین دو کتف و ۵ فشار شکمی (مانور هایملیخ) بالای ناف؛ در بی‌هوشی تماس فوری با ۱۱۵ و احیا.",
      ),
      neverDoFa = listOf(
        "هرگز بدون دیدن واضح جسم، با انگشت به‌صورت کور داخل حلق کودک نگردید.",
        "شیرخوار را از پا آویزان نکنید و به شکم نوزاد زیر ۱ سال فشار شکمی وارد نکنید.",
      ),
    ),
    OfflineEmergencyProtocol(
      id = "emg_dehydration_poisoning",
      titleFa = "مسمومیت تصادفی یا کم‌آبی شدید کودک",
      subtitleFa = "بلع تصادفی دارو (قطره آهن، تب‌بر، قرص) یا شوینده، یا بی‌ادرار ماندن و خواب‌آلودگی",
      badgeFa = "اورژانس فوری · همراه داشتن قوطی دارو",
      isCritical = false,
      immediateDoFa = listOf(
        "قوطی یا بسته باقی‌مانده دارو/ماده خورده‌شده را همراه داشته باشید تا نام و غلظت به ۱۱۵ نشان داده شود.",
        "زمان تقریبی مصرف، وزن کودک و مقدار کم‌شده از شیشه را یادداشت کنید و فوراً با ۱۱۵ تماس بگیرید.",
        "در بی‌حالی شدید، چشم گودافتاده، گریه بدون اشک یا خیس نشدن پوشک بالای ۶ ساعت، مراجعه فوری لازم است.",
      ),
      neverDoFa = listOf(
        "در مسمومیت با مواد شوینده یا داروها، کودک را به زور وادار به استفراغ نکنید.",
        "پیش از دستور اورژانس یا مرکز مسمومیت، شیر، ماست یا روغن به کودک نخورانید.",
      ),
    ),
  )

  fun buildEmergencySummaryTextFa(
    childProfile: ChildProfileDemo?,
    childBirthDateEpochMs: Long? = null,
    timelineSnapshot: FeverDoseTimelineSnapshot,
  ): String {
    val summary =
      PharmacyClinicSummaryBuilder.build(
        childProfile = childProfile,
        childBirthDateEpochMs = childBirthDateEpochMs,
        timelineSnapshot = timelineSnapshot,
      )
    return buildList {
      add("خلاصه فوری کودک برای اورژانس ۱۱۵ / پزشک (مانو کید)")
      add("کودک: ${summary.childAliasFa} • سن: ${summary.ageLabelFa} • وزن: ${summary.weightLabelFa}")
      add("حساسیت دارویی: ${summary.allergiesFa}")
      add("داروهای فعلی: ${summary.currentMedsFa}")
      add(
        "آخرین تب ۲۴س: ${summary.latestFeverLabelFa}" +
          (summary.peakFeverLabelFa?.let { " (بیشینه: $it)" } ?: "")
      )
      if (summary.recentDosesSummaryFa.isNotEmpty()) {
        add("تب‌برهای ۲۴س اخیر:")
        summary.recentDosesSummaryFa.forEach { add("• $it") }
      } else {
        add("تب‌بر ۲۴س اخیر: ثبت نشده")
      }
    }.joinToString("\n")
  }
}

@Composable
fun OfflineEmergencyDialog(
  childProfile: ChildProfileDemo?,
  childBirthDateEpochMs: Long? = null,
  timelineSnapshot: FeverDoseTimelineSnapshot,
  onDismiss: () -> Unit,
  onShowFeedback: (String) -> Unit = {},
) {
  val context = LocalContext.current
  val colors = ManoTheme.colors
  var copied by remember { mutableStateOf(false) }

  val summaryText =
    remember(childProfile, childBirthDateEpochMs, timelineSnapshot) {
      OfflineEmergencyGuideCatalog.buildEmergencySummaryTextFa(
        childProfile = childProfile,
        childBirthDateEpochMs = childBirthDateEpochMs,
        timelineSnapshot = timelineSnapshot,
      )
    }

  Dialog(
    onDismissRequest = onDismiss,
    properties = DialogProperties(usePlatformDefaultWidth = false),
  ) {
    Surface(
      shape = RoundedCornerShape(24.dp),
      color = manoCardSurface(),
      border = BorderStroke(2.dp, colors.coral.accent),
      shadowElevation = 8.dp,
      modifier =
        Modifier
          .fillMaxWidth(0.95f)
          .widthIn(max = 640.dp)
          .heightIn(max = 760.dp)
          .testTag("offline_emergency_dialog"),
    ) {
      LazyColumn(
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
      ) {
        // 1. High-Contrast Critical Header
        item {
          Surface(
            shape = RoundedCornerShape(18.dp),
            color = colors.coral.accent,
            modifier = Modifier.fillMaxWidth(),
          ) {
            Column(
              modifier = Modifier.padding(14.dp),
              verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
              Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.Top,
              ) {
                Row(
                  modifier = Modifier.weight(1f),
                  horizontalArrangement = Arrangement.spacedBy(10.dp),
                  verticalAlignment = Alignment.CenterVertically,
                ) {
                  Icon(
                    imageVector = Icons.Rounded.WarningAmber,
                    contentDescription = "هشدار بحران اورژانسی",
                    tint = Color.White,
                    modifier = Modifier.size(28.dp),
                  )
                  Column(verticalArrangement = Arrangement.spacedBy(3.dp)) {
                    Row(
                      verticalAlignment = Alignment.CenterVertically,
                      horizontalArrangement = Arrangement.spacedBy(4.dp),
                    ) {
                      Icon(
                        imageVector = Icons.Rounded.WifiOff,
                        contentDescription = null,
                        tint = Color.White.copy(alpha = 0.9f),
                        modifier = Modifier.size(14.dp),
                      )
                      Text(
                        text = "آفلاین و مستقل از اینترنت",
                        style = MaterialTheme.typography.labelSmall,
                        fontWeight = FontWeight.Bold,
                        color = Color.White.copy(alpha = 0.92f),
                      )
                    }
                    Text(
                      text = "راهنمای سریع لحظه‌های اورژانسی کودک",
                      style = MaterialTheme.typography.titleMedium,
                      fontWeight = FontWeight.ExtraBold,
                      color = Color.White,
                    )
                  }
                }
                IconButton(
                  onClick = onDismiss,
                  modifier = Modifier.minimumInteractiveComponentSize().testTag("emergency_close_btn"),
                ) {
                  Icon(
                    imageVector = Icons.Rounded.Close,
                    contentDescription = "بستن راهنمای بحران",
                    tint = Color.White,
                  )
                }
              }

              Text(
                text = OfflineEmergencyGuideCatalog.BANNER_FA,
                style = MaterialTheme.typography.bodySmall,
                color = Color.White.copy(alpha = 0.95f),
              )
            }
          }
        }

        // 2. Immediate 115 Dial + Copy Summary Buttons
        item {
          Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
          ) {
            Button(
              onClick = {
                val dialResult =
                  runCatching {
                    val intent =
                      Intent(Intent.ACTION_DIAL, Uri.parse("tel:115")).apply {
                        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                      }
                    context.startActivity(intent)
                  }
                if (dialResult.isFailure) {
                  onShowFeedback("شماره‌گیر گوشی در دسترس نیست؛ مستقیماً با ۱۱۵ تماس بگیرید.")
                }
              },
              colors = ButtonDefaults.buttonColors(containerColor = colors.coral.accent, contentColor = Color.White),
              shape = RoundedCornerShape(14.dp),
              modifier = Modifier.weight(1f).minimumInteractiveComponentSize().testTag("emergency_dial_115_btn"),
            ) {
              Icon(Icons.Rounded.Call, contentDescription = null, modifier = Modifier.size(18.dp))
              Spacer(Modifier.width(6.dp))
              Text("تماس فوری ۱۱۵", fontWeight = FontWeight.ExtraBold)
            }

            OutlinedButton(
              onClick = {
                val ok =
                  ManoLinkShareHelper.copyToClipboard(
                    context = context,
                    label = "مشخصات فوری کودک مانو",
                    text = summaryText,
                    sensitive = true,
                  )
                copied = ok
                onShowFeedback(
                  if (ok) "مشخصات فوری کودک برای اعلام به ۱۱۵ کپی شد."
                  else "امکان کپی خودکار نبود؛ خلاصه روی صفحه قابل مشاهده است."
                )
              },
              shape = RoundedCornerShape(14.dp),
              modifier = Modifier.weight(1f).minimumInteractiveComponentSize().testTag("emergency_copy_child_summary_btn"),
            ) {
              Icon(
                imageVector = if (copied) Icons.Rounded.Check else Icons.Rounded.ContentCopy,
                contentDescription = null,
                modifier = Modifier.size(16.dp),
              )
              Spacer(Modifier.width(6.dp))
              Text(if (copied) "کپی شد!" else "کپی مشخصات کودک", fontWeight = FontWeight.Bold)
            }
          }
        }

        // 3. Emergency Child Summary Card
        item {
          Surface(
            color = colors.sky.container.copy(alpha = 0.45f),
            shape = RoundedCornerShape(14.dp),
            border = BorderStroke(1.dp, colors.sky.border),
            modifier = Modifier.fillMaxWidth().testTag("emergency_child_summary_box"),
          ) {
            Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
              Text(
                text = "خلاصه آماده برای خواندن پشت تلفن با ۱۱۵:",
                style = MaterialTheme.typography.labelLarge,
                fontWeight = FontWeight.ExtraBold,
                color = colors.sky.accentInk,
              )
              Text(
                text = summaryText,
                style = MaterialTheme.typography.bodySmall,
                color = colors.ink,
              )
            }
          }
        }

        // 4. Four High-Contrast Crisis Protocols
        items(OfflineEmergencyGuideCatalog.protocols, key = { it.id }) { protocol ->
          Surface(
            color =
              if (protocol.isCritical) colors.coral.container.copy(alpha = 0.55f)
              else colors.gold.container.copy(alpha = 0.55f),
            shape = RoundedCornerShape(16.dp),
            border =
              BorderStroke(
                1.dp,
                if (protocol.isCritical) colors.coral.border else colors.gold.border,
              ),
            modifier = Modifier.fillMaxWidth().testTag("emergency_protocol_${protocol.id}"),
          ) {
            Column(
              modifier = Modifier.padding(14.dp),
              verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
              Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.Top,
              ) {
                Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                  Text(
                    text = protocol.titleFa,
                    style = MaterialTheme.typography.titleSmall,
                    fontWeight = FontWeight.ExtraBold,
                    color = colors.ink,
                  )
                  Text(
                    text = protocol.subtitleFa,
                    style = MaterialTheme.typography.labelSmall,
                    color = colors.muted,
                  )
                }
                Surface(
                  color = colors.coral.accent,
                  shape = RoundedCornerShape(50),
                ) {
                  Text(
                    text = protocol.badgeFa,
                    style = MaterialTheme.typography.labelSmall,
                    fontWeight = FontWeight.Bold,
                    color = Color.White,
                    modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp),
                  )
                }
              }

              Surface(
                color = manoCardSurface(),
                shape = RoundedCornerShape(12.dp),
                border = BorderStroke(0.75.dp, manoBorderColor()),
                modifier = Modifier.fillMaxWidth(),
              ) {
                Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                  Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(4.dp),
                  ) {
                    Icon(
                      imageVector = Icons.Rounded.CheckCircle,
                      contentDescription = null,
                      tint = colors.sage.accent,
                      modifier = Modifier.size(16.dp),
                    )
                    Text(
                      text = "اقدام فوری (انجام دهید)",
                      style = MaterialTheme.typography.labelMedium,
                      fontWeight = FontWeight.ExtraBold,
                      color = colors.sage.accentInk,
                    )
                  }
                  protocol.immediateDoFa.forEach { step ->
                    Text(
                      text = "• $step",
                      style = MaterialTheme.typography.bodySmall,
                      color = colors.ink,
                    )
                  }
                }
              }

              Surface(
                color = manoCardSurface(),
                shape = RoundedCornerShape(12.dp),
                border = BorderStroke(0.75.dp, colors.coral.border),
                modifier = Modifier.fillMaxWidth(),
              ) {
                Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                  Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(4.dp),
                  ) {
                    Icon(
                      imageVector = Icons.Rounded.Block,
                      contentDescription = null,
                      tint = colors.coral.accent,
                      modifier = Modifier.size(16.dp),
                    )
                    Text(
                      text = "ممنوع (انجام ندهید)",
                      style = MaterialTheme.typography.labelMedium,
                      fontWeight = FontWeight.ExtraBold,
                      color = colors.coral.accentInk,
                    )
                  }
                  protocol.neverDoFa.forEach { step ->
                    Text(
                      text = "× $step",
                      style = MaterialTheme.typography.bodySmall,
                      color = colors.ink,
                    )
                  }
                }
              }
            }
          }
        }
      }
    }
  }
}
