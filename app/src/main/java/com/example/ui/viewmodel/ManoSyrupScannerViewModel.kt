package com.example.ui.viewmodel

import android.graphics.Bitmap
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.example.data.ai.FirebaseAiLogicGatewayTransport
import com.example.domain.ai.ManoRestrictedAiGateway
import com.example.domain.ai.ModelCatalog
import com.example.domain.ai.SyrupLabelOcrRequest
import com.example.domain.model.ChildProfileDemo
import com.example.domain.model.SavedSyrupScan
import com.example.domain.util.ClinicalDoseCalculationResult
import com.example.domain.util.ClinicalNumberInput
import com.example.domain.util.FeverDoseTimelineEngine
import com.example.domain.util.LiquidDoseVisualizerEngine
import com.example.domain.util.LiquidFormulationId
import java.io.ByteArrayOutputStream
import java.util.UUID
import kotlin.math.abs
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

data class SyrupScannerAnalysis(
  val drugNameFa: String,
  val activeIngredientKey: String,
  val dosageForm: String,
  val mgAmount: Double?,
  val perMlAmount: Double?,
  val mgPerMl: Double?,
  val matchedFormulationId: String,
  val confidenceLevel: String,
  val concentrationDisplayFa: String,
  val safetyNoteFa: String,
  val parentVerified: Boolean = false,
  val dosePreview: ClinicalDoseCalculationResult? = null,
  val mixUpWarningFa: String? = null,
  val isHighRiskMixUp: Boolean = false,
)

sealed interface SyrupScannerUiState {
  data object Idle : SyrupScannerUiState
  data object Analyzing : SyrupScannerUiState
  data class Review(val analysis: SyrupScannerAnalysis) : SyrupScannerUiState
  data class Error(val messageFa: String) : SyrupScannerUiState
}

object SyrupScannerLabelsFa {
  fun ingredientLabel(key: String): String =
    when (key) {
      "ACETAMINOPHEN" -> "استامینوفن"
      "IBUPROFEN" -> "ایبوپروفن"
      "CETIRIZINE" -> "ستیریزین"
      else -> "نامشخص"
    }

  fun dosageFormLabel(form: String): String =
    when (form) {
      "DROPS" -> "قطره"
      "SYRUP" -> "شربت"
      "SUSPENSION" -> "سوسپانسیون"
      else -> "نامشخص"
    }

  fun confidenceLabel(level: String): String =
    when (level) {
      "HIGH" -> "خوانش واضح"
      "MEDIUM" -> "خوانش متوسط"
      "LOW" -> "خوانش ضعیف"
      "REQUIRE_REVIEW" -> "نیازمند بررسی دقیق"
      else -> "نامشخص"
    }
}

class ManoSyrupScannerViewModel(
  private val gateway: ManoRestrictedAiGateway =
    ManoRestrictedAiGateway(transport = FirebaseAiLogicGatewayTransport()),
) : ViewModel() {
  private val _uiState = MutableStateFlow<SyrupScannerUiState>(SyrupScannerUiState.Idle)
  val uiState: StateFlow<SyrupScannerUiState> = _uiState.asStateFlow()

  private val _capturedPreview = MutableStateFlow<Bitmap?>(null)
  val capturedPreview: StateFlow<Bitmap?> = _capturedPreview.asStateFlow()

  private var activeAnalysisJob: Job? = null

  fun analyzeBitmap(
    bitmap: Bitmap,
    childProfile: ChildProfileDemo?,
    birthDateEpochMs: Long?,
  ) {
    activeAnalysisJob?.cancel()
    _capturedPreview.value = bitmap
    activeAnalysisJob =
      viewModelScope.launch {
        _uiState.value = SyrupScannerUiState.Analyzing
        try {
          val jpegBytes =
            withContext(Dispatchers.Default) {
              ByteArrayOutputStream().use { out ->
                bitmap.compress(Bitmap.CompressFormat.JPEG, 86, out)
                out.toByteArray()
              }
            }
          val res =
            gateway.extractMedicationLabel(
              SyrupLabelOcrRequest(
                jpegBytes = jpegBytes,
                modelId = ModelCatalog.DEFAULT_VISION_MODEL,
              ),
            )
          val extracted = res.data
          val mg = extracted.mgAmount
          val perMl = extracted.perMlAmount
          val mgPerMl = verifiedLabelRatio(mg, perMl, extracted.mgPerMl)
          val matched = matchCalibratedFormulation(extracted.activeIngredientKey, extracted.dosageForm, mgPerMl)
          val dosePreview =
            computeDosePreview(
              formulation = matched,
              childProfile = childProfile,
              birthDateEpochMs = birthDateEpochMs,
            )
          val (mixUpWarning, highRisk) = buildMixUpWarning(extracted.activeIngredientKey, extracted.dosageForm, mgPerMl, matched)
          val note =
            listOfNotNull(extracted.safetyNoteFa.takeIf { it.isNotBlank() }, res.userNoticeFa)
              .distinct()
              .joinToString("\n")
              .ifBlank { "پیش‌نویس استخراج‌شده باید قبل از ذخیره توسط والد یا داروساز با برچسب واقعی بطری تطبیق داده شود." }

          _uiState.value =
            SyrupScannerUiState.Review(
              SyrupScannerAnalysis(
                drugNameFa = extracted.drugNameFa.ifBlank { "UNKNOWN" },
                activeIngredientKey = extracted.activeIngredientKey,
                dosageForm = extracted.dosageForm,
                mgAmount = mg,
                perMlAmount = perMl,
                mgPerMl = mgPerMl,
                matchedFormulationId = matched?.id ?: "CUSTOM_UNVERIFIED",
                confidenceLevel = extracted.confidenceLevel,
                concentrationDisplayFa = formatConcentration(mg, perMl),
                safetyNoteFa = note,
                parentVerified = false,
                dosePreview = dosePreview,
                mixUpWarningFa = mixUpWarning,
                isHighRiskMixUp = highRisk,
              ),
            )
        } catch (e: CancellationException) {
          throw e
        } catch (e: Exception) {
          _uiState.value =
            SyrupScannerUiState.Error(e.localizedMessage ?: "خطا در تحلیل تصویر برچسب دارو.")
        }
      }
  }

  fun cancelAnalysis() {
    activeAnalysisJob?.cancel()
    activeAnalysisJob = null
    if (_uiState.value is SyrupScannerUiState.Analyzing) {
      _uiState.value =
        SyrupScannerUiState.Error(
          "تحلیل تصویر لغو شد. می‌توانید دوباره عکس بگیرید یا عدد mg و mL را مستقیماً از روی بطری وارد کنید.",
        )
    }
  }

  fun startManualFallback(
    childProfile: ChildProfileDemo?,
    birthDateEpochMs: Long?,
    keepPreview: Boolean = false,
  ) {
    activeAnalysisJob?.cancel()
    activeAnalysisJob = null
    if (!keepPreview) {
      _capturedPreview.value = null
    }
    _uiState.value =
      SyrupScannerUiState.Review(
        SyrupScannerAnalysis(
          drugNameFa = "",
          activeIngredientKey = "UNKNOWN",
          dosageForm = "UNKNOWN",
          mgAmount = null,
          perMlAmount = null,
          mgPerMl = null,
          matchedFormulationId = "CUSTOM_UNVERIFIED",
          confidenceLevel = "REQUIRE_REVIEW",
          concentrationDisplayFa = "نامشخص",
          safetyNoteFa = "مقادیر نام دارو و غلظت (mg در mL) را مستقیماً از روی بطری وارد و تأیید کنید.",
          parentVerified = false,
          dosePreview = computeDosePreview(null, childProfile, birthDateEpochMs),
          mixUpWarningFa = null,
          isHighRiskMixUp = false,
        ),
      )
  }

  fun editExtraction(
    drugNameFa: String? = null,
    ingredientKey: String? = null,
    dosageForm: String? = null,
    mgAmount: Double? = null,
    perMlAmount: Double? = null,
    childProfile: ChildProfileDemo? = null,
    birthDateEpochMs: Long? = null,
  ) {
    val current = (_uiState.value as? SyrupScannerUiState.Review)?.analysis ?: return
    applyReviewUpdate(
      current = current,
      newName = drugNameFa ?: current.drugNameFa,
      newIng = ingredientKey ?: current.activeIngredientKey,
      newForm = dosageForm ?: current.dosageForm,
      newMg = mgAmount ?: current.mgAmount,
      newPerMl = perMlAmount ?: current.perMlAmount,
      childProfile = childProfile,
      birthDateEpochMs = birthDateEpochMs,
    )
  }

  fun updateStrength(
    mgAmount: Double?,
    perMlAmount: Double?,
    childProfile: ChildProfileDemo? = null,
    birthDateEpochMs: Long? = null,
  ) {
    val current = (_uiState.value as? SyrupScannerUiState.Review)?.analysis ?: return
    applyReviewUpdate(
      current = current,
      newName = current.drugNameFa,
      newIng = current.activeIngredientKey,
      newForm = current.dosageForm,
      newMg = mgAmount,
      newPerMl = perMlAmount,
      childProfile = childProfile,
      birthDateEpochMs = birthDateEpochMs,
    )
  }

  private fun applyReviewUpdate(
    current: SyrupScannerAnalysis,
    newName: String,
    newIng: String,
    newForm: String,
    newMg: Double?,
    newPerMl: Double?,
    childProfile: ChildProfileDemo?,
    birthDateEpochMs: Long?,
  ) {
    val newMgPerMl = verifiedLabelRatio(newMg, newPerMl)
    val matched = matchCalibratedFormulation(newIng, newForm, newMgPerMl)
    val (mixUpWarning, highRisk) = buildMixUpWarning(newIng, newForm, newMgPerMl, matched)
    _uiState.value =
      SyrupScannerUiState.Review(
        current.copy(
          drugNameFa = newName,
          activeIngredientKey = newIng,
          dosageForm = newForm,
          mgAmount = newMg,
          perMlAmount = newPerMl,
          mgPerMl = newMgPerMl,
          matchedFormulationId = matched?.id ?: "CUSTOM_UNVERIFIED",
          concentrationDisplayFa = formatConcentration(newMg, newPerMl),
          parentVerified = false,
          dosePreview = computeDosePreview(matched, childProfile, birthDateEpochMs),
          mixUpWarningFa = mixUpWarning,
          isHighRiskMixUp = highRisk,
        ),
      )
  }

  fun selectCalibratedPreset(
    preset: LiquidFormulationId,
    childProfile: ChildProfileDemo?,
    birthDateEpochMs: Long?,
  ) {
    activeAnalysisJob?.cancel()
    activeAnalysisJob = null
    val form =
      when (preset) {
        LiquidFormulationId.ACETAMINOPHEN_DROPS_100 -> "DROPS"
        LiquidFormulationId.IBUPROFEN_SYRUP_100_5,
        LiquidFormulationId.ACETAMINOPHEN_SYRUP_160_5 -> "SUSPENSION"
        else -> "SYRUP"
      }
    val (mixUpWarning, highRisk) = buildMixUpWarning(preset.ingredientKey, form, preset.mgPerMl.toDouble(), preset)
    _uiState.value =
      SyrupScannerUiState.Review(
        SyrupScannerAnalysis(
          drugNameFa = preset.titleFa,
          activeIngredientKey = preset.ingredientKey,
          dosageForm = form,
          mgAmount = preset.mgAmount,
          perMlAmount = preset.perMlAmount,
          mgPerMl = preset.mgPerMl.toDouble(),
          matchedFormulationId = preset.id,
          confidenceLevel = "HIGH",
          concentrationDisplayFa = preset.shortTagFa,
          safetyNoteFa = "فرآورده استاندارد انتخاب شد؛ پیش از مصرف برچسب بطری واقعی کودک را تطبیق دهید.",
          parentVerified = false,
          dosePreview = computeDosePreview(preset, childProfile, birthDateEpochMs),
          mixUpWarningFa = mixUpWarning,
          isHighRiskMixUp = highRisk,
        ),
      )
  }

  fun setParentVerified(verified: Boolean) {
    val current = (_uiState.value as? SyrupScannerUiState.Review)?.analysis ?: return
    _uiState.value = SyrupScannerUiState.Review(current.copy(parentVerified = verified))
  }

  fun refreshChildContext(
    childProfile: ChildProfileDemo?,
    birthDateEpochMs: Long?,
  ) {
    val current = (_uiState.value as? SyrupScannerUiState.Review)?.analysis ?: return
    val matched = LiquidFormulationId.entries.firstOrNull { it.id == current.matchedFormulationId }
    _uiState.value =
      SyrupScannerUiState.Review(
        current.copy(parentVerified = false, dosePreview = computeDosePreview(matched, childProfile, birthDateEpochMs)),
      )
  }

  fun buildConfirmedSavedScan(): SavedSyrupScan? {
    val current = (_uiState.value as? SyrupScannerUiState.Review)?.analysis ?: return null
    val mg = current.mgAmount ?: return null
    val perMl = current.perMlAmount ?: return null
    val mgPerMl = current.mgPerMl ?: return null
    if (!current.parentVerified || verifiedLabelRatio(mg, perMl, mgPerMl) == null) return null
    val cleanConfidence =
      if (current.confidenceLevel in setOf("HIGH", "MEDIUM", "LOW")) current.confidenceLevel else "LOW"
    return SavedSyrupScan(
      id = "scan_${UUID.randomUUID().toString().take(8)}",
      drugNameFa = current.drugNameFa.ifBlank { "داروی مایع بررسی‌شده" },
      activeIngredientKey = current.activeIngredientKey,
      dosageForm = current.dosageForm,
      mgAmount = mg,
      perMlAmount = perMl,
      mgPerMl = mgPerMl,
      matchedFormulationId = current.matchedFormulationId,
      confidenceLevel = cleanConfidence,
      concentrationDisplayFa = current.concentrationDisplayFa,
      safetyNoteFa = current.safetyNoteFa,
      confirmedByParent = true,
    )
  }

  fun loadSavedScan(
    scan: SavedSyrupScan,
    childProfile: ChildProfileDemo?,
    birthDateEpochMs: Long?,
  ) {
    activeAnalysisJob?.cancel()
    activeAnalysisJob = null
    _capturedPreview.value = null
    val ratio = verifiedLabelRatio(scan.mgAmount, scan.perMlAmount, scan.mgPerMl)
    val matched = matchCalibratedFormulation(scan.activeIngredientKey, scan.dosageForm, ratio)
    val (mixUpWarning, highRisk) = buildMixUpWarning(scan.activeIngredientKey, scan.dosageForm, ratio, matched)
    _uiState.value =
      SyrupScannerUiState.Review(
        SyrupScannerAnalysis(
          drugNameFa = scan.drugNameFa,
          activeIngredientKey = scan.activeIngredientKey,
          dosageForm = scan.dosageForm,
          mgAmount = scan.mgAmount,
          perMlAmount = scan.perMlAmount,
          mgPerMl = ratio,
          matchedFormulationId = matched?.id ?: "CUSTOM_UNVERIFIED",
          confidenceLevel = scan.confidenceLevel,
          concentrationDisplayFa = formatConcentration(scan.mgAmount, scan.perMlAmount),
          safetyNoteFa = scan.safetyNoteFa,
          parentVerified = false,
          dosePreview = computeDosePreview(matched, childProfile, birthDateEpochMs),
          mixUpWarningFa = mixUpWarning,
          isHighRiskMixUp = highRisk,
        ),
      )
  }

  fun reset() {
    activeAnalysisJob?.cancel()
    activeAnalysisJob = null
    _capturedPreview.value = null
    _uiState.value = SyrupScannerUiState.Idle
  }

  private fun formatConcentration(mg: Double?, perMl: Double?): String =
    if (mg != null && perMl != null && verifiedLabelRatio(mg, perMl) != null) {
      "${java.math.BigDecimal.valueOf(mg).stripTrailingZeros().toPlainString()} mg / ${java.math.BigDecimal.valueOf(perMl).stripTrailingZeros().toPlainString()} mL"
    } else {
      "نامشخص"
    }

  private fun buildMixUpWarning(
    ingredientKey: String,
    dosageForm: String,
    mgPerMl: Double?,
    matched: LiquidFormulationId?,
  ): Pair<String?, Boolean> {
    if (ingredientKey == "ACETAMINOPHEN" && (dosageForm == "DROPS" || matched == LiquidFormulationId.ACETAMINOPHEN_DROPS_100 || (mgPerMl != null && mgPerMl >= 80.0))) {
      return "هشدار تفاوت غلظت قطره و شربت استامینوفن: حجم مصرف یک فرآورده را به فرآورده دیگر تعمیم ندهید. غلظت دقیق و وسیله اندازه‌گیری همان محصول را با داروساز بررسی کنید." to true
    }
    if (ingredientKey == "ACETAMINOPHEN" && matched == LiquidFormulationId.ACETAMINOPHEN_SYRUP_160_5) {
      return "توجه به غلظت ۱۶۰ mg/5mL: این غلظت با شربت ۱۲۰ mg/5mL متفاوت است؛ عدد دقیق روی بطری را کنترل کنید." to true
    }
    if (ingredientKey == "IBUPROFEN") {
      return "ایبوپروفن در نوزادان زیر ۶ ماه یا در صورت کم‌آبی شدید مجاز نیست و باید با نظر پزشک/داروساز بررسی شود." to true
    }
    if (mgPerMl != null && matched == null) {
      return "این غلظت با جدول فرمولاسیون‌های استاندارد تطبیق قطعی ندارد؛ پیش از هر مصرف برچسب را با داروساز چک کنید." to false
    }
    return null to false
  }

  // Require finite positive numerator and denominator; a separately read ratio must agree.
  private fun verifiedLabelRatio(mg: Double?, ml: Double?, reported: Double? = null): Double? {
    if (mg == null || ml == null || !mg.isFinite() || !ml.isFinite() || mg <= 0.0 || mg > 2000.0 || ml <= 0.0 || ml > 100.0) return null
    val ratio = mg / ml
    if (!ratio.isFinite() || ratio <= 0.0) return null
    if (reported != null && (!reported.isFinite() || reported <= 0.0 || abs(reported - ratio) > 1e-9)) return null
    return ratio
  }

  private fun matchCalibratedFormulation(
    ingredientKey: String,
    dosageForm: String,
    mgPerMl: Double?,
  ): LiquidFormulationId? {
    if (mgPerMl == null || !mgPerMl.isFinite() || mgPerMl <= 0.0) return null
    return LiquidFormulationId.entries.firstOrNull { f ->
      val matchingForm = when (f) {
        LiquidFormulationId.ACETAMINOPHEN_DROPS_100 -> dosageForm == "DROPS"
        LiquidFormulationId.CETIRIZINE_SYRUP_5_5 -> dosageForm == "SYRUP"
        else -> dosageForm == "SYRUP" || dosageForm == "SUSPENSION"
      }
      f.ingredientKey == ingredientKey && matchingForm &&
        abs(f.mgPerMl.toDouble() - mgPerMl) <= 1e-9
    }
  }

  private fun computeDosePreview(
    formulation: LiquidFormulationId?,
    childProfile: ChildProfileDemo?,
    birthDateEpochMs: Long?,
  ): ClinicalDoseCalculationResult? {
    if (formulation == null || childProfile == null) return null
    val weightKg = ClinicalNumberInput.decimal(childProfile.weightKgText)?.toFloat() ?: return null
    val ageMonths = LiquidDoseVisualizerEngine.initialAgeMonthsFromProfile(childProfile, birthDateEpochMs)
    if (weightKg <= 0f) return null
    return LiquidDoseVisualizerEngine.evaluate(
      formulation = formulation,
      ageMonths = ageMonths,
      weightKg = weightKg,
    )
  }
}
