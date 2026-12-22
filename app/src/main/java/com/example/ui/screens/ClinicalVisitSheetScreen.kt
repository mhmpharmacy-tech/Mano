package com.example.ui.screens

import android.content.Intent
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ShowChart
import androidx.compose.material.icons.rounded.Assignment
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.ContentCopy
import androidx.compose.material.icons.rounded.DeviceThermostat
import androidx.compose.material.icons.rounded.Edit
import androidx.compose.material.icons.rounded.EventNote
import androidx.compose.material.icons.rounded.HealthAndSafety
import androidx.compose.material.icons.rounded.Medication
import androidx.compose.material.icons.rounded.Print
import androidx.compose.material.icons.rounded.Science
import androidx.compose.material.icons.rounded.Share
import androidx.compose.material.icons.rounded.Shield
import androidx.compose.material.icons.rounded.WarningAmber
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.domain.model.ChildProfileDemo
import com.example.domain.model.DoctorVisitDraft
import com.example.domain.model.GrowthMeasurement
import com.example.domain.model.PediatricTreatmentPlan
import com.example.domain.model.SavedLabReviewRecord
import com.example.domain.model.SavedSyrupScan
import com.example.domain.util.ChildG6pdStatus
import com.example.domain.util.ClinicalVisitSheetEngine
import com.example.domain.util.ClinicalWarningBadge
import com.example.domain.util.FeverDoseTimelineSnapshot
import com.example.domain.util.WarningBadgeTone
import com.example.ui.components.AlertSeverity
import com.example.ui.components.LtrText
import com.example.ui.components.ManoButton
import com.example.ui.components.ManoButtonVariant
import com.example.ui.components.ManoCarePageIntro
import com.example.ui.components.ManoIconScale
import com.example.ui.components.SectionCard
import com.example.ui.components.SeverityAlert
import com.example.ui.components.SymptomChip
import com.example.ui.theme.CautionAmber
import com.example.ui.theme.CautionSurface
import com.example.ui.theme.DangerCrimson
import com.example.ui.theme.DangerSurface
import com.example.ui.theme.DarkCoral
import com.example.ui.theme.DarkGold
import com.example.ui.theme.DarkSage
import com.example.ui.theme.DeepTeal
import com.example.ui.theme.ManoTheme
import com.example.ui.theme.SageCare
import com.example.ui.theme.SuccessSurface
import com.example.ui.theme.manoBorderColor
import com.example.ui.theme.manoSemanticAccent
import com.example.ui.theme.manoTintedSurface
import com.example.ui.util.ClinicalVisitSheetPrinter
import com.example.ui.util.ManoLinkShareHelper

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun ClinicalVisitSheetScreen(
  profile: ChildProfileDemo?,
  g6pdStatus: ChildG6pdStatus,
  onSelectG6pdStatus: (ChildG6pdStatus) -> Unit,
  timelineSnapshot: FeverDoseTimelineSnapshot,
  treatmentPlan: PediatricTreatmentPlan?,
  heightCmText: String = "",
  birthDateEpochMs: Long? = null,
  growthHistory: List<GrowthMeasurement> = emptyList(),
  recentSyrupScans: List<SavedSyrupScan> = emptyList(),
  recentLabReviews: List<SavedLabReviewRecord> = emptyList(),
  recentVisitDrafts: List<DoctorVisitDraft> = emptyList(),
  onOpenMyChildProfile: () -> Unit = {},
  onShowFeedback: (String) -> Unit = {},
) {
  val context = LocalContext.current
  val sheet =
    remember(
      profile,
      g6pdStatus,
      timelineSnapshot,
      treatmentPlan,
      heightCmText,
      birthDateEpochMs,
      growthHistory,
      recentSyrupScans,
      recentLabReviews,
      recentVisitDrafts,
    ) {
      ClinicalVisitSheetEngine.build(
        profile = profile,
        g6pdStatus = g6pdStatus,
        timelineSnapshot = timelineSnapshot,
        treatmentPlan = treatmentPlan,
        heightCmText = heightCmText,
        birthDateEpochMs = birthDateEpochMs,
        growthHistory = growthHistory,
        recentSyrupScans = recentSyrupScans,
        recentLabReviews = recentLabReviews,
        recentVisitDrafts = recentVisitDrafts,
      )
    }

  Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.TopCenter) {
    LazyColumn(
      modifier = Modifier.fillMaxSize().widthIn(max = 840.dp).testTag("visit_sheet_list"),
      contentPadding = ManoTheme.spacing.screenContentPadding,
      verticalArrangement = Arrangement.spacedBy(ManoTheme.spacing.sectionGap),
    ) {
      item {
        ManoCarePageIntro(
          titleFa = "برگه قابل چاپ ویزیت کودک",
          descriptionFa = "خلاصه یک‌نگاه بالینی با نشان‌های هشدار فاویسم (G6PD) و حساسیت دارویی برای تحویل به پزشک یا داروساز (کاملاً آفلاین).",
          icon = Icons.Rounded.Assignment,
          accent = DeepTeal,
          modifier = Modifier.testTag("visit_sheet_intro"),
          withMascot = false,
        )
      }

      // Action bar: Print / Save PDF, Copy, Share
      item {
        SectionCard(modifier = Modifier.testTag("visit_sheet_actions_card")) {
          Text(
            text = "خروجی چاپی و تحویل به پزشک یا داروساز",
            style = MaterialTheme.typography.titleSmall,
            fontWeight = FontWeight.Bold,
            color = ManoTheme.colors.ink,
          )
          ManoButton(
            text = "چاپ یا ذخیره PDF برگه ویزیت (A4)",
            onClick = {
              val started = ClinicalVisitSheetPrinter.printClinicalVisitSheet(context, sheet)
              if (!started) {
                onShowFeedback("سرویس چاپ سیستم روی این دستگاه در دسترس نیست؛ می‌توانید از دکمه کپی یا اشتراک‌گذاری استفاده کنید.")
              }
            },
            variant = ManoButtonVariant.Primary,
            leadingIcon = Icons.Rounded.Print,
            fullWidth = true,
            testTag = "visit_sheet_print_btn",
          )
          Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(10.dp),
          ) {
            ManoButton(
              text = "کپی متن خلاصه",
              onClick = {
                val ok = ManoLinkShareHelper.copyToClipboard(context, "MANO Visit Sheet", sheet.plainTextFa, sensitive = true)
                onShowFeedback(
                  if (ok) "متن برگه خلاصه ویزیت کپی شد؛ در اشتراک‌گذاری اطلاعات سلامت دقت کنید."
                  else "امکان دسترسی به حافظه موقت دستگاه وجود ندارد.",
                )
              },
              variant = ManoButtonVariant.Secondary,
              leadingIcon = Icons.Rounded.ContentCopy,
              modifier = Modifier.weight(1f),
              testTag = "visit_sheet_copy_btn",
            )
            ManoButton(
              text = "اشتراک‌گذاری",
              onClick = {
                runCatching {
                  val sendIntent =
                    Intent(Intent.ACTION_SEND).apply {
                      type = "text/plain"
                      putExtra(Intent.EXTRA_SUBJECT, "برگه خلاصه بالینی ویزیت کودک — مانو کید")
                      putExtra(Intent.EXTRA_TEXT, sheet.plainTextFa)
                    }
                  context.startActivity(Intent.createChooser(sendIntent, "ارسال برگه خلاصه ویزیت"))
                }.onFailure {
                  onShowFeedback("برنامه‌ای برای اشتراک‌گذاری یافت نشد.")
                }
              },
              variant = ManoButtonVariant.Secondary,
              leadingIcon = Icons.Rounded.Share,
              modifier = Modifier.weight(1f),
              testTag = "visit_sheet_share_btn",
            )
          }
        }
      }

      // Quick G6PD Verification Selector (so parents can update G6PD directly before printing)
      item {
        SectionCard(modifier = Modifier.testTag("visit_sheet_g6pd_selector")) {
          Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
          ) {
            Row(
              verticalAlignment = Alignment.CenterVertically,
              horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
              Icon(
                imageVector = Icons.Rounded.Shield,
                contentDescription = null,
                tint = MaterialTheme.colorScheme.primary,
                modifier = Modifier.size(ManoIconScale.Sm),
              )
              Text(
                text = "وضعیت فاویسم (کمبود آنزیم G6PD)",
                style = MaterialTheme.typography.titleSmall,
                fontWeight = FontWeight.Bold,
                color = ManoTheme.colors.ink,
              )
            }
            LtrText(text = "G6PD", color = MaterialTheme.colorScheme.primary)
          }
          FlowRow(
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp),
          ) {
            SymptomChip(
              label = "مبتلا به فاویسم (دارد)",
              selected = sheet.g6pdStatusEffective == ChildG6pdStatus.CONFIRMED_DEFICIENT,
              onClick = { onSelectG6pdStatus(ChildG6pdStatus.CONFIRMED_DEFICIENT) },
              modifier = Modifier.testTag("visit_sheet_g6pd_confirmed"),
            )
            SymptomChip(
              label = "نامشخص / نیازمند بررسی",
              selected = sheet.g6pdStatusEffective == ChildG6pdStatus.UNKNOWN,
              onClick = { onSelectG6pdStatus(ChildG6pdStatus.UNKNOWN) },
              modifier = Modifier.testTag("visit_sheet_g6pd_unknown"),
            )
            SymptomChip(
              label = "گزارش نشده توسط والد",
              selected = sheet.g6pdStatusEffective == ChildG6pdStatus.NONE_REPORTED,
              onClick = { onSelectG6pdStatus(ChildG6pdStatus.NONE_REPORTED) },
              modifier = Modifier.testTag("visit_sheet_g6pd_none"),
            )
          }
          if (sheet.g6pdAutoDetectedFromText) {
            Text(
              text = "توجه: نشانگر فاویسم/G6PD به‌صورت خودکار از متن حساسیت‌ها یا داروهای پرونده تشخیص داده شد و برای ایمنی قفل هشدار فعال است.",
              style = MaterialTheme.typography.bodySmall,
              color = manoSemanticAccent(DangerCrimson, DarkCoral),
            )
          }
        }
      }

      // Printable Sheet Preview Card (Paper-style clinical layout)
      item {
        Surface(
          color = MaterialTheme.colorScheme.surface,
          shape = RoundedCornerShape(22.dp),
          border = BorderStroke(1.25.dp, MaterialTheme.colorScheme.primary.copy(alpha = 0.28f)),
          shadowElevation = 2.dp,
          modifier = Modifier.fillMaxWidth().testTag("visit_sheet_paper_card"),
        ) {
          Column(
            modifier = Modifier.fillMaxWidth().padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
          ) {
            // Sheet Header Band
            Row(
              modifier = Modifier.fillMaxWidth(),
              horizontalArrangement = Arrangement.SpaceBetween,
              verticalAlignment = Alignment.CenterVertically,
            ) {
              Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                Text(
                  text = "برگه خلاصه بالینی ویزیت کودک",
                  style = MaterialTheme.typography.titleMedium,
                  fontWeight = FontWeight.ExtraBold,
                  color = MaterialTheme.colorScheme.primary,
                )
                Text(
                  text = "تاریخ تنظیم: ${sheet.generatedAtLabelFa}",
                  style = MaterialTheme.typography.labelMedium,
                  color = ManoTheme.colors.muted,
                )
              }
              Surface(
                color = MaterialTheme.colorScheme.primaryContainer,
                shape = RoundedCornerShape(10.dp),
              ) {
                LtrText(
                  text = "MANO VISIT SHEET",
                  color = MaterialTheme.colorScheme.primary,
                  modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp),
                )
              }
            }

            HorizontalDivider(color = manoBorderColor())

            // Prominent Warning Badges: G6PD + Allergy
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
              ClinicalWarningBadgeCard(
                badge = sheet.g6pdBadge,
                icon = Icons.Rounded.HealthAndSafety,
                testTag = "visit_sheet_g6pd_badge",
              )
              ClinicalWarningBadgeCard(
                badge = sheet.allergyBadge,
                icon = Icons.Rounded.WarningAmber,
                testTag = "visit_sheet_allergy_badge",
              )
            }

            // Active Clinical Red Flag (if present)
            if (sheet.activeRedFlagTitleFa != null) {
              SeverityAlert(
                severity = AlertSeverity.DANGER,
                title = sheet.activeRedFlagTitleFa,
                body = sheet.activeRedFlagBodyFa.orEmpty(),
                showCautionMascot = false,
                modifier = Modifier.testTag("visit_sheet_redflag_card"),
              )
            }

            // Patient Snapshot 2x2 Grid
            Surface(
              color = ManoTheme.colors.elevated,
              shape = RoundedCornerShape(16.dp),
              border = BorderStroke(1.dp, manoBorderColor()),
              modifier = Modifier.fillMaxWidth(),
            ) {
              Column(
                modifier = Modifier.fillMaxWidth().padding(12.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
              ) {
                Row(
                  modifier = Modifier.fillMaxWidth(),
                  horizontalArrangement = Arrangement.SpaceBetween,
                  verticalAlignment = Alignment.CenterVertically,
                ) {
                  Text(
                    text = "مشخصات پایه کودک",
                    style = MaterialTheme.typography.titleSmall,
                    fontWeight = FontWeight.Bold,
                    color = ManoTheme.colors.ink,
                  )
                  Surface(
                    color = MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.7f),
                    shape = RoundedCornerShape(50),
                    modifier =
                      Modifier
                        .clip(RoundedCornerShape(50))
                        .clickable { onOpenMyChildProfile() }
                        .minimumInteractiveComponentSize()
                        .testTag("visit_sheet_edit_profile_btn"),
                  ) {
                    Row(
                      modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp),
                      verticalAlignment = Alignment.CenterVertically,
                      horizontalArrangement = Arrangement.spacedBy(4.dp),
                    ) {
                      Icon(
                        imageVector = Icons.Rounded.Edit,
                        contentDescription = "ویرایش مشخصات کودک",
                        tint = MaterialTheme.colorScheme.primary,
                        modifier = Modifier.size(ManoIconScale.Xs),
                      )
                      Text(
                        text = "ویرایش پرونده",
                        style = MaterialTheme.typography.labelSmall,
                        fontWeight = FontWeight.Bold,
                        color = MaterialTheme.colorScheme.primary,
                      )
                    }
                  }
                }
                sheet.identityFields.chunked(2).forEach { pair ->
                  Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                  ) {
                    pair.forEach { kv ->
                      Column(
                        modifier = Modifier.weight(1f),
                        verticalArrangement = Arrangement.spacedBy(2.dp),
                      ) {
                        Text(
                          text = kv.labelFa,
                          style = MaterialTheme.typography.labelSmall,
                          color = ManoTheme.colors.muted,
                        )
                        Text(
                          text = kv.valueFa,
                          style = MaterialTheme.typography.bodySmall,
                          fontWeight = FontWeight.Bold,
                          color = ManoTheme.colors.ink,
                        )
                      }
                    }
                  }
                }
              }
            }

            // Section: Fever & Antipyretic Timeline (24h)
            VisitSheetSectionBlock(
              icon = Icons.Rounded.DeviceThermostat,
              titleFa = "تب و نوبت‌های تب‌بر در ۲۴ ساعت اخیر",
            ) {
              Text(
                text = "آخرین تب ثبت‌شده: ${sheet.latestFeverFa}" +
                  (sheet.peakFever24hFa?.let { " (بیشینه ۲۴س: $it)" } ?: ""),
                style = MaterialTheme.typography.bodySmall,
                fontWeight = FontWeight.SemiBold,
                color = ManoTheme.colors.ink,
              )
              sheet.antipyreticCountSummaryFa?.let { countSummary ->
                Text(
                  text = countSummary,
                  style = MaterialTheme.typography.labelMedium,
                  fontWeight = FontWeight.Bold,
                  color = MaterialTheme.colorScheme.primary,
                )
              }
              if (sheet.recentDoseLinesFa.isNotEmpty()) {
                sheet.recentDoseLinesFa.forEach { line ->
                  Text(
                    text = "• $line",
                    style = MaterialTheme.typography.bodySmall,
                    color = ManoTheme.colors.ink,
                  )
                }
              } else {
                Text(
                  text = "در ۲۴ ساعت اخیر نوبت تب‌بری ثبت نشده است.",
                  style = MaterialTheme.typography.bodySmall,
                  color = ManoTheme.colors.muted,
                )
              }
            }

            if (sheet.growthSummaryLinesFa.isNotEmpty()) {
              VisitSheetSectionBlock(
                icon = Icons.AutoMirrored.Rounded.ShowChart,
                titleFa = "روند رشد و دور سر ثبت‌شده",
              ) {
                sheet.growthSummaryLinesFa.forEach { line ->
                  Text(
                    text = "• $line",
                    style = MaterialTheme.typography.bodySmall,
                    color = ManoTheme.colors.ink,
                  )
                }
              }
            }

            // Section: Current Medications, Treatment Plan & Syrup Scans
            VisitSheetSectionBlock(
              icon = Icons.Rounded.Medication,
              titleFa = "داروهای فعلی، برنامه درمانی و بطری‌های اسکن‌شده",
            ) {
              Text(
                text = "داروهای ثبت‌شده در پروفایل: ${sheet.currentMedsFa}",
                style = MaterialTheme.typography.bodySmall,
                fontWeight = FontWeight.SemiBold,
                color = ManoTheme.colors.ink,
              )
              if (sheet.treatmentPlanLinesFa.isNotEmpty()) {
                Spacer(Modifier.height(2.dp))
                sheet.treatmentPlanLinesFa.forEach { med ->
                  Text(
                    text = "• $med",
                    style = MaterialTheme.typography.bodySmall,
                    color = ManoTheme.colors.ink,
                  )
                }
              }
              if (sheet.syrupScanLinesFa.isNotEmpty()) {
                Spacer(Modifier.height(2.dp))
                Text(
                  text = "بطری‌های اسکن‌شده اخیر:",
                  style = MaterialTheme.typography.labelMedium,
                  fontWeight = FontWeight.Bold,
                  color = ManoTheme.colors.muted,
                )
                sheet.syrupScanLinesFa.forEach { scan ->
                  Text(
                    text = "• $scan",
                    style = MaterialTheme.typography.bodySmall,
                    color = ManoTheme.colors.ink,
                  )
                }
              }
            }

            // Section: Lab Reviews (if recorded)
            if (sheet.labSummaryLinesFa.isNotEmpty()) {
              VisitSheetSectionBlock(
                icon = Icons.Rounded.Science,
                titleFa = "خلاصه آزمایش‌های ثبت‌شده",
              ) {
                sheet.labSummaryLinesFa.forEach { lab ->
                  Text(
                    text = "• $lab",
                    style = MaterialTheme.typography.bodySmall,
                    color = ManoTheme.colors.ink,
                  )
                }
              }
            }

            // Section: Consultation Notes / Visit Drafts (if recorded)
            if (sheet.consultationNoteLinesFa.isNotEmpty()) {
              VisitSheetSectionBlock(
                icon = Icons.Rounded.EventNote,
                titleFa = "یادداشت‌ها و پیش‌نویس‌های ویزیت",
              ) {
                sheet.consultationNoteLinesFa.forEach { note ->
                  Text(
                    text = "• $note",
                    style = MaterialTheme.typography.bodySmall,
                    color = ManoTheme.colors.ink,
                  )
                }
              }
            }

            HorizontalDivider(color = manoBorderColor())

            // Clinical Disclaimer Footer
            Text(
              text = sheet.disclaimerFa,
              style = MaterialTheme.typography.labelSmall,
              color = ManoTheme.colors.muted,
            )
          }
        }
      }
    }
  }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun ClinicalWarningBadgeCard(
  badge: ClinicalWarningBadge,
  icon: ImageVector,
  testTag: String,
) {
  val containerColor: Color
  val borderColor: Color
  val accentColor: Color
  val badgeIcon: ImageVector
  when (badge.tone) {
    WarningBadgeTone.CRITICAL_DANGER -> {
      containerColor = manoTintedSurface(DangerSurface, DarkCoral, lightAlpha = 1f, darkAlpha = 0.22f)
      accentColor = manoSemanticAccent(DangerCrimson, DarkCoral)
      borderColor = accentColor.copy(alpha = 0.65f)
      badgeIcon = icon
    }
    WarningBadgeTone.CAUTION_VERIFY -> {
      containerColor = manoTintedSurface(CautionSurface, DarkGold, lightAlpha = 1f, darkAlpha = 0.20f)
      accentColor = manoSemanticAccent(CautionAmber, DarkGold)
      borderColor = accentColor.copy(alpha = 0.55f)
      badgeIcon = icon
    }
    WarningBadgeTone.NEUTRAL_SELF_REPORTED -> {
      containerColor = manoTintedSurface(SuccessSurface, DarkSage, lightAlpha = 0.9f, darkAlpha = 0.18f)
      accentColor = manoSemanticAccent(SageCare, DarkSage)
      borderColor = accentColor.copy(alpha = 0.45f)
      badgeIcon = Icons.Rounded.CheckCircle
    }
  }

  Surface(
    color = containerColor,
    shape = RoundedCornerShape(14.dp),
    border = BorderStroke(1.5.dp, borderColor),
    modifier = Modifier.fillMaxWidth().testTag(testTag),
  ) {
    Row(modifier = Modifier.fillMaxWidth()) {
      Box(
        modifier =
          Modifier
            .width(5.dp)
            .height(64.dp)
            .align(Alignment.CenterVertically)
            .background(accentColor),
      )
      Column(
        modifier = Modifier.weight(1f).padding(horizontal = 12.dp, vertical = 10.dp),
        verticalArrangement = Arrangement.spacedBy(6.dp),
      ) {
        Row(
          modifier = Modifier.fillMaxWidth(),
          horizontalArrangement = Arrangement.SpaceBetween,
          verticalAlignment = Alignment.CenterVertically,
        ) {
          Row(
            modifier = Modifier.weight(1f),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(6.dp),
          ) {
            Icon(
              imageVector = badgeIcon,
              contentDescription = badge.titleFa,
              tint = accentColor,
              modifier = Modifier.size(ManoIconScale.Sm),
            )
            Text(
              text = badge.titleFa,
              style = MaterialTheme.typography.labelLarge,
              fontWeight = FontWeight.ExtraBold,
              color = accentColor,
            )
          }
          Surface(
            color = accentColor.copy(alpha = 0.16f),
            shape = RoundedCornerShape(8.dp),
          ) {
            LtrText(
              text = badge.codeEn,
              color = accentColor,
              modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp),
            )
          }
        }
        Text(
          text = badge.detailFa,
          style = MaterialTheme.typography.bodySmall,
          color = ManoTheme.colors.ink,
        )
        if (badge.itemsFa.isNotEmpty()) {
          FlowRow(
            horizontalArrangement = Arrangement.spacedBy(6.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp),
          ) {
            badge.itemsFa.forEach { chip ->
              Surface(
                color = MaterialTheme.colorScheme.surface,
                shape = RoundedCornerShape(50),
                border = BorderStroke(1.dp, borderColor),
              ) {
                Text(
                  text = chip,
                  style = MaterialTheme.typography.labelSmall,
                  fontWeight = FontWeight.Bold,
                  color = accentColor,
                  modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp),
                )
              }
            }
          }
        }
      }
    }
  }
}

@Composable
private fun VisitSheetSectionBlock(
  icon: ImageVector,
  titleFa: String,
  content: @Composable () -> Unit,
) {
  Column(
    modifier = Modifier.fillMaxWidth(),
    verticalArrangement = Arrangement.spacedBy(6.dp),
  ) {
    Row(
      verticalAlignment = Alignment.CenterVertically,
      horizontalArrangement = Arrangement.spacedBy(8.dp),
    ) {
      Icon(
        imageVector = icon,
        contentDescription = null,
        tint = MaterialTheme.colorScheme.primary,
        modifier = Modifier.size(ManoIconScale.Sm),
      )
      Text(
        text = titleFa,
        style = MaterialTheme.typography.titleSmall,
        fontWeight = FontWeight.Bold,
        color = MaterialTheme.colorScheme.primary,
      )
    }
    Column(
      modifier = Modifier.fillMaxWidth().padding(start = 6.dp),
      verticalArrangement = Arrangement.spacedBy(4.dp),
    ) {
      content()
    }
  }
}
