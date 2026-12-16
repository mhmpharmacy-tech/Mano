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
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.KeyboardArrowLeft
import androidx.compose.material.icons.automirrored.rounded.OpenInNew
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.ChildCare
import androidx.compose.material.icons.rounded.CloudDone
import androidx.compose.material.icons.rounded.ContentCopy
import androidx.compose.material.icons.rounded.DeviceThermostat
import androidx.compose.material.icons.rounded.Edit
import androidx.compose.material.icons.rounded.ErrorOutline
import androidx.compose.material.icons.rounded.EventNote
import androidx.compose.material.icons.rounded.ExpandLess
import androidx.compose.material.icons.rounded.ExpandMore
import androidx.compose.material.icons.rounded.Language
import androidx.compose.material.icons.rounded.Link
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material.icons.rounded.Medication
import androidx.compose.material.icons.rounded.NoteAdd
import androidx.compose.material.icons.rounded.Print
import androidx.compose.material.icons.rounded.Scale
import androidx.compose.material.icons.rounded.Speed
import androidx.compose.material.icons.rounded.Straighten
import androidx.compose.material.icons.rounded.Tune
import androidx.compose.material.icons.rounded.Vaccines
import androidx.compose.material.icons.rounded.VerifiedUser
import androidx.compose.material.icons.rounded.Vibration
import androidx.compose.material.icons.rounded.WarningAmber
import androidx.compose.material3.Checkbox
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.VerticalDivider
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
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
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
import com.example.domain.model.PreviousCare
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
import com.example.domain.util.FeverDoseTimelineSnapshot
import com.example.domain.util.G6pdHouseholdAuditEngine
import com.example.domain.util.ManoBackupSummary
import com.example.domain.util.ManoDomainLinks
import com.example.domain.util.ManoLocalBackupEngine
import com.example.domain.util.ManoLocalBackupSnapshot
import com.example.domain.util.PersianNormalizer
import com.example.domain.util.TimelineDosePoint
import com.example.domain.util.TimelineTempPoint
import com.example.domain.util.LiquidDoseVisualizerEngine
import com.example.domain.util.VaccinationScheduleEngine
import com.example.ui.components.G6pdActiveShieldEngine
import com.example.ui.components.G6pdAuditSeverity
import com.example.ui.components.G6pdHouseholdAuditModal
import com.example.ui.components.G6pdQuickCheckModal
import com.example.ui.components.HeroG6pdShieldStrip
import com.example.ui.components.HomeMedicineCabinetEngine
import com.example.ui.components.ManoButton
import com.example.ui.components.ManoButtonVariant
import com.example.ui.components.ManoCarePageIntro
import com.example.ui.components.PharmacyClinicSummaryCard
import com.example.ui.components.AlertSeverity
import com.example.ui.components.ConsentBox
import com.example.ui.components.LtrText
import com.example.ui.components.ManoComponentDefaults
import com.example.ui.components.ManoDialog
import com.example.ui.components.ManoIconButton
import com.example.ui.components.ManoInput
import com.example.ui.components.ManoPoseAvatar
import com.example.ui.components.ProgressTimeline
import com.example.ui.components.SectionCard
import com.example.ui.components.SeverityAlert
import com.example.ui.components.SourceBadge
import com.example.ui.components.SymptomChip
import com.example.ui.auth.CloudSyncAuthCard
import com.example.ui.theme.AquaSurface
import com.example.ui.theme.LocalManoDarkTheme
import com.example.ui.theme.ManoColorFamily
import com.example.ui.components.ManoIconScale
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
  atlasProductKey: String? = null,
  onShowFeedback: (String) -> Unit = {},
  pendingOfflineConsultationsCount: Int = 0,
  isSyncingOfflineQueue: Boolean = false,
  onRetryOfflineSync: () -> Unit = {},
  onOpenCareCards: () -> Unit = {},
  onOpenPharmacistPortal: () -> Unit = {},
  onOpenVisitSheet: () -> Unit = {},
) {
  val atlasAssets = LocalContext.current.assets
  val atlasName by androidx.compose.runtime.produceState<String?>(null, atlasProductKey, atlasAssets) {
    value = kotlinx.coroutines.withContext(kotlinx.coroutines.Dispatchers.IO) {
      resolveNativeAtlasName(atlasProductKey) { path -> atlasAssets.open(path).bufferedReader().use { it.readText() } }
    }
  }
  if (BuildConfig.CARE_REVIEW_BUILD) {
    PrivateCareReviewScreen(PrivateCareDestination.DESK, atlasProductKey = atlasProductKey?.takeIf { atlasName != null })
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

        if (atlasName != null) {
          Text("محصول انتخاب‌شده از اطلس: " + atlasName, style = MaterialTheme.typography.bodySmall)
          ManoButton(text = "افزودن مشخصات محصول به پیش‌نویس", enabled = state.questionText.isBlank(), onClick = { atlasName?.let { onConsentChange(false); onQuestionChange(nativeAtlasQuestion(it)) } }, variant = ManoButtonVariant.Outlined)
          if (state.questionText.isNotBlank()) Text("برای حفظ متن قبلی، ابتدا آن را بررسی یا ویرایش کنید. پیش‌نویس موجود جایگزین نمی‌شود.", style = MaterialTheme.typography.bodySmall)
        }
        ManoInput(
          value = state.questionText,
          onValueChange = onQuestionChange,
          label = "شرح پرسش غیرتشخیصی (لطفاً اطلاعات هویتی واقعی وارد نکنید)",
          singleLine = false,
          inputModifier = Modifier.heightIn(min = 96.dp),
          testTag = "ask_pharmacist_question_input",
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
        ManoButton(
          text = when {
            isSubmitting -> "در حال بررسی تریاژ و ثبت..."
            currentUser == null -> "ذخیره روی این دستگاه"
            canSubmitOfflineFallback -> "ذخیره در صف ارسال آفلاین"
            else -> "ارسال به داروخانه"
          },
          onClick = onSubmit,
          variant = ManoButtonVariant.Primary,
          enabled = !isSubmitting && (currentUser == null || selectedPharmacyId != null || canSubmitOfflineFallback),
          loading = isSubmitting,
          fullWidth = true,
          testTag = "ask_pharmacist_submit",
        )
        if (currentUser != null && pendingOfflineConsultationsCount > 0) {
          Surface(
            color = manoTintedSurface(CautionSurface, DarkGold, lightAlpha = 1f, darkAlpha = 0.18f),
            shape = ManoComponentDefaults.ButtonShape,
            border = BorderStroke(1.dp, manoSemanticAccent(CautionAmber, DarkGold).copy(alpha = 0.45f)),
            modifier = Modifier.fillMaxWidth().testTag("ask_offline_queue_banner"),
          ) {
            Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
              Text(
                text = "$pendingOfflineConsultationsCount پرسش در صف ارسال آفلاین ذخیره شده است.",
                style = MaterialTheme.typography.labelLarge,
                fontWeight = FontWeight.Bold,
              )
              ManoButton(
                text = if (isSyncingOfflineQueue) "در حال همگام‌سازی..." else "همگام‌سازی و ارسال با اینترنت",
                onClick = onRetryOfflineSync,
                variant = ManoButtonVariant.Secondary,
                enabled = !isSyncingOfflineQueue,
                loading = isSyncingOfflineQueue,
                fullWidth = true,
                testTag = "ask_retry_sync_btn",
              )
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
                ManoButton(
                  text = "کپی خلاصه مشاوره و برنامه پیگیری",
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
                  variant = ManoButtonVariant.Secondary,
                  leadingIcon = Icons.Rounded.ContentCopy,
                  fullWidth = true,
                  testTag = "followup_copy_btn_${req.id}",
                )
              }
            }
          }
          if (req.status != ConsultationStatus.REVIEWED) {
            ManoButton(
              text = "استعلام آخرین وضعیت از سرور",
              onClick = { onAdvanceStatus(req.id, req.status) },
              variant = ManoButtonVariant.Secondary,
              testTag = "ask_pharmacist_refresh_${req.id}",
            )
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
                      modifier = Modifier.size(ManoIconScale.Xs),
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
          ManoButton(
            text = "برگه قابل چاپ ویزیت (نشان G6PD و حساسیت)",
            onClick = onOpenVisitSheet,
            variant = ManoButtonVariant.Secondary,
            leadingIcon = Icons.Rounded.Print,
            fullWidth = true,
            testTag = "ask_pharmacist_open_visit_sheet_btn",
          )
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
            ManoButton(
              text = "ورود به پرتال اختصاصی داروسازان",
              onClick = onOpenPharmacistPortal,
              variant = ManoButtonVariant.Secondary,
              leadingIcon = Icons.Rounded.VerifiedUser,
              fullWidth = true,
              testTag = "open_pharmacist_portal_btn",
            )
          }
        }
      }
    }
  }
}

private val CHILD_AGE_MONTH_PRESETS = listOf(2, 6, 12, 18, 24, 36, 60)
private const val NO_ALLERGY_LABEL_FA = "فاقد حساسیت دارویی"
private val CHILD_ALLERGY_QUICK_CHIPS =
  listOf(
    "پنی‌سیلین / آموکسی‌سیلین",
    "ایبوپروفن (NSAID)",
    "کوتریموکسازول / سولفا",
    "فاویسم (G6PD)",
    "پروتئین شیر گاو",
    NO_ALLERGY_LABEL_FA,
  )
private const val NO_HISTORY_LABEL_FA = "بدون سابقه بیماری خاص"
private val CHILD_PAST_HISTORY_QUICK_CHIPS =
  listOf(
    "تشنج تب‌دار قبلی",
    "آسم یا خس‌خس مکرر",
    "فاویسم (G6PD)",
    "ریفلاکس / گوارشی",
    "بیماری کلیوی یا کبدی",
    "کم‌خونی / تالاسمی",
    "تولد نارس",
    NO_HISTORY_LABEL_FA,
  )

private fun splitChildTagsFa(raw: String): List<String> =
  raw.split('،', ',', '\n').map { it.trim() }.filter { it.isNotEmpty() }

private fun toggleChildProfileTagFa(current: String, tag: String, noneLabel: String): String {
  val tokens = splitChildTagsFa(current)
  if (tag == noneLabel) {
    return if (tokens.size == 1 && tokens.first() == noneLabel) "" else noneLabel
  }
  val active = tokens.filter { it != noneLabel }
  val updated = if (tag in active) active.filter { it != tag } else active + tag
  return updated.joinToString("، ")
}

private fun childAgeBandFromMonths(months: Int): AgeBand =
  when {
    months < 3 -> AgeBand.NEWBORN
    months < 12 -> AgeBand.INFANT_3_12M
    months < 36 -> AgeBand.TODDLER_1_3Y
    months < 72 -> AgeBand.PRESCHOOL_3_6Y
    else -> AgeBand.SCHOOL_6_PLUS
  }

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun MyChildScreen(
  profile: ChildProfileDemo?,
  exportedJson: String?,
  onSaveProfile: (String, String, AgeBand, String, String, String, String, Boolean, String) -> Unit,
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
  onOpenMedicines: () -> Unit = {},
  onOpenEmergency: (() -> Unit)? = null,
  latestParentNoteTitleFa: String? = null,
  latestParentNoteBodyFa: String? = null,
  latestParentNoteDateFa: String? = null,
  onSaveParentNote: ((String, String) -> Unit)? = null,
  onOpenVisitSheet: () -> Unit = {},
  g6pdShieldEnabled: Boolean? = null,
  treatmentPlanMedNamesFa: List<String> = emptyList(),
  onToggleG6pdShield: ((Boolean) -> Unit)? = null,
  timelineSnapshot: FeverDoseTimelineSnapshot =
    FeverDoseTimelineEngine.buildSnapshot(emptyList(), emptyList(), emptyList(), emptyList()),
  previousCare: PreviousCare? = null,
  onContinueCare: (PreviousCare) -> Unit = {},
  onOpenFeverTimeline: () -> Unit = onOpenMedicines,
  vaccineBadgeLabelFa: String = "",
) {
  if (BuildConfig.CARE_REVIEW_BUILD) {
    PrivateCareReviewScreen(PrivateCareDestination.PROFILE)
    return
  }
  val context = LocalContext.current
  val isDark = LocalManoDarkTheme.current
  val backupScope = rememberCoroutineScope()
  val listState = rememberLazyListState()
  var alias by remember(profile) { mutableStateOf(profile?.aliasFa ?: "") }
  var birthOrAge by remember(profile) { mutableStateOf(profile?.birthDateOrAgeFa ?: "") }
  var ageBand by remember(profile) { mutableStateOf(profile?.ageBand ?: AgeBand.TODDLER_1_3Y) }
  var weightKg by remember(profile) { mutableStateOf(profile?.weightKgText ?: "") }
  var weightDate by remember(profile) { mutableStateOf(profile?.weightDateFa ?: "") }
  var allergies by remember(profile) { mutableStateOf(profile?.allergiesFa ?: "") }
  var currentMeds by remember(profile) { mutableStateOf(profile?.currentMedsFa ?: "") }
  var pastMedicalHistory by remember(profile) { mutableStateOf(profile?.pastMedicalHistoryFa ?: "") }
  var consent by remember(profile) { mutableStateOf(profile?.consentGranted ?: false) }
  var weightErrorFa by remember(profile) { mutableStateOf<String?>(null) }
  var birthOrAgeErrorFa by remember(profile) { mutableStateOf<String?>(null) }
  var showProfileDeleteConfirmation by remember { mutableStateOf(false) }
  var showLocalEraseConfirmation by remember { mutableStateOf(false) }
  var showArchiveDetails by remember { mutableStateOf(false) }
  var noteComposerOpen by remember { mutableStateOf(false) }
  var parentNoteTitleFa by remember { mutableStateOf("") }
  var parentNoteBodyFa by remember { mutableStateOf("") }

  // Relocated G6PD Favism Safety Shield & Household Audit state
  var showG6pdModal by remember { mutableStateOf(false) }
  var showHouseholdAuditModal by remember { mutableStateOf(false) }
  var localG6pdEnabled by remember { mutableStateOf(G6pdActiveShieldEngine.isEnabled(context)) }
  val effectiveG6pdEnabled = g6pdShieldEnabled ?: localG6pdEnabled
  val handleToggleG6pd: (Boolean) -> Unit = { next ->
    localG6pdEnabled = next
    G6pdActiveShieldEngine.setEnabled(context, next)
    onToggleG6pdShield?.invoke(next)
  }
  var householdAuditStates by remember { mutableStateOf(G6pdHouseholdAuditEngine.loadAuditStates(context)) }
  val homeReadinessSummary = remember(householdAuditStates) {
    G6pdHouseholdAuditEngine.evaluateReadiness(householdAuditStates)
  }
  val profileG6pdHint = remember(profile?.allergiesFa, profile?.pastMedicalHistoryFa, profile?.currentMedsFa) {
    G6pdActiveShieldEngine.detectProfileG6pdHint(
      listOfNotNull(profile?.allergiesFa, profile?.pastMedicalHistoryFa).joinToString(" "),
      profile?.currentMedsFa,
    )
  }
  val flaggedSavedG6pdCount = remember(effectiveG6pdEnabled, profile?.currentMedsFa, treatmentPlanMedNamesFa) {
    if (!effectiveG6pdEnabled) {
      0
    } else {
      val cabinetItems = HomeMedicineCabinetEngine.loadFromPreferences(context)
      G6pdActiveShieldEngine.auditSavedMedications(
        cabinetItems = cabinetItems,
        treatmentPlanMedNamesFa = treatmentPlanMedNamesFa,
        currentMedsFa = profile?.currentMedsFa,
      ).count { it.severity == G6pdAuditSeverity.CRITICAL || it.severity == G6pdAuditSeverity.CAUTION }
    }
  }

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
    ManoDialog(
      title = "تأیید حذف پروفایل کودک",
      onDismissRequest = { showProfileDeleteConfirmation = false },
      confirmLabel = "حذف فقط پروفایل",
      onConfirm = { showProfileDeleteConfirmation = false; onDeleteProfile() },
      dismissLabel = "انصراف",
      destructive = true,
      confirmTestTag = "confirm_profile_delete_btn",
      testTag = "profile_delete_dialog",
    ) {
      Text(
        text = if (currentUser != null) {
          "فقط پروفایل کودک از حساب ابری حذف می‌شود. سوابق تب، دارو، واکسن، مشاوره و اسناد داروساز با این دکمه پاک نمی‌شوند."
        } else {
          "فقط اطلاعات پروفایل و اندازه‌گیری‌های پایه این دستگاه پاک می‌شود. سوابق دیگر با این دکمه حذف نمی‌شوند."
        },
        style = MaterialTheme.typography.bodySmall,
      )
    }
  }
  if (backupDialogMode != null) {
    val isExportMode = backupDialogMode == "export"
    val backupConfirmLabel =
      when {
        isExportMode -> if (backupBusy) "در حال رمزگذاری..." else "ادامه و انتخاب محل ذخیره"
        importedCandidate == null -> if (backupBusy) "در حال رمزگشایی..." else "رمزگشایی و بررسی فایل"
        else -> "تایید و جایگزینی اطلاعات دستگاه"
      }
    val backupConfirmEnabled =
      when {
        isExportMode -> !backupBusy
        importedCandidate == null -> !backupBusy && !importedFileRawJson.isNullOrBlank()
        else -> !backupBusy && backupReplaceConfirmed
      }
    val backupConfirmTestTag =
      when {
        isExportMode -> "android_backup_dialog_export_confirm_btn"
        importedCandidate == null -> "android_backup_inspect_btn"
        else -> "android_backup_restore_btn"
      }
    ManoDialog(
      title = if (isExportMode) "ساخت فایل پشتیبان رمزدار" else "بازخوانی و بازیابی پشتیبان رمزدار",
      onDismissRequest = { if (!backupBusy) resetBackupDialogState() },
      confirmLabel = backupConfirmLabel,
      onConfirm = {
        when {
          isExportMode -> {
            val valid = ManoLocalBackupEngine.validatePassphrase(backupPassphrase)
            if (valid.isFailure) {
              backupErrorFa = valid.exceptionOrNull()?.message
              return@ManoDialog
            }
            if (backupPassphrase != backupPassphraseConfirm) {
              backupErrorFa = "رمز عبور و تکرار آن یکسان نیستند."
              return@ManoDialog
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
          }
          importedCandidate == null -> {
            val raw = importedFileRawJson ?: return@ManoDialog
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
          }
          else -> {
            val prepared = importedCandidate?.first ?: return@ManoDialog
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
          }
        }
      },
      dismissLabel = "انصراف",
      confirmEnabled = backupConfirmEnabled,
      confirmLoading = backupBusy,
      dismissEnabled = !backupBusy,
      confirmTestTag = backupConfirmTestTag,
      testTag = "android_backup_dialog",
    ) {
      if (isExportMode) {
        Text(
          text = "اطلاعات دستگاه با AES-256-GCM رمزگذاری می‌شود. رمز عبور ذخیره یا بازیابی نمی‌شود؛ آن را در مکان امن یادداشت کنید.",
          style = MaterialTheme.typography.bodySmall,
        )
        ManoInput(
          value = backupPassphrase,
          onValueChange = { backupPassphrase = it; backupErrorFa = null },
          label = "رمز عبور پشتیبان (حداقل ۱۲ نویسه)",
          forceLtrValue = true,
          visualTransformation = PasswordVisualTransformation(),
          keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password),
          testTag = "android_backup_passphrase_input",
        )
        ManoInput(
          value = backupPassphraseConfirm,
          onValueChange = { backupPassphraseConfirm = it; backupErrorFa = null },
          label = "تکرار رمز عبور",
          forceLtrValue = true,
          visualTransformation = PasswordVisualTransformation(),
          keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password),
          testTag = "android_backup_passphrase_confirm_input",
        )
      } else {
        val candidate = importedCandidate
        if (candidate == null) {
          Text(
            text = "فایل انتخاب شد. برای مشاهده خلاصه و بررسی صحت فایل، رمز عبور پشتیبان را وارد کنید.",
            style = MaterialTheme.typography.bodySmall,
          )
          ManoInput(
            value = backupPassphrase,
            onValueChange = { backupPassphrase = it; backupErrorFa = null },
            label = "رمز عبور پشتیبان",
            forceLtrValue = true,
            visualTransformation = PasswordVisualTransformation(),
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password),
            testTag = "android_backup_import_passphrase_input",
          )
        } else {
          val summary = candidate.second
          Surface(
            color = manoTintedSurface(AquaSurface, DarkSky, lightAlpha = 0.7f, darkAlpha = 0.2f),
            shape = ManoComponentDefaults.ButtonShape,
            border = BorderStroke(1.dp, manoBorderColor()),
            modifier = Modifier.fillMaxWidth().testTag("android_backup_review"),
          ) {
            Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
              Text("خلاصه فایل رمزگشایی‌شده", style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold)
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
  }

  if (showLocalEraseConfirmation) {
    ManoDialog(
      title = "پاک‌سازی داده‌های آفلاین مانو",
      onDismissRequest = { showLocalEraseConfirmation = false },
      confirmLabel = "پاک‌سازی داده‌های آفلاین",
      onConfirm = { showLocalEraseConfirmation = false; onEraseLocalData() },
      dismissLabel = "انصراف",
      destructive = true,
      confirmTestTag = "confirm_local_health_erase_btn",
      testTag = "local_erase_dialog",
    ) {
      Text(
        text = "اطلاعات آفلاین مانو (DataStore) برای همه حساب‌های استفاده‌شده در این دستگاه و خلاصه ویجت پاک می‌شوند؛ یادآور واکسن غیرفعال می‌شود. کش داخلی Firebase ممکن است باقی بماند و اطلاعات ابری در صورت ورود دوباره همگام شوند. برای پاک‌سازی کامل فضای ذخیره‌سازی اپ پس از خروج از حساب، از تنظیمات Android > برنامه‌ها > Manokid > فضای ذخیره‌سازی > پاک کردن داده‌ها استفاده کنید. پرونده ابری حذف نمی‌شود.",
        style = MaterialTheme.typography.bodySmall,
      )
    }
  }

  Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.TopCenter) {
    LazyColumn(
      state = listState,
      modifier = Modifier.fillMaxSize().widthIn(max = 840.dp).imePadding().testTag("my_child_list"),
      contentPadding = ManoTheme.spacing.screenContentPadding,
      verticalArrangement = Arrangement.spacedBy(ManoTheme.spacing.sectionGap),
    ) {
      item {
        ManoCarePageIntro(
          titleFa = "پرونده کودک",
          descriptionFa = "اطلاعات خصوصی، سوابق و وضعیت همگام‌سازی؛ بدون تصویر اجباری کودک. نمای یکپارچه داروها، واکسن‌ها و یادداشت‌های مراقبت.",
          icon = Icons.Rounded.VerifiedUser,
          accent = ManoTheme.colors.lavender.accent,
          modifier = Modifier.testTag("care_child_record_intro"),
          withMascot = false,
        )
      }

      // 1. Child Snapshot Overview Card (item index 1)
      item {
        val displayAlias = profile?.aliasFa?.trim()?.takeIf { it.isNotEmpty() } ?: "کودک من"
        val ageDisplayFa =
          when {
            profile?.birthDateOrAgeFa?.isNotBlank() == true ->
              PersianNormalizer.toPersianDigits(profile.birthDateOrAgeFa.trim())
            profile?.ageBand != null -> profile.ageBand.labelFa
            else -> "سن ثبت نشده"
          }
        val weightDisplayFa =
          profile?.weightKgText?.trim()?.takeIf { it.isNotEmpty() }?.let {
            "${PersianNormalizer.toPersianDigits(it)} کیلوگرم"
          } ?: "ثبت نشده"
        val heightDisplayFa =
          childHeightCmText.trim().takeIf { it.isNotEmpty() }?.let {
            "${PersianNormalizer.toPersianDigits(it)} سانتی‌متر"
          } ?: "ثبت نشده"
        val allergyDisplayFa =
          profile?.allergiesFa?.trim()?.takeIf { it.isNotEmpty() } ?: "ثبت نشده"

        SectionCard(modifier = Modifier.testTag("child_profile_overview_card")) {
          Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(12.dp),
          ) {
            Box(
              modifier =
                Modifier
                  .size(ManoIconScale.MedallionXl)
                  .clip(CircleShape)
                  .background(ManoTheme.colors.sage.container),
              contentAlignment = Alignment.Center,
            ) {
              Icon(
                imageVector = Icons.Rounded.ChildCare,
                contentDescription = null,
                tint = ManoTheme.colors.sage.accent,
                modifier = Modifier.size(ManoIconScale.Xl),
              )
            }
            Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
              Text(
                text = displayAlias,
                style = MaterialTheme.typography.titleMedium,
                fontWeight = FontWeight.ExtraBold,
                color = ManoTheme.colors.ink,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
              )
              Text(
                text = ageDisplayFa,
                style = MaterialTheme.typography.bodySmall,
                color = ManoTheme.colors.muted,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
              )
            }
            Surface(
              onClick = { backupScope.launch { listState.animateScrollToItem(8) } },
              color = ManoTheme.colors.sage.container,
              shape = RoundedCornerShape(50),
              shadowElevation = 0.dp,
              modifier = Modifier.minimumInteractiveComponentSize().testTag("child_overview_edit_btn"),
            ) {
              Row(
                modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(5.dp),
              ) {
                Icon(
                  imageVector = Icons.Rounded.Edit,
                  contentDescription = null,
                  tint = ManoTheme.colors.sage.accentInk,
                  modifier = Modifier.size(ManoIconScale.Xs),
                )
                Text(
                  text = "ویرایش پروفایل",
                  style = MaterialTheme.typography.labelMedium,
                  fontWeight = FontWeight.Bold,
                  color = ManoTheme.colors.sage.accentInk,
                )
              }
            }
          }

          Surface(
            color = ManoTheme.colors.elevated,
            shape = RoundedCornerShape(16.dp),
            shadowElevation = 0.dp,
            modifier = Modifier.fillMaxWidth(),
          ) {
            Row(
              modifier = Modifier.fillMaxWidth().height(IntrinsicSize.Min).padding(vertical = 10.dp),
              verticalAlignment = Alignment.CenterVertically,
            ) {
              ChildOverviewMetricColumn(
                labelFa = "وزن",
                valueFa = weightDisplayFa,
                icon = Icons.Rounded.Scale,
                accentColor = ManoTheme.colors.sage.accent,
                modifier = Modifier.weight(1f),
              )
              VerticalDivider(color = manoBorderColor())
              ChildOverviewMetricColumn(
                labelFa = "قد",
                valueFa = heightDisplayFa,
                icon = Icons.Rounded.Straighten,
                accentColor = ManoTheme.colors.sky.accent,
                modifier = Modifier.weight(1f),
              )
              VerticalDivider(color = manoBorderColor())
              ChildOverviewMetricColumn(
                labelFa = "حساسیت",
                valueFa = allergyDisplayFa,
                icon = Icons.Rounded.WarningAmber,
                accentColor = ManoTheme.colors.coral.accent,
                modifier = Modifier.weight(1f),
              )
            }
          }

          ManoButton(
            text = "برگه قابل چاپ ویزیت پزشک (G6PD و حساسیت)",
            onClick = onOpenVisitSheet,
            variant = ManoButtonVariant.Primary,
            leadingIcon = Icons.Rounded.Print,
            fullWidth = true,
            testTag = "child_open_visit_sheet_btn",
          )
        }
      }

      // 1b. Relocated G6PD Favism Safety Hub (Toggle + Drug Check + Home & Food Audit)
      item(key = "child_g6pd_safety_hub") {
        Box(modifier = Modifier.fillMaxWidth().testTag("child_g6pd_safety_hub")) {
          HeroG6pdShieldStrip(
            shieldEnabled = effectiveG6pdEnabled,
            profileHintDetected = profileG6pdHint,
            flaggedSavedCount = flaggedSavedG6pdCount,
            isDark = isDark,
            onToggleShield = handleToggleG6pd,
            onOpenQuickCheck = { showG6pdModal = true },
            homeReadinessSummary = homeReadinessSummary,
            onOpenHouseholdAudit = { showHouseholdAuditModal = true },
          )
        }
      }

      // 2. 2x2 Quick Care Hub (item index 3)
      item {
        val medsSubtitle =
          if (treatmentPlanMedCount > 0) {
            "${PersianNormalizer.toPersianDigits(treatmentPlanMedCount.toString())} داروی فعال"
          } else {
            "داروها و یادآورها"
          }
        val allergySubtitle =
          profile?.allergiesFa?.trim()?.takeIf { it.isNotEmpty() } ?: "بررسی فوری دارو و فاویسم"
        val visitsSubtitle =
          "${PersianNormalizer.toPersianDigits(savedVisitDraftsCount.toString())} پیش‌نویس و رشد"

        Column(
          modifier = Modifier.fillMaxWidth().testTag("child_quick_hub"),
          verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
          Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(10.dp),
          ) {
            ChildQuickHubTile(
              titleFa = "داروها و برنامه درمانی",
              subtitleFa = medsSubtitle,
              icon = Icons.Rounded.Medication,
              family = ManoTheme.colors.sage,
              onClick = onOpenTreatmentPlan,
              modifier = Modifier.weight(1f).testTag("child_hub_meds"),
            )
            ChildQuickHubTile(
              titleFa = "آلرژی‌ها و فاویسم",
              subtitleFa = allergySubtitle,
              icon = Icons.Rounded.WarningAmber,
              family = ManoTheme.colors.coral,
              onClick = { showG6pdModal = true },
              modifier = Modifier.weight(1f).testTag("child_hub_allergies"),
            )
          }
          Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(10.dp),
          ) {
            ChildQuickHubTile(
              titleFa = "واکسن‌ها",
              subtitleFa = vaccineBadgeLabelFa.ifBlank { "تقویم واکسیناسیون" },
              icon = Icons.Rounded.Vaccines,
              family = ManoTheme.colors.sky,
              onClick = onOpenVaccinesSchedule,
              modifier = Modifier.weight(1f).testTag("child_hub_vaccines"),
            )
            ChildQuickHubTile(
              titleFa = "رشد و سوابق ویزیت",
              subtitleFa = visitsSubtitle,
              icon = Icons.Rounded.EventNote,
              family = ManoTheme.colors.lavender,
              onClick = onOpenGrowthTracker,
              modifier = Modifier.weight(1f).testTag("child_hub_visits_growth"),
            )
          }
        }
      }

      // 3. Compact Emergency Vital Info Bar (item index 3)
      item {
        val emergencySubtitle =
          profile?.allergiesFa?.trim()?.takeIf { it.isNotEmpty() }?.let {
            "حساسیت ثبت‌شده: $it · مشاهده راهنمای اورژانس ۱۱۵"
          } ?: "کپی مشخصات فوری کودک و راهنمای شرایط اورژانسی ۱۱۵"

        Surface(
          onClick = { onOpenEmergency?.invoke() ?: onOpenFeverCalculator() },
          color = ManoTheme.colors.coral.container,
          shape = RoundedCornerShape(18.dp),
          border = BorderStroke(1.dp, ManoTheme.colors.coral.border),
          shadowElevation = 0.dp,
          modifier = Modifier.fillMaxWidth().minimumInteractiveComponentSize().testTag("child_emergency_info_bar"),
        ) {
          Row(
            modifier = Modifier.fillMaxWidth().padding(horizontal = 14.dp, vertical = 12.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(12.dp),
          ) {
            Box(
              modifier =
                Modifier
                  .size(40.dp)
                  .clip(RoundedCornerShape(12.dp))
                  .background(ManoTheme.colors.card),
              contentAlignment = Alignment.Center,
            ) {
              Icon(
                imageVector = Icons.Rounded.WarningAmber,
                contentDescription = null,
                tint = ManoTheme.colors.coral.accent,
                modifier = Modifier.size(22.dp),
              )
            }
            Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
              Text(
                text = "اطلاعات اضطراری و نکات حیاتی",
                style = MaterialTheme.typography.titleSmall,
                fontWeight = FontWeight.ExtraBold,
                color = ManoTheme.colors.coral.accentInk,
              )
              Text(
                text = emergencySubtitle,
                style = MaterialTheme.typography.bodySmall,
                color = ManoTheme.colors.ink,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
              )
            }
            Icon(
              imageVector = Icons.AutoMirrored.Rounded.KeyboardArrowLeft,
              contentDescription = null,
              tint = ManoTheme.colors.coral.accent,
              modifier = Modifier.size(20.dp),
            )
          }
        }
      }

      // 4. Parent Quick Notes Card (item index 4)
      item {
        SectionCard(modifier = Modifier.testTag("child_parent_notes_card")) {
          Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(10.dp),
          ) {
            Box(
              modifier =
                Modifier
                  .size(ManoIconScale.MedallionMd)
                  .clip(CircleShape)
                  .background(ManoTheme.colors.olive.container),
              contentAlignment = Alignment.Center,
            ) {
              Icon(
                imageVector = Icons.Rounded.NoteAdd,
                contentDescription = null,
                tint = ManoTheme.colors.olive.accent,
                modifier = Modifier.size(ManoIconScale.Md),
              )
            }
            Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
              Text(
                text = "یادداشت والدین",
                style = MaterialTheme.typography.titleSmall,
                fontWeight = FontWeight.ExtraBold,
                color = ManoTheme.colors.ink,
              )
              Text(
                text = "ثبت نکات، تغییرات علائم و یادآوری‌های ویزیت",
                style = MaterialTheme.typography.bodySmall,
                color = ManoTheme.colors.muted,
              )
            }
            Surface(
              onClick = {
                if (onSaveParentNote != null) {
                  noteComposerOpen = !noteComposerOpen
                } else {
                  onOpenVisitDrafts()
                }
              },
              color = ManoTheme.colors.olive.container,
              shape = RoundedCornerShape(50),
              shadowElevation = 0.dp,
              modifier = Modifier.minimumInteractiveComponentSize().testTag("child_parent_note_toggle_btn"),
            ) {
              Row(
                modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(4.dp),
              ) {
                Icon(
                  imageVector = Icons.Rounded.Add,
                  contentDescription = null,
                  tint = ManoTheme.colors.olive.accentInk,
                  modifier = Modifier.size(ManoIconScale.Xs),
                )
                Text(
                  text = if (noteComposerOpen) "بستن" else "ثبت جدید",
                  style = MaterialTheme.typography.labelMedium,
                  fontWeight = FontWeight.Bold,
                  color = ManoTheme.colors.olive.accentInk,
                )
              }
            }
          }

          if (noteComposerOpen && onSaveParentNote != null) {
            Surface(
              color = ManoTheme.colors.elevated,
              shape = RoundedCornerShape(16.dp),
              shadowElevation = 0.dp,
              modifier = Modifier.fillMaxWidth(),
            ) {
              Column(
                modifier = Modifier.padding(12.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
              ) {
                ManoInput(
                  value = parentNoteTitleFa,
                  onValueChange = { parentNoteTitleFa = it },
                  label = "عنوان کوتاه (مثلاً شروع سرفه خفیف)",
                  testTag = "child_parent_note_title_input",
                )
                ManoInput(
                  value = parentNoteBodyFa,
                  onValueChange = { parentNoteBodyFa = it },
                  label = "توضیح مشاهده یا نکته مهم برای پزشک و داروساز",
                  singleLine = false,
                  testTag = "child_parent_note_body_input",
                )
                ManoButton(
                  text = "ذخیره یادداشت در پرونده",
                  onClick = {
                    val cleanBody = parentNoteBodyFa.trim()
                    if (cleanBody.isNotEmpty()) {
                      onSaveParentNote(
                        parentNoteTitleFa.trim().ifEmpty { "یادداشت والدین" },
                        cleanBody,
                      )
                      parentNoteTitleFa = ""
                      parentNoteBodyFa = ""
                      noteComposerOpen = false
                    }
                  },
                  variant = ManoButtonVariant.Primary,
                  enabled = parentNoteBodyFa.trim().isNotEmpty(),
                  fullWidth = true,
                  testTag = "child_parent_note_save_btn",
                )
              }
            }
          }

          Surface(
            color = ManoTheme.colors.elevated,
            shape = RoundedCornerShape(16.dp),
            shadowElevation = 0.dp,
            modifier = Modifier.fillMaxWidth(),
          ) {
            Column(
              modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp),
              verticalArrangement = Arrangement.spacedBy(4.dp),
            ) {
              val hasNote = !latestParentNoteBodyFa.isNullOrBlank() || !latestParentNoteTitleFa.isNullOrBlank()
              if (hasNote) {
                Row(
                  modifier = Modifier.fillMaxWidth(),
                  horizontalArrangement = Arrangement.SpaceBetween,
                  verticalAlignment = Alignment.CenterVertically,
                ) {
                  Text(
                    text = latestParentNoteTitleFa?.takeIf { it.isNotBlank() } ?: "آخرین یادداشت",
                    style = MaterialTheme.typography.labelLarge,
                    fontWeight = FontWeight.Bold,
                    color = ManoTheme.colors.ink,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                    modifier = Modifier.weight(1f),
                  )
                  if (!latestParentNoteDateFa.isNullOrBlank()) {
                    Text(
                      text = latestParentNoteDateFa,
                      style = MaterialTheme.typography.labelSmall,
                      color = ManoTheme.colors.muted,
                    )
                  }
                }
                if (!latestParentNoteBodyFa.isNullOrBlank()) {
                  Text(
                    text = latestParentNoteBodyFa,
                    style = MaterialTheme.typography.bodySmall,
                    color = ManoTheme.colors.muted,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis,
                  )
                }
              } else {
                Text(
                  text = "هنوز یادداشتی ثبت نشده است. با دکمه «ثبت جدید» می‌توانید مشاهدات روزانه کودک را اینجا نگه دارید.",
                  style = MaterialTheme.typography.bodySmall,
                  color = ManoTheme.colors.muted,
                )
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
            ManoButton(
              text = if (showArchiveDetails) "بستن خلاصه ثبت‌ها" else "نمایش خلاصه ثبت‌ها",
              onClick = { showArchiveDetails = !showArchiveDetails },
              variant = ManoButtonVariant.Secondary,
              leadingIcon = if (showArchiveDetails) Icons.Rounded.ExpandLess else Icons.Rounded.ExpandMore,
              contentPadding = PaddingValues(horizontal = 12.dp, vertical = 10.dp),
              testTag = "child_archive_toggle_details_btn",
            )
            ManoButton(
              text = "پیش‌نویس ویزیت",
              onClick = onOpenVisitDrafts,
              variant = ManoButtonVariant.Secondary,
              contentPadding = PaddingValues(horizontal = 12.dp, vertical = 10.dp),
              testTag = "child_archive_open_drafts_btn",
            )
            ManoButton(
              text = "تب و دوز",
              onClick = onOpenFeverCalculator,
              variant = ManoButtonVariant.Secondary,
              contentPadding = PaddingValues(horizontal = 12.dp, vertical = 10.dp),
              testTag = "child_archive_open_fever_btn",
            )
            ManoButton(
              text = "پایش رشد",
              onClick = onOpenGrowthTracker,
              variant = ManoButtonVariant.Secondary,
              contentPadding = PaddingValues(horizontal = 12.dp, vertical = 10.dp),
              testTag = "child_archive_open_growth_btn",
            )
            ManoButton(
              text = "اسکنر بطری",
              onClick = onOpenSyrupScanner,
              variant = ManoButtonVariant.Secondary,
              contentPadding = PaddingValues(horizontal = 12.dp, vertical = 10.dp),
              testTag = "child_archive_open_scanner_btn",
            )
            ManoButton(
              text = "پیگیری و داروساز",
              onClick = onOpenAskPharmacistFollowUp,
              variant = ManoButtonVariant.Secondary,
              contentPadding = PaddingValues(horizontal = 12.dp, vertical = 10.dp),
              testTag = "child_archive_open_followup_btn",
            )
            ManoButton(
              text = "یادآور واکسن",
              onClick = onOpenVaccinesSchedule,
              variant = ManoButtonVariant.Secondary,
              contentPadding = PaddingValues(horizontal = 12.dp, vertical = 10.dp),
              testTag = "child_archive_open_reminders_btn",
            )
            ManoButton(
              text = "کارت‌های مراقبت",
              onClick = onOpenCareCards,
              variant = ManoButtonVariant.Secondary,
              contentPadding = PaddingValues(horizontal = 12.dp, vertical = 10.dp),
              testTag = "child_archive_open_cards_btn",
            )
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

      // Relocated Personal Care Continuity, 24h Fever Timeline & Pharmacy/Clinic Visit Report
      item(key = "child_care_reports_hub") {
        Column(
          modifier = Modifier.fillMaxWidth().testTag("child_care_reports_hub"),
          verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
          if (previousCare != null) {
            Surface(
              onClick = { onContinueCare(previousCare) },
              shape = RoundedCornerShape(18.dp),
              color = ManoTheme.colors.sage.container.copy(alpha = if (isDark) 0.55f else 0.78f),
              border = BorderStroke(0.75.dp, ManoTheme.colors.sage.border.copy(alpha = 0.65f)),
              modifier =
                Modifier
                  .fillMaxWidth()
                  .minimumInteractiveComponentSize()
                  .testTag("profile_continue_care"),
            ) {
              Row(
                modifier = Modifier.fillMaxWidth().padding(horizontal = 14.dp, vertical = 12.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(12.dp),
              ) {
                Box(
                  modifier =
                    Modifier
                      .size(ManoIconScale.MedallionMd)
                      .clip(CircleShape)
                      .background(ManoTheme.colors.card),
                  contentAlignment = Alignment.Center,
                ) {
                  Icon(
                    imageVector = Icons.Rounded.DeviceThermostat,
                    contentDescription = null,
                    tint = ManoTheme.colors.sage.accent,
                    modifier = Modifier.size(ManoIconScale.Md),
                  )
                }
                Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                  Text(
                    text = "ادامه مراقبت قبلی",
                    style = MaterialTheme.typography.titleSmall,
                    fontWeight = FontWeight.Bold,
                    color = ManoTheme.colors.ink,
                  )
                  Text(
                    text = when (previousCare) {
                      is PreviousCare.Temperature ->
                        "آخرین دما: ${measurementNumberFa(previousCare.celsius)} درجه — بازگشت به خط زمانی"
                      is PreviousCare.Growth ->
                        "آخرین پایش رشد: ${previousCare.measurement.summaryFa()}"
                    },
                    style = MaterialTheme.typography.bodySmall,
                    color = ManoTheme.colors.muted,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis,
                  )
                }
                Icon(
                  imageVector = Icons.AutoMirrored.Rounded.KeyboardArrowLeft,
                  contentDescription = null,
                  tint = ManoTheme.colors.sage.accent,
                  modifier = Modifier.size(ManoIconScale.Xs),
                )
              }
            }
          }

          FeverTimelineOverviewCard(
            snapshot = timelineSnapshot,
            onOpenTimeline = onOpenFeverTimeline,
            cardTestTag = "profile_fever_timeline_card",
          )

          PharmacyClinicSummaryCard(
            childProfile = profile,
            timelineSnapshot = timelineSnapshot,
          )
        }
      }

      item {
        val normalizedBirthOrAgeForParse =
          remember(birthOrAge) { birthOrAge.trim().replace("ماهه", "ماه") }
        val parsedExactMonths =
          remember(normalizedBirthOrAgeForParse, parsedBirthEpochMs) {
            LiquidDoseVisualizerEngine.initialAgeMonthsFromProfile(
              profile = null,
              birthDateEpochMs = parsedBirthEpochMs,
            ) ?: LiquidDoseVisualizerEngine.parseAgeMonthsFromText(normalizedBirthOrAgeForParse)
          }
        val allergyTokens = remember(allergies) { splitChildTagsFa(allergies).toSet() }
        val pastHistoryTokens = remember(pastMedicalHistory) { splitChildTagsFa(pastMedicalHistory).toSet() }

        SectionCard(modifier = Modifier.testTag("child_profile_form_card")) {
          Text(
            text = "فرم کامل پرونده پزشکی کودک",
            style = MaterialTheme.typography.titleMedium,
            fontWeight = FontWeight.ExtraBold,
            color = ManoTheme.colors.ink,
          )
          Text(
            text = "ثبت سن دقیق، وزن، حساسیت‌های دارویی و سابقه بیماری‌های قبلی برای محاسبه ایمن دارو و گزارش پزشک",
            style = MaterialTheme.typography.bodySmall,
            color = ManoTheme.colors.muted,
          )
          ManoInput(
            value = alias,
            onValueChange = { alias = it },
            label = "نام مستعار کودک (مثلاً مهراد)",
            testTag = "child_alias_input",
          )
          Text("گروه سنی:", style = MaterialTheme.typography.labelLarge)
          FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            AgeBand.entries.forEach { band ->
              SymptomChip(label = band.labelFa, selected = ageBand == band, onClick = { ageBand = band })
            }
          }
          ManoInput(
            value = birthOrAge,
            onValueChange = { nextValue ->
              birthOrAge = nextValue
              birthOrAgeErrorFa = null
              val nextBirthMs = VaccinationScheduleEngine.parseFlexibleDateToEpochMs(nextValue)
              val nextMonths =
                LiquidDoseVisualizerEngine.initialAgeMonthsFromProfile(
                  profile = null,
                  birthDateEpochMs = nextBirthMs,
                ) ?: LiquidDoseVisualizerEngine.parseAgeMonthsFromText(nextValue.trim().replace("ماهه", "ماه"))
              if (nextMonths != null) {
                ageBand = childAgeBandFromMonths(nextMonths)
              }
            },
            label = "سن دقیق یا تاریخ تولد (مثلاً ۱۴۰۳/۰۵/۱۲ یا ۱۴ ماه)",
            supportingText =
              when {
                parsedBirthEpochMs != null ->
                  "تاریخ تولد معتبر (${VaccinationScheduleEngine.formatPersianDate(parsedBirthEpochMs)}) — معادل ${
                    parsedExactMonths?.let { "${PersianNormalizer.toPersianDigits(it.toString())} ماه" } ?: ""
                  }"
                parsedExactMonths != null ->
                  "سن دقیق محاسبه‌شده: ${PersianNormalizer.toPersianDigits(parsedExactMonths.toString())} ماه (${childAgeBandFromMonths(parsedExactMonths).labelFa})"
                else -> null
              },
            errorText = birthOrAgeErrorFa,
            isSuccess = parsedBirthEpochMs != null || parsedExactMonths != null,
            testTag = "child_birth_or_age_input",
          )
          FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            CHILD_AGE_MONTH_PRESETS.forEach { months ->
              val chipLabel = "${PersianNormalizer.toPersianDigits(months.toString())} ماه"
              SymptomChip(
                label = "${chipLabel}ه",
                selected = parsedExactMonths == months,
                onClick = {
                  birthOrAge = chipLabel
                  birthOrAgeErrorFa = null
                  ageBand = childAgeBandFromMonths(months)
                },
                modifier = Modifier.testTag("child_age_preset_$months"),
              )
            }
          }
          Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
            ManoInput(
              value = weightKg,
              onValueChange = { raw ->
                weightKg = PersianNormalizer.toAsciiDigits(raw).replace("٫", ".").replace(",", ".").filter { ch -> ch.isDigit() || ch == '.' }.take(5)
                weightErrorFa = null
              },
              label = "وزن دقیق (kg)",
              placeholder = "مثلاً 11.5",
              forceLtrValue = true,
              errorText = weightErrorFa,
              keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
              modifier = Modifier.weight(1f),
              testTag = "child_weight_input",
            )
            ManoInput(
              value = weightDate,
              onValueChange = { weightDate = it },
              label = "تاریخ ثبت وزن",
              forceLtrValue = true,
              modifier = Modifier.weight(1f),
              testTag = "child_weight_date_input",
            )
          }
          ManoInput(
            value = allergies,
            onValueChange = { allergies = it },
            label = "حساسیت‌های دارویی، غذایی یا فاویسم (اختیاری)",
            placeholder = "مثلاً پنی‌سیلین، ایبوپروفن یا فاقد حساسیت دارویی",
            singleLine = false,
            testTag = "child_allergies_input",
          )
          FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            CHILD_ALLERGY_QUICK_CHIPS.forEach { tag ->
              SymptomChip(
                label = tag,
                selected = tag in allergyTokens,
                onClick = { allergies = toggleChildProfileTagFa(allergies, tag, NO_ALLERGY_LABEL_FA) },
              )
            }
          }
          ManoInput(
            value = pastMedicalHistory,
            onValueChange = { pastMedicalHistory = it },
            label = "سابقه بیماری‌های قبلی، بستری یا شرایط زمینه‌ای (اختیاری)",
            placeholder = "مثلاً تشنج تب‌دار، آسم/خس‌خس، فاویسم، ریفلاکس یا بدون سابقه بیماری خاص",
            singleLine = false,
            testTag = "child_past_history_input",
          )
          FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            CHILD_PAST_HISTORY_QUICK_CHIPS.forEach { tag ->
              SymptomChip(
                label = tag,
                selected = tag in pastHistoryTokens,
                onClick = {
                  pastMedicalHistory = toggleChildProfileTagFa(pastMedicalHistory, tag, NO_HISTORY_LABEL_FA)
                },
              )
            }
          }
          ManoInput(
            value = currentMeds,
            onValueChange = { currentMeds = it },
            label = "داروها و مکمل‌های مصرفی فعلی (اختیاری)",
            placeholder = "مثلاً قطره آهن سیدرال، ویتامین D۳ یا اسپری سالبوتامول",
            singleLine = false,
            testTag = "child_meds_input",
          )

          ConsentBox(
            checked = consent,
            onCheckedChange = { consent = it },
            title = "رضایت آگاهانه استفاده از پروفایل کودک",
            description = "این داده‌ها فقط روی دستگاه و (در صورت ورود) در حساب خصوصی گوگل برای محاسبه دوز و فیلتر سنی نگهداری می‌شوند و به ابزار ردیاب تبلیغاتی ارسال نمی‌گردند.",
          )

          ManoButton(
            text = "ذخیره پرونده کامل کودک",
            onClick = {
              val trimmedBirthOrAge = birthOrAge.trim()
              if (trimmedBirthOrAge.isNotEmpty() && parsedBirthEpochMs == null && parsedExactMonths == null) {
                birthOrAgeErrorFa = "فرمت معتبر وارد کنید: تاریخ تولد (مثلاً ۱۴۰۳/۰۵/۱۲) یا سن به ماه (مثلاً ۱۸ ماه)."
                return@ManoButton
              }
              val trimmedWeight = weightKg.trim()
              if (trimmedWeight.isNotEmpty()) {
                val parsedKg = PersianNormalizer.normalize(trimmedWeight).replace("٫", ".").replace(",", ".").toDoubleOrNull()
                if (parsedKg == null || parsedKg !in 1.5..60.0) {
                  weightErrorFa = "وزن معتبر بین ۱.۵ تا ۶۰ کیلوگرم وارد کنید."
                  return@ManoButton
                }
              }
              birthOrAgeErrorFa = null
              weightErrorFa = null
              onSaveProfile(
                alias,
                trimmedBirthOrAge,
                ageBand,
                trimmedWeight,
                weightDate,
                allergies,
                currentMeds,
                consent,
                pastMedicalHistory,
              )
            },
            variant = ManoButtonVariant.Primary,
            fullWidth = true,
            testTag = "save_child_profile_btn",
          )
        }
      }

      if (profile != null) {
        item {
          SectionCard {
            Text("خلاصه پروفایل فعال: ${profile.aliasFa}", style = MaterialTheme.typography.titleMedium)
            Text("سن: ${profile.birthDateOrAgeFa} • وزن: ${profile.weightKgText.ifEmpty { "ثبت نشده" }}", style = MaterialTheme.typography.bodyMedium)
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
              ManoButton(
                text = "خروجی خلاصه",
                onClick = onExportSummary,
                variant = ManoButtonVariant.Secondary,
                fullWidth = true,
                contentPadding = PaddingValues(horizontal = 10.dp, vertical = 10.dp),
                modifier = Modifier.weight(1f),
                testTag = "export_child_btn",
              )
              ManoButton(
                text = "حذف پروفایل",
                onClick = { showProfileDeleteConfirmation = true },
                variant = ManoButtonVariant.Destructive,
                fullWidth = true,
                contentPadding = PaddingValues(horizontal = 10.dp, vertical = 10.dp),
                modifier = Modifier.weight(1f),
                testTag = "delete_child_btn",
              )
            }
            ManoButton(
              text = "پیشنهاد غذای سالم و مقوی بر اساس این پروفایل (هوشمند)",
              onClick = onOpenNutritionAdvisor,
              variant = ManoButtonVariant.Secondary,
              fullWidth = true,
              testTag = "child_profile_nutrition_btn",
            )
            ManoButton(
              text = "مدیریت برنامه واکسیناسیون و یادآور کودک",
              onClick = onOpenVaccinesSchedule,
              variant = ManoButtonVariant.Secondary,
              fullWidth = true,
              testTag = "child_profile_vaccines_btn",
            )
            ManoButton(
              text = if (treatmentPlanMedCount > 0) {
                "برنامه مراقبت و درمان ($treatmentPlanMedCount مورد)"
              } else {
                "مدیریت برنامه مراقبت و درمان"
              },
              onClick = onOpenTreatmentPlan,
              variant = ManoButtonVariant.Secondary,
              fullWidth = true,
              testTag = "child_profile_treatment_btn",
            )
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

      item { LabRangeWorksheetNative() }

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
                Text("پروفایل فرزند من", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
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
              ManoButton(
                text = if (isSyncingOfflineQueue) "در حال همگام‌سازی با ابر..." else "همگام‌سازی الان با ابر",
                onClick = onRetryCloudSync,
                variant = ManoButtonVariant.Secondary,
                enabled = !isSyncingOfflineQueue,
                loading = isSyncingOfflineQueue,
                fullWidth = true,
                testTag = "child_profile_retry_sync_btn",
              )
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
            ManoButton(
              text = "ساخت پشتیبان رمزدار",
              onClick = {
                backupStatusFa = null
                backupErrorFa = null
                backupPassphrase = ""
                backupPassphraseConfirm = ""
                backupDialogMode = "export"
              },
              variant = ManoButtonVariant.Secondary,
              fullWidth = true,
              contentPadding = PaddingValues(horizontal = 8.dp, vertical = 10.dp),
              modifier = Modifier.weight(1f),
              testTag = "android_backup_export_btn",
            )
            ManoButton(
              text = "بازیابی از فایل",
              onClick = {
                backupStatusFa = null
                backupErrorFa = null
                openBackupDocLauncher.launch(arrayOf("application/json", "text/plain", "*/*"))
              },
              variant = ManoButtonVariant.Secondary,
              fullWidth = true,
              contentPadding = PaddingValues(horizontal = 8.dp, vertical = 10.dp),
              modifier = Modifier.weight(1f),
              testTag = "android_backup_import_btn",
            )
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
          ManoButton(
            text = "پاک‌سازی داده‌های آفلاین مانو و ویجت",
            onClick = { showLocalEraseConfirmation = true },
            variant = ManoButtonVariant.Outlined,
            fullWidth = true,
            testTag = "erase_local_health_data_btn",
          )
        }
      }
    }

    if (showG6pdModal) {
      G6pdQuickCheckModal(
        shieldEnabled = effectiveG6pdEnabled,
        childProfile = profile,
        treatmentPlanMedNamesFa = treatmentPlanMedNamesFa,
        onToggleShield = handleToggleG6pd,
        onDismiss = { showG6pdModal = false },
      )
    }

    if (showHouseholdAuditModal) {
      G6pdHouseholdAuditModal(
        auditStates = householdAuditStates,
        readiness = homeReadinessSummary,
        onSetItemState = { itemId, state ->
          householdAuditStates = G6pdHouseholdAuditEngine.saveAuditItemState(context, itemId, state)
        },
        onResetAudit = {
          householdAuditStates = G6pdHouseholdAuditEngine.resetAuditStates(context)
        },
        onDismiss = { showHouseholdAuditModal = false },
      )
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
    color = if (isEmpty) ManoTheme.colors.elevated else accentColor.copy(alpha = 0.09f),
    shape = RoundedCornerShape(16.dp),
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

@Composable
private fun ChildOverviewMetricColumn(
  labelFa: String,
  valueFa: String,
  icon: ImageVector,
  accentColor: Color,
  modifier: Modifier = Modifier,
) {
  Column(
    modifier = modifier.padding(horizontal = 8.dp),
    horizontalAlignment = Alignment.CenterHorizontally,
    verticalArrangement = Arrangement.spacedBy(4.dp),
  ) {
    Row(
      verticalAlignment = Alignment.CenterVertically,
      horizontalArrangement = Arrangement.spacedBy(4.dp),
    ) {
      Icon(
        imageVector = icon,
        contentDescription = null,
        tint = accentColor,
        modifier = Modifier.size(ManoIconScale.Xs),
      )
      Text(
        text = labelFa,
        style = MaterialTheme.typography.labelMedium,
        color = ManoTheme.colors.muted,
      )
    }
    Text(
      text = valueFa,
      style = MaterialTheme.typography.labelLarge.copy(fontFeatureSettings = "tnum"),
      fontWeight = FontWeight.Bold,
      color = ManoTheme.colors.ink,
      textAlign = TextAlign.Center,
      maxLines = 1,
      overflow = TextOverflow.Ellipsis,
    )
  }
}

@Composable
private fun ChildQuickHubTile(
  titleFa: String,
  subtitleFa: String,
  icon: ImageVector,
  family: ManoColorFamily,
  onClick: () -> Unit,
  modifier: Modifier = Modifier,
) {
  Surface(
    onClick = onClick,
    color = ManoTheme.colors.elevated,
    shape = RoundedCornerShape(20.dp),
    shadowElevation = 0.dp,
    modifier = modifier.minimumInteractiveComponentSize().heightIn(min = 82.dp),
  ) {
    Row(
      modifier = Modifier.fillMaxWidth().padding(horizontal = 12.dp, vertical = 12.dp),
      verticalAlignment = Alignment.CenterVertically,
      horizontalArrangement = Arrangement.spacedBy(10.dp),
    ) {
      Box(
        modifier =
          Modifier
            .size(ManoIconScale.MedallionMd)
            .clip(CircleShape)
            .background(family.container),
        contentAlignment = Alignment.Center,
      ) {
        Icon(
          imageVector = icon,
          contentDescription = null,
          tint = family.accent,
          modifier = Modifier.size(ManoIconScale.Md),
        )
      }
      Column(
        modifier = Modifier.weight(1f),
        verticalArrangement = Arrangement.spacedBy(2.dp),
      ) {
        Text(
          text = titleFa,
          style = MaterialTheme.typography.labelLarge,
          fontWeight = FontWeight.Bold,
          color = ManoTheme.colors.ink,
          maxLines = 2,
          overflow = TextOverflow.Ellipsis,
        )
        Text(
          text = subtitleFa,
          style = MaterialTheme.typography.bodySmall,
          color = ManoTheme.colors.muted,
          maxLines = 1,
          overflow = TextOverflow.Ellipsis,
        )
      }
      Icon(
        imageVector = Icons.AutoMirrored.Rounded.KeyboardArrowLeft,
        contentDescription = null,
        tint = ManoTheme.colors.muted,
        modifier = Modifier.size(ManoIconScale.Sm),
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
            "release" to "تنظیمات و معرفی",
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
              ManoButton(
                text = "امتحان لرزش روی دستگاه",
                onClick = {
                  ManoHaptics.perform(context, hostView, hapticIntensity, isPrimaryInteraction = true)
                  onShowFeedback(
                    if (hapticIntensity == ManoHapticIntensity.OFF) "بازخورد لرزشی خاموش است."
                    else "لرزش با شدت «${hapticIntensity.labelFa}» اجرا شد."
                  )
                },
                variant = ManoButtonVariant.Secondary,
                leadingIcon = Icons.Rounded.Vibration,
                fullWidth = true,
                testTag = "test_haptic_btn",
              )
            }
          }

          item {
            SectionCard(modifier = Modifier.testTag("info_release_checklist_card")) {
              val sageAccent = manoSemanticAccent(SageCare, DarkSage)
              Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Icon(Icons.Rounded.Tune, contentDescription = null, tint = sageAccent)
                Text("معرفی ۳ مرحله‌ای و راهنمای دسترسی", style = MaterialTheme.typography.titleMedium, color = sageAccent)
              }
              listOf(
                "مرور سریع راهنماهای فارسی، هشدارهای نوزاد زیر ۳ ماه و ارجاع فوری اورژانس ۱۱۵",
                "تنظیم پروفایل خصوصی کودک روی همین دستگاه و همگام‌سازی اختیاری با حساب امن",
                "دسترسی آفلاین و فوری به ماشین‌حساب آموزشی حجم داروی مایع، اسکنر بطری و تقویم واکسن",
                "مشاهده وضعیت اتصال دامنه‌های رسمی manokid.ir و manokid.com در بخش دامنه",
              ).forEach { checklistItem ->
                Text("• $checklistItem", style = MaterialTheme.typography.bodySmall)
              }
              Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
              ) {
                ManoButton(
                  text = "شروع مجدد معرفی ۳ مرحله‌ای",
                  onClick = onLaunchOnboarding,
                  variant = ManoButtonVariant.Primary,
                  leadingIcon = Icons.Rounded.AutoAwesome,
                  fullWidth = true,
                  contentPadding = PaddingValues(horizontal = 10.dp, vertical = 10.dp),
                  modifier = Modifier.weight(1f),
                  testTag = "info_reopen_onboarding_btn",
                )
                ManoButton(
                  text = "بررسی دامنه",
                  onClick = { activeTab = "domain" },
                  variant = ManoButtonVariant.Secondary,
                  contentPadding = PaddingValues(horizontal = 12.dp, vertical = 10.dp),
                )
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
                      ManoIconButton(
                        icon = Icons.Rounded.ContentCopy,
                        contentDescription = "کپی آدرس",
                        onClick = {
                          ManoLinkShareHelper.copyToClipboard(context, domain, url)
                          onShowFeedback("نشانی $domain کپی شد.")
                        },
                        testTag = "copy_domain_${domain}",
                      )
                      ManoIconButton(
                        icon = Icons.AutoMirrored.Rounded.OpenInNew,
                        contentDescription = "باز کردن در مرورگر",
                        onClick = {
                          ManoLinkShareHelper.openExternalBrowserUrl(context, url)
                            .onFailure {
                              ManoLinkShareHelper.copyToClipboard(context, domain, url)
                              onShowFeedback("مرورگر در دسترس نیست؛ نشانی کپی شد.")
                            }
                        },
                        testTag = "open_domain_${domain}",
                      )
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
                Text("مسیرهای مستقیم پشتیبانی‌شده", style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.primary)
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
                  ManoButton(
                    text = "باز کردن مسیر",
                    onClick = { onTestDeepLink(sampleUrl) },
                    variant = ManoButtonVariant.Outlined,
                    contentPadding = PaddingValues(horizontal = 12.dp, vertical = 8.dp),
                  )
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
              ManoButton(
                text = "کپی کامل assetlinks.json",
                onClick = {
                  ManoLinkShareHelper.copyToClipboard(context, "assetlinks.json", assetLinksJson)
                  onShowFeedback("فایل assetlinks.json در حافظه کپی شد.")
                },
                variant = ManoButtonVariant.Primary,
                leadingIcon = Icons.Rounded.ContentCopy,
                fullWidth = true,
                testTag = "copy_assetlinks_btn",
              )
              ManoButton(
                text = if (isVerifyingDomains) "در حال بررسی زنده سرورها..." else "بررسی زنده assetlinks.json روی سرور واقعی",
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
                variant = ManoButtonVariant.Secondary,
                enabled = !isVerifyingDomains,
                loading = isVerifyingDomains,
                leadingIcon = Icons.Rounded.CloudDone,
                fullWidth = true,
                testTag = "verify_assetlinks_btn",
              )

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
                ManoButton(
                  text = "مدیریت اتصال دامنه",
                  onClick = { activeTab = "domain" },
                  variant = ManoButtonVariant.Outlined,
                )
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
