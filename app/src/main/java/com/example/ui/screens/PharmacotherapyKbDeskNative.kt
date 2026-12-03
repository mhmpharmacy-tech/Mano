package com.example.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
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
import com.example.domain.util.PHARMACOTHERAPY_UNKNOWN_FA
import com.example.domain.util.PharmacotherapyKb
import com.example.domain.util.RegimenAlertSeverity
import com.example.ui.components.SectionCard

@Composable
fun PharmacotherapyKbDeskNative() {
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

  SectionCard(modifier = Modifier.testTag("pharmacotherapy_kb_desk")) {
    Text(
      text = "بانک علمی فارماکوتراپی اطفال (۲۰ داروی اولویت‌دار)",
      style = MaterialTheme.typography.titleMedium,
      fontWeight = FontWeight.Bold,
    )
    if (data == null) {
      Text(
        text = "رجیستر فارماکوتراپی اطفال قابل اعتبارسنجی نیست؛ نمایش متوقف است.",
        color = MaterialTheme.colorScheme.error,
      )
    } else {
      Text(
        text = "نسخه ${data.revision} • ${data.entries.size} دارو • وضعیت: NEEDS_CLINICAL_REVIEW (انتشار برای خانواده مسدود است)",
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
            Row(
              modifier = Modifier.fillMaxWidth(),
              horizontalArrangement = Arrangement.spacedBy(8.dp),
              verticalAlignment = Alignment.CenterVertically,
            ) {
              OutlinedButton(
                onClick = { selectedId = if (isSelected) "" else entry.id },
                modifier = Modifier.weight(1f).testTag("pharmacotherapy_drug_${entry.id}"),
              ) {
                Text("${entry.genericNameFa} (${entry.genericName})")
              }
              FilterChip(
                selected = inRegimen,
                onClick = {
                  regimenIds = if (inRegimen) regimenIds - entry.id else regimenIds + entry.id
                },
                label = { Text(if (inRegimen) "در نسخه ✓" else "+ نسخه") },
                modifier = Modifier.testTag("regimen_toggle_${entry.id}"),
              )
            }
            if (isSelected) {
              SelectionContainer {
                Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                  Text("وضعیت بازبینی: ${entry.clinicalReviewStatus}", fontWeight = FontWeight.Bold, style = MaterialTheme.typography.bodySmall)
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
