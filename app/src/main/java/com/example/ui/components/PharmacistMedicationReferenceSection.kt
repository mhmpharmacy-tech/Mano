package com.example.ui.components

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.ContentCopy
import androidx.compose.material.icons.rounded.FamilyRestroom
import androidx.compose.material.icons.rounded.LocalPharmacy
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material.icons.rounded.VerifiedUser
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.scale
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.ui.theme.ManoMotion
import com.example.domain.model.StaffAccessStatus
import com.example.domain.util.MedicationClinicalBridge
import com.example.domain.util.MedicationClinicalBridgeManifest
import com.example.domain.util.MedicationSafetyTier
import com.example.domain.util.PharmacotherapyKb
import com.example.ui.theme.CautionAmber
import com.example.ui.theme.CoralCare
import com.example.ui.theme.DarkCoral
import com.example.ui.theme.DarkGold
import com.example.ui.theme.ManoTheme
import com.example.ui.theme.manoBorderColor
import com.example.ui.theme.manoCardSurface
import com.example.ui.theme.manoSemanticAccent
import com.example.ui.util.ManoLinkShareHelper

enum class MedicineAudienceTab(val labelFa: String, val tag: String) {
  FAMILY("راهنمای خانواده", "medicine_detail_tab_family"),
  PHARMACIST("مرجع تخصصی داروساز", "medicine_detail_tab_pharmacist"),
}

@Composable
fun MedicationSafetyTierPill(
  tier: MedicationSafetyTier,
  labelFa: String,
  testTag: String,
) {
  val (bg, border, ink) =
    when (tier) {
      MedicationSafetyTier.CRITICAL ->
        Triple(ManoTheme.colors.coral.container, ManoTheme.colors.coral.border, ManoTheme.colors.coral.accentInk)
      MedicationSafetyTier.CAUTION ->
        Triple(ManoTheme.colors.gold.container, ManoTheme.colors.gold.border, ManoTheme.colors.gold.accentInk)
      MedicationSafetyTier.INFO ->
        Triple(ManoTheme.colors.cyan.container, ManoTheme.colors.cyan.border, ManoTheme.colors.cyan.accentInk)
    }

  Surface(
    color = bg,
    border = BorderStroke(0.8.dp, border),
    shape = RoundedCornerShape(50),
    modifier = Modifier.testTag(testTag),
  ) {
    Text(
      text = labelFa,
      style = MaterialTheme.typography.labelMedium,
      fontWeight = FontWeight.Bold,
      color = ink,
      modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp),
    )
  }
}

@Composable
fun MedicineAudienceTabRow(
  activeTab: MedicineAudienceTab,
  isVerifiedPharmacist: Boolean,
  onSelectTab: (MedicineAudienceTab) -> Unit,
) {
  val haptic = LocalHapticFeedback.current
  val selectedIndex = MedicineAudienceTab.entries.indexOf(activeTab).coerceAtLeast(0)
  val animatedIndex by
    animateFloatAsState(
      targetValue = selectedIndex.toFloat(),
      animationSpec = ManoMotion.TabIndicatorSpring,
      label = "medicineAudienceSlidingIndex",
    )
  Surface(
    color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.45f),
    shape = RoundedCornerShape(16.dp),
    border = BorderStroke(1.dp, manoBorderColor()),
    modifier = Modifier.fillMaxWidth().testTag("medicine_detail_audience_tabs"),
  ) {
    BoxWithConstraints(modifier = Modifier.fillMaxWidth().padding(4.dp)) {
      val slotGap = 6.dp
      val slotWidth = ((maxWidth - slotGap) / 2f).coerceAtLeast(0.dp)
      if (slotWidth > 0.dp) {
        Surface(
          color = manoCardSurface(),
          shape = RoundedCornerShape(12.dp),
          border = BorderStroke(1.dp, MaterialTheme.colorScheme.primary.copy(alpha = 0.24f)),
          shadowElevation = 2.dp,
          modifier =
            Modifier
              .offset(x = (slotWidth + slotGap) * animatedIndex)
              .width(slotWidth)
              .height(48.dp),
        ) {}
      }
      Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.spacedBy(slotGap),
        verticalAlignment = Alignment.CenterVertically,
      ) {
        MedicineAudienceTab.entries.forEach { tab ->
          val selected = activeTab == tab
          val icon =
            when (tab) {
              MedicineAudienceTab.FAMILY -> Icons.Rounded.FamilyRestroom
              MedicineAudienceTab.PHARMACIST ->
                if (isVerifiedPharmacist) Icons.Rounded.VerifiedUser else Icons.Rounded.Lock
            }
          val tintColor by
            animateColorAsState(
              targetValue =
                if (selected) MaterialTheme.colorScheme.primary
                else MaterialTheme.colorScheme.onSurfaceVariant,
              animationSpec = tween(240, easing = ManoMotion.FluidTab),
              label = "medAudienceTint_${tab.name}",
            )
          val iconScale by
            animateFloatAsState(
              targetValue = if (selected) 1.10f else 0.96f,
              animationSpec = ManoMotion.TabIconSpring,
              label = "medAudienceScale_${tab.name}",
            )
          Surface(
            onClick = {
              if (!selected) {
                haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                onSelectTab(tab)
              }
            },
            color = Color.Transparent,
            shape = RoundedCornerShape(12.dp),
            modifier = Modifier.weight(1f).height(48.dp).minimumInteractiveComponentSize().testTag(tab.tag),
          ) {
            Row(
              modifier = Modifier.fillMaxSize().padding(horizontal = 10.dp),
              horizontalArrangement = Arrangement.spacedBy(6.dp, Alignment.CenterHorizontally),
              verticalAlignment = Alignment.CenterVertically,
            ) {
              Icon(
                imageVector = icon,
                contentDescription = null,
                tint = tintColor,
                modifier = Modifier.size(18.dp).scale(iconScale),
              )
              Text(
                text = tab.labelFa,
                style = MaterialTheme.typography.labelMedium,
                fontWeight = if (selected) FontWeight.Bold else FontWeight.Medium,
                color = tintColor,
              )
            }
          }
        }
      }
    }
  }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun PharmacistMedicationReferenceContent(
  slug: String,
  medicationNameFa: String,
  hasAuthenticatedUser: Boolean,
  staffAccess: StaffAccessStatus,
  bridgeManifest: MedicationClinicalBridgeManifest?,
  onOpenPharmacistPortal: () -> Unit,
  onShowFeedback: (String) -> Unit,
) {
  val isAuthorized =
    remember(hasAuthenticatedUser, staffAccess) {
      MedicationClinicalBridge.canAccessPharmacistReference(hasAuthenticatedUser, staffAccess)
    }

  if (!isAuthorized) {
    SectionCard(modifier = Modifier.testTag("medicine_pharmacist_tab_locked")) {
      Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(10.dp),
      ) {
        Icon(
          imageVector = Icons.Rounded.Lock,
          contentDescription = null,
          tint = MaterialTheme.colorScheme.primary,
          modifier = Modifier.size(24.dp),
        )
        Text(
          text = "مرجع تخصصی داروساز — محدود به حساب تأییدشده",
          style = MaterialTheme.typography.titleMedium,
          color = MaterialTheme.colorScheme.onSurface,
        )
      }
      Text(
        text =
          "برای پیشگیری از خوددرمانی و تفسیر نادرست دوزهای وزنی، جزئیات فارماکوتراپی، سقف دوز روزانه، تعدیل کلیوی/کبدی و پرونده‌های بالینی REVIEW_ONLY برای «$medicationNameFa» صرفاً پس از احراز هویت سروری داروساز نمایش داده می‌شود.",
        style = MaterialTheme.typography.bodyMedium,
        color = MaterialTheme.colorScheme.onSurfaceVariant,
      )
      ManoButton(
        text = "ورود به پرتال و احراز هویت داروساز",
        onClick = onOpenPharmacistPortal,
        leadingIcon = Icons.Rounded.LocalPharmacy,
        testTag = "medicine_pharmacist_open_portal_btn",
      )
    }
    return
  }

  val context = LocalContext.current
  val kbData =
    remember(context) {
      PharmacotherapyKb.load(
        runCatching {
          context.assets.open("pediatric-pharmacotherapy-kb.json").bufferedReader().use { it.readText() }
        }.getOrNull(),
      )
    }
  val dossiersById =
    remember(context) {
      MedicationClinicalBridge.parseInternationalDossiers(
        runCatching {
          context.assets.open("international-clinical-dossiers.json").bufferedReader().use { it.readText() }
        }.getOrNull(),
      )
    }

  val bundle =
    remember(slug, hasAuthenticatedUser, staffAccess, bridgeManifest, kbData, dossiersById) {
      MedicationClinicalBridge.resolvePharmacistReference(
        slug = slug,
        hasAuthenticatedUser = hasAuthenticatedUser,
        staffAccess = staffAccess,
        manifest = bridgeManifest,
        kbData = kbData,
        dossiersById = dossiersById,
      )
    }

  if (bundle == null) {
    SectionCard(modifier = Modifier.testTag("medicine_pharmacist_tab_unavailable")) {
      Text(
        text = "پرونده مرجع داروساز برای این قلم در دسترس نیست (UNKNOWN / NEEDS_CLINICAL_REVIEW).",
        style = MaterialTheme.typography.bodyMedium,
        color = MaterialTheme.colorScheme.onSurfaceVariant,
      )
    }
    return
  }

  val cautionAccent = manoSemanticAccent(CautionAmber, DarkGold)
  val dangerAccent = manoSemanticAccent(CoralCare, DarkCoral)

  Column(
    verticalArrangement = Arrangement.spacedBy(12.dp),
    modifier = Modifier.fillMaxWidth().testTag("medicine_pharmacist_tab_unlocked"),
  ) {
    SeverityAlert(
      severity = AlertSeverity.INFO,
      title = "مرجع تخصصی داروساز (REVIEW_ONLY · غیرقابل انتشار برای خانواده)",
      body =
        "شناسه کانونیکال: ${bundle.canonicalId} · نسخه پایگاه دانش: ${bundle.kbRevision}. تمامی داده‌ها جهت بازبینی حرفه‌ای داروساز است و جایگزین بروشور فیزیکی ایران و ارزیابی پزشک نیست.",
      modifier = Modifier.testTag("medicine_pharmacist_governance_banner"),
    )

    if (bundle.pharmacotherapyEntries.isEmpty()) {
      SectionCard {
        Text(
          text = "برای این گروه حمایتی/غیر‌دارویی مونوگراف نسخه‌ای مجزایی در پایگاه ۳۰ داروی فارماکوتراپی ثبت نشده است.",
          style = MaterialTheme.typography.bodyMedium,
          color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
      }
    } else {
      bundle.pharmacotherapyEntries.forEach { entry ->
        val fingerprint = remember(entry.id) { PharmacotherapyKb.computeEntryFingerprint(entry) }
        val medscapeUrl = remember(entry.id) { PharmacotherapyKb.getMedscapeReferenceUrl(entry.id) }

        SectionCard(modifier = Modifier.testTag("medicine_pharmacist_kb_${entry.id}")) {
          Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
          ) {
            Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
              Text(entry.genericNameFa, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
              LtrText(text = entry.genericName, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
            Surface(
              color = ManoTheme.colors.gold.container,
              shape = RoundedCornerShape(50),
            ) {
              Text(
                text = entry.clinicalReviewStatus,
                style = MaterialTheme.typography.labelSmall,
                fontWeight = FontWeight.Bold,
                color = ManoTheme.colors.gold.accentInk,
                modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp),
              )
            }
          }

          Text(
            text = "${entry.pharmacologicClass} · ${entry.brandNameContextFa}",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
          )

          HorizontalDivider(color = manoBorderColor())

          Text("دوزینگ وزنی و اطفال:", style = MaterialTheme.typography.labelLarge, color = MaterialTheme.colorScheme.primary)
          Text(entry.weightBasedDosing, style = MaterialTheme.typography.bodyMedium)
          Text(entry.pediatricDosing, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)

          Text("سقف دوز و حداقل سن:", style = MaterialTheme.typography.labelLarge, color = MaterialTheme.colorScheme.primary)
          Text("تک‌دوز: ${entry.maximumSingleDose} | روزانه: ${entry.maximumDailyDose}", style = MaterialTheme.typography.bodySmall)
          Text("حداقل سن: ${entry.minimumAge}", style = MaterialTheme.typography.bodySmall, color = cautionAccent)

          Text("منع مصرف و احتیاط‌ها:", style = MaterialTheme.typography.labelLarge, color = dangerAccent)
          Text(entry.contraindications, style = MaterialTheme.typography.bodySmall)
          Text(entry.precautions, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)

          Text("تداخلات و تعدیل کلیوی/کبدی:", style = MaterialTheme.typography.labelLarge, color = cautionAccent)
          Text(entry.drugInteractions, style = MaterialTheme.typography.bodySmall)
          Text("کلیوی: ${entry.renalAdjustment} | کبدی: ${entry.hepaticAdjustment}", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)

          Text("مشاوره و Off-label:", style = MaterialTheme.typography.labelLarge, color = MaterialTheme.colorScheme.primary)
          Text(entry.counseling, style = MaterialTheme.typography.bodySmall)
          Text("Off-label: ${entry.offLabelStatus}", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)

          LtrText(
            text = "Source: ${entry.evidenceSource.publisher} (${entry.evidenceSource.retrievedOn}) · SHA-256: ${fingerprint.take(14)}...",
            color = MaterialTheme.colorScheme.onSurfaceVariant,
          )
          if (medscapeUrl != null && MedicationClinicalBridge.isSafeHttpsUrl(medscapeUrl)) {
            LtrText(text = medscapeUrl, color = MaterialTheme.colorScheme.primary)
          }

          FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            ManoButton(
              text = "کپی برگه ممیزی داروساز",
              onClick = {
                val sheet = MedicationClinicalBridge.buildPharmacotherapyReviewSheet(entry, bundle.kbRevision)
                ManoLinkShareHelper.copyToClipboard(context, entry.genericNameFa, sheet)
                onShowFeedback("برگه ممیزی فارماکوتراپی در حافظه کپی شد.")
              },
              variant = ManoButtonVariant.Secondary,
              leadingIcon = Icons.Rounded.ContentCopy,
              contentPadding = PaddingValues(horizontal = 12.dp, vertical = 8.dp),
              testTag = "medicine_pharmacist_copy_${entry.id}",
            )
          }
        }
      }
    }

    if (bundle.iranianDossiers.isNotEmpty()) {
      bundle.iranianDossiers.forEach { dossier ->
        SectionCard(modifier = Modifier.testTag("medicine_pharmacist_dossier_${dossier.id}")) {
          Text(
            text = dossier.classNameFa,
            style = MaterialTheme.typography.titleMedium,
            fontWeight = FontWeight.Bold,
          )
          Surface(
            color = ManoTheme.colors.gold.container,
            shape = RoundedCornerShape(50),
          ) {
            Text(
              text = "REVIEW_ONLY · کارتن ایران تأییدنشده · غیرقابل محاسبه دوز",
              style = MaterialTheme.typography.labelSmall,
              fontWeight = FontWeight.Bold,
              color = ManoTheme.colors.gold.accentInk,
              modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp),
            )
          }
          Text(dossier.scopeFa, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
          Text("محدودیت سنی: ${dossier.ageRestrictionFa}", style = MaterialTheme.typography.bodySmall, fontWeight = FontWeight.Bold)
          ClinicalBulletList(items = dossier.warningsFa, bulletColor = cautionAccent)
          Text(
            text = "نحوه مصرف/آماده‌سازی مرجع: ${dossier.administrationFa}",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
          )
        }
      }
    }

    SectionCard(modifier = Modifier.testTag("medicine_pharmacist_verification_note")) {
      Text("وضعیت ممیزی تصویر و برچسب", style = MaterialTheme.typography.titleSmall, color = MaterialTheme.colorScheme.primary)
      Text(
        text = bundle.unresolvedVerificationNoteFa,
        style = MaterialTheme.typography.bodySmall,
        color = MaterialTheme.colorScheme.onSurfaceVariant,
      )
    }

    MedicationVerificationAuditCard(onShowFeedback = {})
  }
}
