package com.example.ui.screens

import android.graphics.Bitmap
import android.graphics.ImageDecoder
import android.net.Uri
import android.os.Build
import android.provider.MediaStore
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.BorderStroke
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
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.Edit
import androidx.compose.material.icons.rounded.LocalPharmacy
import androidx.compose.material.icons.rounded.Medication
import androidx.compose.material.icons.rounded.PhotoLibrary
import androidx.compose.material.icons.rounded.QrCodeScanner
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material.icons.rounded.Save
import androidx.compose.material3.Checkbox
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.example.domain.model.ChildProfileDemo
import com.example.domain.model.SavedSyrupScan
import com.example.domain.util.ClinicalNumberInput
import com.example.domain.util.LiquidDoseVisualizerEngine
import com.example.domain.util.LiquidFormulationId
import com.example.ui.components.AlertSeverity
import com.example.ui.components.ManoButton
import com.example.ui.components.ManoButtonVariant
import com.example.ui.components.ManoCarePageIntro
import com.example.ui.components.ManoCircularProgressSize
import com.example.ui.components.ManoIconButton
import com.example.ui.components.ManoInput
import com.example.ui.components.ManoTurquoiseLoadingRing
import com.example.ui.components.SectionCard
import com.example.ui.components.SeverityAlert
import com.example.ui.theme.CautionAmber
import com.example.ui.theme.DarkGold
import com.example.ui.theme.DarkPrimary
import com.example.ui.theme.DeepTeal
import com.example.ui.theme.ManoTheme
import com.example.ui.theme.manoBorderColor
import com.example.ui.theme.manoCardSurface
import com.example.ui.theme.manoSemanticAccent
import com.example.ui.viewmodel.SyrupScannerUiState
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun SyrupScannerScreen(
  scannerUiState: SyrupScannerUiState,
  savedScans: List<SavedSyrupScan>,
  childProfile: ChildProfileDemo?,
  childBirthDateEpochMs: Long?,
  isCloudSignedIn: Boolean,
  onAnalyzeBitmap: (Bitmap) -> Unit,
  onStartManualFallback: () -> Unit,
  onEditDrugName: (String) -> Unit,
  onEditIngredient: (String) -> Unit,
  onEditDosageForm: (String) -> Unit,
  onAdjustStrength: (mg: Double?, perMl: Double?) -> Unit,
  onSelectCalibratedPreset: (LiquidFormulationId) -> Unit,
  onSetParentVerified: (Boolean) -> Unit,
  onRefreshChildContext: () -> Unit,
  onConfirmSaveAndOpen3D: (formulationId: String, drugNameFa: String, mgPerMl: Double) -> Unit,
  onConfirmSaveOnly: () -> Unit,
  onLoadSavedScan: (SavedSyrupScan) -> Unit,
  onDeleteSavedScan: (SavedSyrupScan) -> Unit,
  onResetScanner: () -> Unit,
  onOpenMyChildProfile: () -> Unit,
  onOpenMedicinesSyringe: () -> Unit,
  onOpenAskPharmacist: () -> Unit,
  onFeedback: (String) -> Unit,
) {
  val context = LocalContext.current
  val scope = rememberCoroutineScope()
  val tealAccent = manoSemanticAccent(DeepTeal, DarkPrimary)
  val goldAccent = manoSemanticAccent(CautionAmber, DarkGold)

  LaunchedEffect(childProfile, childBirthDateEpochMs) {
    onRefreshChildContext()
  }

  // Zero-permission Android Photo Picker (Play Creator Track Policy compliant)
  val photoPickerLauncher =
    rememberLauncherForActivityResult(ActivityResultContracts.PickVisualMedia()) { uri: Uri? ->
      if (uri == null) return@rememberLauncherForActivityResult
      scope.launch {
        val bmp =
          withContext(Dispatchers.IO) {
            runCatching {
              @Suppress("DEPRECATION")
              val raw =
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                  val source = ImageDecoder.createSource(context.contentResolver, uri)
                  ImageDecoder.decodeBitmap(source) { decoder, _, _ ->
                    decoder.isMutableRequired = false
                  }
                } else {
                  MediaStore.Images.Media.getBitmap(context.contentResolver, uri)
                }
              val maxDim = 1024
              if (raw.width > maxDim || raw.height > maxDim) {
                val scale = maxDim.toFloat() / maxOf(raw.width, raw.height).toFloat()
                Bitmap.createScaledBitmap(raw, (raw.width * scale).toInt().coerceAtLeast(1), (raw.height * scale).toInt().coerceAtLeast(1), true)
              } else {
                raw
              }
            }.getOrNull()
          }
        if (bmp != null) {
          onAnalyzeBitmap(bmp)
        } else {
          onFeedback("خواندن تصویر انتخاب‌شده ممکن نشد؛ می‌توانید مقادیر را دستی از روی برچسب وارد کنید.")
        }
      }
    }

  Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.TopCenter) {
    LazyColumn(
      modifier = Modifier.fillMaxSize().widthIn(max = 840.dp).imePadding().testTag("syrup_scanner_list"),
      contentPadding = PaddingValues(horizontal = ManoTheme.spacing.screenHorizontal, vertical = 10.dp),
      verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
      item {
        ManoCarePageIntro(
          titleFa = "استخراج کمکی برچسب شربت و قطره",
          descriptionFa = "خروجی هوش مصنوعی فقط پیش‌نویس است؛ پیش از هر مصرف باید نام دارو و غلظت توسط والد یا داروساز از روی بطری تایید شود.",
          icon = Icons.Rounded.QrCodeScanner,
          accent = goldAccent,
        )
      }

      item {
        SectionCard(modifier = Modifier.testTag("syrup_scanner_actions_card")) {
          Text("۱. انتخاب تصویر برچسب یا ورود مستقیم اطلاعات بطری", style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold)
          Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            ManoButton(
              text = "انتخاب عکس برچسب",
              onClick = {
                photoPickerLauncher.launch(PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly))
              },
              leadingIcon = Icons.Rounded.PhotoLibrary,
              contentPadding = PaddingValues(horizontal = 10.dp, vertical = 10.dp),
              modifier = Modifier.weight(1f),
              testTag = "scanner_pick_photo_btn",
            )
            ManoButton(
              text = "ورود دستی برچسب",
              onClick = onStartManualFallback,
              variant = ManoButtonVariant.Secondary,
              leadingIcon = Icons.Rounded.Edit,
              contentPadding = PaddingValues(horizontal = 10.dp, vertical = 10.dp),
              modifier = Modifier.weight(1f),
              testTag = "scanner_manual_btn",
            )
          }

          Text("یا انتخاب فرآورده استاندارد کالیبره‌شده:", style = MaterialTheme.typography.labelMedium)
          FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            LiquidFormulationId.entries.forEach { preset ->
              FilterChip(
                selected = (scannerUiState as? SyrupScannerUiState.Review)?.analysis?.matchedFormulationId == preset.id,
                onClick = { onSelectCalibratedPreset(preset) },
                label = { Text(preset.shortTagFa) },
                modifier = Modifier.minimumInteractiveComponentSize(),
              )
            }
          }
        }
      }

      when (scannerUiState) {
        SyrupScannerUiState.Idle -> {
          item {
            SeverityAlert(
              severity = AlertSeverity.INFO,
              title = "آماده بررسی برچسب بطری",
              body = "یک عکس واضح از بخش mg/mL روی جعبه یا بطری انتخاب کنید تا پیش‌نویس مشخصات استخراج شود و پس از تایید شما ذخیره گردد.",
            )
          }
        }

        SyrupScannerUiState.Analyzing -> {
          item {
            SectionCard {
              Row(
                modifier = Modifier.fillMaxWidth().padding(8.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(12.dp),
              ) {
                ManoTurquoiseLoadingRing(size = ManoCircularProgressSize.MEDIUM, contentDescriptionFa = "در حال استخراج اطلاعات برچسب")
                Column(modifier = Modifier.weight(1f)) {
                  Text("در حال بررسی محدود و امن تصویر برچسب...", style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold)
                  Text("مقادیر استخراج‌شده نیازمند تطبیق و تایید شما هستند.", style = MaterialTheme.typography.bodySmall)
                }
              }
            }
          }
        }

        is SyrupScannerUiState.Error -> {
          item {
            SeverityAlert(
              severity = AlertSeverity.CAUTION,
              title = "امکان استخراج خودکار فراهم نشد",
              body = scannerUiState.messageFa + "\nمی‌توانید از دکمه «ورود دستی برچسب» یا الگوهای استاندارد بالا استفاده کنید.",
            )
          }
        }

        is SyrupScannerUiState.Review -> {
          val analysis = scannerUiState.analysis
          item {
            val needsReview = analysis.confidenceLevel != "HIGH" || analysis.mgPerMl == null || analysis.drugNameFa == "UNKNOWN"
            SeverityAlert(
              severity = if (needsReview) AlertSeverity.CAUTION else AlertSeverity.INFO,
              title = if (needsReview) "نیازمند بررسی دقیق (REQUIRE_REVIEW)" else "پیش‌نویس استخراج‌شده آماده تطبیق",
              body = analysis.safetyNoteFa,
              modifier = Modifier.testTag("scanner_review_banner"),
            )
          }

          item {
            var mgInput by remember(analysis.mgAmount) { mutableStateOf(analysis.mgAmount?.toString() ?: "") }
            var perMlInput by remember(analysis.perMlAmount) { mutableStateOf(analysis.perMlAmount?.toString() ?: "") }

            SectionCard(modifier = Modifier.testTag("scanner_review_form_card")) {
              Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
              ) {
                Text("۲. بررسی و ویرایش مقادیر برچسب", style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold)
                ManoButton(
                  text = "پاک‌کردن",
                  onClick = onResetScanner,
                  variant = ManoButtonVariant.Outlined,
                  leadingIcon = Icons.Rounded.Refresh,
                  contentPadding = PaddingValues(horizontal = 8.dp, vertical = 6.dp),
                )
              }

              ManoInput(
                value = if (analysis.drugNameFa == "UNKNOWN") "" else analysis.drugNameFa,
                onValueChange = onEditDrugName,
                label = "نام دارو (یا UNKNOWN در صورت ناخوانا بودن)",
                singleLine = true,
                testTag = "scanner_drug_name_input",
              )

              Text("ماده مؤثر و شکل دارو:", style = MaterialTheme.typography.labelLarge)
              FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                listOf("ACETAMINOPHEN", "IBUPROFEN", "CETIRIZINE", "UNKNOWN").forEach { ing ->
                  FilterChip(
                    selected = analysis.activeIngredientKey == ing,
                    onClick = { onEditIngredient(ing) },
                    label = { Text(ing) },
                  )
                }
                listOf("SYRUP", "DROPS", "SUSPENSION", "UNKNOWN").forEach { form ->
                  FilterChip(
                    selected = analysis.dosageForm == form,
                    onClick = { onEditDosageForm(form) },
                    label = { Text(form) },
                  )
                }
              }

              Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                ManoInput(
                  value = mgInput,
                  onValueChange = { raw ->
                    mgInput = raw
                    val parsedMg = ClinicalNumberInput.decimal(raw)
                    val parsedPerMl = ClinicalNumberInput.decimal(perMlInput)
                    onAdjustStrength(parsedMg, parsedPerMl)
                  },
                  label = "مقدار mg (مثلاً 120)",
                  singleLine = true,
                  forceLtrValue = true,
                  keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                  modifier = Modifier.weight(1f),
                  testTag = "scanner_mg_input",
                )
                ManoInput(
                  value = perMlInput,
                  onValueChange = { raw ->
                    perMlInput = raw
                    val parsedMg = ClinicalNumberInput.decimal(mgInput)
                    val parsedPerMl = ClinicalNumberInput.decimal(raw)
                    onAdjustStrength(parsedMg, parsedPerMl)
                  },
                  label = "در چند mL (مثلاً 5)",
                  singleLine = true,
                  forceLtrValue = true,
                  keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                  modifier = Modifier.weight(1f),
                  testTag = "scanner_perml_input",
                )
              }

              Text(
                text = "غلظت استخراج‌شده: ${analysis.concentrationDisplayFa} • سطح اطمینان: ${analysis.confidenceLevel}",
                style = MaterialTheme.typography.labelMedium,
                color = tealAccent,
              )

              analysis.dosePreview?.let { preview ->
                Surface(
                  color = manoCardSurface(),
                  shape = RoundedCornerShape(12.dp),
                  border = BorderStroke(1.dp, manoBorderColor()),
                  modifier = Modifier.fillMaxWidth(),
                ) {
                  Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    Text("پیش‌نمایش قطعی سرنگ (مستقل از AI):", style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold)
                    Text(
                      text =
                        if (preview.isBlocked) preview.alertTitleFa
                        else "${LiquidDoseVisualizerEngine.formatMl(preview.recommendedMl)} • ${preview.alertTitleFa}",
                      style = MaterialTheme.typography.bodySmall,
                    )
                  }
                }
              }

              Row(
                verticalAlignment = Alignment.CenterVertically,
                modifier = Modifier.fillMaxWidth(),
              ) {
                Checkbox(
                  checked = analysis.parentVerified,
                  onCheckedChange = onSetParentVerified,
                  modifier = Modifier.minimumInteractiveComponentSize().testTag("scanner_parent_confirm_checkbox"),
                )
                Text(
                  text = "نام دارو، ماده مؤثر و غلظت (mg/mL) را مستقیماً با برچسب واقعی بطری تطبیق داده‌ام.",
                  style = MaterialTheme.typography.bodySmall,
                )
              }

              val canSave = analysis.parentVerified && analysis.mgPerMl != null && analysis.mgPerMl > 0.0
              Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                ManoButton(
                  text = if (isCloudSignedIn) "ذخیره ابری" else "ذخیره محلی",
                  onClick = onConfirmSaveOnly,
                  variant = ManoButtonVariant.Secondary,
                  enabled = canSave,
                  leadingIcon = Icons.Rounded.Save,
                  contentPadding = PaddingValues(horizontal = 10.dp, vertical = 10.dp),
                  modifier = Modifier.weight(1f),
                  testTag = "scanner_save_only_btn",
                )
                ManoButton(
                  text = "تایید و محاسبه سرنگ",
                  onClick = {
                    val mgPerMl = analysis.mgPerMl ?: return@ManoButton
                    onConfirmSaveAndOpen3D(analysis.matchedFormulationId, analysis.drugNameFa, mgPerMl)
                  },
                  enabled = canSave,
                  leadingIcon = Icons.Rounded.Medication,
                  contentPadding = PaddingValues(horizontal = 10.dp, vertical = 10.dp),
                  modifier = Modifier.weight(1f),
                  testTag = "scanner_open_dose_btn",
                )
              }
            }
          }
        }
      }

      if (savedScans.isNotEmpty()) {
        item {
          Text("برچسب‌های تاییدشده قبلی:", style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold)
        }
        items(savedScans, key = { it.id }) { scan ->
          Surface(
            color = manoCardSurface(),
            shape = RoundedCornerShape(14.dp),
            border = BorderStroke(1.dp, manoBorderColor()),
            modifier = Modifier.fillMaxWidth(),
          ) {
            Row(
              modifier = Modifier.padding(12.dp),
              verticalAlignment = Alignment.CenterVertically,
              horizontalArrangement = Arrangement.SpaceBetween,
            ) {
              Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                Text(scan.drugNameFa, style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold)
                Text("${scan.concentrationDisplayFa} • ${scan.confidenceLevel}", style = MaterialTheme.typography.bodySmall, color = tealAccent)
              }
              ManoButton(
                text = "بازبینی",
                onClick = { onLoadSavedScan(scan) },
                variant = ManoButtonVariant.Outlined,
                contentPadding = PaddingValues(horizontal = 8.dp, vertical = 6.dp),
              )
              ManoIconButton(
                icon = Icons.Rounded.DeleteOutline,
                contentDescription = "حذف برچسب ذخیره‌شده",
                onClick = { onDeleteSavedScan(scan) },
                tint = MaterialTheme.colorScheme.error,
              )
            }
          }
        }
      }

      item {
        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
          ManoButton(
            text = "پرونده کودک",
            onClick = onOpenMyChildProfile,
            variant = ManoButtonVariant.Secondary,
            contentPadding = PaddingValues(horizontal = 8.dp, vertical = 8.dp),
            modifier = Modifier.weight(1f),
          )
          ManoButton(
            text = "سرنگ آموزشی",
            onClick = onOpenMedicinesSyringe,
            variant = ManoButtonVariant.Secondary,
            contentPadding = PaddingValues(horizontal = 8.dp, vertical = 8.dp),
            modifier = Modifier.weight(1f),
          )
          ManoButton(
            text = "داروساز",
            onClick = onOpenAskPharmacist,
            variant = ManoButtonVariant.Secondary,
            leadingIcon = Icons.Rounded.LocalPharmacy,
            contentPadding = PaddingValues(horizontal = 8.dp, vertical = 8.dp),
            modifier = Modifier.weight(1f),
          )
        }
      }
    }
  }
}
