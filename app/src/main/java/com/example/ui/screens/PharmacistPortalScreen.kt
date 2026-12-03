package com.example.ui.screens

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.rounded.VerifiedUser
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.BuildConfig
import com.example.domain.model.ConsultationStatus
import com.example.domain.model.PublicPharmacyOption
import com.example.domain.model.StaffAccessStatus
import com.example.domain.model.StaffConsultationCase
import com.example.ui.auth.CloudSyncAuthCard
import com.example.ui.components.AlertSeverity
import com.example.ui.components.LtrText
import com.example.ui.components.ManoCarePageIntro
import com.example.ui.components.PrivateCareDestination
import com.example.ui.components.PrivateCareReviewScreen
import com.example.ui.components.SectionCard
import com.example.ui.components.SeverityAlert
import com.example.ui.theme.DarkPlum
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
  clinicalSignOffs: List<com.example.domain.util.ClinicalSignOffRecord> = emptyList(),
  onSaveClinicalSignOff: (com.example.domain.util.ClinicalSignOffRecord) -> Unit = {},
) {
  if (BuildConfig.CARE_REVIEW_BUILD) {
    PrivateCareReviewScreen(PrivateCareDestination.DESK)
    return
  }

  BackHandler { onBackToFamily() }

  val portalAccent = manoSemanticAccent(PlumCare, DarkPlum)

  Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.TopCenter) {
    LazyColumn(
      modifier = Modifier.fillMaxSize().widthIn(max = 840.dp).imePadding().testTag("pharmacist_portal_screen"),
      contentPadding = ManoTheme.spacing.screenContentPadding,
      verticalArrangement = Arrangement.spacedBy(ManoTheme.spacing.sectionGap),
    ) {
      item {
        Row(
          modifier = Modifier.fillMaxWidth(),
          horizontalArrangement = Arrangement.SpaceBetween,
          verticalAlignment = Alignment.CenterVertically,
        ) {
          OutlinedButton(
            onClick = onBackToFamily,
            modifier = Modifier.minimumInteractiveComponentSize().testTag("pharmacist_portal_back_family_btn"),
          ) {
            Icon(Icons.AutoMirrored.Rounded.ArrowBack, contentDescription = null, modifier = Modifier.size(18.dp))
            Spacer(Modifier.width(6.dp))
            Text("بازگشت به بخش خانواده")
          }
          LtrText(text = "MANO Pharmacy Portal", color = portalAccent)
        }
      }

      item {
        ManoCarePageIntro(
          titleFa = "پرتال اختصاصی داروسازان و داروخانه",
          descriptionFa = "ورودی مجزا از محیط والدین • احراز هویت سروری، صندوق پرونده‌ها، کارت مراقبت و کیت معرفی داروخانه",
          icon = Icons.Rounded.VerifiedUser,
          accent = portalAccent,
          modifier = Modifier.testTag("pharmacist_portal_intro"),
        )
      }

      item {
        SeverityAlert(
          severity = AlertSeverity.CAUTION,
          title = "مرز ایمنی و احراز صلاحیت سروری",
          body =
            "این بخش ویژه مسئولان فنی و داروسازان تاییدشده است. نقش داروساز و مجوز دسترسی به پرونده‌ها صرفاً توسط سرور بررسی می‌شود و در شرایط اورژانسی پاسخ‌گویی متوقف و ارجاع فوری به ۱۱۵ الزامی است.",
          modifier = Modifier.testTag("pharmacist_portal_boundary_alert"),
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
          clinicalSignOffs = clinicalSignOffs,
          onSaveClinicalSignOff = onSaveClinicalSignOff,
        )
      }

      item {
        SectionCard(modifier = Modifier.testTag("pharmacist_portal_web_note")) {
          Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
            Text(
              text = "دسترسی دسکتاپ داروخانه",
              style = MaterialTheme.typography.titleSmall,
              fontWeight = FontWeight.Bold,
              color = portalAccent,
            )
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
}
