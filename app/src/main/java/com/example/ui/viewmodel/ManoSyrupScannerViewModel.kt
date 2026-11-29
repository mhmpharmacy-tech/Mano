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
)

sealed interface SyrupScannerUiState {
  data object Idle : SyrupScannerUiState
  data object Analyzing : SyrupScannerUiState
  data class Review(val analysis: SyrupScannerAnalysis) : SyrupScannerUiState
  data class Error(val messageFa: String) : SyrupScannerUiState
}

class ManoSyrupScannerViewModel(
  private val gateway: ManoRestrictedAiGateway =
    ManoRestrictedAiGateway(transport = FirebaseAiLogicGatewayTransport()),
) : ViewModel() {
  private val _uiState = MutableStateFlow<SyrupScannerUiState>(SyrupScannerUiState.Idle)
  val uiState: StateFlow<SyrupScannerUiState> = _uiState.asStateFlow()

  fun analyzeBitmap(
    bitmap: Bitmap,
    childProfile: ChildProfileDemo?,
    birthDateEpochMs: Long?,
  ) {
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
        val mgPerMl =
          extracted.mgPerMl ?: if (mg != null && mg > 0.0 && perMl != null && perMl > 0.0) mg / perMl else null
        val matched = matchCalibratedFormulation(extracted.activeIngredientKey, extracted.dosageForm, mgPerMl)
        val dosePreview =
          computeDosePreview(
            formulation = matched,
            childProfile = childProfile,
            birthDateEpochMs = birthDateEpochMs,
          )
        val note =
          listOfNotNull(extracted.safetyNoteFa.takeIf { it.isNotBlank() }, res.userNoticeFa)
            .joinToString("\n")
            .ifBlank { "اطلاعات استخراج‌شده باید قبل از ذخیره توسط والد یا داروساز روی جعبه تایید شود." }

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
              concentrationDisplayFa =
                if (mg != null && perMl != null && mg > 0.0 && perMl > 0.0) {
                  "${FeverDoseTimelineEngine.formatDecimalFa(mg.toFloat())} mg / ${FeverDoseTimelineEngine.formatDecimalFa(perMl.toFloat())} mL"
                } else {
                  "UNKNOWN"
                },
              safetyNoteFa = note,
              parentVerified = false,
              dosePreview = dosePreview,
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

  fun startManualFallback(
    childProfile: ChildProfileDemo?,
    birthDateEpochMs: Long?,
  ) {
    _uiState.value =
      SyrupScannerUiState.Review(
        SyrupScannerAnalysis(
          drugNameFa = "",
          activeIngredientKey = "UNKNOWN",
          dosageForm = "UNKNOWN",
          mgAmount = null,
          perMlAmount = 5.0,
          mgPerMl = null,
          matchedFormulationId = "CUSTOM_UNVERIFIED",
          confidenceLevel = "REQUIRE_REVIEW",
          concentrationDisplayFa = "UNKNOWN",
          safetyNoteFa = "مقادیر نام دارو و غلظت (mg در mL) را مستقیماً از روی جعبه وارد و تایید کنید.",
          parentVerified = false,
          dosePreview = computeDosePreview(null, childProfile, birthDateEpochMs),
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
    val newName = drugNameFa ?: current.drugNameFa
    val newIng = ingredientKey ?: current.activeIngredientKey
    val newForm = dosageForm ?: current.dosageForm
    val newMg = mgAmount ?: current.mgAmount
    val newPerMl = perMlAmount ?: current.perMlAmount
    val newMgPerMl =
      if (newMg != null && newMg > 0.0 && newPerMl != null && newPerMl > 0.0) newMg / newPerMl else null
    val matched = matchCalibratedFormulation(newIng, newForm, newMgPerMl)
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
          concentrationDisplayFa =
            if (newMg != null && newPerMl != null && newMg > 0.0 && newPerMl > 0.0) {
              "${FeverDoseTimelineEngine.formatDecimalFa(newMg.toFloat())} mg / ${FeverDoseTimelineEngine.formatDecimalFa(newPerMl.toFloat())} mL"
            } else {
              "UNKNOWN"
            },
          parentVerified = false,
          dosePreview = computeDosePreview(matched, childProfile, birthDateEpochMs),
        ),
      )
  }

  fun selectCalibratedPreset(
    preset: LiquidFormulationId,
    childProfile: ChildProfileDemo?,
    birthDateEpochMs: Long?,
  ) {
    _uiState.value =
      SyrupScannerUiState.Review(
        SyrupScannerAnalysis(
          drugNameFa = preset.titleFa,
          activeIngredientKey = preset.ingredientKey,
          dosageForm = if (preset == LiquidFormulationId.ACETAMINOPHEN_DROPS_100) "DROPS" else "SYRUP",
          mgAmount = preset.mgAmount,
          perMlAmount = preset.perMlAmount,
          mgPerMl = preset.mgPerMl.toDouble(),
          matchedFormulationId = preset.id,
          confidenceLevel = "HIGH",
          concentrationDisplayFa = preset.shortTagFa,
          safetyNoteFa = "فرآورده استاندارد انتخاب شد؛ پیش از مصرف برچسب بطری واقعی کودک را تطبیق دهید.",
          parentVerified = false,
          dosePreview = computeDosePreview(preset, childProfile, birthDateEpochMs),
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
        current.copy(dosePreview = computeDosePreview(matched, childProfile, birthDateEpochMs)),
      )
  }

  fun buildConfirmedSavedScan(): SavedSyrupScan? {
    val current = (_uiState.value as? SyrupScannerUiState.Review)?.analysis ?: return null
    val mg = current.mgAmount ?: return null
    val perMl = current.perMlAmount ?: return null
    val mgPerMl = current.mgPerMl ?: return null
    if (!current.parentVerified || mg <= 0.0 || perMl <= 0.0 || mgPerMl <= 0.0) return null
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
    val matched = LiquidFormulationId.entries.firstOrNull { it.id == scan.matchedFormulationId }
    _uiState.value =
      SyrupScannerUiState.Review(
        SyrupScannerAnalysis(
          drugNameFa = scan.drugNameFa,
          activeIngredientKey = scan.activeIngredientKey,
          dosageForm = scan.dosageForm,
          mgAmount = scan.mgAmount,
          perMlAmount = scan.perMlAmount,
          mgPerMl = scan.mgPerMl,
          matchedFormulationId = scan.matchedFormulationId,
          confidenceLevel = scan.confidenceLevel,
          concentrationDisplayFa = scan.concentrationDisplayFa,
          safetyNoteFa = scan.safetyNoteFa,
          parentVerified = scan.confirmedByParent,
          dosePreview = computeDosePreview(matched, childProfile, birthDateEpochMs),
        ),
      )
  }

  fun reset() {
    _uiState.value = SyrupScannerUiState.Idle
  }

  private fun matchCalibratedFormulation(
    ingredientKey: String,
    dosageForm: String,
    mgPerMl: Double?,
  ): LiquidFormulationId? {
    if (mgPerMl == null || ingredientKey == "UNKNOWN") return null
    return LiquidFormulationId.entries.firstOrNull { f ->
      f.ingredientKey == ingredientKey &&
        (dosageForm != "DROPS" || f == LiquidFormulationId.ACETAMINOPHEN_DROPS_100) &&
        abs(f.mgPerMl.toDouble() - mgPerMl) <= 1.2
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
