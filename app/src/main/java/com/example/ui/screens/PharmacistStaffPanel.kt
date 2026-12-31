package com.example.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material.icons.rounded.VerifiedUser
import androidx.compose.material3.Checkbox
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import com.example.ui.components.ManoButton
import com.example.ui.components.ManoButtonVariant
import com.example.ui.components.ManoInput
import com.example.ui.components.MedicationVerificationAuditCard
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.data.ConsultationPayloadMapper
import com.example.data.ManoSourcesAndClinicalSeed
import com.example.domain.util.ManoDomainLinks
import com.example.ui.util.ManoLinkShareHelper
import com.example.ui.util.PharmacyQrCard
import com.example.domain.model.ConsultationStatus
import com.example.domain.model.ReviewStatus
import com.example.domain.model.StaffAccessStatus
import com.example.domain.model.StaffConsultationCase
import com.example.ui.components.AlertSeverity
import com.example.ui.components.LtrText
import com.example.ui.components.SectionCard
import com.example.ui.components.SeverityAlert
import com.example.ui.components.SourceBadge
import com.example.ui.components.SymptomChip
import com.example.ui.theme.DarkPlum
import com.example.ui.theme.DarkSage
import com.example.ui.theme.LocalManoDarkTheme
import com.example.ui.theme.PlumCare
import com.example.ui.theme.SuccessEmerald
import com.example.ui.theme.SuccessSurface
import com.example.ui.theme.manoBorderColor
import com.example.ui.theme.manoSemanticAccent
import com.example.ui.theme.manoTintedSurface
import com.google.firebase.auth.FirebaseUser

internal fun normalizeStorageQuery(input: String): String = buildString {
  for (c in input) {
    if (c.isWhitespace() || c == '‌') continue
    append(when (c) {
      'ي', 'ى' -> 'ی'
      'ك' -> 'ک'
      else -> c.digitToIntOrNull()?.digitToChar() ?: c.lowercaseChar()
    })
  }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun PharmacistStaffPanelContent(
  currentUser: FirebaseUser?,
  staffAccess: StaffAccessStatus,
  inboxCases: List<StaffConsultationCase>,
  isLoadingInbox: Boolean,
  inFlightCaseId: String?,
  staffErrorFa: String?,
  onRefreshStaffInbox: (forceTokenRefresh: Boolean, statusFilter: ConsultationStatus?) -> Unit,
  onAcknowledgeReceived: (pharmacyId: String, caseId: String, internalNote: String?) -> Unit,
  onSubmitReview: (pharmacyId: String, caseId: String, internalNote: String?, parentReply: String, pharmacistAttestation: Boolean) -> Unit,
  onShowFeedback: (String) -> Unit = {},
  pharmacyDisplayNameFa: String? = null,
  onOpenCareCards: () -> Unit = {},
) {
  val context = LocalContext.current
  var statusFilter by rememberSaveable(currentUser?.uid, staffAccess.pharmacyId) { mutableStateOf<ConsultationStatus?>(null) }
  var priorityFilter by rememberSaveable(currentUser?.uid, staffAccess.pharmacyId) { mutableStateOf("ALL") }
  val isDark = LocalManoDarkTheme.current
  val connectAccent = if (isDark) DarkPlum else PlumCare
  val sageAccent = manoSemanticAccent(SuccessEmerald, DarkSage)

  Column(
    modifier = Modifier.fillMaxWidth().testTag("pharmacist_staff_panel"),
    verticalArrangement = Arrangement.spacedBy(12.dp),
  ) {
    // MANO Start is useful to small/low-tech pharmacies without a clinical inbox.
    // These links are informational; no appointments or intake are promised.
    SectionCard(modifier = Modifier.testTag("pharmacy_start_kit")) {
      LtrText(text = "MANO Start • Pharmacy Starter Kit", color = MaterialTheme.colorScheme.primary)
      Text("شروع ساده برای داروخانه", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
      Text(
        "برای معرفی آموزش‌های عمومی به خانواده‌ها نیازی به ورود اطلاعات کودک یا مدیریت پیام نیست. متن راهنما را می‌توان از طریق برنامه‌های گوشی ارسال یا برای چاپ آماده کرد.",
        style = MaterialTheme.typography.bodySmall,
      )
      ManoButton(
        text = "ارسال یا آماده‌سازی راهنمای عمومی برای چاپ",
        onClick = {
          val intro = """
            مانوکید | همراه آموزشی خانواده و کودک

            آموزش عمومی علائم شایع، نگهداری دارو و مراقبت کودک.
            راهنما: ${ManoDomainLinks.homeUrl()}
            
            در موارد فوری به اورژانس مراجعه کنید. این راهنما جایگزین معاینه نیست.
            پیوند وب تا پیش از راه‌اندازی و تأیید دامنه ممکن است در مرورگر فعال نباشد.
          """.trimIndent()
          val res = ManoLinkShareHelper.shareTextWithLink(context, "راهنمای عمومی مانوکید", intro)
          if (res.isFailure) onShowFeedback("ارسال راهنما در این دستگاه انجام نشد.")
        },
        variant = ManoButtonVariant.Secondary,
        fullWidth = true,
        testTag = "pharmacy_generic_guide_share",
      )
      val pharmacyId = staffAccess.pharmacyId
      val invitation = pharmacyId?.takeIf { currentUser != null && staffAccess.isVerifiedPharmacist }?.let {
        ManoDomainLinks.pharmacyInvitationUrl(it)
      }
      if (invitation != null) {
        Text("لینک معرفی ویژه همین داروخانه", style = MaterialTheme.typography.titleSmall)
        Text(
          "نسخه آماده‌سازی داخلی: تا تأیید دامنه، صفحه فرود و امضای App Links این کارت را به خانواده‌ها توزیع نکنید.",
          style = MaterialTheme.typography.bodySmall,
          color = MaterialTheme.colorScheme.error,
          modifier = Modifier.testTag("pharmacy_qr_not_live_warning"),
        )
        val qrPreview = remember(invitation) { PharmacyQrCard.createQrBitmap(invitation) }
        if (qrPreview != null) {
          Image(
            bitmap = qrPreview.asImageBitmap(),
            contentDescription = "کد QR معرفی همین داروخانه در مانوکید",
            modifier = Modifier.size(192.dp).align(Alignment.CenterHorizontally).testTag("pharmacy_invite_qr"),
          )
          ManoButton(
            text = "چاپ یا ذخیره کارت معرفی در PDF",
            onClick = {
              val result = PharmacyQrCard.printStarterCard(
                context,
                invitation,
                pharmacyDisplayNameFa.orEmpty().ifBlank { "داروخانه منتخب" },
              )
              if (result.isFailure) onShowFeedback("امکان باز کردن چاپگر یا ساخت کارت PDF وجود ندارد.")
            },
            variant = ManoButtonVariant.Secondary,
            fullWidth = true,
            testTag = "pharmacy_invite_print",
          )
        }
        LtrText(text = invitation)
        Text(
          "این لینک فقط داروخانه را برای انتخاب به والد پیشنهاد می‌کند. تا وقتی سامانه، وضعیت پذیرش و احراز داروخانه را تأیید نکند، درخواست برای آن ثبت نمی‌شود.",
          style = MaterialTheme.typography.bodySmall,
          color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
          ManoButton(
            text = "کپی لینک",
            onClick = {
              val copied = ManoLinkShareHelper.copyToClipboard(context, "MANOKID pharmacy invitation", invitation)
              onShowFeedback(if (copied) "پیوند داروخانه کپی شد." else "کپی پیوند ممکن نشد.")
            },
            variant = ManoButtonVariant.Secondary,
            modifier = Modifier.weight(1f),
            testTag = "pharmacy_invite_copy",
          )
          ManoButton(
            text = "ارسال به والد",
            onClick = {
              val text = ManoDomainLinks.buildPharmacyIntroductionText(
                pharmacyId!!,
                displayNameFa = pharmacyDisplayNameFa.orEmpty().ifBlank { "داروخانه منتخب" },
              )
              val result = text?.let { ManoLinkShareHelper.shareTextWithLink(context, "معرفی داروخانه در مانوکید", it) }
              if (result == null || result.isFailure) onShowFeedback("اشتراک‌گذاری لینک داروخانه انجام نشد.")
            },
            modifier = Modifier.weight(1f),
            testTag = "pharmacy_invite_share",
          )
        }
      } else {
        Text(
          "لینک اختصاصی پس از تأیید نقش داروساز و شناسه داروخانه در سرور فعال می‌شود؛ شناسه دلخواه قابل‌استفاده نیست.",
          style = MaterialTheme.typography.bodySmall,
          color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
      }
    }

    // Verification Status & Authority Banner
    SectionCard(modifier = Modifier.testTag("staff_verification_card")) {
      Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically,
      ) {
        Row(
          verticalAlignment = Alignment.CenterVertically,
          horizontalArrangement = Arrangement.spacedBy(8.dp),
          modifier = Modifier.weight(1f),
        ) {
          Icon(
            imageVector = Icons.Rounded.VerifiedUser,
            contentDescription = null,
            tint = if (staffAccess.isVerifiedPharmacist) sageAccent else connectAccent,
          )
          Column {
            LtrText(
              text = "MANO Pharmacy • Clinical Review Desk",
              color = if (staffAccess.isVerifiedPharmacist) sageAccent else connectAccent,
            )
            Text(
              text =
                if (staffAccess.isVerifiedPharmacist) "پنل اختصاصی داروخانه (داروساز تاییدشده)"
                else "پنل اختصاصی داروخانه — احراز صلاحیت سروری",
              style = MaterialTheme.typography.titleMedium,
              fontWeight = FontWeight.Bold,
            )
          }
        }
        SourceBadge(
          reviewStatus = if (staffAccess.isVerifiedPharmacist) ReviewStatus.APPROVED else ReviewStatus.NEEDS_CLINICAL_REVIEW,
        )
      }

      if (currentUser == null) {
        SeverityAlert(
          severity = AlertSeverity.INFO,
          title = "ابتدا با حساب گوگل سازمانی داروساز وارد شوید",
          body =
            "دسترسی به صندوق پرونده‌های داروخانه و ثبت پاسخ علمی تنها با احراز هویت گوگل و گواهی سروری تاییدشده داروساز امکان‌پذیر است.",
        )
      } else if (!staffAccess.isVerifiedPharmacist) {
        SeverityAlert(
          severity = AlertSeverity.CAUTION,
          title = "گواهی سروری داروساز روی این حساب فعال نیست",
          body =
            "حساب شما (${currentUser.email ?: currentUser.uid}) هنوز نقش داروساز تاییدشده در سرور را دریافت نکرده است. پس از فعال‌سازی صلاحیت داروساز توسط مدیر سامانه، دکمه بازخوانی مجوز را بزنید.",
        )
        Text(
          text = "مرجع تاییدیه علمی محتوا: ${ManoSourcesAndClinicalSeed.CLINICAL_REVIEWER_IDENTITY_FA}",
          style = MaterialTheme.typography.labelMedium,
          color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
        ManoButton(
          text = "بازخوانی مجوز و توکن داروساز از سرور",
          onClick = { onRefreshStaffInbox(true, statusFilter) },
          variant = ManoButtonVariant.Secondary,
          enabled = !isLoadingInbox,
          leadingIcon = Icons.Rounded.Refresh,
          fullWidth = true,
          testTag = "refresh_staff_claims_btn",
        )
      } else {
        // Only inside the verified pharmacist branch. Never copied to a care card.
        var showReferences by remember(currentUser.uid, staffAccess.pharmacyId) { mutableStateOf(false) }
        ManoButton(
          text = if (showReferences) "بستن منابع نگهداری" else "منابع نگهداری",
          onClick = { showReferences = !showReferences },
          variant = ManoButtonVariant.Secondary,
          fullWidth = true,
          testTag = "staff_storage_references",
        )
        if (showReferences) {
          val references = remember(context.assets) {
            runCatching {
              val source = context.assets.open("storage-references-pharmacist.json").bufferedReader().use {
                org.json.JSONObject(it.readText())
              }
              require(source.getString("audience") == "pharmacist")
              val entries = source.getJSONObject("entries")
              entries.keys().asSequence().map { entries.getJSONObject(it) }
                .filter { it.optString("scope") in setOf("foreign", "local_manufacturer", "secondary_pack_review", "pharmacist_label_reading", "prepared_suspension_review") }.sortedBy { it.getInt("row") }.toList()
            }.getOrDefault(emptyList())
          }
          var term by remember(currentUser.uid) { mutableStateOf("") }
          Text("فقط برای داروساز؛ محدوده و منبع هر رکورد را بررسی کنید.")
          ManoInput(
            value = term,
            onValueChange = { term = it.take(100) },
            label = "نام فرآورده یا شماره ردیف",
            enabled = true,
            singleLine = true,
            testTag = "staff_storage_search",
          )
          val query = normalizeStorageQuery(term)
          val matches = references.filter {
            normalizeStorageQuery(it.getString("name")).contains(query) || it.getInt("row").toString() == query
          }
          val uriHandler = androidx.compose.ui.platform.LocalUriHandler.current
          var selected by remember(term, currentUser.uid) { mutableStateOf<Int?>(null) }
          var limit by remember(term, currentUser.uid) { mutableStateOf(4) }
          if (references.isEmpty()) Text("مرجع در دسترس نیست.")
          else if (matches.isEmpty()) Text("موردی پیدا نشد.")
          else Text("تعداد نتایج: " + matches.size)
          matches.take(limit).forEach { ref ->
            val number = ref.getInt("row")
            androidx.compose.material3.TextButton(onClick = { selected = if (selected == number) null else number }) {
              Text(number.toString() + " • " + ref.getString("name"), fontWeight = FontWeight.Bold)
            }
            if (selected == number) {
              Text(ref.getString("text"))
              val sources = ref.optJSONArray("sources")
              if (sources != null) {
                for (i in 0 until sources.length()) {
                  val link = sources.optString(i)
                  if (link.startsWith("https://") && !android.net.Uri.parse(link).host.isNullOrBlank()) {
                    androidx.compose.material3.TextButton(onClick = {
                      runCatching { uriHandler.openUri(link) }.onFailure {
                        android.widget.Toast.makeText(context, "پیوند باز نشد", android.widget.Toast.LENGTH_SHORT).show()
                      }
                    }) { Text("منبع " + (i + 1) + " • " + android.net.Uri.parse(link).host) }
                  }
                }
              }
            }
            HorizontalDivider()
          }
          if (matches.size > limit) {
            androidx.compose.material3.TextButton(onClick = { limit += 4 }) { Text("نمایش بیشتر") }
          }
        }
        Surface(
          color = manoTintedSurface(SuccessSurface, DarkSage, lightAlpha = 0.72f, darkAlpha = 0.16f),
          shape = RoundedCornerShape(12.dp),
          border = BorderStroke(1.dp, sageAccent.copy(alpha = 0.4f)),
          modifier = Modifier.fillMaxWidth(),
        ) {
          Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
            Text(
              text = "دسترسی داروساز تایید شد • ${ManoSourcesAndClinicalSeed.CLINICAL_REVIEWER_IDENTITY_FA}",
              style = MaterialTheme.typography.labelLarge,
              fontWeight = FontWeight.Bold,
              color = sageAccent,
            )
            LtrText(text = "Pharmacy ID: ${staffAccess.pharmacyId} | UID: ${currentUser.uid.take(12)}...")
          }
        }

        Text(
          "آمار زیر فقط مربوط به پرونده‌های بارگذاری‌شده در فیلتر فعلی است؛ این عدد تعداد مراجعات، فروش یا کارکرد ماهانه داروخانه نیست.",
          style = MaterialTheme.typography.bodySmall,
          color = MaterialTheme.colorScheme.onSurfaceVariant,
          modifier = Modifier.testTag("staff_metrics_scope_notice"),
        )
        val scopedCases = inboxCases.filter { it.pharmacyId == staffAccess.pharmacyId }
        val pendingCount = scopedCases.count { it.status == ConsultationStatus.PENDING }
        val receivedCount = scopedCases.count { it.status == ConsultationStatus.RECEIVED }
        val reviewedCount = scopedCases.count { it.status == ConsultationStatus.REVIEWED }
        FlowRow(
          horizontalArrangement = Arrangement.spacedBy(8.dp),
          verticalArrangement = Arrangement.spacedBy(6.dp),
          modifier = Modifier.fillMaxWidth().testTag("staff_desk_summary_row"),
        ) {
          Surface(
            color = connectAccent.copy(alpha = 0.10f),
            shape = RoundedCornerShape(10.dp),
            border = BorderStroke(1.dp, connectAccent.copy(alpha = 0.30f)),
          ) {
            Text(
              text = "در انتظار پذیرش: $pendingCount",
              style = MaterialTheme.typography.labelSmall,
              fontWeight = FontWeight.SemiBold,
              color = connectAccent,
              modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp),
            )
          }
          Surface(
            color = MaterialTheme.colorScheme.primary.copy(alpha = 0.10f),
            shape = RoundedCornerShape(10.dp),
            border = BorderStroke(1.dp, MaterialTheme.colorScheme.primary.copy(alpha = 0.30f)),
          ) {
            Text(
              text = "در حال بررسی: $receivedCount",
              style = MaterialTheme.typography.labelSmall,
              fontWeight = FontWeight.SemiBold,
              color = MaterialTheme.colorScheme.primary,
              modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp),
            )
          }
          Surface(
            color = sageAccent.copy(alpha = 0.12f),
            shape = RoundedCornerShape(10.dp),
            border = BorderStroke(1.dp, sageAccent.copy(alpha = 0.35f)),
          ) {
            Text(
              text = "پاسخ نهایی ثبت‌شده: $reviewedCount",
              style = MaterialTheme.typography.labelSmall,
              fontWeight = FontWeight.Bold,
              color = sageAccent,
              modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp),
            )
          }
        }

        Text(
          "پذیرش پرونده‌های جدید با تنظیم تأییدشده acceptingCases در سرور کنترل می‌شود؛ این پنل فعلاً دکمه توقف سروری پذیرش یا رزرو وقت ندارد.",
          style = MaterialTheme.typography.bodySmall,
          color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
        // Status filter chips & refresh
        FlowRow(
          horizontalArrangement = Arrangement.spacedBy(8.dp),
          verticalArrangement = Arrangement.spacedBy(8.dp),
        ) {
          SymptomChip(
            label = "همه پرونده‌ها",
            selected = statusFilter == null,
            onClick = {
              statusFilter = null
              onRefreshStaffInbox(false, null)
            },
            modifier = Modifier.testTag("staff_filter_all"),
          )
          ConsultationStatus.entries.forEach { st ->
            SymptomChip(
              label = st.labelFa,
              selected = statusFilter == st,
              onClick = {
                statusFilter = st
                onRefreshStaffInbox(false, st)
              },
              modifier = Modifier.testTag("staff_filter_${st.name}"),
            )
          }
        }

        ManoButton(
          text = if (isLoadingInbox) "در حال دریافت صندوق داروخانه..." else "به‌روزرسانی صندوق پرونده‌ها",
          onClick = { onRefreshStaffInbox(true, statusFilter) },
          variant = ManoButtonVariant.Secondary,
          loading = isLoadingInbox,
          leadingIcon = Icons.Rounded.Refresh,
          fullWidth = true,
          testTag = "staff_refresh_inbox_btn",
        )
      }

      if (staffErrorFa != null) {
        SeverityAlert(
          severity = AlertSeverity.DANGER,
          title = "خطا در عملیات داروساز",
          body = staffErrorFa,
        )
      }
    }

    if (currentUser != null && staffAccess.isVerifiedPharmacist && !staffAccess.pharmacyId.isNullOrBlank()) {
      androidx.compose.runtime.key(currentUser.uid, staffAccess.pharmacyId) {
        ClinicalRuleReviewDeskNative()
        MedicationVerificationAuditCard(onShowFeedback = onShowFeedback)
      }
    }
    if (currentUser != null && staffAccess.isVerifiedPharmacist && !staffAccess.pharmacyId.isNullOrBlank()) {
      val visibleCases = inboxCases.filter { it.pharmacyId == staffAccess.pharmacyId }
      val isCaseUrgent: (StaffConsultationCase) -> Boolean = { c ->
        val txt = "${c.questionSummaryFa} ${c.symptomFlowId}"
        txt.contains("فوری") || txt.contains("اورژانس") || txt.contains("هشدار") || txt.contains("بدتر") || txt.contains("URGENT")
      }
      val prioritizedCases =
        visibleCases
          .filter { item ->
            when (priorityFilter) {
              "URGENT" -> isCaseUrgent(item)
              "FOLLOWUP" -> item.questionSummaryFa.contains("پیگیری") || item.symptomFlowId.contains("followup", ignoreCase = true)
              "OPEN" -> item.status != ConsultationStatus.REVIEWED
              else -> true
            }
          }
          .sortedWith(
            compareByDescending<StaffConsultationCase> { isCaseUrgent(it) }
              .thenBy {
                when (it.status) {
                  ConsultationStatus.PENDING -> 0
                  ConsultationStatus.RECEIVED -> 1
                  ConsultationStatus.REVIEWED -> 2
                }
              },
          )

      FlowRow(
        horizontalArrangement = Arrangement.spacedBy(8.dp),
        verticalArrangement = Arrangement.spacedBy(6.dp),
        modifier = Modifier.fillMaxWidth().testTag("staff_priority_filter_row"),
      ) {
        listOf(
          "ALL" to "همه اولویت‌ها (${visibleCases.size})",
          "URGENT" to "فوری / اولویت بالا (${visibleCases.count(isCaseUrgent)})",
          "FOLLOWUP" to "پیگیری خانواده",
          "OPEN" to "باز / در انتظار پاسخ",
        ).forEach { (key, label) ->
          SymptomChip(
            label = label,
            selected = priorityFilter == key,
            onClick = { priorityFilter = key },
            modifier = Modifier.testTag("staff_priority_$key"),
          )
        }
      }

      if (prioritizedCases.isEmpty() && !isLoadingInbox) {
        SectionCard {
          Text("پرونده‌ای در این فیلتر یافت نشد", style = MaterialTheme.typography.titleSmall)
          Text(
            text = "پرسش‌های غیرفوری والدین پس از عبور از گذرنامه تریاژ سرور در این صندوق نمایش داده می‌شوند.",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
          )
        }
      } else {
        prioritizedCases.forEach { item ->
          androidx.compose.runtime.key(currentUser.uid, item) {
            StaffInboxCaseCard(
            item = item,
            isBusy = inFlightCaseId != null || isLoadingInbox,
            connectAccent = connectAccent,
            sageAccent = sageAccent,
            isDark = isDark,
            onAcknowledgeReceived = { note -> onAcknowledgeReceived(item.pharmacyId, item.caseId, note) },
            onSubmitReview = { note, reply, attestation ->
              onSubmitReview(item.pharmacyId, item.caseId, note, reply, attestation)
            },
            onOpenCareCards = onOpenCareCards,
          )
          }
        }
      }
    }
  }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun StaffInboxCaseCard(
  item: StaffConsultationCase,
  isBusy: Boolean,
  connectAccent: androidx.compose.ui.graphics.Color,
  sageAccent: androidx.compose.ui.graphics.Color,
  isDark: Boolean,
  onAcknowledgeReceived: (internalNote: String?) -> Unit,
  onSubmitReview: (internalNote: String?, parentReply: String, pharmacistAttestation: Boolean) -> Unit,
  onOpenCareCards: () -> Unit = {},
) {
  var internalNoteInput by remember(item) { mutableStateOf("") }
  var parentReplyInput by remember(item) { mutableStateOf("") }
  // The worksheet is removed while busy; synchronously discard confirmation on either transition.
  var attested by remember(item, isBusy) { mutableStateOf(false) }

  SectionCard(modifier = Modifier.testTag("staff_case_card_${item.caseId}")) {
    Row(
      modifier = Modifier.fillMaxWidth(),
      horizontalArrangement = Arrangement.SpaceBetween,
      verticalAlignment = Alignment.CenterVertically,
    ) {
      Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
        Text(
          text = "${item.category.labelFa} • ${item.childAgeBand.labelFa}",
          style = MaterialTheme.typography.titleSmall,
          fontWeight = FontWeight.Bold,
        )
        Text(
          text = "${item.createdAtLabelFa} • کد جریان: ${item.symptomFlowId}",
          style = MaterialTheme.typography.labelSmall,
          color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
      }
      Surface(
        color =
          if (item.status == ConsultationStatus.REVIEWED) sageAccent.copy(alpha = 0.14f)
          else connectAccent.copy(alpha = 0.14f),
        shape = RoundedCornerShape(50),
        border = BorderStroke(1.dp, (if (item.status == ConsultationStatus.REVIEWED) sageAccent else connectAccent).copy(alpha = 0.35f)),
      ) {
        Text(
          text = item.status.labelFa,
          style = MaterialTheme.typography.labelSmall,
          fontWeight = FontWeight.Bold,
          color = if (item.status == ConsultationStatus.REVIEWED) sageAccent else connectAccent,
          modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp),
        )
      }
    }

    Text(
      text = item.questionSummaryFa,
      style = MaterialTheme.typography.bodyMedium,
      color = MaterialTheme.colorScheme.onSurface,
    )

    if (item.internalNotes.isNotEmpty()) {
      HorizontalDivider(color = manoBorderColor())
      Text("یادداشت‌های داخلی کادر درمان:", style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.Bold)
      item.internalNotes.forEach { n ->
        Text(
          text = "• [${n.fromStatus.labelFa} ← ${n.toStatus.labelFa}] ${n.noteText}",
          style = MaterialTheme.typography.bodySmall,
          color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
      }
    }

    when (item.status) {
      ConsultationStatus.PENDING -> {
        ManoInput(
          value = internalNoteInput,
          onValueChange = { internalNoteInput = it.take(1000); attested = false },
          enabled = !isBusy,
          label = "یادداشت داخلی پذیرش (اختیاری — محرمانه برای کادر داروخانه)",
          singleLine = false,
          testTag = "staff_internal_note_${item.caseId}",
        )
        ManoButton(
          text = "پذیرش پرونده و ثبت وضعیت «دریافت شده»",
          onClick = { onAcknowledgeReceived(internalNoteInput) },
          variant = ManoButtonVariant.Tonal,
          loading = isBusy,
          fullWidth = true,
          testTag = "staff_receive_btn_${item.caseId}",
        )
      }

      ConsultationStatus.RECEIVED -> {
        if (!isBusy) androidx.compose.runtime.key(item.pharmacyId, item.caseId, item.status, item.questionSummaryFa) { LabRangeWorksheetNative(onEdit = { attested = false }) }
        ManoInput(
          value = internalNoteInput,
          onValueChange = { internalNoteInput = it.take(1000); attested = false },
          enabled = !isBusy,
          label = "یادداشت داخلی کادر درمان (اختیاری — به والد نمایش داده نمی‌شود)",
          singleLine = false,
          testTag = "staff_internal_note_${item.caseId}",
        )
        Text(
          text = "الگوهای آماده پاسخ علمی داروساز:",
          style = MaterialTheme.typography.labelMedium,
          fontWeight = FontWeight.SemiBold,
          color = MaterialTheme.colorScheme.primary,
        )
        FlowRow(
          horizontalArrangement = Arrangement.spacedBy(8.dp),
          verticalArrangement = Arrangement.spacedBy(6.dp),
          modifier = Modifier.fillMaxWidth(),
        ) {
          listOf(
            "سرنگ مدرج mL و غلظت" to "لطفاً غلظت دقیق دارو روی جعبه (mg/mL) را بررسی کرده و دوز را صرفاً با سرنگ مدرج دهانی بر حسب میلی‌لیتر (mL) اندازه‌گیری نمایید.",
            "عدم همپوشانی تب‌برها" to "از مصرف هم‌زمان دو فرآورده حاوی ماده مؤثره یکسان (مانند استامینوفن با شربت سرماخوردگی ترکیبی) خودداری فرمایید و حداقل فاصله زمانی مجاز را رعایت کنید.",
            "پایش کم‌آبی و علائم هشدار" to "دفعات ادرار، هوشیاری و تنفس کودک را پایش کنید و در صورت بروز علائم هشدار (بی‌حالی شدید، تنگی نفس یا تداوم تب) فوراً به پزشک مراجعه نمایید.",
          ).forEach { (chipLabel, snippetFa) ->
            SymptomChip(
              label = chipLabel,
              selected = parentReplyInput.contains(snippetFa),
              onClick = {
                if (isBusy) return@SymptomChip
                attested = false
                parentReplyInput =
                  if (parentReplyInput.isBlank()) snippetFa
                  else "${parentReplyInput.trim()} $snippetFa".take(2000)
              },
            )
          }
        }
        ManoInput(
          value = parentReplyInput,
          onValueChange = { parentReplyInput = it.take(2000); attested = false },
          enabled = !isBusy,
          label = "پاسخ علمی غیرتشخیصی برای والد (حداقل ۱۰ کاراکتر)",
          singleLine = false,
          testTag = "staff_parent_reply_${item.caseId}",
        )
        Row(
          verticalAlignment = Alignment.CenterVertically,
          modifier = Modifier.fillMaxWidth(),
        ) {
          Checkbox(
            checked = attested,
            onCheckedChange = { attested = it },
            enabled = !isBusy,
            modifier = Modifier.testTag("staff_attest_checkbox_${item.caseId}"),
          )
          Text(
            text = "تأییدیه حرفه‌ای داروساز: این راهنما غیرتشخیصی و متناسب با ایمنی دارویی کودک تهیه شده است و با مسئولیت علمی ثبت می‌شود.",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurface,
          )
        }
        val canSubmitReply =
          !isBusy && attested && parentReplyInput.trim().length in ConsultationPayloadMapper.MIN_PARENT_REPLY_LENGTH..2000 && internalNoteInput.trim().length <= 1000
        ManoButton(
          text = "ثبت پاسخ نهایی و قفل کردن پرونده",
          onClick = {
            if (canSubmitReply) {
              attested = false
              onSubmitReview(internalNoteInput, parentReplyInput, true)
            }
          },
          enabled = canSubmitReply,
          loading = isBusy,
          fullWidth = true,
          testTag = "staff_review_submit_btn_${item.caseId}",
        )
      }

      ConsultationStatus.REVIEWED -> {
        Surface(
          color = manoTintedSurface(SuccessSurface, DarkSage, lightAlpha = 0.65f, darkAlpha = 0.14f),
          shape = RoundedCornerShape(12.dp),
          border = BorderStroke(1.dp, sageAccent.copy(alpha = 0.35f)),
          modifier = Modifier.fillMaxWidth(),
        ) {
          Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
              Icon(Icons.Rounded.Lock, contentDescription = null, tint = sageAccent, modifier = Modifier.size(16.dp))
              Text("پاسخ منتشرشده برای والد (قفل‌شده):", style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold, color = sageAccent)
            }
            Text(
              text = item.parentReplyFa ?: "بررسی داروساز ثبت شده است.",
              style = MaterialTheme.typography.bodySmall,
              color = MaterialTheme.colorScheme.onSurface,
            )
            HorizontalDivider(color = manoBorderColor(), modifier = Modifier.padding(vertical = 4.dp))
            Row(
              modifier = Modifier.fillMaxWidth(),
              horizontalArrangement = Arrangement.SpaceBetween,
              verticalAlignment = Alignment.CenterVertically,
            ) {
              Surface(
                color = (if (item.careCard != null) sageAccent else connectAccent).copy(alpha = 0.12f),
                shape = RoundedCornerShape(50),
                border = BorderStroke(1.dp, (if (item.careCard != null) sageAccent else connectAccent).copy(alpha = 0.35f)),
                modifier = Modifier.testTag("staff_care_card_status_${item.caseId}"),
              ) {
                Text(
                  text =
                    if (item.careCard != null) "کارت مراقبت ارسال شد • نسخه ${item.careCard.version}"
                    else "آماده صدور کارت مراقبت مانو",
                  style = MaterialTheme.typography.labelSmall,
                  fontWeight = FontWeight.Bold,
                  color = if (item.careCard != null) sageAccent else connectAccent,
                  modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp),
                )
              }
            }
            ManoButton(
              text = if (item.careCard != null) "بازنگری / مدیریت کارت مراقبت" else "مدیریت / صدور کارت مراقبت",
              onClick = onOpenCareCards,
              variant = ManoButtonVariant.Secondary,
              fullWidth = true,
              testTag = "staff_care_card_btn_${item.caseId}",
            )
          }
        }
      }
    }
  }
}
