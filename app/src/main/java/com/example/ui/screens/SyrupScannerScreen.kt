package com.example.ui.screens

import android.content.ActivityNotFoundException
import android.content.Context
import android.graphics.Bitmap
import android.graphics.ImageDecoder
import android.net.Uri
import android.os.Build
import android.provider.MediaStore
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Cancel
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.Edit
import androidx.compose.material.icons.rounded.ExpandLess
import androidx.compose.material.icons.rounded.ExpandMore
import androidx.compose.material.icons.rounded.LocalPharmacy
import androidx.compose.material.icons.rounded.Medication
import androidx.compose.material.icons.rounded.PhotoCamera
import androidx.compose.material.icons.rounded.PhotoLibrary
import androidx.compose.material.icons.rounded.QrCodeScanner
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material.icons.rounded.Save
import androidx.compose.material3.Checkbox
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.core.content.FileProvider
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
import com.example.ui.components.ManoIconScale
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
import com.example.ui.viewmodel.SyrupScannerLabelsFa
import com.example.ui.viewmodel.SyrupScannerUiState
import java.io.File
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun SyrupScannerScreen(
  scannerUiState: SyrupScannerUiState,
  capturedPreview: Bitmap? = null,
  savedScans: List<SavedSyrupScan>,
  childProfile: ChildProfileDemo?,
  childBirthDateEpochMs: Long?,
  isCloudSignedIn: Boolean,
  onAnalyzeBitmap: (Bitmap) -> Unit,
  onCancelAnalysis: () -> Unit = {},
  onStartManualFallback: (keepPreview: Boolean) -> Unit,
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
  val colors = ManoTheme.colors
  val tealAccent = manoSemanticAccent(DeepTeal, DarkPrimary)
  val goldAccent = manoSemanticAccent(CautionAmber, DarkGold)

  var showManualFallback by rememberSaveable { mutableStateOf(false) }
  var pendingCameraFile by remember { mutableStateOf<File?>(null) }

  LaunchedEffect(childProfile, childBirthDateEpochMs) {
    onRefreshChildContext()
  }

  DisposableEffect(Unit) {
    onDispose {
      pendingCameraFile?.delete()
      cleanupScannerCacheDir(context)
    }
  }

  // Zero-permission system camera capture via FileProvider cache URI (Play Policy compliant)
  val cameraCaptureLauncher =
    rememberLauncherForActivityResult(ActivityResultContracts.TakePicture()) { captured ->
      val file = pendingCameraFile
      pendingCameraFile = null
      if (!captured || file == null || !file.exists()) {
        file?.delete()
        return@rememberLauncherForActivityResult
      }
      val uri = FileProvider.getUriForFile(context, "${context.packageName}.fileprovider", file)
      scope.launch {
        val bmp = decodeScaledBitmap(context, uri)
        withContext(Dispatchers.IO) { file.delete() }
        if (bmp != null) {
          showManualFallback = false
          onAnalyzeBitmap(bmp)
        } else {
          onFeedback("خواندن عکس گرفته‌شده ممکن نشد؛ می‌توانید دوباره عکس بگیرید یا مقدار را دستی وارد کنید.")
        }
      }
    }

  // Zero-permission Android Photo Picker (Play Policy compliant)
  val photoPickerLauncher =
    rememberLauncherForActivityResult(ActivityResultContracts.PickVisualMedia()) { uri: Uri? ->
      if (uri == null) return@rememberLauncherForActivityResult
      scope.launch {
        val bmp = decodeScaledBitmap(context, uri)
        if (bmp != null) {
          showManualFallback = false
          onAnalyzeBitmap(bmp)
        } else {
          onFeedback("خواندن تصویر انتخاب‌شده ممکن نشد؛ می‌توانید مقادیر را دستی از روی برچسب وارد کنید.")
        }
      }
    }

  fun launchSystemCamera() {
    runCatching {
      val dir = File(context.cacheDir, "scanner_captures").apply { mkdirs() }
      val file = File(dir, "label_${System.currentTimeMillis()}.jpg")
      val uri = FileProvider.getUriForFile(context, "${context.packageName}.fileprovider", file)
      pendingCameraFile?.delete()
      pendingCameraFile = file
      cameraCaptureLauncher.launch(uri)
    }.onFailure { err ->
      pendingCameraFile?.delete()
      pendingCameraFile = null
      val msg =
        if (err is ActivityNotFoundException) {
          "دوربین روی این دستگاه در دسترس نیست؛ می‌توانید عکس برچسب را از گالری انتخاب کنید."
        } else {
          "باز کردن دوربین ممکن نشد؛ می‌توانید عکس برچسب را از گالری انتخاب کنید."
        }
      onFeedback(msg)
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
          titleFa = "اسکنر برچسب شربت و قطره",
          descriptionFa = "از قسمت mg و mL روی بطری عکس بگیرید تا پیش‌نویس غلظت استخراج شود. هیچ نتیجهٔ خودکاری جایگزین بررسی مستقیم برچسب توسط والد نیست.",
          icon = Icons.Rounded.QrCodeScanner,
          accent = colors.sky.accent,
        )
      }

      // Step 1: Focused Camera-First Capture Card (zero library clutter)
      item {
        SectionCard(modifier = Modifier.testTag("syrup_scanner_actions_card")) {
          Box(
            modifier =
              Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(16.dp))
                .background(colors.sky.container.copy(alpha = 0.55f))
                .drawBehind {
                  val stroke = 3.dp.toPx()
                  val corner = 18.dp.toPx()
                  val inset = 10.dp.toPx()
                  val c = colors.sky.accent.copy(alpha = 0.65f)
                  // Top-left
                  drawLine(c, Offset(inset, inset), Offset(inset + corner, inset), stroke, StrokeCap.Round)
                  drawLine(c, Offset(inset, inset), Offset(inset, inset + corner), stroke, StrokeCap.Round)
                  // Top-right
                  drawLine(c, Offset(size.width - inset, inset), Offset(size.width - inset - corner, inset), stroke, StrokeCap.Round)
                  drawLine(c, Offset(size.width - inset, inset), Offset(size.width - inset, inset + corner), stroke, StrokeCap.Round)
                  // Bottom-left
                  drawLine(c, Offset(inset, size.height - inset), Offset(inset + corner, size.height - inset), stroke, StrokeCap.Round)
                  drawLine(c, Offset(inset, size.height - inset), Offset(inset, size.height - inset - corner), stroke, StrokeCap.Round)
                  // Bottom-right
                  drawLine(c, Offset(size.width - inset, size.height - inset), Offset(size.width - inset - corner, size.height - inset), stroke, StrokeCap.Round)
                  drawLine(c, Offset(size.width - inset, size.height - inset), Offset(size.width - inset, size.height - inset - corner), stroke, StrokeCap.Round)
                }
                .padding(horizontal = 18.dp, vertical = 18.dp),
          ) {
            Column(
              modifier = Modifier.fillMaxWidth(),
              horizontalAlignment = Alignment.CenterHorizontally,
              verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
              Box(
                modifier =
                  Modifier
                    .size(ManoIconScale.MedallionXl)
                    .clip(CircleShape)
                    .background(colors.sky.container),
                contentAlignment = Alignment.Center,
              ) {
                Icon(
                  imageVector = Icons.Rounded.PhotoCamera,
                  contentDescription = null,
                  tint = colors.sky.accent,
                  modifier = Modifier.size(ManoIconScale.Xl),
                )
              }
              Text(
                text = "۱. عکاسی از برچسب بطری دارو",
                style = MaterialTheme.typography.titleSmall,
                fontWeight = FontWeight.Bold,
                color = colors.ink,
              )
              Text(
                text = "دوربین را نزدیک بخش نوشتهٔ mg و mL روی بطری یا جعبه نگه دارید تا خوانش دقیق‌تر باشد.",
                style = MaterialTheme.typography.bodySmall,
                color = colors.muted,
              )
              Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
              ) {
                ManoButton(
                  text = "عکس با دوربین",
                  onClick = ::launchSystemCamera,
                  leadingIcon = Icons.Rounded.PhotoCamera,
                  contentPadding = PaddingValues(horizontal = 10.dp, vertical = 12.dp),
                  modifier = Modifier.weight(1f),
                  testTag = "scanner_camera_capture_btn",
                )
                ManoButton(
                  text = "انتخاب از گالری",
                  onClick = {
                    photoPickerLauncher.launch(PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly))
                  },
                  variant = ManoButtonVariant.Secondary,
                  leadingIcon = Icons.Rounded.PhotoLibrary,
                  contentPadding = PaddingValues(horizontal = 10.dp, vertical = 12.dp),
                  modifier = Modifier.weight(1f),
                  testTag = "scanner_pick_photo_btn",
                )
              }
            }
          }

          // Secondary collapsible manual fallback (keeps scanner distinct from Drug Guide)
          Surface(
            shape = RoundedCornerShape(14.dp),
            color = colors.elevated,
            modifier =
              Modifier
                .fillMaxWidth()
                .minimumInteractiveComponentSize()
                .clip(RoundedCornerShape(12.dp))
                .clickable { showManualFallback = !showManualFallback }
                .testTag("scanner_manual_fallback_toggle"),
          ) {
            Row(
              modifier = Modifier.fillMaxWidth().padding(horizontal = 12.dp, vertical = 10.dp),
              horizontalArrangement = Arrangement.SpaceBetween,
              verticalAlignment = Alignment.CenterVertically,
            ) {
              Text(
                text = "دوربین ندارید؟ ورود دستی یا انتخاب غلظت استاندارد",
                style = MaterialTheme.typography.labelLarge,
                color = colors.muted,
                modifier = Modifier.weight(1f),
              )
              Icon(
                imageVector = if (showManualFallback) Icons.Rounded.ExpandLess else Icons.Rounded.ExpandMore,
                contentDescription = if (showManualFallback) "بستن بخش ورود دستی" else "باز کردن بخش ورود دستی",
                tint = colors.muted,
              )
            }
          }

          AnimatedVisibility(visible = showManualFallback) {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
              ManoButton(
                text = "ورود دستی عدد mg و mL",
                onClick = { onStartManualFallback(false) },
                variant = ManoButtonVariant.Outlined,
                leadingIcon = Icons.Rounded.Edit,
                contentPadding = PaddingValues(horizontal = 10.dp, vertical = 10.dp),
                modifier = Modifier.fillMaxWidth(),
                testTag = "scanner_manual_btn",
              )
              Text(
                text = "انتخاب سریع غلظت‌های کالیبرهٔ تب‌بر و آلرژی:",
                style = MaterialTheme.typography.labelMedium,
                color = colors.muted,
              )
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
        }
      }

      when (scannerUiState) {
        SyrupScannerUiState.Idle -> {
          item {
            SeverityAlert(
              severity = AlertSeverity.INFO,
              title = "آمادهٔ اسکن برچسب بطری",
              body = "برای جلوگیری از اشتباه بین قطرهٔ غلیظ و شربت، کافی است عکس برچسب بطری را بگیرید و پیش‌نویس استخراج‌شده را با چشم خودتان تطبیق دهید.",
            )
          }
        }

        SyrupScannerUiState.Analyzing -> {
          item {
            SectionCard(modifier = Modifier.testTag("scanner_analyzing_card")) {
              capturedPreview?.let { bmp ->
                LabelPhotoPreview(bitmap = bmp)
              }
              Row(
                modifier = Modifier.fillMaxWidth().padding(4.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(12.dp),
              ) {
                ManoTurquoiseLoadingRing(size = ManoCircularProgressSize.MEDIUM, contentDescriptionFa = "در حال استخراج اطلاعات برچسب")
                Column(modifier = Modifier.weight(1f)) {
                  Text("در حال خواندن برچسب بطری از طریق درگاه امن...", style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold)
                  Text("نتیجه فقط پیش‌نویس است و باید با برچسب واقعی تطبیق داده شود.", style = MaterialTheme.typography.bodySmall, color = colors.muted)
                }
              }
              ManoButton(
                text = "لغو تحلیل",
                onClick = onCancelAnalysis,
                variant = ManoButtonVariant.Outlined,
                leadingIcon = Icons.Rounded.Cancel,
                modifier = Modifier.fillMaxWidth(),
                testTag = "scanner_cancel_btn",
              )
            }
          }
        }

        is SyrupScannerUiState.Error -> {
          item {
            SectionCard(modifier = Modifier.testTag("scanner_error_card")) {
              capturedPreview?.let { bmp ->
                LabelPhotoPreview(bitmap = bmp)
              }
              SeverityAlert(
                severity = AlertSeverity.CAUTION,
                title = "استخراج خودکار کامل نشد",
                body = scannerUiState.messageFa,
              )
              Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                ManoButton(
                  text = "عکس مجدد",
                  onClick = ::launchSystemCamera,
                  leadingIcon = Icons.Rounded.PhotoCamera,
                  modifier = Modifier.weight(1f),
                  testTag = "scanner_retry_camera_btn",
                )
                ManoButton(
                  text = "ورود دستی از روی عکس",
                  onClick = { onStartManualFallback(true) },
                  variant = ManoButtonVariant.Secondary,
                  leadingIcon = Icons.Rounded.Edit,
                  modifier = Modifier.weight(1f),
                  testTag = "scanner_error_manual_btn",
                )
              }
            }
          }
        }

        is SyrupScannerUiState.Review -> {
          val analysis = scannerUiState.analysis
          item {
            val needsReview = analysis.confidenceLevel != "HIGH" || analysis.mgPerMl == null || analysis.drugNameFa == "UNKNOWN"
            SeverityAlert(
              severity = if (needsReview) AlertSeverity.CAUTION else AlertSeverity.INFO,
              title = if (needsReview) "نیازمند بررسی دقیق والد" else "پیش‌نویس برچسب آمادهٔ تطبیق",
              body = analysis.safetyNoteFa,
              modifier = Modifier.testTag("scanner_review_banner"),
            )
          }

          if (!analysis.mixUpWarningFa.isNullOrBlank()) {
            item {
              SeverityAlert(
                severity = if (analysis.isHighRiskMixUp) AlertSeverity.DANGER else AlertSeverity.CAUTION,
                title = "هشدار ایمنی غلظت",
                body = analysis.mixUpWarningFa,
                modifier = Modifier.testTag("scanner_mixup_warning"),
              )
            }
          }

          item {
            var mgInput by remember(analysis.mgAmount) { mutableStateOf(analysis.mgAmount?.let(::formatInputNumber) ?: "") }
            var perMlInput by remember(analysis.perMlAmount) { mutableStateOf(analysis.perMlAmount?.let(::formatInputNumber) ?: "") }

            SectionCard(modifier = Modifier.testTag("scanner_review_form_card")) {
              Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
              ) {
                Text("۲. تطبیق و ویرایش مقادیر برچسب", style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold)
                ManoButton(
                  text = "اسکن جدید",
                  onClick = onResetScanner,
                  variant = ManoButtonVariant.Outlined,
                  leadingIcon = Icons.Rounded.Refresh,
                  contentPadding = PaddingValues(horizontal = 8.dp, vertical = 6.dp),
                  testTag = "scanner_reset_btn",
                )
              }

              // Side-by-side reference photo of the scanned bottle
              capturedPreview?.let { bmp ->
                LabelPhotoPreview(bitmap = bmp)
              }

              ManoInput(
                value = if (analysis.drugNameFa == "UNKNOWN") "" else analysis.drugNameFa,
                onValueChange = onEditDrugName,
                label = "نام دارو روی بطری",
                singleLine = true,
                testTag = "scanner_drug_name_input",
              )

              Text("مادهٔ مؤثره:", style = MaterialTheme.typography.labelLarge)
              FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                listOf("ACETAMINOPHEN", "IBUPROFEN", "CETIRIZINE", "UNKNOWN").forEach { ing ->
                  FilterChip(
                    selected = analysis.activeIngredientKey == ing,
                    onClick = { onEditIngredient(ing) },
                    label = { Text(SyrupScannerLabelsFa.ingredientLabel(ing)) },
                    modifier = Modifier.minimumInteractiveComponentSize(),
                  )
                }
              }

              Text("شکل دارویی:", style = MaterialTheme.typography.labelLarge)
              FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                listOf("DROPS", "SYRUP", "SUSPENSION", "UNKNOWN").forEach { form ->
                  FilterChip(
                    selected = analysis.dosageForm == form,
                    onClick = { onEditDosageForm(form) },
                    label = { Text(SyrupScannerLabelsFa.dosageFormLabel(form)) },
                    modifier = Modifier.minimumInteractiveComponentSize(),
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
                  label = "در هر mL (مثلاً 5)",
                  singleLine = true,
                  forceLtrValue = true,
                  keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                  modifier = Modifier.weight(1f),
                  testTag = "scanner_perml_input",
                )
              }

              Text(
                text = "غلظت تطبیق‌یافته: ${analysis.concentrationDisplayFa} • وضعیت خوانش: ${SyrupScannerLabelsFa.confidenceLabel(analysis.confidenceLevel)}",
                style = MaterialTheme.typography.labelMedium,
                color = tealAccent,
              )

              analysis.dosePreview?.let { preview ->
                Surface(
                  color = colors.elevated,
                  shape = RoundedCornerShape(14.dp),
                  modifier = Modifier.fillMaxWidth(),
                ) {
                  Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    Text("وضعیت بررسی آموزشی (نمایش حجم فقط در محاسبه‌گر پس از تأیید):", style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold)
                    Text(
                      text =
                        if (preview.isBlocked) preview.alertTitleFa
                        else "برای نمایش حجم، سن، وزن و برچسب را در محاسبه‌گر تأیید کنید.",
                      style = MaterialTheme.typography.bodySmall,
                    )
                  }
                }
              }

              // Step 3: Mandatory parent verification gate
              Surface(
                color = colors.gold.container.copy(alpha = 0.45f),
                shape = RoundedCornerShape(12.dp),
                border = BorderStroke(1.dp, goldAccent.copy(alpha = 0.55f)),
                modifier = Modifier.fillMaxWidth(),
              ) {
                Row(
                  verticalAlignment = Alignment.CenterVertically,
                  modifier = Modifier.fillMaxWidth().padding(horizontal = 8.dp, vertical = 6.dp),
                ) {
                  Checkbox(
                    checked = analysis.parentVerified,
                    onCheckedChange = onSetParentVerified,
                    modifier = Modifier.minimumInteractiveComponentSize().testTag("scanner_parent_confirm_checkbox"),
                  )
                  Text(
                    text = "نام دارو، مادهٔ مؤثره و غلظت (${analysis.concentrationDisplayFa}) را مستقیماً با برچسب واقعی بطری تطبیق داده‌ام.",
                    style = MaterialTheme.typography.bodySmall,
                    color = colors.ink,
                  )
                }
              }

              val canSave = analysis.parentVerified && analysis.mgPerMl != null && analysis.mgPerMl.isFinite() && analysis.mgPerMl > 0.0
              val canOpenDose = canSave && LiquidFormulationId.entries.any { it.id == analysis.matchedFormulationId }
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
                  text = "تأیید و محاسبه سرنگ",
                  onClick = {
                    val mgPerMl = analysis.mgPerMl ?: return@ManoButton
                    if (canOpenDose) onConfirmSaveAndOpen3D(analysis.matchedFormulationId, analysis.drugNameFa, mgPerMl)
                  },
                  enabled = canOpenDose,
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
          Text("آخرین بطری‌های تأییدشدهٔ کودک:", style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold)
        }
        items(savedScans.take(5), key = { it.id }) { scan ->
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
                Text(
                  text = "${scan.concentrationDisplayFa} • ${SyrupScannerLabelsFa.dosageFormLabel(scan.dosageForm)}",
                  style = MaterialTheme.typography.bodySmall,
                  color = tealAccent,
                )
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
            text = "محاسبه‌گر سرنگ",
            onClick = onOpenMedicinesSyringe,
            variant = ManoButtonVariant.Secondary,
            contentPadding = PaddingValues(horizontal = 8.dp, vertical = 8.dp),
            modifier = Modifier.weight(1f),
          )
          ManoButton(
            text = "پرسش از داروساز",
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

@Composable
private fun LabelPhotoPreview(bitmap: Bitmap) {
  val imageBitmap = remember(bitmap) { bitmap.asImageBitmap() }
  Surface(
    shape = RoundedCornerShape(14.dp),
    border = BorderStroke(1.dp, manoBorderColor()),
    color = manoCardSurface(),
    modifier = Modifier.fillMaxWidth().testTag("scanner_captured_preview"),
  ) {
    Image(
      bitmap = imageBitmap,
      contentDescription = "تصویر برچسب بطری گرفته‌شده برای مقایسه",
      contentScale = ContentScale.Fit,
      modifier = Modifier.fillMaxWidth().heightIn(min = 120.dp, max = 220.dp).padding(6.dp),
    )
  }
}

private fun formatInputNumber(value: Double): String =
  if (value % 1.0 == 0.0) value.toInt().toString() else value.toString()

private suspend fun decodeScaledBitmap(context: Context, uri: Uri): Bitmap? =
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
        Bitmap.createScaledBitmap(
          raw,
          (raw.width * scale).toInt().coerceAtLeast(1),
          (raw.height * scale).toInt().coerceAtLeast(1),
          true,
        )
      } else {
        raw
      }
    }.getOrNull()
  }

private fun cleanupScannerCacheDir(context: Context) {
  runCatching {
    File(context.cacheDir, "scanner_captures").listFiles()?.forEach { it.delete() }
  }
}
