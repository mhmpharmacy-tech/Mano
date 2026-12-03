package com.example.ui.screens

import androidx.compose.foundation.BorderStroke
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
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.ContentCopy
import androidx.compose.material.icons.rounded.PictureAsPdf
import androidx.compose.material.icons.rounded.VerifiedUser
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FilterChip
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
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.domain.util.ClinicalSignOffDecision
import com.example.domain.util.ClinicalSignOffRecord
import com.example.domain.util.PHARMACOTHERAPY_UNKNOWN_FA
import com.example.domain.util.PharmacotherapyKb
import com.example.domain.util.RegimenAlertSeverity
import com.example.ui.components.SectionCard
import com.example.ui.theme.CautionAmber
import com.example.ui.theme.DarkGold
import com.example.ui.theme.DarkSage
import com.example.ui.theme.DeepForest
import com.example.ui.theme.PureWhite
import com.example.ui.theme.SuccessEmerald
import com.example.ui.theme.manoBorderColor
import com.example.ui.theme.manoSemanticAccent
import com.example.ui.util.ClinicalReportPdfHelper
import com.example.ui.util.ManoLinkShareHelper
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun PharmacotherapyKbDeskNative(
  clinicalSignOffs: List<ClinicalSignOffRecord> = emptyList(),
  onSaveClinicalSignOff: (ClinicalSignOffRecord) -> Unit = {},
  onShowFeedback: (String) -> Unit = {},
) {
  val context = LocalContext.current
  val data = remember(context) {
    PharmacotherapyKb.load(
      runCatching {
        context.assets.open("pediatric-pharmacotherapy-kb.json").bufferedReader().use { it.readText() }
      }.getOrNull(),
    )
  }
  var query by remember { mutableStateOf("") }
  var selectedId by remember { mutableStateOf("") }
  var regimenIds by remember { mutableStateOf<List<String>>(emptyList()) }
  val regimenCheck = remember(regimenIds) { PharmacotherapyKb.evaluateRegimenAlerts(regimenIds) }

  var reviewerNameFa by remember { mutableStateOf("") }
  var reviewerRoleFa by remember { mutableStateOf("داروساز بالینی اطفال") }
  var reviewerLicenseId by remember { mutableStateOf("") }
  var signOffDecision by remember { mutableStateOf(ClinicalSignOffDecision.APPROVED_BY_CLINICIAN) }
  var signOffNoteFa by remember { mutableStateOf("") }

  val sageAccent = manoSemanticAccent(SuccessEmerald, DarkSage)
  val cautionAccent = manoSemanticAccent(CautionAmber, DarkGold)

  SectionCard(modifier = Modifier.testTag("pharmacotherapy_kb_desk")) {
    Text(
      text = "بانک علمی فارماکوتراپی اطفال (۳۰ داروی اولویت‌دار)",
      style = MaterialTheme.typography.titleMedium,
      fontWeight = FontWeight.Bold,
    )
    if (data == null) {
      Text(
        text = "رجیستر فارماکوتراپی اطفال قابل اعتبارسنجی نیست؛ نمایش متوقف است.",
        color = MaterialTheme.colorScheme.error,
      )
    } else {
      val currentSignedCount =
        data.entries.count { entry ->
          val rec = clinicalSignOffs.firstOrNull { it.drugId == entry.id }
          PharmacotherapyKb.isSignOffCurrent(rec, entry, data.revision)
        }
      Text(
        text = "نسخه ${data.revision} • ${data.entries.size} دارو • امضای ممیزی معتبر: $currentSignedCount • انتشار خودکار به خانواده مسدود است",
        style = MaterialTheme.typography.bodySmall,
      )

      Card(
        modifier = Modifier.fillMaxWidth().testTag("pharmacotherapy_regimen_guard"),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant),
      ) {
        Column(
          modifier = Modifier.padding(12.dp),
          verticalArrangement = Arrangement.spacedBy(8.dp),
        ) {
          Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
          ) {
            Text(
              text = "بررسی هم‌پوشانی و تداخل‌های نسخه (${regimenIds.size} دارو)",
              style = MaterialTheme.typography.labelLarge,
              fontWeight = FontWeight.Bold,
              modifier = Modifier.weight(1f),
            )
            if (regimenIds.isNotEmpty()) {
              TextButton(
                onClick = { regimenIds = emptyList() },
                modifier = Modifier.testTag("pharmacotherapy_regimen_clear"),
              ) {
                Text("پاک‌کردن")
              }
            }
          }

          if (regimenIds.isEmpty()) {
            Text(
              text = "برای غربالگری قطعی هم‌پوشانی یا تداخل‌های پرخطر، اقلام هم‌زمان کودک را با دکمه «رژیم نسخه» انتخاب کنید.",
              style = MaterialTheme.typography.bodySmall,
            )
          } else if (regimenCheck.alerts.isEmpty()) {
            Text(
              text = "در قواعد محدود این غربالگر برای ترکیب انتخاب‌شده هشدار پرخطر ثبت نشد؛ ارزیابی جامع همچنان بر عهده داروساز است.",
              style = MaterialTheme.typography.bodySmall,
              color = MaterialTheme.colorScheme.primary,
            )
          } else {
            regimenCheck.alerts.forEach { alert ->
              Card(
                modifier = Modifier.fillMaxWidth().testTag("regimen_alert_${alert.code}"),
                colors = CardDefaults.cardColors(
                  containerColor = if (alert.severity == RegimenAlertSeverity.HIGH) {
                    MaterialTheme.colorScheme.errorContainer
                  } else {
                    MaterialTheme.colorScheme.tertiaryContainer
                  },
                ),
              ) {
                Column(
                  modifier = Modifier.padding(10.dp),
                  verticalArrangement = Arrangement.spacedBy(4.dp),
                ) {
                  Text(
                    text = "${alert.titleFa} (${if (alert.severity == RegimenAlertSeverity.HIGH) "هشدار بالا" else "احتیاط بالینی"})",
                    style = MaterialTheme.typography.labelMedium,
                    fontWeight = FontWeight.Bold,
                    color = if (alert.severity == RegimenAlertSeverity.HIGH) {
                      MaterialTheme.colorScheme.onErrorContainer
                    } else {
                      MaterialTheme.colorScheme.onTertiaryContainer
                    },
                  )
                  Text(
                    text = alert.detailFa,
                    style = MaterialTheme.typography.bodySmall,
                    color = if (alert.severity == RegimenAlertSeverity.HIGH) {
                      MaterialTheme.colorScheme.onErrorContainer
                    } else {
                      MaterialTheme.colorScheme.onTertiaryContainer
                    },
                  )
                }
              }
            }
          }

          Text(
            text = regimenCheck.disclaimerFa,
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
          )
        }
      }

      OutlinedTextField(
        value = query,
        onValueChange = { query = it.take(80) },
        label = { Text("جست‌وجوی نام ژنریک (فارسی یا انگلیسی)") },
        singleLine = true,
        modifier = Modifier.fillMaxWidth().testTag("pharmacotherapy_kb_search"),
      )

      val results = PharmacotherapyKb.search(data, query)
      if (results.isEmpty()) {
        Text(PHARMACOTHERAPY_UNKNOWN_FA, style = MaterialTheme.typography.bodySmall)
      } else {
        Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
          results.forEach { entry ->
            val isSelected = selectedId == entry.id
            val inRegimen = entry.id in regimenIds
            val existingSignOff = clinicalSignOffs.firstOrNull { it.drugId == entry.id }
            val isCurrentSignOff = PharmacotherapyKb.isSignOffCurrent(existingSignOff, entry, data.revision)
            Row(
              modifier = Modifier.fillMaxWidth(),
              horizontalArrangement = Arrangement.spacedBy(8.dp),
              verticalAlignment = Alignment.CenterVertically,
            ) {
              OutlinedButton(
                onClick = { selectedId = if (isSelected) "" else entry.id },
                modifier = Modifier.weight(1f).minimumInteractiveComponentSize().testTag("pharmacotherapy_drug_${entry.id}"),
              ) {
                Text("${entry.genericNameFa} (${entry.genericName})${if (isCurrentSignOff) " ✓" else ""}")
              }
              FilterChip(
                selected = inRegimen,
                onClick = {
                  regimenIds = if (inRegimen) regimenIds - entry.id else regimenIds + entry.id
                },
                label = { Text(if (inRegimen) "در نسخه ✓" else "+ نسخه") },
                modifier = Modifier.minimumInteractiveComponentSize().testTag("regimen_toggle_${entry.id}"),
              )
            }
            if (isSelected) {
              val fingerprint = remember(entry.id) { PharmacotherapyKb.computeEntryFingerprint(entry) }
              SelectionContainer {
                Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                  Text("وضعیت بازبینی: ${entry.clinicalReviewStatus}", fontWeight = FontWeight.Bold, style = MaterialTheme.typography.bodySmall)
                  Text("اثرانگشت نسخه (SHA-256): ${fingerprint.take(24)}...", style = MaterialTheme.typography.labelSmall)
                  Text("زمینه بازار ایران: ${entry.brandNameContextFa}", style = MaterialTheme.typography.bodySmall)
                  Text("دسته دارویی: ${entry.pharmacologicClass}", style = MaterialTheme.typography.bodySmall)
                  Text("مکانیسم اثر: ${entry.mechanismOfAction}", style = MaterialTheme.typography.bodySmall)
                  Text("اندیکاسیون: ${entry.indication}", style = MaterialTheme.typography.bodySmall)
                  Text("دوزینگ اطفال: ${entry.pediatricDosing}", style = MaterialTheme.typography.bodySmall)
                  Text("دوز وزنی: ${entry.weightBasedDosing}", style = MaterialTheme.typography.bodySmall)
                  Text("سقف تک‌دوز / روزانه: ${entry.maximumSingleDose} — ${entry.maximumDailyDose}", style = MaterialTheme.typography.bodySmall)
                  Text("فاصله و طول دوره: ${entry.frequency} • ${entry.duration}", style = MaterialTheme.typography.bodySmall)
                  Text("حداقل سن: ${entry.minimumAge}", style = MaterialTheme.typography.bodySmall)
                  Text("موارد منع مصرف: ${entry.contraindications}", style = MaterialTheme.typography.bodySmall)
                  Text("احتیاط‌ها: ${entry.precautions}", style = MaterialTheme.typography.bodySmall)
                  Text("تعدیل کلیوی: ${entry.renalAdjustment}", style = MaterialTheme.typography.bodySmall)
                  Text("تعدیل کبدی: ${entry.hepaticAdjustment}", style = MaterialTheme.typography.bodySmall)
                  Text("تداخلات دارویی: ${entry.drugInteractions}", style = MaterialTheme.typography.bodySmall)
                  Text("عوارض جانبی: ${entry.adverseEffects}", style = MaterialTheme.typography.bodySmall)
                  Text("پایش: ${entry.monitoring}", style = MaterialTheme.typography.bodySmall)
                  Text("مصرف و نگهداری: ${entry.administration} • ${entry.storage}", style = MaterialTheme.typography.bodySmall)
                  Text("مشاوره داروساز: ${entry.counseling}", style = MaterialTheme.typography.bodySmall)
                  Text("وضعیت Off-label: ${entry.offLabelStatus}", style = MaterialTheme.typography.bodySmall)
                  Text(
                    "منبع: ${entry.evidenceSource.publisher} — ${entry.evidenceSource.section}\n${entry.evidenceSource.url} (${entry.evidenceSource.retrievedOn})",
                    style = MaterialTheme.typography.bodySmall,
                  )
                }
              }

              HorizontalDivider(color = manoBorderColor(), modifier = Modifier.padding(vertical = 4.dp))

              // Clinical Review Sign-Off Ledger (P3 — auditable version lock, never auto-publishes to family)
              Surface(
                shape = RoundedCornerShape(14.dp),
                border = BorderStroke(1.dp, if (isCurrentSignOff) sageAccent.copy(alpha = 0.5f) else cautionAccent.copy(alpha = 0.5f)),
                color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.45f),
                modifier = Modifier.fillMaxWidth().testTag("pharmacotherapy_signoff_panel_${entry.id}"),
              ) {
                Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                  Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    Icon(
                      Icons.Rounded.VerifiedUser,
                      contentDescription = null,
                      tint = if (isCurrentSignOff) sageAccent else cautionAccent,
                      modifier = Modifier.size(18.dp),
                    )
                    Text(
                      text = "دفتر امضای بازبینی بالینی و قفل نسخه (P3)",
                      style = MaterialTheme.typography.labelLarge,
                      fontWeight = FontWeight.Bold,
                    )
                  }
                  Text(
                    text =
                      when {
                        existingSignOff == null -> "وضعیت قفل نسخه: بدون امضا (NEEDS_CLINICAL_REVIEW)"
                        isCurrentSignOff ->
                          "امضای معتبر برای همین نسخه توسط ${existingSignOff.reviewerNameFa} (${existingSignOff.reviewerRoleFa}) در ${existingSignOff.signedAtIso}"
                        else ->
                          "امضای قبلی منقضی شده است (محتوای دارو پس از امضا تغییر کرده و نیازمند بازبینی مجدد است)."
                      },
                    style = MaterialTheme.typography.bodySmall,
                    color = if (isCurrentSignOff) sageAccent else cautionAccent,
                  )

                  OutlinedTextField(
                    value = reviewerNameFa,
                    onValueChange = { reviewerNameFa = it.take(80) },
                    label = { Text("نام و نام خانوادگی بازبین بالینی *") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth().testTag("signoff_reviewer_name_${entry.id}"),
                  )
                  Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                    OutlinedTextField(
                      value = reviewerRoleFa,
                      onValueChange = { reviewerRoleFa = it.take(60) },
                      label = { Text("سمت / تخصص") },
                      singleLine = true,
                      modifier = Modifier.weight(1f),
                    )
                    OutlinedTextField(
                      value = reviewerLicenseId,
                      onValueChange = { reviewerLicenseId = it.take(32) },
                      label = { Text("شماره نظام (اختیاری)") },
                      singleLine = true,
                      modifier = Modifier.weight(1f),
                    )
                  }
                  FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    FilterChip(
                      selected = signOffDecision == ClinicalSignOffDecision.APPROVED_BY_CLINICIAN,
                      onClick = { signOffDecision = ClinicalSignOffDecision.APPROVED_BY_CLINICIAN },
                      label = { Text("تأیید علمی همین نسخه") },
                      modifier = Modifier.minimumInteractiveComponentSize(),
                    )
                    FilterChip(
                      selected = signOffDecision == ClinicalSignOffDecision.CHANGES_REQUESTED,
                      onClick = { signOffDecision = ClinicalSignOffDecision.CHANGES_REQUESTED },
                      label = { Text("نیازمند اصلاح") },
                      modifier = Modifier.minimumInteractiveComponentSize(),
                    )
                  }
                  OutlinedTextField(
                    value = signOffNoteFa,
                    onValueChange = { signOffNoteFa = it.take(240) },
                    label = { Text("یادداشت بازبینی بالینی (اختیاری)") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth(),
                  )

                  Button(
                    enabled = reviewerNameFa.trim().length >= 3,
                    onClick = {
                      val now = Date()
                      val isoDate = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss'Z'", Locale.US).format(now)
                      val labelFa = java.text.DateFormat.getDateTimeInstance(java.text.DateFormat.SHORT, java.text.DateFormat.SHORT, Locale.forLanguageTag("fa-IR")).format(now)
                      val record =
                        ClinicalSignOffRecord(
                          id = "signoff_${entry.id}_${now.time}",
                          drugId = entry.id,
                          kbRevision = data.revision,
                          contentFingerprint = fingerprint,
                          reviewerNameFa = reviewerNameFa.trim(),
                          reviewerRoleFa = reviewerRoleFa.trim().ifBlank { "داروساز بالینی" },
                          reviewerLicenseId = reviewerLicenseId.trim(),
                          decision = signOffDecision,
                          reviewNoteFa = signOffNoteFa.trim(),
                          signedAtIso = isoDate,
                          signedAtLabelFa = labelFa,
                        )
                      onSaveClinicalSignOff(record)
                      onShowFeedback("امضای ممیزی نسخه برای ${entry.genericNameFa} ثبت شد (بدون انتشار خودکار به خانواده).")
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = DeepForest, contentColor = PureWhite),
                    modifier = Modifier.fillMaxWidth().minimumInteractiveComponentSize().testTag("signoff_submit_btn_${entry.id}"),
                  ) {
                    Text("ثبت امضای ممیزی و قفل نسخه (SHA-256)")
                  }

                  if (existingSignOff != null) {
                    val auditText = PharmacotherapyKb.buildSignOffAuditText(entry, existingSignOff, data.revision)
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                      OutlinedButton(
                        onClick = {
                          val copied = ManoLinkShareHelper.copyToClipboard(context, "MANO Clinical Sign-Off Audit", auditText)
                          onShowFeedback(if (copied) "برگه ممیزی امضا کپی شد." else "امکان کپی فراهم نشد.")
                        },
                        modifier = Modifier.weight(1f).minimumInteractiveComponentSize(),
                      ) {
                        Icon(Icons.Rounded.ContentCopy, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(4.dp))
                        Text("کپی ممیزی")
                      }
                      OutlinedButton(
                        onClick = {
                          val res =
                            ClinicalReportPdfHelper.generateAndSharePdf(
                              context = context,
                              filePrefix = "mano_signoff_${entry.id}",
                              titleFa = "برگه ممیزی امضای بالینی — ${entry.genericNameFa}",
                              subtitleFa = "نسخه ${existingSignOff.kbRevision}",
                              badgeFa = existingSignOff.decision.name,
                              bodyTextFa = auditText,
                            )
                          if (res.isFailure) onShowFeedback("امکان ساخت PDF ممیزی فراهم نشد.")
                        },
                        modifier = Modifier.weight(1f).minimumInteractiveComponentSize(),
                      ) {
                        Icon(Icons.Rounded.PictureAsPdf, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(4.dp))
                        Text("PDF ممیزی")
                      }
                    }
                  }
                  Text(
                    text = "تذکر حاکمیتی: ثبت امضا صرفاً برای مستندسازی و ممیزی داروساز است و تا زمان تایید انتشار رسمی، محتوا را به‌طور خودکار برای خانواده منتشر نمی‌کند.",
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                  )
                }
              }
            }
          }
        }
      }

      data.limitationsFa.forEach { lim ->
        Text("• $lim", style = MaterialTheme.typography.bodySmall)
      }
    }
  }
}
