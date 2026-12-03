package com.example.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.domain.util.clinicalReviewWorksheet
import com.example.domain.util.clinicalReviewGapsFa
import com.example.domain.util.buildClinicalReviewWorksheetText
import com.example.ui.components.ManoButton
import com.example.ui.components.ManoButtonVariant
import com.example.ui.components.ManoCard

@Composable
fun ClinicalRuleReviewDeskNative(
  clinicalSignOffs: List<com.example.domain.util.ClinicalSignOffRecord> = emptyList(),
  onSaveClinicalSignOff: (com.example.domain.util.ClinicalSignOffRecord) -> Unit = {},
  onShowFeedback: (String) -> Unit = {},
) {
  val context = LocalContext.current
  val raw = remember(context) { runCatching { context.assets.open("fever-rule-review.json").bufferedReader().use { it.readText() } }.getOrNull() }
  val desk = remember(raw) { clinicalReviewWorksheet(raw) }
  var selected by remember { mutableStateOf("") }
  ManoCard(title = "میز بازبینی علمی قواعد", testTag = "clinical_rule_review_desk") {
    if (desk == null) {
      Text("رجیستر معتبر نیست؛ بازبینی متوقف است.", color = MaterialTheme.colorScheme.error)
    } else {
      Text("نسخه ${desk.revision} • ${desk.rules.size} قاعده در انتظار بررسی • صفر قاعده جدید فعال", style = MaterialTheme.typography.bodySmall)
      Text("فقط آماده‌سازی مستندات؛ هیچ اطلاعات بیمار یا تأیید رسمی ثبت نمی‌شود.", style = MaterialTheme.typography.bodySmall)
      Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
        desk.rules.forEach { rule ->
          ManoButton(
            text = rule.titleFa,
            onClick = { selected = if (selected == rule.id) "" else rule.id },
            variant = if (selected == rule.id) ManoButtonVariant.Secondary else ManoButtonVariant.Outlined,
            fullWidth = true,
            testTag = "clinical_review_${rule.id}",
          )
          if (selected == rule.id) {
            Text("اطلاعات لازم: " + rule.inputsFa.joinToString("، "), style = MaterialTheme.typography.bodySmall)
            Text("منابع پیشنهادی، نیازمند تطبیق نسخه", fontWeight = FontWeight.Bold)
            SelectionContainer {
              Column { rule.sources.forEach { source -> Text("${source.publisher} — ${source.locator}\n${source.url}", style = MaterialTheme.typography.bodySmall) } }
            }
            Text("شروط باقی‌مانده", fontWeight = FontWeight.Bold)
            clinicalReviewGapsFa.forEach { Text("• $it", style = MaterialTheme.typography.bodySmall) }
            Text("برگه بازبینی (متن را برای کپی انتخاب کنید)", fontWeight = FontWeight.Bold)
            SelectionContainer { Text(buildClinicalReviewWorksheetText(raw,rule.id).orEmpty(), style = MaterialTheme.typography.bodySmall) }
          }
        }
      }
    }
  }
  G6pdReviewDeskNative()
  CoughReviewDeskNative()
  NeonatalDropsReviewDeskNative()
  SupplementCompareDeskNative()
  AntibioticLabelDeskNative()
  CounselingReviewDeskNative()
  IranProductEvidenceDeskNative()
  PharmacotherapyKbDeskNative(
    clinicalSignOffs = clinicalSignOffs,
    onSaveClinicalSignOff = onSaveClinicalSignOff,
    onShowFeedback = onShowFeedback,
  )
}
