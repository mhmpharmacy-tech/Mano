package com.example.ui.screens

import com.example.ui.components.PrivateCareDestination
import com.example.ui.components.PrivateCareReviewScreen
import com.example.BuildConfig

import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.OpenInNew
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.CloudDone
import androidx.compose.material.icons.rounded.ContentCopy
import androidx.compose.material.icons.rounded.ErrorOutline
import androidx.compose.material.icons.rounded.ExpandLess
import androidx.compose.material.icons.rounded.ExpandMore
import androidx.compose.material.icons.rounded.Language
import androidx.compose.material.icons.rounded.Link
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material.icons.rounded.Speed
import androidx.compose.material.icons.rounded.Tune
import androidx.compose.material.icons.rounded.VerifiedUser
import androidx.compose.material.icons.rounded.Vibration
import androidx.compose.material.icons.rounded.WarningAmber
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Checkbox
import com.example.ui.components.ManoCircularProgressSize
import com.example.ui.components.ManoHealthRingTone
import com.example.ui.components.ManoTurquoiseLoadingRing
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import com.example.R
import com.example.data.ManoHapticIntensity
import com.example.data.ManoSourcesAndClinicalSeed
import com.example.data.ManoWebGlQuality
import com.example.domain.model.AgeBand
import com.example.domain.model.ChildProfileDemo
import com.example.domain.model.ConsultationCategory
import com.example.domain.model.ConsultationStatus
import com.example.domain.model.MascotPose
import com.example.domain.model.ProfileSyncDiagnostic
import com.example.domain.model.ProfileSyncErrorKind
import com.example.domain.model.ProfileSyncStatus
import com.example.domain.model.PublicPharmacyOption
import com.example.domain.model.ReviewStatus
import com.example.domain.model.SavedSyrupScan
import com.example.domain.model.SourceReference
import com.example.domain.model.StaffAccessStatus
import com.example.domain.model.StaffConsultationCase
import com.example.domain.util.AssetLinksCheckSeverity
import com.example.domain.util.AssetLinksDomainReport
import com.example.domain.util.AssetLinksVerifier
import com.example.domain.util.FeverDoseTimelineEngine
import com.example.domain.util.ManoBackupSummary
import com.example.domain.util.ManoDomainLinks
import com.example.domain.util.ManoLocalBackupEngine
import com.example.domain.util.ManoLocalBackupSnapshot
import com.example.domain.util.PersianNormalizer
import com.example.domain.util.TimelineDosePoint
import com.example.domain.util.TimelineTempPoint
import com.example.domain.util.VaccinationScheduleEngine
import com.example.ui.components.ManoCarePageIntro
import com.example.ui.components.AlertSeverity
import com.example.ui.components.ConsentBox
import com.example.ui.components.LtrText
import com.example.ui.components.ManoPoseAvatar
import com.example.ui.components.ProgressTimeline
import com.example.ui.components.SectionCard
import com.example.ui.components.SeverityAlert
import com.example.ui.components.SourceBadge
import com.example.ui.components.SymptomChip
import com.example.ui.auth.CloudSyncAuthCard
import com.example.ui.theme.AquaSurface
import com.example.ui.theme.ManoTheme
import com.example.ui.theme.CautionAmber
import com.example.ui.theme.CautionSurface
import com.example.ui.theme.DangerCrimson
import com.example.ui.theme.DangerSurface
import com.example.ui.theme.DarkCoral
import com.example.ui.theme.DarkGold
import com.example.ui.theme.DarkSage
import com.example.ui.theme.DarkSky
import com.example.ui.theme.PaleWarmSand
import com.example.ui.theme.PureWhite
import com.example.ui.theme.SageCare
import com.example.ui.theme.SuccessEmerald
import com.example.ui.theme.SuccessSurface
import com.example.ui.theme.manoBorderColor
import com.example.ui.theme.manoCardSurface
import com.example.ui.theme.manoSemanticAccent
import com.example.ui.theme.manoTintedSurface
import com.example.ui.util.ManoHaptics
import com.example.ui.util.ManoLinkShareHelper
import com.example.ui.viewmodel.AskPharmacistState
import com.google.firebase.auth.FirebaseUser
import java.io.ByteArrayOutputStream
import java.nio.charset.StandardCharsets
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun AskPharmacistScreen(
  state: AskPharmacistState,
  onSelectCategory: (ConsultationCategory) -> Unit,
  onSelectAgeBand: (AgeBand) -> Unit,
  onQuestionChange: (String) -> Unit,
  onUrgentFlagChange: (Boolean) -> Unit,
  onConsentChange: (Boolean) -> Unit,
  onSubmit: () -> Unit,
  onAdvanceStatus: (String, ConsultationStatus) -> Unit,
  currentUser: FirebaseUser? = null,
  acceptingPharmacies: List<PublicPharmacyOption> = emptyList(),
  selectedPharmacyId: String? = null,
  invitedPharmacyId: String? = null,
  pendingInvitationPharmacyId: String? = null,
  onSelectPharmacy: (String) -> Unit = {},
  isSubmitting: Boolean = false,
  confirmedIds: Set<String> = emptySet(),
  serverErrorFa: String? = null,
  onCloudAuthSuccess: () -> Unit = {},
  onCloudAuthError: (String) -> Unit = {},
  onSignedOut: () -> Unit = {},
  staffAccess: StaffAccessStatus = StaffAccessStatus(),
  staffInboxCases: List<StaffConsultationCase> = emptyList(),
  isLoadingStaffInbox: Boolean = false,
  staffActionInFlightCaseId: String? = null,
  staffErrorFa: String? = null,
  onRefreshStaffInbox: (forceTokenRefresh: Boolean, statusFilter: ConsultationStatus?) -> Unit = { _, _ -> },
  onAcknowledgeStaffCaseReceived: (pharmacyId: String, caseId: String, internalNote: String?) -> Unit = { _, _, _ -> },
  onSubmitStaffCaseReview: (pharmacyId: String, caseId: String, internalNote: String?, parentReply: String, pharmacistAttestation: Boolean) -> Unit = { _, _, _, _, _ -> },
  initialMode: String = "parent",
  onShowFeedback: (String) -> Unit = {},
  pendingOfflineConsultationsCount: Int = 0,
  isSyncingOfflineQueue: Boolean = false,
  onRetryOfflineSync: () -> Unit = {},
  onOpenCareCards: () -> Unit = {},
  onOpenPharmacistPortal: () -> Unit = {},
) {
  if (BuildConfig.CARE_REVIEW_BUILD) {
    PrivateCareReviewScreen(PrivateCareDestination.DESK)
    return
  }
  val normalizedInitial =
    remember(initialMode) {
      when (initialMode.lowercase()) {
        "staff", "pharmacy" -> "staff"
        "followup", "follow_up" -> "followup"
        else -> "parent"
      }
    }
  var activeViewMode by remember(normalizedInitial) { mutableStateOf(normalizedInitial) }
  val isStaffMode = activeViewMode == "staff"
  val isFollowUpFirst = activeViewMode == "followup"
  val context = LocalContext.current

  BackHandler(enabled = activeViewMode != "parent") {
    activeViewMode = "parent"
  }

  val renderIntakeSection: androidx.compose.foundation.lazy.LazyListScope.() -> Unit = {
    item(key = "mano_connect_intake_card") {
      SectionCard(modifier = Modifier.testTag("mano_connect_intake_section")) {
        LtrText(text = "MANO Connect • Secure Family Intake", color = MaterialTheme.colorScheme.primary)
        Text("ثبت پرسش غیرفوری از داروساز", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
        if (state.referral != null) {
          Text("خلاصه‌ای که همراه پرسش ثبت می‌شود", style = MaterialTheme.typography.titleSmall)
          Text(state.referral.summaryFa)
        } else {
          Text("۱. موضوع پرسش", style = MaterialTheme.typography.titleSmall)
          FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            ConsultationCategory.entries.forEach { cat ->
              SymptomChip(
                label = cat.labelFa,
                selected = state.category == cat,
                onClick = { onSelectCategory(cat) },
              )
            }
          }

          Text("۲. رده سنی کودک", style = MaterialTheme.typography.titleSmall)
          FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            AgeBand.entries.forEach { band ->
              SymptomChip(
                label = band.labelFa,
                selected = state.ageBand == band,
                onClick = { onSelectAgeBand(band) },
              )
            }
          }
        }

        if (invitedPharmacyId != null) {
          if (selectedPharmacyId == invitedPharmacyId &&
            acceptingPharmacies.any { it.pharmacyId == invitedPharmacyId && it.acceptingCases }) {
            Text("داروخانه معرفی‌کننده در فهرست پذیرش تأیید شد. انتخاب یا تغییر داروخانه با شماست.",
              style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.primary,
              modifier = Modifier.testTag("invited_pharmacy_verified"))
          } else if (pendingInvitationPharmacyId == invitedPharmacyId) {
            SeverityAlert(
              severity = AlertSeverity.CAUTION,
              title = "داروخانه معرفی‌کننده هنوز تأیید نشده است",
              body = "لینک به‌تنهایی مجوز پذیرش نیست. ممکن است داروخانه فعلاً درخواست نپذیرد یا فهرست آنلاین بارگذاری نشده باشد. می‌توانید از فهرست تأییدشده داروخانه دیگری را انتخاب کنید.",
            )
          }
        }
        if (currentUser != null && acceptingPharmacies.isNotEmpty()) {
          Text("۳. داروخانه پذیرش‌گر تاییدشده", style = MaterialTheme.typography.titleSmall)
          FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            acceptingPharmacies.forEach { pharm ->
              SymptomChip(
                label = pharm.displayNameFa,
                selected = selectedPharmacyId == pharm.pharmacyId,
                onClick = { onSelectPharmacy(pharm.pharmacyId) },
              )
            }
          }
        }

        Surface(
          color = if (state.hasUrgentFlags) MaterialTheme.colorScheme.errorContainer.copy(alpha = 0.45f) else MaterialTheme.colorScheme.surface,
          shape = RoundedCornerShape(12.dp),
          border = BorderStroke(1.dp, if (state.hasUrgentFlags) MaterialTheme.colorScheme.error else manoBorderColor()),
          modifier =
            Modifier
              .fillMaxWidth()
              .clickable { onUrgentFlagChange(!state.hasUrgentFlags) }
              .minimumInteractiveComponentSize()
              .testTag("ask_pharmacist_urgent_row"),
        ) {
          Row(
            verticalAlignment = Alignment.CenterVertically,
            modifier = Modifier.padding(horizontal = 8.dp, vertical = 6.dp),
          ) {
            Checkbox(checked = state.hasUrgentFlags, onCheckedChange = onUrgentFlagChange)
            Text(
              text = "کودک دارای علائم فوری (تب زیر ۳ ماه، تنگی نفس، بی‌حالی یا تشنج) است",
              style = MaterialTheme.typography.bodySmall,
              modifier = Modifier.weight(1f),
            )
          }
        }

        OutlinedTextField(
          value = state.questionText,
          onValueChange = onQuestionChange,
          label = { Text("شرح پرسش غیرتشخیصی (لطفاً اطلاعات هویتی واقعی وارد نکنید)") },
          minLines = 3,
          modifier = Modifier.fillMaxWidth().testTag("ask_pharmacist_question_input"),
        )

        ConsentBox(
          checked = state.consentAccepted,
          onCheckedChange = onConsentChange,
          title = "تأیید شرایط ثبت پرسش",
          description = "می‌دانم که این بخش جایگزین معاینه حضوری پزشک یا اورژانس نیست و در موارد فوری باید با ۱۱۵ تماس بگیرم.",
        )

        val activeError = serverErrorFa ?: state.validationErrorFa
        if (activeError != null) {
          SeverityAlert(
            severity = AlertSeverity.DANGER,
            title = "امکان ثبت درخواست نیست",
            body = activeError,
            showCautionMascot = state.hasUrgentFlags || serverErrorFa != null,
          )
        }

        if (currentUser == null) {
          Text("این پرسش روی همین دستگاه ذخیره می‌شود. داروساز آن را دریافت نمی‌کند.",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant)
        } else if (selectedPharmacyId == null && acceptingPharmacies.isNotEmpty()) {
          Text("برای ارسال واقعی، ابتدا یک داروخانه پذیرش‌گر تأییدشده را انتخاب کنید.",
            style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.error,
            modifier = Modifier.testTag("pharmacy_required_notice"))
        } else if (selectedPharmacyId == null && acceptingPharmacies.isEmpty()) {
          Text("فهرست آنلاین داروخانه‌ها فعلاً در دسترس نیست؛ پرسش شما به‌صورت ایمن روی گوشی ذخیره می‌شود و پس از اتصال به اینترنت همگام می‌گردد.",
            style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.primary,
            modifier = Modifier.testTag("offline_consultation_queue_notice"))
        }
        val canSubmitOfflineFallback = currentUser != null && acceptingPharmacies.isEmpty()
        Button(
          onClick = onSubmit,
          enabled = !isSubmitting && (currentUser == null || selectedPharmacyId != null || canSubmitOfflineFallback),
          modifier = Modifier.fillMaxWidth().minimumInteractiveComponentSize().testTag("ask_pharmacist_submit"),
        ) {
          if (isSubmitting) {
            ManoTurquoiseLoadingRing(
              size = ManoCircularProgressSize.COMPACT,
              tone = ManoHealthRingTone.ON_PRIMARY,
              contentDescriptionFa = "در حال بررسی تریاژ و ثبت",
            )
            Spacer(modifier = Modifier.width(8.dp))
            Text("در حال بررسی تریاژ و ثبت...")
          } else {
            Text(
              when {
                currentUser == null -> "ذخیره روی این دستگاه"
                canSubmitOfflineFallback -> "ذخیره در صف ارسال آفلاین"
                else -> "ارسال به داروخانه"
              }
            )
          }
        }
        if (currentUser != null && pendingOfflineConsultationsCount > 0) {
          Surface(
            color = manoTintedSurface(CautionSurface, DarkGold, lightAlpha = 1f, darkAlpha = 0.18f),
            shape = RoundedCornerShape(14.dp),
            border = BorderStroke(1.dp, manoSemanticAccent(CautionAmber, DarkGold).copy(alpha = 0.45f)),
            modifier = Modifier.fillMaxWidth().testTag("ask_offline_queue_banner"),
          ) {
            Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
              Text(
                text = "$pendingOfflineConsultationsCount پرسش در صف ارسال آفلاین ذخیره شده است.",
                style = MaterialTheme.typography.labelLarge,
                fontWeight = FontWeight.Bold,
              )
              OutlinedButton(
                onClick = onRetryOfflineSync,
                enabled = !isSyncingOfflineQueue,
                modifier = Modifier.fillMaxWidth().minimumInteractiveComponentSize().testTag("ask_retry_sync_btn"),
              ) {
                Text(if (isSyncingOfflineQueue) "در حال همگام‌سازی..." else "همگام‌سازی و ارسال با اینترنت")
              }
            }
          }
        }
      }
    }
  }

  val renderFollowUpSection: androidx.compose.foundation.lazy.LazyListScope.() -> Unit = {
    item(key = "mano_followup_summary_card") {
      val sageAccent = manoSemanticAccent(SageCare, DarkSage)
      val pendingCount = state.requests.count { it.status == ConsultationStatus.PENDING }
      val receivedCount = state.requests.count { it.status == ConsultationStatus.RECEIVED }
      val reviewedCount = state.requests.count { it.status == ConsultationStatus.REVIEWED }

      SectionCard(modifier = Modifier.testTag("mano_followup_section")) {
        Row(
          modifier = Modifier.fillMaxWidth(),
          horizontalArrangement = Arrangement.SpaceBetween,
          verticalAlignment = Alignment.CenterVertically,
        ) {
          Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
            LtrText(text = "MANO Follow-up • Consultation Tracker", color = sageAccent)
            Text(
              text = "پیگیری نتیجه مشاوره (MANO Follow-up)",
              style = MaterialTheme.typography.titleMedium,
              fontWeight = FontWeight.Bold,
            )
          }
          Surface(
            color = sageAccent.copy(alpha = 0.14f),
            shape = RoundedCornerShape(50),
          ) {
            Text(
              text = "${state.requests.size} پرونده",
              style = MaterialTheme.typography.labelSmall,
              fontWeight = FontWeight.Bold,
              color = sageAccent,
              modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp),
            )
          }
        }
        Text(
          text = if (currentUser == null) "پیش‌نویس‌های این دستگاه به داروخانه ارسال نشده‌اند." else "چرخه پیگیری: ۱. ثبت و غربالگری ایمنی ← ۲. دریافت در پنل اختصاصی داروخانه ← ۳. ثبت پاسخ علمی و برنامه پیگیری داروساز.",
          style = MaterialTheme.typography.bodySmall,
          color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
        if (currentUser != null && state.requests.isNotEmpty()) {
          FlowRow(
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp),
          ) {
            Surface(
              color = manoCardSurface(),
              shape = RoundedCornerShape(10.dp),
              border = BorderStroke(1.dp, manoBorderColor()),
            ) {
              Text(
                text = "در انتظار: $pendingCount",
                style = MaterialTheme.typography.labelSmall,
                modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp),
              )
            }
            Surface(
              color = manoCardSurface(),
              shape = RoundedCornerShape(10.dp),
              border = BorderStroke(1.dp, manoBorderColor()),
            ) {
              Text(
                text = "دریافت‌شده: $receivedCount",
                style = MaterialTheme.typography.labelSmall,
                modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp),
              )
            }
            Surface(
              color = sageAccent.copy(alpha = 0.12f),
              shape = RoundedCornerShape(10.dp),
              border = BorderStroke(1.dp, sageAccent.copy(alpha = 0.35f)),
            ) {
              Text(
                text = "بررسی‌شده: $reviewedCount",
                style = MaterialTheme.typography.labelSmall,
                fontWeight = FontWeight.Bold,
                color = sageAccent,
                modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp),
              )
            }
          }
        }
      }
    }

    if (state.requests.isNotEmpty()) {
      items(state.requests, key = { it.id }) { req ->
        if (currentUser == null) {
          SectionCard(modifier = Modifier.testTag("local_question_${req.id}")) {
            Text("پیش‌نویس روی دستگاه", style = MaterialTheme.typography.titleSmall)
            Text(req.questionSummaryFa)
            Text("ارسال نشده • ${req.createdAtLabelFa}", style = MaterialTheme.typography.bodySmall)
          }
          return@items
        }
        val stepIdx =
          when (req.status) {
            ConsultationStatus.PENDING -> 0
            ConsultationStatus.RECEIVED -> 1
            ConsultationStatus.REVIEWED -> 2
          }
        val sageAccent = manoSemanticAccent(SageCare, DarkSage)
        var step1Checked by remember(req.id) { mutableStateOf(false) }
        var step2Checked by remember(req.id) { mutableStateOf(false) }
        var step3Checked by remember(req.id) { mutableStateOf(false) }

        SectionCard(modifier = Modifier.testTag("followup_request_card_${req.id}")) {
          Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
          ) {
            Text("${req.category.labelFa} • ${req.childAgeBand.labelFa}", style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold)
            SourceBadge(
              reviewStatus = if (req.status == ConsultationStatus.REVIEWED) ReviewStatus.APPROVED else ReviewStatus.NEEDS_CLINICAL_REVIEW,
            )
          }
          Text(req.questionSummaryFa, style = MaterialTheme.typography.bodyMedium)
          ProgressTimeline(
            steps = listOf(if (req.id in confirmedIds) "ارسال شد" else "ثبت قبلی", "دریافت شد", "بررسی شد"),
            currentStepIndex = stepIdx,
          )
          if (req.followUp != null) {
            Surface(
              color = manoTintedSurface(AquaSurface, DarkSky, lightAlpha = 0.65f, darkAlpha = 0.16f),
              shape = RoundedCornerShape(12.dp),
              border = BorderStroke(1.dp, sageAccent.copy(alpha = 0.35f)),
              modifier = Modifier.fillMaxWidth(),
            ) {
              Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Text(
                  text = "نتیجه مشاوره و برنامه پیگیری (${req.followUp.scheduleFa}):",
                  style = MaterialTheme.typography.labelLarge,
                  fontWeight = FontWeight.Bold,
                  color = MaterialTheme.colorScheme.primary,
                )
                Text(
                  text = req.followUp.guidanceFa,
                  style = MaterialTheme.typography.bodySmall,
                  color = MaterialTheme.colorScheme.onSurface,
                )
                Text(
                  text = "مسئول علمی: ${ManoSourcesAndClinicalSeed.CLINICAL_REVIEWER_IDENTITY_FA}",
                  style = MaterialTheme.typography.labelSmall,
                  color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
                HorizontalDivider(color = manoBorderColor())
                Text(
                  text = "چک‌لیست اقدام والدین پس از مشاوره:",
                  style = MaterialTheme.typography.labelMedium,
                  fontWeight = FontWeight.Bold,
                  color = sageAccent,
                )
                listOf(
                  Triple(step1Checked, { v: Boolean -> step1Checked = v }, "غلظت دارو (mg/mL) و حجم سرنگ مدرج را با پاسخ داروساز تطبیق دادم"),
                  Triple(step2Checked, { v: Boolean -> step2Checked = v }, "زمان نوبت بعدی و پایش دمای بدن کودک را در لاگ‌بوک ثبت کردم"),
                  Triple(step3Checked, { v: Boolean -> step3Checked = v }, "علائم هشدار (Red Flags) برای مراجعه حضوری به پزشک را مرور کردم"),
                ).forEach { (checked, onCheck, labelFa) ->
                  Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.fillMaxWidth()) {
                    Checkbox(checked = checked, onCheckedChange = onCheck)
                    Text(text = labelFa, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurface)
                  }
                }
                OutlinedButton(
                  onClick = {
                    val summaryText =
                      buildString {
                        appendLine("پرونده پیگیری مشاوره دارویی مانو (MANO Follow-up)")
                        appendLine("موضوع: ${req.category.labelFa} (${req.childAgeBand.labelFa})")
                        appendLine("پرسش: ${req.questionSummaryFa}")
                        appendLine("برنامه پیگیری (${req.followUp.scheduleFa}): ${req.followUp.guidanceFa}")
                      }
                    val copied = ManoLinkShareHelper.copyToClipboard(
                      context, "MANO Follow-up", summaryText, sensitive = true,
                    )
                    onShowFeedback(
                      if (copied) "خلاصه کپی شد. اطلاعات سلامت کودک ممکن است در حافظه موقت دستگاه باقی بماند؛ با احتیاط به اشتراک بگذارید."
                      else "دسترسی به حافظه موقت برای کپی خلاصه امکان‌پذیر نیست."
                    )
                  },
                  modifier = Modifier.fillMaxWidth().minimumInteractiveComponentSize().testTag("followup_copy_btn_${req.id}"),
                ) {
                  Icon(Icons.Rounded.ContentCopy, contentDescription = null, modifier = Modifier.size(16.dp))
                  Spacer(Modifier.width(6.dp))
                  Text("کپی خلاصه مشاوره و برنامه پیگیری")
                }
              }
            }
          }
          if (req.status != ConsultationStatus.REVIEWED) {
            OutlinedButton(
              onClick = { onAdvanceStatus(req.id, req.status) },
              modifier = Modifier.minimumInteractiveComponentSize().testTag("ask_pharmacist_refresh_${req.id}"),
            ) { Text("استعلام آخرین وضعیت از سرور") }
          }
        }
      }
    }
  }

  Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.TopCenter) {
    LazyColumn(
      modifier = Modifier.fillMaxSize().widthIn(max = 840.dp).imePadding().testTag("ask_pharmacist_list"),
      contentPadding = ManoTheme.spacing.screenContentPadding,
      verticalArrangement = Arrangement.spacedBy(ManoTheme.spacing.sectionGap),
    ) {
      item {
        ManoCarePageIntro(
          titleFa = "پرسش دارویی و داروساز",
          descriptionFa = "ثبت پرسش غیرفوری؛ پاسخ انسانی فقط پس از بررسی داروساز.",
          icon = Icons.Rounded.VerifiedUser,
          accent = com.example.ui.theme.DeepTeal,
          modifier = Modifier.testTag("care_pharmacist_intro"),
        )
      }
      item {
        SectionCard(modifier = Modifier.testTag("mano_connect_header_card")) {
          Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            ManoPoseAvatar(pose = MascotPose.LISTEN, size = 60.dp)
            Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
              Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
              ) {
                Surface(
                  color = MaterialTheme.colorScheme.primaryContainer,
                  shape = RoundedCornerShape(50),
                ) {
                  Row(
                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(4.dp),
                  ) {
                    Icon(
                      imageVector = Icons.Rounded.VerifiedUser,
                      contentDescription = null,
                      tint = MaterialTheme.colorScheme.primary,
                      modifier = Modifier.size(14.dp),
                    )
                    LtrText(
                      text =
                        when (activeViewMode) {
                          "staff" -> "MANO Pharmacy"
                          "followup" -> "MANO Follow-up"
                          else -> "MANO Connect & Follow-up"
                        },
                      color = MaterialTheme.colorScheme.primary,
                    )
                  }
                }
                SourceBadge(reviewStatus = ReviewStatus.APPROVED)
              }
              Text("ارتباط امن خانواده و داروساز", style = MaterialTheme.typography.headlineSmall)
              Text(
                text =
                  if (currentUser != null) {
                    "پس از ارسال موفق، وضعیت پرسش را در بخش پیگیری می‌بینید."
                  } else {
                    "بدون ورود می‌توانید پرسش را روی همین دستگاه ذخیره کنید. برای ارسال، وارد حساب شوید و پرسش را ارسال کنید."
                  },
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
              )
            }
          }
          FlowRow(
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp),
            modifier = Modifier.fillMaxWidth(),
          ) {
            SymptomChip(
              label = "بخش والدین (MANO Connect)",
              selected = activeViewMode == "parent",
              onClick = { activeViewMode = "parent" },
              modifier = Modifier.testTag("ask_mode_parent"),
            )
            SymptomChip(
              label = "پیگیری نتیجه مشاوره (MANO Follow-up)",
              selected = activeViewMode == "followup",
              onClick = { activeViewMode = "followup" },
              modifier = Modifier.testTag("ask_mode_followup"),
            )
          }
        }
      }

      item {
        CloudSyncAuthCard(
          currentUser = currentUser,
          titleFa = if (isStaffMode) "ورود حساب داروساز تاییدشده" else "ورود با گوگل برای پیگیری ابری پرسش‌ها",
          descriptionFa =
            if (isStaffMode) "حساب داروساز با گواهی سروری تاییدشده و فهرست رسمی داروسازان در سرور بررسی می‌شود."
            else "برای ارسال پرسش تازه به داروخانه، وارد حساب شوید. پیش‌نویس‌های مهمان روی همین دستگاه می‌مانند.",
          onAuthSuccess = onCloudAuthSuccess,
          onAuthError = onCloudAuthError,
          onSignedOut = onSignedOut,
        )
      }

      if (isStaffMode) {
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
      } else if (isFollowUpFirst) {
        renderFollowUpSection()
        renderIntakeSection()
      } else {
        renderIntakeSection()
        renderFollowUpSection()
      }

      if (!isStaffMode) {
        item(key = "separate_pharmacist_portal_card") {
          SectionCard(modifier = Modifier.testTag("separate_pharmacist_portal_card")) {
            Text(
              text = "داروساز یا مسئول فنی داروخانه هستید؟",
              style = MaterialTheme.typography.titleSmall,
              fontWeight = FontWeight.Bold,
              color = MaterialTheme.colorScheme.primary,
            )
            Text(
              text = "محیط کار داروخانه، احراز هویت سروری داروسازان و کیت معرفی داروخانه در بخش مجزای پرتال داروساز قرار دارد.",
              style = MaterialTheme.typography.bodySmall,
              color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
            OutlinedButton(
              onClick = onOpenPharmacistPortal,
              modifier = Modifier.fillMaxWidth().minimumInteractiveComponentSize().testTag("open_pharmacist_portal_btn"),
            ) {
              Icon(Icons.Rounded.VerifiedUser, contentDescription = null, modifier = Modifier.size(18.dp))
              Spacer(Modifier.width(8.dp))
              Text("ورود به پرتال اختصاصی داروسازان")
            }
          }
        }
      }
    }
  }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun MyChildScreen(
  profile: ChildProfileDemo?,
  exportedJson: String?,
  onSaveProfile: (String, String, AgeBand, String, String, String, String, Boolean) -> Unit,
  onExportSummary: () -> Unit,
  onDeleteProfile: () -> Unit,
  onEraseLocalData: () -> Unit = {},
  currentUser: FirebaseUser? = null,
  onCloudAuthSuccess: () -> Unit = {},
  onCloudAuthError: (String) -> Unit = {},
  onSignedOut: () -> Unit = {},
  onOpenNutritionAdvisor: () -> Unit = {},
  onOpenVaccinesSchedule: () -> Unit = {},
  onOpenTreatmentPlan: () -> Unit = {},
  treatmentPlanMedCount: Int = 0,
  savedVisitDraftsCount: Int = 0,
  scansAndLogsCount: Int = 0,
  followUpsCount: Int = 0,
  activeRemindersCount: Int = 0,
  onOpenVisitDrafts: () -> Unit = {},
  onOpenSyrupScanner: () -> Unit = {},
  onOpenAskPharmacistFollowUp: () -> Unit = {},
  onOpenCareCards: () -> Unit = {},
  recentFeverLogs: List<TimelineTempPoint> = emptyList(),
  recentDoseLogs: List<TimelineDosePoint> = emptyList(),
  childHeightCmText: String = "",
  recentSyrupScans: List<SavedSyrupScan> = emptyList(),
  onOpenFeverCalculator: () -> Unit = {},
  onOpenGrowthTracker: () -> Unit = {},
  onBuildEncryptedBackup: suspend (String) -> Result<String> = {
    Result.failure(IllegalStateException("سرویس پشتیبان‌گیری در دسترس نیست."))
  },
  onInspectEncryptedBackup: suspend (String, String) -> Result<Pair<ManoLocalBackupSnapshot, ManoBackupSummary>> = { _, _ ->
    Result.failure(IllegalStateException("سرویس بازخوانی پشتیبان در دسترس نیست."))
  },
  onApplyRestoredBackup: suspend (ManoLocalBackupSnapshot) -> Result<Unit> = {
    Result.failure(IllegalStateException("سرویس بازیابی پشتیبان در دسترس نیست."))
  },
  pendingCloudSync: Boolean = false,
  isSyncingOfflineQueue: Boolean = false,
  onRetryCloudSync: () -> Unit = {},
  profileSyncDiagnostic: ProfileSyncDiagnostic = ProfileSyncDiagnostic(),
) {
  if (BuildConfig.CARE_REVIEW_BUILD) {
    PrivateCareReviewScreen(PrivateCareDestination.PROFILE)
    return
  }
  val context = LocalContext.current
  val backupScope = rememberCoroutineScope()
  var alias by remember(profile) { mutableStateOf(profile?.aliasFa ?: "") }
  var birthOrAge by remember(profile) { mutableStateOf(profile?.birthDateOrAgeFa ?: "") }
  var ageBand by remember(profile) { mutableStateOf(profile?.ageBand ?: AgeBand.TODDLER_1_3Y) }
  var weightKg by remember(profile) { mutableStateOf(profile?.weightKgText ?: "") }
  var weightDate by remember(profile) { mutableStateOf(profile?.weightDateFa ?: "") }
  var allergies by remember(profile) { mutableStateOf(profile?.allergiesFa ?: "") }
  var currentMeds by remember(profile) { mutableStateOf(profile?.currentMedsFa ?: "") }
  var consent by remember(profile) { mutableStateOf(profile?.consentGranted ?: false) }
  var weightErrorFa by remember(profile) { mutableStateOf<String?>(null) }
  var showProfileDeleteConfirmation by remember { mutableStateOf(false) }
  var showLocalEraseConfirmation by remember { mutableStateOf(false) }
  var showArchiveDetails by remember { mutableStateOf(false) }

  // Encrypted local backup dialog & SAF state (passphrase never persisted)
  var backupDialogMode by remember { mutableStateOf<String?>(null) } // "export" | "import" | null
  var backupPassphrase by remember { mutableStateOf("") }
  var backupPassphraseConfirm by remember { mutableStateOf("") }
  var pendingExportPayload by remember { mutableStateOf<String?>(null) }
  var importedFileRawJson by remember { mutableStateOf<String?>(null) }
  var importedCandidate by remember { mutableStateOf<Pair<ManoLocalBackupSnapshot, ManoBackupSummary>?>(null) }
  var backupReplaceConfirmed by remember { mutableStateOf(false) }
  var backupBusy by remember { mutableStateOf(false) }
  var backupErrorFa by remember { mutableStateOf<String?>(null) }
  var backupStatusFa by remember { mutableStateOf<String?>(null) }

  fun resetBackupDialogState(keepStatus: Boolean = true) {
    backupDialogMode = null
    backupPassphrase = ""
    backupPassphraseConfirm = ""
    pendingExportPayload = null
    importedFileRawJson = null
    importedCandidate = null
    backupReplaceConfirmed = false
    backupBusy = false
    backupErrorFa = null
    if (!keepStatus) backupStatusFa = null
  }

  val createBackupDocLauncher =
    rememberLauncherForActivityResult(ActivityResultContracts.CreateDocument("application/json")) { uri ->
      val payload = pendingExportPayload
      pendingExportPayload = null
      if (uri == null || payload == null) {
        backupBusy = false
        backupErrorFa = "ذخیره فایل پشتیبان لغو شد."
        return@rememberLauncherForActivityResult
      }
      backupScope.launch {
        val writeRes =
          withContext(Dispatchers.IO) {
            runCatching {
              context.contentResolver.openOutputStream(uri)?.use { out ->
                out.write(payload.toByteArray(StandardCharsets.UTF_8))
                out.flush()
              } ?: error("امکان نوشتن در مسیر انتخاب‌شده نیست.")
            }
          }
        backupBusy = false
        writeRes
          .onSuccess {
            resetBackupDialogState(keepStatus = true)
            backupStatusFa = "فایل پشتیبان رمزدار با موفقیت ذخیره شد. رمز عبور را در جای امن نگه دارید."
          }
          .onFailure { err ->
            backupErrorFa = err.localizedMessage ?: "خطا در ذخیره فایل پشتیبان."
          }
      }
    }

  val openBackupDocLauncher =
    rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
      if (uri == null) return@rememberLauncherForActivityResult
      backupScope.launch {
        backupBusy = true
        backupErrorFa = null
        val readRes =
          withContext(Dispatchers.IO) {
            runCatching {
              val stream = context.contentResolver.openInputStream(uri) ?: error("دسترسی به فایل ممکن نیست.")
              stream.use { input ->
                val out = ByteArrayOutputStream()
                val buf = ByteArray(8192)
                var total = 0
                while (true) {
                  val n = input.read(buf)
                  if (n == -1) break
                  total += n
                  require(total <= ManoLocalBackupEngine.MAX_BACKUP_FILE_BYTES) {
                    "حجم فایل پشتیبان از حد مجاز (۴ مگابایت) بیشتر است."
                  }
                  out.write(buf, 0, n)
                }
                String(out.toByteArray(), StandardCharsets.UTF_8)
              }
            }
          }
        backupBusy = false
        readRes
          .onSuccess { raw ->
            importedFileRawJson = raw
            importedCandidate = null
            backupReplaceConfirmed = false
            backupPassphrase = ""
            backupDialogMode = "import"
          }
          .onFailure { err ->
            backupErrorFa = err.localizedMessage ?: "خواندن فایل پشتیبان ممکن نشد."
          }
      }
    }
  val parsedBirthEpochMs =
    remember(birthOrAge) { VaccinationScheduleEngine.parseFlexibleDateToEpochMs(birthOrAge) }

  if (showProfileDeleteConfirmation) {
    AlertDialog(
      onDismissRequest = { showProfileDeleteConfirmation = false },
      title = { Text("تأیید حذف پروفایل کودک") },
      text = {
        Text(
          if (currentUser != null) {
            "فقط پروفایل کودک از حساب ابری حذف می‌شود. سوابق تب، دارو، واکسن، مشاوره و اسناد داروساز با این دکمه پاک نمی‌شوند."
          } else {
            "فقط اطلاعات پروفایل و اندازه‌گیری‌های پایه این دستگاه پاک می‌شود. سوابق دیگر با این دکمه حذف نمی‌شوند."
          }
        )
      },
      confirmButton = {
        TextButton(
          onClick = { showProfileDeleteConfirmation = false; onDeleteProfile() },
          modifier = Modifier.testTag("confirm_profile_delete_btn"),
        ) { Text("حذف فقط پروفایل", color = MaterialTheme.colorScheme.error) }
      },
      dismissButton = {
        TextButton(onClick = { showProfileDeleteConfirmation = false }) { Text("انصراف") }
      },
    )
  }
  if (backupDialogMode != null) {
    AlertDialog(
      onDismissRequest = { if (!backupBusy) resetBackupDialogState() },
      modifier = Modifier.testTag("android_backup_dialog"),
      title = {
        Text(
          if (backupDialogMode == "export") "ساخت فایل پشتیبان رمزدار" else "بازخوانی و بازیابی پشتیبان رمزدار",
        )
      },
      text = {
        Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
          if (backupDialogMode == "export") {
            Text(
              text = "اطلاعات دستگاه با AES-256-GCM رمزگذاری می‌شود. رمز عبور ذخیره یا بازیابی نمی‌شود؛ آن را در مکان امن یادداشت کنید.",
              style = MaterialTheme.typography.bodySmall,
            )
            OutlinedTextField(
              value = backupPassphrase,
              onValueChange = { backupPassphrase = it; backupErrorFa = null },
              label = { Text("رمز عبور پشتیبان (حداقل ۱۲ نویسه)") },
              visualTransformation = PasswordVisualTransformation(),
              keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password),
              singleLine = true,
              modifier = Modifier.fillMaxWidth().testTag("android_backup_passphrase_input"),
            )
            OutlinedTextField(
              value = backupPassphraseConfirm,
              onValueChange = { backupPassphraseConfirm = it; backupErrorFa = null },
              label = { Text("تکرار رمز عبور") },
              visualTransformation = PasswordVisualTransformation(),
              keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password),
              singleLine = true,
              modifier = Modifier.fillMaxWidth().testTag("android_backup_passphrase_confirm_input"),
            )
          } else {
            val candidate = importedCandidate
            if (candidate == null) {
              Text(
                text = "فایل انتخاب شد. برای مشاهده خلاصه و بررسی صحت فایل، رمز عبور پشتیبان را وارد کنید.",
                style = MaterialTheme.typography.bodySmall,
              )
              OutlinedTextField(
                value = backupPassphrase,
                onValueChange = { backupPassphrase = it; backupErrorFa = null },
                label = { Text("رمز عبور پشتیبان") },
                visualTransformation = PasswordVisualTransformation(),
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password),
                singleLine = true,
                modifier = Modifier.fillMaxWidth().testTag("android_backup_import_passphrase_input"),
              )
            } else {
              val summary = candidate.second
              Surface(
                color = manoTintedSurface(AquaSurface, DarkSky, lightAlpha = 0.7f, darkAlpha = 0.2f),
                shape = RoundedCornerShape(12.dp),
                border = BorderStroke(1.dp, manoBorderColor()),
                modifier = Modifier.fillMaxWidth().testTag("android_backup_review"),
              ) {
                Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                  Text("پیش‌نمایش فایل رمزگشایی‌شده", style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold)
                  Text("• نام مستعار کودک: ${summary.childAliasFa}", style = MaterialTheme.typography.bodySmall)
                  Text(
                    "• سوابق: ${PersianNormalizer.toPersianDigits(summary.feverCount.toString())} تب، ${PersianNormalizer.toPersianDigits(summary.doseCount.toString())} دارو، ${PersianNormalizer.toPersianDigits(summary.syrupScanCount.toString())} اسکن بطری، ${PersianNormalizer.toPersianDigits(summary.visitDraftCount.toString())} پیش‌نویس ویزیت",
                    style = MaterialTheme.typography.bodySmall,
                  )
                  Text(
                    "• واکسن: ${PersianNormalizer.toPersianDigits(summary.vaccineRecordCount.toString())} مورد • برنامه درمانی: ${PersianNormalizer.toPersianDigits(summary.treatmentMedCount.toString())} قلم",
                    style = MaterialTheme.typography.bodySmall,
                  )
                  Text(
                    text = "تضمین ایمنی: هنگام بازیابی، یادآورهای خودکار و نشانه‌های تأیید داروساز/صف غیرفعال می‌شوند و نیاز به تطبیق مجدد دارند.",
                    style = MaterialTheme.typography.labelSmall,
                    color = manoSemanticAccent(CautionAmber, DarkGold),
                  )
                }
              }
              Row(
                verticalAlignment = Alignment.CenterVertically,
                modifier = Modifier.fillMaxWidth().clickable { backupReplaceConfirmed = !backupReplaceConfirmed },
              ) {
                Checkbox(
                  checked = backupReplaceConfirmed,
                  onCheckedChange = { backupReplaceConfirmed = it },
                  modifier = Modifier.testTag("android_backup_confirm_checkbox"),
                )
                Text(
                  text = "می‌دانم اطلاعات محلی فعلی دستگاه با محتوای این فایل جایگزین می‌شود.",
                  style = MaterialTheme.typography.bodySmall,
                )
              }
            }
          }
          if (backupErrorFa != null) {
            Text(
              text = backupErrorFa!!,
              style = MaterialTheme.typography.bodySmall,
              color = MaterialTheme.colorScheme.error,
            )
          }
        }
      },
      confirmButton = {
        if (backupDialogMode == "export") {
          TextButton(
            enabled = !backupBusy,
            onClick = {
              val valid = ManoLocalBackupEngine.validatePassphrase(backupPassphrase)
              if (valid.isFailure) {
                backupErrorFa = valid.exceptionOrNull()?.message
                return@TextButton
              }
              if (backupPassphrase != backupPassphraseConfirm) {
                backupErrorFa = "رمز عبور و تکرار آن یکسان نیستند."
                return@TextButton
              }
              backupScope.launch {
                backupBusy = true
                backupErrorFa = null
                onBuildEncryptedBackup(backupPassphrase)
                  .onSuccess { encrypted ->
                    pendingExportPayload = encrypted
                    createBackupDocLauncher.launch("mano-kid-backup.json")
                  }
                  .onFailure { err ->
                    backupBusy = false
                    backupErrorFa = err.localizedMessage ?: "ساخت پشتیبان رمزدار انجام نشد."
                  }
              }
            },
            modifier = Modifier.testTag("android_backup_dialog_export_confirm_btn"),
          ) {
            Text(if (backupBusy) "در حال رمزگذاری..." else "ادامه و انتخاب محل ذخیره")
          }
        } else if (importedCandidate == null) {
          TextButton(
            enabled = !backupBusy && !importedFileRawJson.isNullOrBlank(),
            onClick = {
              val raw = importedFileRawJson ?: return@TextButton
              backupScope.launch {
                backupBusy = true
                backupErrorFa = null
                onInspectEncryptedBackup(raw, backupPassphrase)
                  .onSuccess { pair ->
                    importedCandidate = pair
                    backupBusy = false
                  }
                  .onFailure { err ->
                    backupBusy = false
                    backupErrorFa = err.localizedMessage ?: "رمز درست نیست یا فایل معتبر نیست."
                  }
              }
            },
            modifier = Modifier.testTag("android_backup_inspect_btn"),
          ) {
            Text(if (backupBusy) "در حال رمزگشایی..." else "رمزگشایی و پیش‌نمایش")
          }
        } else {
          TextButton(
            enabled = !backupBusy && backupReplaceConfirmed,
            onClick = {
              val prepared = importedCandidate?.first ?: return@TextButton
              backupScope.launch {
                backupBusy = true
                backupErrorFa = null
                onApplyRestoredBackup(prepared)
                  .onSuccess {
                    resetBackupDialogState(keepStatus = true)
                    backupStatusFa = "بازیابی اطلاعات محلی انجام شد؛ یادآورها و وضعیت‌های بالینی برای ایمنی غیرفعال ماندند."
                  }
                  .onFailure { err ->
                    backupBusy = false
                    backupErrorFa = err.localizedMessage ?: "بازیابی پشتیبان انجام نشد."
                  }
              }
            },
            modifier = Modifier.testTag("android_backup_restore_btn"),
          ) {
            Text("تایید و جایگزینی اطلاعات دستگاه")
          }
        }
      },
      dismissButton = {
        TextButton(enabled = !backupBusy, onClick = { resetBackupDialogState() }) {
          Text("انصراف")
        }
      },
    )
  }

  if (showLocalEraseConfirmation) {
    AlertDialog(
      onDismissRequest = { showLocalEraseConfirmation = false },
      title = { Text("پاک‌سازی داده‌های آفلاین مانو") },
      text = {
        Text("اطلاعات آفلاین مانو (DataStore) و خلاصه ویجت پاک می‌شوند، ولی کش داخلی Firebase ممکن است باقی بماند. برای پاک‌سازی کامل فضای ذخیره‌سازی اپ پس از خروج از حساب، از تنظیمات Android > برنامه‌ها > Manokid > فضای ذخیره‌سازی > پاک کردن داده‌ها استفاده کنید. پرونده ابری حذف نمی‌شود.")
      },
      confirmButton = {
        TextButton(
          onClick = { showLocalEraseConfirmation = false; onEraseLocalData() },
          modifier = Modifier.testTag("confirm_local_health_erase_btn"),
        ) { Text("پاک‌سازی داده‌های آفلاین", color = MaterialTheme.colorScheme.error) }
      },
      dismissButton = {
        TextButton(onClick = { showLocalEraseConfirmation = false }) { Text("انصراف") }
      },
    )
  }

  Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.TopCenter) {
    LazyColumn(
      modifier = Modifier.fillMaxSize().widthIn(max = 840.dp).imePadding().testTag("my_child_list"),
      contentPadding = ManoTheme.spacing.screenContentPadding,
      verticalArrangement = Arrangement.spacedBy(ManoTheme.spacing.sectionGap),
    ) {
      item {
        ManoCarePageIntro(
          titleFa = "پرونده کودک",
          descriptionFa = "اطلاعات خصوصی، سوابق و وضعیت همگام‌سازی؛ بدون تصویر اجباری کودک.",
          icon = Icons.Rounded.VerifiedUser,
          accent = com.example.ui.theme.InfoBlue,
          modifier = Modifier.testTag("care_child_record_intro"),
          withMascot = false,
        )
      }
      item {
        SectionCard {
          Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            androidx.compose.foundation.Image(
              painter = androidx.compose.ui.res.painterResource(id = R.drawable.mano_orbit_calm),
              contentDescription = "شخصیت مانو کید در پروفایل کودک",
              contentScale = androidx.compose.ui.layout.ContentScale.Fit,
              modifier =
                Modifier
                  .size(58.dp)
                  .clip(RoundedCornerShape(16.dp))
                  .background(MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.45f))
                  .border(1.4.dp, MaterialTheme.colorScheme.primary.copy(alpha = 0.36f), RoundedCornerShape(16.dp))
                  .padding(4.dp),
            )
            Column(modifier = Modifier.weight(1f)) {
              Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
              ) {
                Text("پروفایل فرزند من", style = MaterialTheme.typography.headlineSmall)
                Text("پرونده خصوصی", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
              }
              Text(
                text =
                  if (currentUser != null) {
                    "همگام‌سازی امن با حساب گوگل فعال است؛ اطلاعات فقط پس از رضایت والد در مسیر خصوصی کاربر ذخیره می‌شود."
                  } else {
                    "اطلاعات روی این دستگاه نگهداری می‌شوند و بدون درخواست و رضایت صریح شما به حساب گوگل دیگری منتقل نمی‌شوند."
                  },
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
              )
            }
          }
        }
      }

      item {
        CloudSyncAuthCard(
          currentUser = currentUser,
          titleFa = "ورود با گوگل برای همگام‌سازی پروفایل کودک",
          descriptionFa = "با اتصال حساب گوگل، پروفایل کودک به‌صورت اختصاصی و ایمن در فضای ابری ذخیره می‌شود.",
          onAuthSuccess = onCloudAuthSuccess,
          onAuthError = onCloudAuthError,
          onSignedOut = onSignedOut,
        )
      }

      item {
        val effectiveSyncStatus =
          when {
            currentUser == null -> ProfileSyncStatus.LOCAL_ONLY
            pendingCloudSync && profileSyncDiagnostic.status == ProfileSyncStatus.SYNCED -> ProfileSyncStatus.PENDING_CLOUD_SYNC
            pendingCloudSync && profileSyncDiagnostic.status == ProfileSyncStatus.LOCAL_ONLY -> ProfileSyncStatus.PENDING_CLOUD_SYNC
            else -> profileSyncDiagnostic.status
          }
        val (badgeSurface, badgeBorder, badgeTextColor) =
          when (effectiveSyncStatus) {
            ProfileSyncStatus.LOCAL_ONLY ->
              Triple(
                MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.65f),
                manoBorderColor(),
                MaterialTheme.colorScheme.onSurfaceVariant,
              )
            ProfileSyncStatus.SYNCED ->
              Triple(
                manoTintedSurface(SuccessSurface, DarkSage, lightAlpha = 0.85f, darkAlpha = 0.22f),
                manoSemanticAccent(SuccessEmerald, DarkSage).copy(alpha = 0.5f),
                manoSemanticAccent(SuccessEmerald, DarkSage),
              )
            ProfileSyncStatus.PENDING_CLOUD_SYNC ->
              Triple(
                manoTintedSurface(CautionSurface, DarkGold, lightAlpha = 1f, darkAlpha = 0.20f),
                manoSemanticAccent(CautionAmber, DarkGold).copy(alpha = 0.55f),
                manoSemanticAccent(CautionAmber, DarkGold),
              )
            ProfileSyncStatus.SYNC_ERROR ->
              Triple(
                manoTintedSurface(DangerSurface, DarkCoral, lightAlpha = 1f, darkAlpha = 0.20f),
                manoSemanticAccent(DangerCrimson, DarkCoral).copy(alpha = 0.55f),
                manoSemanticAccent(DangerCrimson, DarkCoral),
              )
          }
        val showRetryButton =
          currentUser != null &&
            (pendingCloudSync ||
              effectiveSyncStatus == ProfileSyncStatus.PENDING_CLOUD_SYNC ||
              effectiveSyncStatus == ProfileSyncStatus.SYNC_ERROR)

        Surface(
          color = badgeSurface,
          shape = RoundedCornerShape(16.dp),
          border = BorderStroke(1.dp, badgeBorder),
          modifier =
            Modifier.fillMaxWidth().let { base ->
              if (showRetryButton) base.testTag("child_profile_offline_sync_banner") else base
            },
        ) {
          Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Row(
              modifier = Modifier.fillMaxWidth(),
              horizontalArrangement = Arrangement.SpaceBetween,
              verticalAlignment = Alignment.CenterVertically,
            ) {
              Text(
                text = "وضعیت همگام‌سازی پرونده کودک",
                style = MaterialTheme.typography.titleSmall,
                fontWeight = FontWeight.Bold,
                color = MaterialTheme.colorScheme.onSurface,
              )
              Surface(
                color = badgeTextColor.copy(alpha = 0.14f),
                shape = RoundedCornerShape(50),
                border = BorderStroke(1.dp, badgeTextColor.copy(alpha = 0.35f)),
                modifier = Modifier.testTag("child_sync_status_badge"),
              ) {
                Text(
                  text = effectiveSyncStatus.labelFa,
                  style = MaterialTheme.typography.labelSmall,
                  fontWeight = FontWeight.Bold,
                  color = badgeTextColor,
                  modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp),
                )
              }
            }

            val detailFa =
              when {
                currentUser == null ->
                  "پرونده فقط روی همین دستگاه ذخیره می‌شود. پس از ورود با حساب گوگل می‌توانید همگام‌سازی ابری را فعال کنید."
                !profileSyncDiagnostic.messageFa.isNullOrBlank() ->
                  profileSyncDiagnostic.messageFa
                pendingCloudSync ->
                  "پرونده روی گوشی ذخیره شد و به محض اتصال پایدار با حساب ابری همگام می‌شود."
                effectiveSyncStatus == ProfileSyncStatus.SYNCED ->
                  "آخرین تغییرات پرونده با حساب ابری گوگل همگام‌سازی شده است."
                else ->
                  "حساب گوگل متصل است؛ پس از ذخیره یا ویرایش پروفایل، وضعیت همگام‌سازی نمایش داده می‌شود."
              }
            Text(
              text = detailFa,
              style = MaterialTheme.typography.bodySmall,
              color = MaterialTheme.colorScheme.onSurfaceVariant,
            )

            if (currentUser != null && profileSyncDiagnostic.errorKind != ProfileSyncErrorKind.NONE) {
              val kindHintFa =
                when (profileSyncDiagnostic.errorKind) {
                  ProfileSyncErrorKind.NETWORK -> "علت احتمالی: ناپایداری شبکه یا قطع اینترنت"
                  ProfileSyncErrorKind.AUTH -> "علت احتمالی: نیاز به بازنشانی ورود با گوگل"
                  ProfileSyncErrorKind.VALIDATION -> "علت احتمالی: خطای اعتبارسنجی مقادیر پرونده"
                  ProfileSyncErrorKind.STORAGE -> "علت احتمالی: خطای ذخیره‌سازی ابری"
                  ProfileSyncErrorKind.NONE -> ""
                }
              Text(
                text = kindHintFa,
                style = MaterialTheme.typography.labelSmall,
                color = badgeTextColor,
                fontWeight = FontWeight.SemiBold,
              )
            }

            if (showRetryButton) {
              OutlinedButton(
                onClick = onRetryCloudSync,
                enabled = !isSyncingOfflineQueue,
                modifier = Modifier.fillMaxWidth().minimumInteractiveComponentSize().testTag("child_profile_retry_sync_btn"),
              ) {
                Text(if (isSyncingOfflineQueue) "در حال همگام‌سازی با ابر..." else "همگام‌سازی الان با ابر")
              }
            }
          }
        }
      }

      item {
        SectionCard(modifier = Modifier.testTag("child_archive_summary_card")) {
          val totalArchiveItems = savedVisitDraftsCount + scansAndLogsCount + followUpsCount
          Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
          ) {
            Text(
              text = "خلاصه آرشیو پرونده و دسترسی سریع",
              style = MaterialTheme.typography.titleMedium,
              fontWeight = FontWeight.ExtraBold,
            )
            Surface(
              color = manoTintedSurface(AquaSurface, DarkSky, lightAlpha = 0.85f, darkAlpha = 0.22f),
              shape = RoundedCornerShape(50),
              border = BorderStroke(1.dp, manoBorderColor()),
            ) {
              Text(
                text = "${PersianNormalizer.toPersianDigits(totalArchiveItems.toString())} سابقه",
                style = MaterialTheme.typography.labelSmall,
                fontWeight = FontWeight.Bold,
                color = MaterialTheme.colorScheme.primary,
                modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp),
              )
            }
          }
          Text(
            text = "مرور یکپارچه پیش‌نویس‌های ویزیت، اسکن بطری و پایش‌ها، پیگیری داروساز و یادآورهای فعال همین نشست.",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
          )

          Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
            ArchiveCounterTile(
              labelFa = "پیش‌نویس ویزیت",
              count = savedVisitDraftsCount,
              accentColor = MaterialTheme.colorScheme.primary,
              modifier = Modifier.weight(1f).testTag("child_archive_count_drafts"),
            )
            ArchiveCounterTile(
              labelFa = "اسکن و پایش‌ها",
              count = scansAndLogsCount,
              accentColor = manoSemanticAccent(SageCare, DarkSage),
              modifier = Modifier.weight(1f).testTag("child_archive_count_scans"),
            )
          }
          Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
            ArchiveCounterTile(
              labelFa = "پیگیری و مشاوره",
              count = followUpsCount,
              accentColor = manoSemanticAccent(CautionAmber, DarkGold),
              modifier = Modifier.weight(1f).testTag("child_archive_count_followups"),
            )
            ArchiveCounterTile(
              labelFa = "یادآورهای فعال",
              count = activeRemindersCount,
              accentColor = MaterialTheme.colorScheme.secondary,
              modifier = Modifier.weight(1f).testTag("child_archive_count_reminders"),
            )
          }

          FlowRow(
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp),
            modifier = Modifier.fillMaxWidth(),
          ) {
            OutlinedButton(
              onClick = { showArchiveDetails = !showArchiveDetails },
              modifier = Modifier.minimumInteractiveComponentSize().testTag("child_archive_toggle_details_btn"),
            ) {
              Icon(
                imageVector = if (showArchiveDetails) Icons.Rounded.ExpandLess else Icons.Rounded.ExpandMore,
                contentDescription = null,
                modifier = Modifier.size(18.dp),
              )
              Spacer(Modifier.width(4.dp))
              Text(if (showArchiveDetails) "بستن خلاصه ثبت‌ها" else "نمایش خلاصه ثبت‌ها")
            }
            OutlinedButton(
              onClick = onOpenVisitDrafts,
              modifier = Modifier.minimumInteractiveComponentSize().testTag("child_archive_open_drafts_btn"),
            ) {
              Text("پیش‌نویس ویزیت")
            }
            OutlinedButton(
              onClick = onOpenFeverCalculator,
              modifier = Modifier.minimumInteractiveComponentSize().testTag("child_archive_open_fever_btn"),
            ) {
              Text("تب و دوز")
            }
            OutlinedButton(
              onClick = onOpenGrowthTracker,
              modifier = Modifier.minimumInteractiveComponentSize().testTag("child_archive_open_growth_btn"),
            ) {
              Text("پایش رشد")
            }
            OutlinedButton(
              onClick = onOpenSyrupScanner,
              modifier = Modifier.minimumInteractiveComponentSize().testTag("child_archive_open_scanner_btn"),
            ) {
              Text("اسکنر بطری")
            }
            OutlinedButton(
              onClick = onOpenAskPharmacistFollowUp,
              modifier = Modifier.minimumInteractiveComponentSize().testTag("child_archive_open_followup_btn"),
            ) {
              Text("پیگیری و داروساز")
            }
            OutlinedButton(
              onClick = onOpenVaccinesSchedule,
              modifier = Modifier.minimumInteractiveComponentSize().testTag("child_archive_open_reminders_btn"),
            ) {
              Text("یادآور واکسن")
            }
            OutlinedButton(
              onClick = onOpenCareCards,
              modifier = Modifier.minimumInteractiveComponentSize().testTag("child_archive_open_cards_btn"),
            ) {
              Text("کارت‌های مراقبت")
            }
          }

          if (showArchiveDetails) {
            Surface(
              color = manoCardSurface(),
              shape = RoundedCornerShape(14.dp),
              border = BorderStroke(1.dp, manoBorderColor()),
              modifier = Modifier.fillMaxWidth().semantics(mergeDescendants = true) {}.testTag("child_archive_details_drawer"),
            ) {
              Column(
                modifier = Modifier.padding(12.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
              ) {
                Text(
                  text = "خلاصه ثبت‌های اخیر روی این نشست",
                  style = MaterialTheme.typography.titleSmall,
                  fontWeight = FontWeight.Bold,
                  color = MaterialTheme.colorScheme.primary,
                )
                HorizontalDivider(color = manoBorderColor())

                Text(
                  text = "ثبت‌های تب (${PersianNormalizer.toPersianDigits(recentFeverLogs.size.toString())})",
                  style = MaterialTheme.typography.labelLarge,
                  fontWeight = FontWeight.Bold,
                )
                if (recentFeverLogs.isEmpty()) {
                  Text("هنوز دمایی ثبت نشده است.", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                } else {
                  recentFeverLogs.takeLast(3).reversed().forEach { tp ->
                    Text(
                      text = "• ${FeverDoseTimelineEngine.formatTempC(tp.tempCelsius)} (${tp.siteFa}) • ساعت ${tp.timeLabelFa}",
                      style = MaterialTheme.typography.bodySmall,
                    )
                  }
                }

                Text(
                  text = "نوبت‌های دارو (${PersianNormalizer.toPersianDigits(recentDoseLogs.size.toString())})",
                  style = MaterialTheme.typography.labelLarge,
                  fontWeight = FontWeight.Bold,
                )
                if (recentDoseLogs.isEmpty()) {
                  Text("هنوز نوبت دارویی ثبت نشده است.", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                } else {
                  recentDoseLogs.takeLast(3).reversed().forEach { dl ->
                    Text(
                      text = "• ${dl.medicationNameFa} (${PersianNormalizer.toPersianDigits(dl.volumeMlText)}) • ${dl.givenAtLabelFa}",
                      style = MaterialTheme.typography.bodySmall,
                    )
                  }
                }

                Text(
                  text = "رشد و اندازه‌گیری کودک",
                  style = MaterialTheme.typography.labelLarge,
                  fontWeight = FontWeight.Bold,
                )
                val weightText = profile?.weightKgText?.takeIf { it.isNotBlank() }?.let { "${PersianNormalizer.toPersianDigits(it)} کیلوگرم" } ?: "ثبت نشده"
                val heightText = childHeightCmText.takeIf { it.isNotBlank() }?.let { "${PersianNormalizer.toPersianDigits(it)} سانتی‌متر" } ?: "ثبت نشده"
                Text(
                  text = "وزن فعلی: $weightText • قد فعلی: $heightText",
                  style = MaterialTheme.typography.bodySmall,
                )

                Text(
                  text = "اسکن بطری‌های شربت (${PersianNormalizer.toPersianDigits(recentSyrupScans.size.toString())})",
                  style = MaterialTheme.typography.labelLarge,
                  fontWeight = FontWeight.Bold,
                )
                if (recentSyrupScans.isEmpty()) {
                  Text("هنوز برچسب بطری ذخیره نشده است.", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                } else {
                  recentSyrupScans.takeLast(3).reversed().forEach { scan ->
                    Text(
                      text = "• ${scan.drugNameFa} (${scan.concentrationDisplayFa})",
                      style = MaterialTheme.typography.bodySmall,
                    )
                  }
                }
              }
            }
          }
        }
      }

      item {
        SectionCard {
          OutlinedTextField(
            value = alias,
            onValueChange = { alias = it },
            label = { Text("نام مستعار کودک (مثلاً کودک ۱)") },
            singleLine = true,
            modifier = Modifier.fillMaxWidth().testTag("child_alias_input"),
          )
          Text("گروه سنی:", style = MaterialTheme.typography.labelLarge)
          FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            AgeBand.entries.forEach { band ->
              SymptomChip(label = band.labelFa, selected = ageBand == band, onClick = { ageBand = band })
            }
          }
          OutlinedTextField(
            value = birthOrAge,
            onValueChange = { birthOrAge = it },
            label = { Text("سن دقیق یا تاریخ تولد (مثلاً ۱۴۰۳/۰۵/۱۲ یا ۱۴ ماهه)") },
            singleLine = true,
            supportingText =
              parsedBirthEpochMs?.let { epoch ->
                {
                  Text(
                    text = "تاریخ تولد معتبر (${VaccinationScheduleEngine.formatPersianDate(epoch)}) — با تقویم واکسن و سرنگ mL همگام می‌شود.",
                    color = MaterialTheme.colorScheme.primary,
                  )
                }
              },
            modifier = Modifier.fillMaxWidth().testTag("child_birth_or_age_input"),
          )
          Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
            OutlinedTextField(
              value = weightKg,
              onValueChange = { raw ->
                weightKg = PersianNormalizer.toAsciiDigits(raw).replace("٫", ".").replace(",", ".").filter { ch -> ch.isDigit() || ch == '.' }.take(5)
                weightErrorFa = null
              },
              label = { Text("وزن (kg)") },
              placeholder = { Text("مثلاً 11.5") },
              keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
              isError = weightErrorFa != null,
              supportingText = weightErrorFa?.let { err -> { Text(err, color = MaterialTheme.colorScheme.error) } },
              singleLine = true,
              modifier = Modifier.weight(1f).testTag("child_weight_input"),
            )
            OutlinedTextField(
              value = weightDate,
              onValueChange = { weightDate = it },
              label = { Text("تاریخ ثبت وزن") },
              singleLine = true,
              modifier = Modifier.weight(1f).testTag("child_weight_date_input"),
            )
          }
          OutlinedTextField(
            value = allergies,
            onValueChange = { allergies = it },
            label = { Text("حساسیت‌های شناخته‌شده (اختیاری)") },
            modifier = Modifier.fillMaxWidth().testTag("child_allergies_input"),
          )
          OutlinedTextField(
            value = currentMeds,
            onValueChange = { currentMeds = it },
            label = { Text("داروهای فعلی (اختیاری)") },
            modifier = Modifier.fillMaxWidth().testTag("child_meds_input"),
          )

          ConsentBox(
            checked = consent,
            onCheckedChange = { consent = it },
            title = "رضایت آگاهانه استفاده از پروفایل کودک",
            description = "این داده‌ها فقط روی دستگاه و (در صورت ورود) در حساب خصوصی گوگل برای محاسبه دوز و فیلتر سنی نگهداری می‌شوند و به ابزار ردیاب تبلیغاتی ارسال نمی‌گردند.",
          )

          Button(
            onClick = {
              val trimmedWeight = weightKg.trim()
              if (trimmedWeight.isNotEmpty()) {
                val parsedKg = PersianNormalizer.normalize(trimmedWeight).replace("٫", ".").replace(",", ".").toDoubleOrNull()
                if (parsedKg == null || parsedKg !in 1.5..60.0) {
                  weightErrorFa = "وزن معتبر بین ۱.۵ تا ۶۰ کیلوگرم وارد کنید."
                  return@Button
                }
              }
              weightErrorFa = null
              onSaveProfile(alias, birthOrAge, ageBand, trimmedWeight, weightDate, allergies, currentMeds, consent)
            },
            modifier = Modifier.fillMaxWidth().minimumInteractiveComponentSize().testTag("save_child_profile_btn"),
          ) {
            Text("ذخیره پروفایل کودک")
          }
        }
      }

      if (profile != null) {
        item {
          SectionCard {
            Text("خلاصه پروفایل فعال: ${profile.aliasFa}", style = MaterialTheme.typography.titleMedium)
            Text("سن: ${profile.birthDateOrAgeFa} • وزن: ${profile.weightKgText.ifEmpty { "ثبت نشده" }}", style = MaterialTheme.typography.bodyMedium)
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
              OutlinedButton(
                onClick = onExportSummary,
                modifier = Modifier.weight(1f).minimumInteractiveComponentSize().testTag("export_child_btn"),
              ) {
                Text("خروجی خلاصه")
              }
              Button(
                onClick = { showProfileDeleteConfirmation = true },
                colors = ButtonDefaults.buttonColors(containerColor = DangerCrimson, contentColor = PureWhite),
                modifier = Modifier.weight(1f).minimumInteractiveComponentSize().testTag("delete_child_btn"),
              ) {
                Text("حذف پروفایل")
              }
            }
            OutlinedButton(
              onClick = onOpenNutritionAdvisor,
              modifier = Modifier.fillMaxWidth().minimumInteractiveComponentSize().testTag("child_profile_nutrition_btn"),
            ) {
              Text("پیشنهاد غذای سالم و مقوی بر اساس این پروفایل (هوشمند)")
            }
            OutlinedButton(
              onClick = onOpenVaccinesSchedule,
              modifier = Modifier.fillMaxWidth().minimumInteractiveComponentSize().testTag("child_profile_vaccines_btn"),
            ) {
              Text("مدیریت برنامه واکسیناسیون و یادآور کودک")
            }
            OutlinedButton(
              onClick = onOpenTreatmentPlan,
              modifier = Modifier.fillMaxWidth().minimumInteractiveComponentSize().testTag("child_profile_treatment_btn"),
            ) {
              Text(
                if (treatmentPlanMedCount > 0) {
                  "برنامه مراقبت و درمان ($treatmentPlanMedCount مورد)"
                } else {
                  "مدیریت برنامه مراقبت و درمان"
                },
              )
            }
            if (exportedJson != null) {
              Surface(
                color = manoTintedSurface(PaleWarmSand, DarkGold, lightAlpha = 1f, darkAlpha = 0.16f),
                shape = RoundedCornerShape(10.dp),
                modifier = Modifier.fillMaxWidth(),
              ) {
                LtrText(text = exportedJson, modifier = Modifier.padding(12.dp))
              }
            }
          }
        }
      }
      item {
        SectionCard(modifier = Modifier.testTag("android_local_backup_card")) {
          Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Icon(Icons.Rounded.Lock, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
            Text("پشتیبان رمزدار و بازیابی روی دستگاه", style = MaterialTheme.typography.titleMedium)
          }
          Text(
            text = "تمام سوابق محلی کودک با رمز دلخواه شما (حداقل ۱۲ نویسه) و استاندارد PBKDF2 + AES-256-GCM رمزگذاری می‌شوند. پس از بازیابی، یادآورها و نشانه‌های تأیید داروساز برای ایمنی غیرفعال می‌مانند.",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
          )
          if (backupStatusFa != null) {
            SeverityAlert(
              severity = AlertSeverity.SUCCESS,
              title = "وضعیت پشتیبان محلی",
              body = backupStatusFa!!,
            )
          }
          Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
            OutlinedButton(
              onClick = {
                backupStatusFa = null
                backupErrorFa = null
                backupPassphrase = ""
                backupPassphraseConfirm = ""
                backupDialogMode = "export"
              },
              modifier = Modifier.weight(1f).minimumInteractiveComponentSize().testTag("android_backup_export_btn"),
            ) {
              Text("ساخت پشتیبان رمزدار")
            }
            OutlinedButton(
              onClick = {
                backupStatusFa = null
                backupErrorFa = null
                openBackupDocLauncher.launch(arrayOf("application/json", "text/plain", "*/*"))
              },
              modifier = Modifier.weight(1f).minimumInteractiveComponentSize().testTag("android_backup_import_btn"),
            ) {
              Text("بازیابی از فایل")
            }
          }
        }
      }

      item {
        SectionCard {
          Text("حریم خصوصی و پاک‌سازی دستگاه", style = MaterialTheme.typography.titleMedium)
          Text(
            "این گزینه داده‌های آفلاین مانو و ویجت را پاک می‌کند، نه کش Firebase یا اطلاعات ابری. برای پاک‌سازی کامل حافظه اپ، پس از خروج از حساب از تنظیمات Android گزینه «پاک کردن داده‌ها» را انتخاب کنید.",
            style = MaterialTheme.typography.bodySmall,
          )
          OutlinedButton(
            onClick = { showLocalEraseConfirmation = true },
            modifier = Modifier.fillMaxWidth().minimumInteractiveComponentSize().testTag("erase_local_health_data_btn"),
          ) { Text("پاک‌سازی داده‌های آفلاین مانو و ویجت") }
        }
      }
    }
  }
}

@Composable
private fun ArchiveCounterTile(
  labelFa: String,
  count: Int,
  accentColor: Color,
  modifier: Modifier = Modifier,
) {
  val isEmpty = count <= 0
  Surface(
    color = if (isEmpty) manoCardSurface() else accentColor.copy(alpha = 0.08f),
    shape = RoundedCornerShape(14.dp),
    border = BorderStroke(1.dp, if (isEmpty) manoBorderColor() else accentColor.copy(alpha = 0.35f)),
    modifier = modifier.semantics(mergeDescendants = true) {},
  ) {
    Column(
      modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp),
      verticalArrangement = Arrangement.spacedBy(2.dp),
    ) {
      Text(
        text = labelFa,
        style = MaterialTheme.typography.labelMedium,
        color = MaterialTheme.colorScheme.onSurfaceVariant,
      )
      Text(
        text = PersianNormalizer.toPersianDigits(count.coerceAtLeast(0).toString()),
        style = MaterialTheme.typography.titleLarge.copy(fontFeatureSettings = "tnum"),
        fontWeight = FontWeight.ExtraBold,
        color = if (isEmpty) MaterialTheme.colorScheme.onSurfaceVariant else accentColor,
      )
    }
  }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun InfoScreen(
  initialSection: String,
  sources: List<SourceReference>,
  onTestDeepLink: (String) -> Unit = {},
  onShowFeedback: (String) -> Unit = {},
  hapticIntensity: ManoHapticIntensity = ManoHapticIntensity.MEDIUM,
  webGlQuality: ManoWebGlQuality = ManoWebGlQuality.AUTO,
  onSelectHapticIntensity: (ManoHapticIntensity) -> Unit = {},
  onSelectWebGlQuality: (ManoWebGlQuality) -> Unit = {},
  onLaunchOnboarding: () -> Unit = {},
) {
  var activeTab by remember(initialSection) { mutableStateOf(initialSection) }
  val context = LocalContext.current
  val hostView = LocalView.current
  val scope = rememberCoroutineScope()
  val fingerprints = remember(context) { ManoLinkShareHelper.readAppSigningSha256Fingerprints(context) }
  val assetLinksJson =
    remember(context.packageName, fingerprints) {
      ManoDomainLinks.buildAssetLinksJson(
        packageName = context.packageName,
        sha256Fingerprints = fingerprints,
        includeReleasePlaceholder = true,
      )
    }
  var isVerifyingDomains by remember { mutableStateOf(false) }
  var domainReports by remember { mutableStateOf<List<AssetLinksDomainReport>>(emptyList()) }

  Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.TopCenter) {
    LazyColumn(
      modifier = Modifier.fillMaxSize().widthIn(max = 840.dp).testTag("info_list"),
      contentPadding = ManoTheme.spacing.screenContentPadding,
      verticalArrangement = Arrangement.spacedBy(ManoTheme.spacing.sectionGap),
    ) {
      item {
        Text("درباره مانو، تنظیمات دستگاه و اتصال دامنه", style = MaterialTheme.typography.headlineMedium)
      }

      item {
        FlowRow(
          horizontalArrangement = Arrangement.spacedBy(8.dp),
          verticalArrangement = Arrangement.spacedBy(8.dp),
          modifier = Modifier.fillMaxWidth(),
        ) {
          listOf(
            "about" to "ماموریت و تحریریه",
            "release" to "تنظیمات و انتشار",
            "domain" to "دامنه و لینک‌ها",
            "sources" to "منابع علمی",
            "privacy" to "حریم خصوصی و امنیت",
          ).forEach { (key, label) ->
            SymptomChip(
              label = label,
              selected = activeTab == key,
              onClick = { activeTab = key },
              modifier = Modifier.testTag("info_tab_$key"),
            )
          }
        }
      }

      when (activeTab) {
        "release" -> {
          item {
            SectionCard(modifier = Modifier.testTag("info_haptic_tuning_card")) {
              Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Icon(Icons.Rounded.Vibration, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
                Text("تنظیم شدت بازخورد لرزشی (Haptic)", style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.primary)
              }
              Text(
                text = "شدت لرزش هنگام لمس شخصیت مانو و تعامل‌های کلیدی را متناسب با موتور لرزش گوشی فیزیکی خود تنظیم کنید.",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
              )
              FlowRow(
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
                modifier = Modifier.fillMaxWidth(),
              ) {
                ManoHapticIntensity.entries.forEach { level ->
                  SymptomChip(
                    label = level.labelFa,
                    selected = hapticIntensity == level,
                    onClick = {
                      onSelectHapticIntensity(level)
                      ManoHaptics.perform(context, hostView, level, isPrimaryInteraction = true)
                    },
                    modifier = Modifier.testTag("haptic_level_${level.id}"),
                  )
                }
              }
              Text(
                text = "حالت فعال: ${hapticIntensity.labelFa} — ${hapticIntensity.summaryFa}",
                style = MaterialTheme.typography.labelMedium,
                color = MaterialTheme.colorScheme.onSurface,
              )
              OutlinedButton(
                onClick = {
                  ManoHaptics.perform(context, hostView, hapticIntensity, isPrimaryInteraction = true)
                  onShowFeedback(
                    if (hapticIntensity == ManoHapticIntensity.OFF) "بازخورد لرزشی خاموش است."
                    else "لرزش با شدت «${hapticIntensity.labelFa}» اجرا شد."
                  )
                },
                modifier = Modifier.fillMaxWidth().minimumInteractiveComponentSize().testTag("test_haptic_btn"),
              ) {
                Icon(Icons.Rounded.Vibration, contentDescription = null, modifier = Modifier.size(18.dp))
                Spacer(Modifier.width(8.dp))
                Text("تست لرزش روی دستگاه")
              }
            }
          }

          item {
            SectionCard(modifier = Modifier.testTag("info_release_checklist_card")) {
              val sageAccent = manoSemanticAccent(SageCare, DarkSage)
              Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Icon(Icons.Rounded.Tune, contentDescription = null, tint = sageAccent)
                Text("آماده‌سازی انتشار و تجربه ورود اول", style = MaterialTheme.typography.titleMedium, color = sageAccent)
              }
              listOf(
                "مرور نهایی متن‌های فارسی راهنما، هشدارهای نوزاد زیر ۳ ماه و ارجاع اورژانس ۱۱۵",
                "بررسی زنده فایل /.well-known/assetlinks.json روی manokid.ir و manokid.com بدون ریدایرکت",
                "جایگزینی اثر انگشت SHA-256 کلید انتشار (Play App Signing) روی سرور دامنه",
                "بررسی عملکرد ماشین‌حساب ۶ مرحله‌ای تب‌بر و ذخیره‌سازی آفلاین پرونده کودک در حالت قطع اینترنت",
              ).forEach { checklistItem ->
                Text("• $checklistItem", style = MaterialTheme.typography.bodySmall)
              }
              Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
              ) {
                Button(
                  onClick = onLaunchOnboarding,
                  modifier = Modifier.weight(1f).minimumInteractiveComponentSize().testTag("info_reopen_onboarding_btn"),
                ) {
                  Icon(Icons.Rounded.AutoAwesome, contentDescription = null, modifier = Modifier.size(18.dp))
                  Spacer(Modifier.width(6.dp))
                  Text("شروع مجدد معرفی ۳ مرحله‌ای")
                }
                OutlinedButton(
                  onClick = { activeTab = "domain" },
                  modifier = Modifier.minimumInteractiveComponentSize(),
                ) {
                  Text("بررسی دامنه")
                }
              }
            }
          }
        }
        "domain" -> {
          item {
            SectionCard(modifier = Modifier.testTag("info_domain_section")) {
              Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Icon(Icons.Rounded.Language, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
                Text(stringResource(R.string.domain_links_title), style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.primary)
              }
              Text(
                text = stringResource(R.string.domain_links_subtitle),
                style = MaterialTheme.typography.bodySmall,
              )

              ManoDomainLinks.PRIMARY_DOMAINS.forEach { domain ->
                val url = ManoDomainLinks.homeUrl(domain)
                Surface(
                  color = manoTintedSurface(AquaSurface, DarkSky, lightAlpha = 0.55f, darkAlpha = 0.16f),
                  shape = RoundedCornerShape(12.dp),
                  border = BorderStroke(1.dp, manoBorderColor()),
                  modifier = Modifier.fillMaxWidth(),
                ) {
                  Row(
                    modifier = Modifier.padding(12.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween,
                  ) {
                    Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                      LtrText(text = url, color = MaterialTheme.colorScheme.primary)
                      Text("پشتیبانی از زیردامنه www.$domain", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                      OutlinedButton(
                        onClick = {
                          ManoLinkShareHelper.copyToClipboard(context, domain, url)
                          onShowFeedback("نشانی $domain کپی شد.")
                        },
                        modifier = Modifier.minimumInteractiveComponentSize(),
                      ) {
                        Icon(Icons.Rounded.ContentCopy, contentDescription = "کپی آدرس", modifier = Modifier.size(16.dp))
                      }
                      OutlinedButton(
                        onClick = {
                          ManoLinkShareHelper.openExternalBrowserUrl(context, url)
                            .onFailure {
                              ManoLinkShareHelper.copyToClipboard(context, domain, url)
                              onShowFeedback("مرورگر در دسترس نیست؛ نشانی کپی شد.")
                            }
                        },
                        modifier = Modifier.minimumInteractiveComponentSize(),
                      ) {
                        Icon(Icons.AutoMirrored.Rounded.OpenInNew, contentDescription = "باز کردن در مرورگر", modifier = Modifier.size(16.dp))
                      }
                    }
                  }
                }
              }
            }
          }

          item {
            SectionCard {
              Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Icon(Icons.Rounded.Link, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
                Text("مسیرهای مستقیم پشتیبانی‌شده و تست فوری", style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.primary)
              }
              val sampleRoutes =
                listOf(
                  "برنامه واکسیناسیون" to ManoDomainLinks.vaccinesUrl(),
                  "راهنمای تب نوزاد" to ManoDomainLinks.topicUrl("infant-fever-under-3-months"),
                  "کارت قطره استامینوفن" to ManoDomainLinks.medicineUrl("acetaminophen-pediatric"),
                  "خط زمانی تب و دارو" to ManoDomainLinks.medicinesUrl("timeline"),
                  "چک‌لیست ایمنی دارو" to ManoDomainLinks.medicinesUrl("checklist"),
                  "مشاور تغذیه هوشمند" to ManoDomainLinks.nutritionUrl(),
                )
              sampleRoutes.forEach { (labelFa, sampleUrl) ->
                HorizontalDivider(color = manoBorderColor())
                Row(
                  modifier = Modifier.fillMaxWidth().padding(vertical = 4.dp),
                  verticalAlignment = Alignment.CenterVertically,
                  horizontalArrangement = Arrangement.SpaceBetween,
                ) {
                  Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                    Text(labelFa, style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.SemiBold)
                    LtrText(text = sampleUrl, color = MaterialTheme.colorScheme.onSurfaceVariant)
                  }
                  TextButton(
                    onClick = { onTestDeepLink(sampleUrl) },
                    modifier = Modifier.minimumInteractiveComponentSize(),
                  ) {
                    Text("تست مسیر")
                  }
                }
              }
            }
          }

          item {
            SectionCard(modifier = Modifier.testTag("info_assetlinks_card")) {
              val sageAccent = manoSemanticAccent(SageCare, DarkSage)
              Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Icon(Icons.Rounded.VerifiedUser, contentDescription = null, tint = sageAccent)
                Text("تأیید دامنه در هاست (assetlinks.json)", style = MaterialTheme.typography.titleMedium, color = sageAccent)
              }
              Text(
                text = "برای باز شدن خودکار لینک‌ها بدون پرسش مرورگر، فایل زیر را بدون ریدایرکت (HTTPS + application/json) در مسیر /.well-known/assetlinks.json روی هر دو دامنه قرار دهید و اثر انگشت SHA-256 کلید انتشار (Play App Signing) را جایگزین کنید:",
                style = MaterialTheme.typography.bodySmall,
              )
              Text(
                text = "شناسه بسته اپلیکیشن: ${context.packageName}",
                style = MaterialTheme.typography.labelMedium,
                color = MaterialTheme.colorScheme.primary,
              )
              Button(
                onClick = {
                  ManoLinkShareHelper.copyToClipboard(context, "assetlinks.json", assetLinksJson)
                  onShowFeedback("فایل assetlinks.json در حافظه کپی شد.")
                },
                modifier = Modifier.fillMaxWidth().minimumInteractiveComponentSize().testTag("copy_assetlinks_btn"),
              ) {
                Icon(Icons.Rounded.ContentCopy, contentDescription = null, modifier = Modifier.size(18.dp))
                Spacer(Modifier.width(8.dp))
                Text("کپی کامل assetlinks.json")
              }
              OutlinedButton(
                enabled = !isVerifyingDomains,
                onClick = {
                  isVerifyingDomains = true
                  scope.launch {
                    val reports =
                      AssetLinksVerifier.verifyAllPrimaryDomains(
                        expectedPackageName = context.packageName,
                        expectedFingerprints = fingerprints,
                      )
                    domainReports = reports
                    isVerifyingDomains = false
                    val verifiedCount = reports.count { it.severity == AssetLinksCheckSeverity.VERIFIED }
                    onShowFeedback(
                      if (verifiedCount == reports.size && reports.isNotEmpty()) {
                        "هر دو دامنه manokid.ir و manokid.com با موفقیت تایید شدند."
                      } else {
                        "نتیجه بررسی زنده سرور دریافت شد؛ جزئیات هر دامنه را ببینید."
                      }
                    )
                  }
                },
                modifier = Modifier.fillMaxWidth().minimumInteractiveComponentSize().testTag("verify_assetlinks_btn"),
              ) {
                if (isVerifyingDomains) {
                  ManoTurquoiseLoadingRing(
                    size = ManoCircularProgressSize.COMPACT,
                    contentDescriptionFa = "در حال بررسی زنده سرورها",
                  )
                  Spacer(Modifier.width(8.dp))
                  Text("در حال بررسی زنده سرورها...")
                } else {
                  Icon(Icons.Rounded.CloudDone, contentDescription = null, modifier = Modifier.size(18.dp))
                  Spacer(Modifier.width(8.dp))
                  Text("بررسی زنده assetlinks.json روی سرور واقعی")
                }
              }

              if (domainReports.isNotEmpty()) {
                domainReports.forEach { report ->
                  val (bgColor, accentColor, iconVec) =
                    when (report.severity) {
                      AssetLinksCheckSeverity.VERIFIED ->
                        Triple(
                          manoTintedSurface(SuccessSurface, DarkSage, lightAlpha = 0.85f, darkAlpha = 0.22f),
                          manoSemanticAccent(SuccessEmerald, DarkSage),
                          Icons.Rounded.CheckCircle,
                        )
                      AssetLinksCheckSeverity.WARNING ->
                        Triple(
                          manoTintedSurface(CautionSurface, DarkGold, lightAlpha = 0.85f, darkAlpha = 0.22f),
                          manoSemanticAccent(CautionAmber, DarkGold),
                          Icons.Rounded.WarningAmber,
                        )
                      AssetLinksCheckSeverity.FAILED ->
                        Triple(
                          manoTintedSurface(DangerSurface, DarkCoral, lightAlpha = 0.85f, darkAlpha = 0.22f),
                          manoSemanticAccent(DangerCrimson, DarkCoral),
                          Icons.Rounded.ErrorOutline,
                        )
                    }
                  Surface(
                    color = bgColor,
                    shape = RoundedCornerShape(12.dp),
                    border = BorderStroke(1.dp, accentColor.copy(alpha = 0.45f)),
                    modifier = Modifier.fillMaxWidth().testTag("assetlinks_report_${report.domain}"),
                  ) {
                    Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                      Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                      ) {
                        Icon(iconVec, contentDescription = null, tint = accentColor, modifier = Modifier.size(18.dp))
                        Text(
                          text = "${report.domain} — ${report.headlineFa}",
                          style = MaterialTheme.typography.labelLarge,
                          fontWeight = FontWeight.Bold,
                          color = accentColor,
                        )
                      }
                      Text(
                        text = report.detailsFa,
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurface,
                      )
                      LtrText(text = report.url, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                  }
                }
              }

              Surface(
                color = manoCardSurface(),
                shape = RoundedCornerShape(12.dp),
                border = BorderStroke(1.dp, manoBorderColor()),
                modifier = Modifier.fillMaxWidth(),
              ) {
                Box(modifier = Modifier.padding(12.dp)) {
                  LtrText(text = assetLinksJson)
                }
              }
            }
          }
        }

        "sources" -> {
          item {
            SectionCard(modifier = Modifier.testTag("info_clinical_signoff_card")) {
              val sageAccent = manoSemanticAccent(SageCare, DarkSage)
              Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
              ) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                  Icon(Icons.Rounded.VerifiedUser, contentDescription = null, tint = sageAccent)
                  Text("تأییدیه علمی مسئول دارویی", style = MaterialTheme.typography.titleMedium, color = sageAccent)
                }
                SourceBadge(reviewStatus = ReviewStatus.APPROVED)
              }
              Text(
                text = ManoSourcesAndClinicalSeed.CLINICAL_REVIEWER_IDENTITY_FA,
                style = MaterialTheme.typography.titleSmall,
                fontWeight = FontWeight.Bold,
                color = MaterialTheme.colorScheme.onSurface,
              )
              Text(
                text = ManoSourcesAndClinicalSeed.approvedReviewMeta.notes,
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
              )
            }
          }
          item {
            SectionCard {
              Text("مراجع پایه برای راستی‌آزمایی بالینی", style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.primary)
              Text(
                text = "منابع علمی این بخش معرفی شده‌اند؛ تأیید موردی هر متن و نسخه آن باید همراه تاریخ، نام بازبین و شواهد ثبت شود.",
                style = MaterialTheme.typography.bodySmall,
              )
              sources.forEach { src ->
                HorizontalDivider(color = MaterialTheme.colorScheme.outline)
                Text("${src.publisher} — ${src.title}", style = MaterialTheme.typography.titleSmall)
                Text(src.publishedOrUpdated, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                LtrText(text = src.url)
              }
            }
          }
          item {
            SectionCard {
              Text("چک‌لیست بازبینی علمی محتوا", style = MaterialTheme.typography.titleMedium)
              listOf(
                "تناسب منبع با پرسش و سن کودک",
                "شفافیت قدرت شواهد و منع مصرف‌ها",
                "وجود علائم هشدار (Red Flags) پیش از توصیه مراقبت خانگی",
                "وضوح فارسی بدون جمله‌بندی گمراه‌کننده",
                "تعیین تاریخ بازبینی بعدی و بومی‌سازی برای داروهای ایران",
                "ثبت امضای علمی موردی، نسخه محتوا و تاریخ تأیید در دفتر بازبینی",
              ).forEach { Text("• $it", style = MaterialTheme.typography.bodySmall) }
            }
          }
        }

        "privacy" -> {
          item {
            SectionCard {
              Text("حریم خصوصی و کنترل‌های امنیتی برنامه", style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.primary)
              Text("• هیچ ردیاب تبلیغاتی، SDK تبلیغ یا پروفایل‌سازی تجاری برای کودک در اپلیکیشن وجود ندارد.", style = MaterialTheme.typography.bodyMedium)
              Text("• همگام‌سازی ابری پرونده کودک، تب، دوز دارو، واکسن‌ها و مشاوره‌ها با ورود گوگل (Credential Manager) و قواعد ایزوله به ازای هر کاربر محافظت می‌شود.", style = MaterialTheme.typography.bodyMedium)
              Text("• App Check و کنترل دسترسی در کد پیش‌بینی شده‌اند، اما پیکربندی عملیاتی باید جداگانه راستی‌آزمایی شود. حذف پروفایل ابری، سوابق دیگر را حذف نمی‌کند؛ پاک‌سازی کامل دستگاه از صفحه پرونده کودک قابل انجام است.", style = MaterialTheme.typography.bodyMedium)
            }
          }
        }

        else -> {
          item {
            SectionCard {
              Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                ManoPoseAvatar(pose = MascotPose.EXPLAIN, size = 60.dp)
                Column(modifier = Modifier.weight(1f)) {
                  Text("هویت مانو کید (MANO Kid)", style = MaterialTheme.typography.titleMedium)
                  Text("همراه علمی، آرام و قابل‌اعتماد برای مادران و کودکان فارسی‌زبان", style = MaterialTheme.typography.bodySmall)
                }
              }
              Text(
                text = "مانو کید جایگزین پزشک یا داروساز نیست و تشخیص صادر نمی‌کند. هدف مانو کید کمک به مادران و والدین برای درک نشانه‌های شایع، شناخت به‌موقع علائم خطر، استفاده ایمن‌تر از داروها با سرنگ mL و ارتباط شفاف با داروساز است.",
                style = MaterialTheme.typography.bodyMedium,
              )
              Text(
                text = "تمام توضیحات روش ارزیابی علمی، منابع مرجع و دیدگاه خانواده‌ها برای حفظ آرامش صفحه اول در این بخش قرار داده شده است. محتوای علمی مانو کید بدون تبلیغات است و دسترسی به راهنماهای ایمنی هرگز وابسته به پرداخت نیست.",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
              )
              Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
              ) {
                LtrText(text = "manokid.ir | manokid.com")
                TextButton(
                  onClick = { activeTab = "domain" },
                  modifier = Modifier.minimumInteractiveComponentSize(),
                ) {
                  Text("مدیریت اتصال دامنه")
                }
              }
            }
          }
          item {
            SectionCard {
              Text("اصول طراحی مراقبت‌محور برای آرامش مادر", style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.primary)
              Text("• نمایش خطرات فوری پیش از هر توصیه مراقبت خانگی", style = MaterialTheme.typography.bodySmall)
              Text("• دسترسی تک‌ضرب به مشاوره داروساز تاییدشده و پیگیری پاسخ", style = MaterialTheme.typography.bodySmall)
              Text("• تفکیک غلظت قطره و شربت کودک با خط‌کش دقیق سرنگ mL", style = MaterialTheme.typography.bodySmall)
            }
          }
        }
      }
    }
  }
}
