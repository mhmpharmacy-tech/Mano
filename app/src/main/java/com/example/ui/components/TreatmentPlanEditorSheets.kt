package com.example.ui.components

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.Checkbox
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.domain.model.PediatricTreatmentPlan
import com.example.domain.model.TreatmentDosageForm
import com.example.domain.model.TreatmentMedicationItem
import com.example.domain.util.PersianNormalizer
import java.util.UUID

@OptIn(ExperimentalMaterial3Api::class, ExperimentalLayoutApi::class)
@Composable
fun TreatmentMedicationEditorSheet(
  existing: TreatmentMedicationItem?,
  onDismiss: () -> Unit,
  onSave: (TreatmentMedicationItem) -> Unit,
) {
  val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
  var name by remember(existing) { mutableStateOf(existing?.nameWithStrengthFa ?: "") }
  var form by remember(existing) { mutableStateOf(existing?.form ?: TreatmentDosageForm.SYRUP_SUSPENSION) }
  var doseAmount by remember(existing) { mutableStateOf(existing?.doseAmountFa ?: "") }
  var scheduleLabel by remember(existing) { mutableStateOf(existing?.scheduleLabelFa ?: "") }
  var foodRelation by remember(existing) { mutableStateOf(existing?.foodRelationFa ?: "مطابق دستور داروخانه") }
  var note by remember(existing) { mutableStateOf(existing?.counselingNoteFa ?: "") }
  var slots by remember(existing) { mutableIntStateOf(existing?.dailyDoseSlots?.coerceIn(1, 6) ?: 2) }
  var isWarning by remember(existing) { mutableStateOf(existing?.isWarningHighlight ?: false) }
  var errorFa by remember { mutableStateOf<String?>(null) }

  ModalBottomSheet(onDismissRequest = onDismiss, sheetState = sheetState) {
    Column(
      modifier =
        Modifier
          .fillMaxWidth()
          .verticalScroll(rememberScrollState())
          .padding(horizontal = 16.dp, vertical = 8.dp),
      verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
      Text(
        text = if (existing == null) "افزودن داروی برنامه درمانی" else "ویرایش داروی برنامه درمانی",
        style = MaterialTheme.typography.titleMedium,
        fontWeight = FontWeight.Bold,
      )
      OutlinedTextField(
        value = name,
        onValueChange = { name = it; errorFa = null },
        label = { Text("نام دارو و غلظت طبق برچسب داروخانه") },
        singleLine = true,
        modifier = Modifier.fillMaxWidth().testTag("rx_med_name_input"),
      )
      Text("شکل دارویی:", style = MaterialTheme.typography.labelLarge)
      FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
        TreatmentDosageForm.entries.forEach { entry ->
          FilterChip(
            selected = form == entry,
            onClick = { form = entry },
            label = { Text(entry.labelFa) },
          )
        }
      }
      OutlinedTextField(
        value = doseAmount,
        onValueChange = { doseAmount = it; errorFa = null },
        label = { Text("مقدار مصرف هر نوبت (مثلاً ۲.۵ میلی‌لیتر طبق دستور)") },
        singleLine = true,
        modifier = Modifier.fillMaxWidth().testTag("rx_med_dose_input"),
      )
      OutlinedTextField(
        value = scheduleLabel,
        onValueChange = { scheduleLabel = it; errorFa = null },
        label = { Text("زمان‌بندی (مثلاً هر ۸ ساعت یا فقط در صورت تب)") },
        singleLine = true,
        modifier = Modifier.fillMaxWidth().testTag("rx_med_schedule_input"),
      )
      OutlinedTextField(
        value = foodRelation,
        onValueChange = { foodRelation = it },
        label = { Text("ارتباط با غذا / شیر") },
        singleLine = true,
        modifier = Modifier.fillMaxWidth(),
      )
      Text("تعداد نوبت روزانه:", style = MaterialTheme.typography.labelLarge)
      FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
        (1..6).forEach { count ->
          FilterChip(
            selected = slots == count,
            onClick = { slots = count },
            label = { Text("${PersianNormalizer.toPersianDigits(count.toString())} نوبت") },
          )
        }
      }
      OutlinedTextField(
        value = note,
        onValueChange = { note = it },
        label = { Text("توضیح یا هشدار داروساز روی برچسب") },
        modifier = Modifier.fillMaxWidth(),
      )
      Row(verticalAlignment = Alignment.CenterVertically) {
        Checkbox(checked = isWarning, onCheckedChange = { isWarning = it })
        Text("برجسته‌سازی به‌عنوان داروی نیازمند دقت ویژه", style = MaterialTheme.typography.bodySmall)
      }
      if (errorFa != null) {
        Text(errorFa!!, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.error)
      }
      Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        OutlinedButton(
          onClick = onDismiss,
          modifier = Modifier.weight(1f).minimumInteractiveComponentSize(),
        ) {
          Text("انصراف")
        }
        Button(
          onClick = {
            if (name.isBlank() || doseAmount.isBlank() || scheduleLabel.isBlank()) {
              errorFa = "نام دارو، مقدار مصرف و زمان‌بندی را کامل وارد کنید."
            } else {
              onSave(
                TreatmentMedicationItem(
                  id = existing?.id ?: "rx_${UUID.randomUUID().toString().take(8)}",
                  nameWithStrengthFa = name.trim(),
                  form = form,
                  doseAmountFa = doseAmount.trim(),
                  scheduleLabelFa = scheduleLabel.trim(),
                  foodRelationFa = foodRelation.trim().ifBlank { "مطابق دستور داروخانه" },
                  counselingNoteFa = note.trim(),
                  isWarningHighlight = isWarning,
                  dailyDoseSlots = slots,
                  completedSlotTimesFa = existing?.completedSlotTimesFa ?: emptyMap(),
                ),
              )
            }
          },
          modifier = Modifier.weight(1f).minimumInteractiveComponentSize().testTag("rx_med_save_btn"),
        ) {
          Text("ذخیره دارو")
        }
      }
      Spacer(Modifier.height(20.dp))
    }
  }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun TreatmentHeaderEditorSheet(
  plan: PediatricTreatmentPlan,
  onDismiss: () -> Unit,
  onSave: (pharmacyNameFa: String, pharmacistBadgeFa: String, prescriptionDateFa: String, storageInstructionFa: String) -> Unit,
  onResetToSample: () -> Unit,
) {
  val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
  var pharmacyName by remember(plan) { mutableStateOf(plan.pharmacyNameFa) }
  var pharmacistBadge by remember(plan) { mutableStateOf(plan.pharmacistBadgeFa) }
  var prescriptionDate by remember(plan) { mutableStateOf(plan.prescriptionDateFa) }
  var storageInstruction by remember(plan) { mutableStateOf(plan.storageInstructionFa) }

  ModalBottomSheet(onDismissRequest = onDismiss, sheetState = sheetState) {
    Column(
      modifier =
        Modifier
          .fillMaxWidth()
          .verticalScroll(rememberScrollState())
          .padding(horizontal = 16.dp, vertical = 8.dp),
      verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
      Text(
        text = "مشخصات سربرگ و نگهداری نسخه",
        style = MaterialTheme.typography.titleMedium,
        fontWeight = FontWeight.Bold,
      )
      OutlinedTextField(
        value = pharmacyName,
        onValueChange = { pharmacyName = it },
        label = { Text("نام داروخانه یا کلینیک") },
        singleLine = true,
        modifier = Modifier.fillMaxWidth().testTag("rx_header_pharmacy_input"),
      )
      OutlinedTextField(
        value = pharmacistBadge,
        onValueChange = { pharmacistBadge = it },
        label = { Text("عنوان مراقبت / داروساز") },
        singleLine = true,
        modifier = Modifier.fillMaxWidth(),
      )
      OutlinedTextField(
        value = prescriptionDate,
        onValueChange = { prescriptionDate = it },
        label = { Text("تاریخ نسخه") },
        singleLine = true,
        modifier = Modifier.fillMaxWidth(),
      )
      OutlinedTextField(
        value = storageInstruction,
        onValueChange = { storageInstruction = it },
        label = { Text("شرایط نگهداری داروها") },
        modifier = Modifier.fillMaxWidth(),
      )
      Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        OutlinedButton(
          onClick = onDismiss,
          modifier = Modifier.weight(1f).minimumInteractiveComponentSize(),
        ) {
          Text("بستن")
        }
        Button(
          onClick = {
            onSave(pharmacyName, pharmacistBadge, prescriptionDate, storageInstruction)
            onDismiss()
          },
          modifier = Modifier.weight(1f).minimumInteractiveComponentSize().testTag("rx_header_save_btn"),
        ) {
          Text("ذخیره سربرگ")
        }
      }
      TextButton(
        onClick = {
          onResetToSample()
          onDismiss()
        },
        modifier = Modifier.fillMaxWidth().minimumInteractiveComponentSize().testTag("rx_header_reset_btn"),
      ) {
        Text("بازنشانی به نمونه پایه")
      }
      Spacer(Modifier.height(20.dp))
    }
  }
}
