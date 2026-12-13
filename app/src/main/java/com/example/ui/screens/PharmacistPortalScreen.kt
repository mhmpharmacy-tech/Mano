package com.example.ui.screens

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.automirrored.rounded.KeyboardArrowLeft
import androidx.compose.material.icons.rounded.LocalPharmacy
import androidx.compose.material.icons.rounded.MedicalServices
import androidx.compose.material.icons.rounded.Medication
import androidx.compose.material.icons.rounded.QrCodeScanner
import androidx.compose.material.icons.rounded.VerifiedUser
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
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.BuildConfig
import com.example.domain.model.ConsultationStatus
import com.example.domain.model.PublicPharmacyOption
import com.example.domain.model.StaffAccessStatus
import com.example.domain.model.StaffConsultationCase
import com.example.ui.auth.CloudSyncAuthCard
import com.example.ui.components.AlertSeverity
import com.example.ui.components.LtrText
import com.example.ui.components.ManoButton
import com.example.ui.components.ManoButtonVariant
import com.example.ui.components.ManoCard
import com.example.ui.components.ManoCardTone
import com.example.ui.components.ManoCarePageIntro
import com.example.ui.components.ManoClinicalAlert
import com.example.ui.components.PrivateCareDestination
import com.example.ui.components.PrivateCareReviewScreen
import com.example.ui.theme.DarkPlum
import com.example.ui.theme.LocalManoDarkTheme
import com.example.ui.theme.ManoColorFamily
import com.example.ui.theme.ManoTheme
import com.example.ui.theme.PlumCare
import com.example.ui.theme.manoSemanticAccent
import com.google.firebase.auth.FirebaseUser

/**
 * Dedicated Pharmacist Workspace cleanly separated from Family intake screens.
 * Access to pharmacy cases and clinical replies remains strictly server-verified.
 */
@Composable
fun PharmacistPortalScreen(
  currentUser: FirebaseUser?,
  acceptingPharmacies: List<PublicPharmacyOption>,
  staffAccess: StaffAccessStatus,
  staffInboxCases: List<StaffConsultationCase>,
  isLoadingStaffInbox: Boolean,
  staffActionInFlightCaseId: String?,
  staffErrorFa: String?,
  onBackToFamily: () -> Unit,
  onCloudAuthSuccess: () -> Unit,
  onCloudAuthError: (String) -> Unit,
  onSignedOut: () -> Unit,
  onRefreshStaffInbox: (forceTokenRefresh: Boolean, statusFilter: ConsultationStatus?) -> Unit,
  onAcknowledgeStaffCaseReceived: (pharmacyId: String, caseId: String, internalNote: String?) -> Unit,
  onSubmitStaffCaseReview: (pharmacyId: String, caseId: String, internalNote: String?, parentReply: String, pharmacistAttestation: Boolean) -> Unit,
  onShowFeedback: (String) -> Unit = {},
  onOpenCareCards: () -> Unit = {},
  onOpenMedicines: () -> Unit = {},
  onOpenSyrupScanner: () -> Unit = {},
) {
  if (BuildConfig.CARE_REVIEW_BUILD) {
    PrivateCareReviewScreen(PrivateCareDestination.DESK)
    return
  }

  BackHandler { onBackToFamily() }

  val colors = ManoTheme.colors
  val isDark = LocalManoDarkTheme.current
  val portalAccent = manoSemanticAccent(PlumCare, DarkPlum)

  Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.TopCenter) {
    LazyColumn(
      modifier = Modifier.fillMaxSize().widthIn(max = 840.dp).imePadding().testTag("pharmacist_portal_screen"),
      contentPadding = ManoTheme.spacing.screenContentPadding,
      verticalArrangement = Arrangement.spacedBy(ManoTheme.spacing.sectionGap),
    ) {
      item {
        Surface(
          shape = RoundedCornerShape(22.dp),
          color = colors.lavender.container.copy(alpha = if (isDark) 0.72f else 0.92f),
          border = BorderStroke(1.dp, colors.lavender.border),
          modifier = Modifier.fillMaxWidth().testTag("pharmacist_portal_banner"),
        ) {
          Column(
            modifier =
              Modifier
                .fillMaxWidth()
                .background(
                  Brush.verticalGradient(
                    colors = listOf(
                      colors.lavender.container,
                      colors.card.copy(alpha = if (isDark) 0.65f else 0.85f),
                    ),
                  ),
                )
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
          ) {
            Row(
              modifier = Modifier.fillMaxWidth(),
              horizontalArrangement = Arrangement.SpaceBetween,
              verticalAlignment = Alignment.CenterVertically,
            ) {
              ManoButton(
                text = "بازگشت به بخش خانواده",
                onClick = onBackToFamily,
                variant = ManoButtonVariant.Outlined,
                leadingIcon = Icons.AutoMirrored.Rounded.ArrowBack,
                testTag = "pharmacist_portal_back_family_btn",
              )
              Surface(
                shape = RoundedCornerShape(50),
                color = colors.card,
                border = BorderStroke(0.75.dp, colors.lavender.border),
              ) {
                Row(
                  modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp),
                  verticalAlignment = Alignment.CenterVertically,
                  horizontalArrangement = Arrangement.spacedBy(5.dp),
                ) {
                  Icon(
                    imageVector = Icons.Rounded.LocalPharmacy,
                    contentDescription = null,
                    tint = colors.lavender.accent,
                    modifier = Modifier.size(14.dp),
                  )
                  LtrText(text = "MANO Pharmacy Portal", color = portalAccent)
                }
              }
            }

            ManoCarePageIntro(
              titleFa = "پرتال اختصاصی داروسازان و داروخانه",
              descriptionFa = "ورودی مجزا از محیط والدین • احراز هویت سروری، صندوق پرونده‌ها، کارت مراقبت و ابزارهای بالینی داروخانه",
              icon = Icons.Rounded.VerifiedUser,
              accent = portalAccent,
              modifier = Modifier.testTag("pharmacist_portal_intro"),
            )

            Row(
              modifier = Modifier.fillMaxWidth(),
              horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
              PharmacistQuickDeskCard(
                titleFa = "کارت مراقبت",
                subtitleFa = "صدور و پیگیری",
                icon = Icons.Rounded.Medication,
                family = colors.sage,
                onClick = onOpenCareCards,
                testTag = "pharmacist_quick_care_cards",
                modifier = Modifier.weight(1f),
              )
              PharmacistQuickDeskCard(
                titleFa = "مرجع دارویی",
                subtitleFa = "دوز و تداخلات",
                icon = Icons.Rounded.MedicalServices,
                family = colors.sky,
                onClick = onOpenMedicines,
                testTag = "pharmacist_quick_medicines",
                modifier = Modifier.weight(1f),
              )
              PharmacistQuickDeskCard(
                titleFa = "اسکنر شربت",
                subtitleFa = "تطبیق غلظت",
                icon = Icons.Rounded.QrCodeScanner,
                family = colors.lavender,
                onClick = onOpenSyrupScanner,
                testTag = "pharmacist_quick_scanner",
                modifier = Modifier.weight(1f),
              )
            }
          }
        }
      }

      item {
        ManoClinicalAlert(
          title = "مرز ایمنی و احراز صلاحیت سروری",
          message =
            "این بخش ویژه مسئولان فنی و داروسازان تاییدشده است. نقش داروساز و مجوز دسترسی به پرونده‌ها صرفاً توسط سرور بررسی می‌شود و در شرایط اورژانسی پاسخ‌گویی متوقف و ارجاع فوری به ۱۱۵ الزامی است.",
          severity = AlertSeverity.CAUTION,
          testTag = "pharmacist_portal_boundary_alert",
        )
      }

      item {
        CloudSyncAuthCard(
          currentUser = currentUser,
          titleFa = "ورود حساب گوگل داروساز تاییدشده",
          descriptionFa = "برای دسترسی به صندوق داروخانه و ثبت پاسخ علمی غیرتشخیصی، با حساب دارای نقش سروری داروساز وارد شوید.",
          onAuthSuccess = onCloudAuthSuccess,
          onAuthError = onCloudAuthError,
          onSignedOut = onSignedOut,
        )
      }

      item {
        PharmacistStaffPanelContent(
          currentUser = currentUser,
          staffAccess = staffAccess,
          inboxCases = staffInboxCases,
          isLoadingInbox = isLoadingStaffInbox,
          inFlightCaseId = staffActionInFlightCaseId,
          staffErrorFa = staffErrorFa,
          onRefreshStaffInbox = onRefreshStaffInbox,
          onAcknowledgeReceived = onAcknowledgeStaffCaseReceived,
          onSubmitReview = onSubmitStaffCaseReview,
          onShowFeedback = onShowFeedback,
          pharmacyDisplayNameFa = acceptingPharmacies.firstOrNull {
            it.pharmacyId == staffAccess.pharmacyId
          }?.displayNameFa,
          onOpenCareCards = onOpenCareCards,
        )
      }

      item {
        ManoCard(
          tone = ManoCardTone.Lavender,
          title = "دسترسی دسکتاپ داروخانه",
          testTag = "pharmacist_portal_web_note",
        ) {
          Text(
            text = "داروسازان روی رایانه داروخانه نیز می‌توانند از پرتال وب جداگانه به نشانی /pharmacist/ استفاده کنند.",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
          )
        }
      }
    }
  }
}

@Composable
private fun PharmacistQuickDeskCard(
  titleFa: String,
  subtitleFa: String,
  icon: ImageVector,
  family: ManoColorFamily,
  onClick: () -> Unit,
  testTag: String,
  modifier: Modifier = Modifier,
) {
  val colors = ManoTheme.colors
  Surface(
    onClick = onClick,
    shape = RoundedCornerShape(14.dp),
    color = colors.card,
    border = BorderStroke(0.75.dp, family.border),
    modifier = modifier.heightIn(min = 72.dp).minimumInteractiveComponentSize().testTag(testTag),
  ) {
    Column(
      modifier = Modifier.fillMaxWidth().padding(horizontal = 10.dp, vertical = 10.dp),
      verticalArrangement = Arrangement.spacedBy(6.dp),
    ) {
      Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically,
      ) {
        Box(
          modifier =
            Modifier
              .size(30.dp)
              .clip(RoundedCornerShape(9.dp))
              .background(family.container),
          contentAlignment = Alignment.Center,
        ) {
          Icon(
            imageVector = icon,
            contentDescription = null,
            tint = family.accent,
            modifier = Modifier.size(16.dp),
          )
        }
        Icon(
          imageVector = Icons.AutoMirrored.Rounded.KeyboardArrowLeft,
          contentDescription = null,
          tint = colors.muted,
          modifier = Modifier.size(14.dp),
        )
      }
      Text(
        text = titleFa,
        style = MaterialTheme.typography.labelMedium,
        fontWeight = FontWeight.Bold,
        color = colors.ink,
        maxLines = 1,
        overflow = TextOverflow.Ellipsis,
      )
      Text(
        text = subtitleFa,
        style = MaterialTheme.typography.labelSmall,
        color = colors.muted,
        maxLines = 1,
        overflow = TextOverflow.Ellipsis,
      )
    }
  }
}
