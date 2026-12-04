package com.example.ui.components

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.AssignmentTurnedIn
import androidx.compose.material.icons.rounded.Check
import androidx.compose.material.icons.rounded.ContentCopy
import androidx.compose.material.icons.rounded.Print
import androidx.compose.material.icons.rounded.Share
import androidx.compose.material.icons.rounded.WarningAmber
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.domain.model.ChildProfileDemo
import com.example.domain.util.ClinicalNumberInput
import com.example.domain.util.FeverDoseCalculatorEngine
import com.example.domain.util.FeverDoseTimelineEngine
import com.example.domain.util.formatRecordedMassFa
import com.example.domain.util.formatRecordedWeightMassFa
import com.example.domain.util.CLINICAL_RULE_NOTICE_FA
import com.example.domain.util.FeverDoseTimelineSnapshot
import com.example.domain.util.LiquidDoseVisualizerEngine
import com.example.domain.util.PersianNormalizer
import com.example.ui.theme.ManoTheme
import com.example.ui.theme.manoBorderColor
import com.example.ui.theme.manoCardSurface
import com.example.ui.util.ManoLinkShareHelper

data class PharmacyClinicSummaryData(
  val childAliasFa: String,
  val ageLabelFa: String,
  val weightLabelFa: String,
  val allergiesFa: String,
  val currentMedsFa: String,
  val latestFeverLabelFa: String,
  val peakFeverLabelFa: String?,
  val recentDosesSummaryFa: List<String>,
  val nextSafeDoseLinesFa: List<String>,
  val redFlagNoticeFa: String?,
  val plainTextFa: String,
)

object PharmacyClinicSummaryBuilder {
  fun build(
    childProfile: ChildProfileDemo?,
    childBirthDateEpochMs: Long? = null,
    timelineSnapshot: FeverDoseTimelineSnapshot,
    nowMs: Long = System.currentTimeMillis(),
  ): PharmacyClinicSummaryData {
    val alias = childProfile?.aliasFa?.trim()?.takeIf { it.isNotEmpty() } ?: "ثبت‌نشده"
    val ageMonths =
      if (childProfile != null) {
        LiquidDoseVisualizerEngine.initialAgeMonthsFromProfile(childProfile, childBirthDateEpochMs)
      } else {
        null
      }
    val ageLabel =
      if (ageMonths != null) SupplementAgeContext.formatAgeLabelFa(ageMonths)
      else "ثبت‌نشده"

    val rawWeight = childProfile?.weightKgText?.trim().orEmpty()
    val weightParsed = ClinicalNumberInput.decimal(rawWeight)?.toFloat()
    val weightLabel =
      when {
        weightParsed != null -> "${FeverDoseCalculatorEngine.formatPersianDecimal(weightParsed)} کیلوگرم"
        rawWeight.isNotEmpty() -> "${PersianNormalizer.toPersianDigits(rawWeight)} کیلوگرم"
        else -> "ثبت‌نشده"
      }

    val allergies =
      childProfile?.allergiesFa?.trim()?.takeIf { it.isNotEmpty() }
        ?: "موردی ثبت نشده (پیش از تجویز با والد چک شود)"
    val currentMeds = childProfile?.currentMedsFa?.trim()?.takeIf { it.isNotEmpty() } ?: "ثبت‌نشده"

    val latestTemp = timelineSnapshot.tempPoints.lastOrNull()
    val latestFeverLabel =
      if (latestTemp != null) {
        "${FeverDoseTimelineEngine.formatTempC(latestTemp.tempCelsius)} • ساعت ${PersianNormalizer.toPersianDigits(latestTemp.timeLabelFa)} (${latestTemp.siteFa})"
      } else {
        "تب در ۲۴ ساعت اخیر ثبت نشده"
      }
    val peakLabel = timelineSnapshot.peakTemp24h?.let { FeverDoseTimelineEngine.formatTempC(it) }

    val recentDoses =
      timelineSnapshot.dosePoints.reversed().take(4).map { d ->
        val caregiver = d.caregiverFa.trim().takeIf { it.isNotEmpty() }?.let { " • مراقب: $it" }.orEmpty()
        "${d.medicationNameFa} (${PersianNormalizer.toPersianDigits(d.volumeMlText)}) • ساعت ${PersianNormalizer.toPersianDigits(d.givenAtLabelFa)}$caregiver"
      }

    val cooldowns = FeverDoseTimelineEngine.evaluateCooldownStatuses(timelineSnapshot, nowMs)
    val nextSafeLines = buildList {
      cooldowns.forEach { st ->
        if (st.dosesLast24h > 0) {
          add("${st.medFamilyLabelFa}: ${formatRecordedMassFa(st.recordedMass)}")
          add("${st.medFamilyLabelFa}: ${formatRecordedWeightMassFa(st.recordedWeightMass)}")
        }
        if (st.nextSafeDoseTimeLabelFa != null) {
          add(
            "${st.medFamilyLabelFa}: پایان حداقل فاصله زمانی ساعت ${st.nextSafeDoseTimeLabelFa} " +
              "(${PersianNormalizer.toPersianDigits(st.dosesLast24h.toString())} از ${PersianNormalizer.toPersianDigits(st.maxDoses24h.toString())} نوبت ۲۴س)"
          )
        } else if (st.dosesLast24h > 0) {
          add(
            "${st.medFamilyLabelFa}: ${PersianNormalizer.toPersianDigits(st.dosesLast24h.toString())} نوبت در ۲۴س " +
              "؛ ${st.statusMessageFa}"
          )
        }
      }
    }

    val highFeverAlert = FeverDoseTimelineEngine.evaluateHighFeverAlert(timelineSnapshot, childProfile)
    val redFlag = highFeverAlert?.titleFa

    val lines = buildList {
      add("کارت خلاصه تحویل به داروخانه و مطب — مانو کید")
      add("کودک: $alias • سن: $ageLabel • وزن: $weightLabel")
      add("حساسیت دارویی: $allergies")
      add("داروهای مصرفی فعلی: $currentMeds")
      add("آخرین تب ۲۴س: $latestFeverLabel${if (peakLabel != null) " (بیشینه ۲۴س: $peakLabel)" else ""}")
      if (recentDoses.isNotEmpty()) {
        add("نوبت‌های اخیر تب‌بر:")
        recentDoses.forEach { add("• $it") }
      } else {
        add("نوبت‌های اخیر تب‌بر: موردی در ۲۴ ساعت اخیر ثبت نشده")
      }
      if (nextSafeLines.isNotEmpty()) {
        add("بررسی زمان ثبت‌ها؛ مجوز مصرف نیست:")
        nextSafeLines.forEach { add("• $it") }
      }
      if (redFlag != null) {
        add("هشدار بالینی فعال: $redFlag")
      }
      add(CLINICAL_RULE_NOTICE_FA)
      add("توضیح: خلاصه داده‌های ثبت‌شده توسط خانواده برای بررسی پزشک یا داروساز.")
    }

    return PharmacyClinicSummaryData(
      childAliasFa = alias,
      ageLabelFa = ageLabel,
      weightLabelFa = weightLabel,
      allergiesFa = allergies,
      currentMedsFa = currentMeds,
      latestFeverLabelFa = latestFeverLabel,
      peakFeverLabelFa = peakLabel,
      recentDosesSummaryFa = recentDoses,
      nextSafeDoseLinesFa = nextSafeLines,
      redFlagNoticeFa = redFlag,
      plainTextFa = lines.joinToString("\n"),
    )
  }
}

@Composable
fun PharmacyClinicSummaryCard(
  childProfile: ChildProfileDemo?,
  timelineSnapshot: FeverDoseTimelineSnapshot,
  childBirthDateEpochMs: Long? = null,
  onShowFeedback: (String) -> Unit = {},
  modifier: Modifier = Modifier,
) {
  val context = LocalContext.current
  val colors = ManoTheme.colors
  var copied by remember { mutableStateOf(false) }

  val summary = remember(childProfile, childBirthDateEpochMs, timelineSnapshot) {
    PharmacyClinicSummaryBuilder.build(
      childProfile = childProfile,
      childBirthDateEpochMs = childBirthDateEpochMs,
      timelineSnapshot = timelineSnapshot,
    )
  }

  val visitSheet = remember(summary) {
    ClinicVisitSheetExporter.build(
      summary = summary,
      suspensions = SuspensionDiscardTrackerEngine.loadFromPreferences(context),
      cabinetItems = HomeMedicineCabinetEngine.loadFromPreferences(context),
      latestOrs = PediatricOrsEngine.loadLatestFromPreferences(context),
      g6pdShieldEnabled = G6pdActiveShieldEngine.isEnabled(context),
    )
  }

  Surface(
    color = colors.sky.container.copy(alpha = 0.36f),
    shape = ManoComponentDefaults.CardShape,
    border = BorderStroke(1.dp, colors.sky.border),
    modifier = modifier.fillMaxWidth().testTag("pharmacy_clinic_summary_card"),
  ) {
    Column(
      modifier = Modifier.padding(16.dp),
      verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
      Row(
        modifier = Modifier.fillMaxWidth(),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(10.dp),
      ) {
        Surface(
          color = colors.sky.container,
          shape = RoundedCornerShape(12.dp),
          modifier = Modifier.size(40.dp),
        ) {
          Icon(
            imageVector = Icons.Rounded.AssignmentTurnedIn,
            contentDescription = null,
            tint = colors.sky.accent,
            modifier = Modifier.padding(8.dp),
          )
        }
        Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
          Text(
            text = "کارت آماده تحویل به داروخانه و مطب",
            style = MaterialTheme.typography.titleSmall,
            fontWeight = FontWeight.ExtraBold,
            color = colors.ink,
          )
          Text(
            text = "خلاصه یک‌نگاه سن، وزن، تب ۲۴س، سوسپانسیون‌ها، کمد خانگی و ORS (قابل چاپ/PDF)",
            style = MaterialTheme.typography.labelSmall,
            color = colors.muted,
          )
        }
      }

      if (visitSheet.g6pdWarningFa != null) {
        Surface(
          color = colors.coral.container,
          shape = RoundedCornerShape(12.dp),
          border = BorderStroke(1.dp, colors.coral.border),
          modifier = Modifier.fillMaxWidth().testTag("pharmacy_clinic_g6pd_alert"),
        ) {
          Row(
            modifier = Modifier.padding(horizontal = 10.dp, vertical = 8.dp),
            horizontalArrangement = Arrangement.spacedBy(6.dp),
            verticalAlignment = Alignment.CenterVertically,
          ) {
            Icon(
              imageVector = Icons.Rounded.WarningAmber,
              contentDescription = null,
              tint = colors.coral.accent,
              modifier = Modifier.size(16.dp),
            )
            Text(
              text = visitSheet.g6pdWarningFa,
              style = MaterialTheme.typography.labelMedium,
              fontWeight = FontWeight.ExtraBold,
              color = colors.coral.accentInk,
            )
          }
        }
      }

      if (summary.redFlagNoticeFa != null) {
        Surface(
          color = colors.coral.container,
          shape = RoundedCornerShape(12.dp),
          border = BorderStroke(1.dp, colors.coral.border),
          modifier = Modifier.fillMaxWidth().testTag("pharmacy_clinic_redflag"),
        ) {
          Row(
            modifier = Modifier.padding(horizontal = 10.dp, vertical = 8.dp),
            horizontalArrangement = Arrangement.spacedBy(6.dp),
            verticalAlignment = Alignment.CenterVertically,
          ) {
            Icon(
              imageVector = Icons.Rounded.WarningAmber,
              contentDescription = null,
              tint = colors.coral.accent,
              modifier = Modifier.size(16.dp),
            )
            Text(
              text = summary.redFlagNoticeFa,
              style = MaterialTheme.typography.labelMedium,
              fontWeight = FontWeight.Bold,
              color = colors.coral.accentInk,
            )
          }
        }
      }

      Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.spacedBy(8.dp),
      ) {
        Surface(
          color = manoCardSurface(),
          shape = RoundedCornerShape(12.dp),
          border = BorderStroke(0.75.dp, manoBorderColor().copy(alpha = 0.7f)),
          modifier = Modifier.weight(1f),
        ) {
          Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(2.dp)) {
            Text("کودک و سن", style = MaterialTheme.typography.labelSmall, color = colors.muted)
            Text(
              "${summary.childAliasFa} • ${summary.ageLabelFa}",
              style = MaterialTheme.typography.labelMedium,
              fontWeight = FontWeight.Bold,
              color = colors.ink,
            )
          }
        }
        Surface(
          color = manoCardSurface(),
          shape = RoundedCornerShape(12.dp),
          border = BorderStroke(0.75.dp, manoBorderColor().copy(alpha = 0.7f)),
          modifier = Modifier.weight(1f),
        ) {
          Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(2.dp)) {
            Text("وزن ثبت‌شده", style = MaterialTheme.typography.labelSmall, color = colors.muted)
            Text(
              summary.weightLabelFa,
              style = MaterialTheme.typography.labelMedium,
              fontWeight = FontWeight.Bold,
              color = colors.sage.accent,
            )
          }
        }
      }

      Surface(
        color = manoCardSurface(),
        shape = RoundedCornerShape(12.dp),
        border = BorderStroke(0.75.dp, manoBorderColor().copy(alpha = 0.7f)),
        modifier = Modifier.fillMaxWidth(),
      ) {
        Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
          Text(
            text = "حساسیت دارویی: ${summary.allergiesFa}",
            style = MaterialTheme.typography.bodySmall,
            color = colors.ink,
          )
          Text(
            text = "داروهای فعلی: ${summary.currentMedsFa}",
            style = MaterialTheme.typography.bodySmall,
            color = colors.ink,
          )
          Text(
            text = "تب ۲۴س: ${summary.latestFeverLabelFa}" +
              (summary.peakFeverLabelFa?.let { " (بیشینه: $it)" } ?: ""),
            style = MaterialTheme.typography.bodySmall,
            color = colors.sky.accentInk,
            fontWeight = FontWeight.SemiBold,
          )
          if (summary.recentDosesSummaryFa.isNotEmpty()) {
            summary.recentDosesSummaryFa.forEach { doseLine ->
              Text(
                text = "• $doseLine",
                style = MaterialTheme.typography.labelSmall,
                color = colors.muted,
              )
            }
          } else {
            Text(
              text = "تب‌بر ۲۴س: در ۲۴ ساعت اخیر ثبت نشده",
              style = MaterialTheme.typography.labelSmall,
              color = colors.muted,
            )
          }
          if (visitSheet.suspensionLinesFa.isNotEmpty()) {
            Text(
              text = "سوسپانسیون‌های فعال:",
              style = MaterialTheme.typography.labelSmall,
              fontWeight = FontWeight.Bold,
              color = colors.sky.accentInk,
            )
            visitSheet.suspensionLinesFa.forEach { suspLine ->
              Text(
                text = "• $suspLine",
                style = MaterialTheme.typography.labelSmall,
                color = colors.ink,
              )
            }
          }
          if (visitSheet.overlapWarningLinesFa.isNotEmpty()) {
            Text(
              text = "هشدار هم‌پوشانی کمد خانگی: ${visitSheet.overlapWarningLinesFa.first()}",
              style = MaterialTheme.typography.labelSmall,
              fontWeight = FontWeight.Bold,
              color = colors.gold.accentInk,
            )
          }
          if (visitSheet.orsStatusLineFa != null) {
            Text(
              text = "وضعیت کم‌آبی/ORS امروز: ${visitSheet.orsStatusLineFa}",
              style = MaterialTheme.typography.labelSmall,
              fontWeight = FontWeight.SemiBold,
              color = colors.sky.accentInk,
            )
          }
          if (summary.nextSafeDoseLinesFa.isNotEmpty()) {
            summary.nextSafeDoseLinesFa.forEach { safeLine ->
              Text(
                text = safeLine,
                style = MaterialTheme.typography.labelSmall,
                fontWeight = FontWeight.Bold,
                color = colors.sage.accentInk,
              )
            }
          }
        }
      }

      ManoButton(
        text = if (copied) "کپی شد!" else "کپی کارت برای داروخانه / پزشک",
        onClick = {
          val ok =
            ManoLinkShareHelper.copyToClipboard(
              context = context,
              label = "کارت خلاصه کودک مانو",
              text = visitSheet.fullPlainTextFa,
              sensitive = true,
            )
          copied = ok
          onShowFeedback(
            if (ok) "کارت خلاصه کودک برای ارائه به داروخانه یا پزشک کپی شد."
            else "امکان کپی خودکار نبود؛ متن خلاصه روی صفحه قابل مشاهده است."
          )
        },
        variant = ManoButtonVariant.Primary,
        fullWidth = true,
        leadingIcon = if (copied) Icons.Rounded.Check else Icons.Rounded.ContentCopy,
        testTag = "pharmacy_clinic_copy_btn",
      )

      Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.spacedBy(8.dp),
      ) {
        ManoButton(
          text = "اشتراک‌گذاری",
          onClick = {
            val ok = ClinicVisitSheetExporter.shareText(context, visitSheet.fullPlainTextFa)
            onShowFeedback(
              if (ok) "پنجره اشتراک‌گذاری خلاصه کودک باز شد."
              else "امکان اشتراک‌گذاری مستقیم در دسترس نبود."
            )
          },
          variant = ManoButtonVariant.Secondary,
          modifier = Modifier.weight(1f),
          leadingIcon = Icons.Rounded.Share,
          testTag = "pharmacy_clinic_share_btn",
        )
        ManoButton(
          text = "چاپ / PDF",
          onClick = {
            val ok = ClinicVisitSheetExporter.printHtmlAsPdf(context, visitSheet.printableHtmlFa)
            onShowFeedback(
              if (ok) "برگه راست‌به‌چپ برای چاپ یا ذخیره PDF آماده شد."
              else "امکان باز کردن سرویس چاپ سیستم نبود."
            )
          },
          variant = ManoButtonVariant.Outlined,
          modifier = Modifier.weight(1f),
          leadingIcon = Icons.Rounded.Print,
          testTag = "pharmacy_clinic_print_btn",
        )
      }
    }
  }
}
