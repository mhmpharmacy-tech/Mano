package com.example.ui.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.example.data.ManoSourcesAndClinicalSeed
import com.example.data.ai.FirebaseAiLogicGatewayTransport
import com.example.domain.ai.DocumentedQaRequest
import com.example.domain.ai.ManoRestrictedAiGateway
import com.example.domain.ai.ModelCatalog
import com.example.domain.ai.SafetyChecklistRequest
import com.example.domain.model.AgeBand
import com.example.domain.model.FaqItem
import com.example.domain.model.SymptomFlow
import com.example.domain.util.ClinicalNumberInput
import com.example.domain.util.LiquidDoseVisualizerEngine
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

data class SafetyChecklistPayload(
  val checklistTitleFa: String,
  val urgencySummaryFa: String,
  val immediateEmergencySignsFa: List<String>,
  val sameDayPediatricianVisitSignsFa: List<String>,
  val homeMonitoringChecklistFa: List<String>,
  val questionsForPediatricianFa: List<String>,
  val clinicalSourceCitationFa: String,
)

sealed interface SafetyChecklistUiState {
  data object Idle : SafetyChecklistUiState
  data class Loading(val contextSummaryFa: String) : SafetyChecklistUiState
  data class Error(val messageFa: String) : SafetyChecklistUiState
  data class Ready(
    val payload: SafetyChecklistPayload,
    val checkedItems: Set<String> = emptySet(),
  ) : SafetyChecklistUiState
}

data class DocumentedQaPayload(
  val directAnswerFa: String,
  val actionableStepsFa: List<String>,
  val whenToVisitPediatricianFa: List<String>,
  val citedSourcesFa: List<String>,
  val safetyDisclaimerFa: String,
)

sealed interface DocumentedQaUiState {
  data object Idle : DocumentedQaUiState
  data class Loading(val questionFa: String) : DocumentedQaUiState
  data class Error(val messageFa: String) : DocumentedQaUiState
  data class Ready(
    val questionFa: String,
    val payload: DocumentedQaPayload,
  ) : DocumentedQaUiState
}

class ManoSafetyTriageAiViewModel(
  private val gateway: ManoRestrictedAiGateway =
    ManoRestrictedAiGateway(transport = FirebaseAiLogicGatewayTransport()),
) : ViewModel() {
  private val _checklistState = MutableStateFlow<SafetyChecklistUiState>(SafetyChecklistUiState.Idle)
  val checklistState: StateFlow<SafetyChecklistUiState> = _checklistState.asStateFlow()

  private val _qaState = MutableStateFlow<DocumentedQaUiState>(DocumentedQaUiState.Idle)
  val qaState: StateFlow<DocumentedQaUiState> = _qaState.asStateFlow()

  fun generatePediatricianSafetyChecklist(
    primaryFlow: SymptomFlow,
    coSelectedSymptomsFa: List<String>,
    wizard: SymptomWizardState,
  ) {
    viewModelScope.launch {
      _checklistState.value =
        SafetyChecklistUiState.Loading("در حال بررسی ایمنی علائم ${primaryFlow.titleFa}...")
      try {
        val res =
          gateway.generateSafetyChecklist(
            SafetyChecklistRequest(
              primaryFlow = primaryFlow,
              coSelectedSymptomsFa = coSelectedSymptomsFa,
              ageBand = wizard.selectedAgeBand,
              ageMonthsExact = LiquidDoseVisualizerEngine.parseAgeMonthsFromText(wizard.ageMonthsText),
              temperatureCelsius = ClinicalNumberInput.decimal(wizard.temperatureText)?.toFloat(),
              durationHours = ClinicalNumberInput.durationHours(wizard.durationHoursText),
              selectedRedFlagIds = wizard.selectedRedFlagIds,
              triageOutcome = wizard.evaluation?.outcome,
              modelId = ModelCatalog.DEFAULT_TEXT_MODEL,
            ),
          )
        val sourceLookup = ManoSourcesAndClinicalSeed.sources.associateBy { it.id }
        val citationLabel =
          res.data.citedSourceIds.mapNotNull { sourceLookup[it]?.title }.joinToString(" • ").ifBlank {
            "منابع علمی تاییدشده مانوکید (AAP / NICE NG143)"
          }
        val payload =
          SafetyChecklistPayload(
            checklistTitleFa = res.data.checklistTitleFa,
            urgencySummaryFa = buildString {
              append(res.data.urgencySummaryFa)
              if (res.userNoticeFa != null) append(" (${res.userNoticeFa})")
            },
            immediateEmergencySignsFa = res.data.immediateEmergencySignsFa,
            sameDayPediatricianVisitSignsFa = res.data.sameDayPediatricianVisitSignsFa,
            homeMonitoringChecklistFa = res.data.homeMonitoringChecklistFa,
            questionsForPediatricianFa = res.data.questionsForPediatricianFa,
            clinicalSourceCitationFa = "${res.verificationState.labelFa} • $citationLabel",
          )
        _checklistState.value = SafetyChecklistUiState.Ready(payload = payload)
      } catch (e: CancellationException) {
        throw e
      } catch (e: Exception) {
        _checklistState.value =
          SafetyChecklistUiState.Error(e.localizedMessage ?: "خطا در آماده‌سازی چک‌لیست ایمنی.")
      }
    }
  }

  fun toggleChecklistItem(itemKey: String) {
    val current = _checklistState.value as? SafetyChecklistUiState.Ready ?: return
    val updated =
      if (itemKey in current.checkedItems) current.checkedItems - itemKey
      else current.checkedItems + itemKey
    _checklistState.value = current.copy(checkedItems = updated)
  }

  fun resetChecklist() {
    _checklistState.value = SafetyChecklistUiState.Idle
  }

  fun askDocumentedQuestion(
    questionFa: String,
    ageBand: AgeBand?,
    relatedFaqs: List<FaqItem>,
  ) {
    val trimmed = questionFa.trim()
    if (trimmed.length < 4) {
      _qaState.value = DocumentedQaUiState.Error("لطفاً پرسش کامل‌تری وارد کنید.")
      return
    }
    viewModelScope.launch {
      _qaState.value = DocumentedQaUiState.Loading(trimmed)
      try {
        val res =
          gateway.answerDocumentedQuestion(
            DocumentedQaRequest(
              questionFa = trimmed,
              ageBand = ageBand,
              relatedFaqs = relatedFaqs,
              modelId = ModelCatalog.DEFAULT_TEXT_MODEL,
            ),
          )
        val sourceLookup = ManoSourcesAndClinicalSeed.sources.associateBy { it.id }
        val citedTitles =
          res.data.citedSourceIds.mapNotNull { id -> sourceLookup[id]?.let { "${it.title} (${it.publisher})" } }
            .ifEmpty { listOf("راهنمای علمی تاییدشده مانوکید") }
        _qaState.value =
          DocumentedQaUiState.Ready(
            questionFa = trimmed,
            payload = DocumentedQaPayload(
              directAnswerFa = res.data.directAnswerFa,
              actionableStepsFa = res.data.actionableStepsFa,
              whenToVisitPediatricianFa = res.data.whenToVisitPediatricianFa,
              citedSourcesFa = citedTitles,
              safetyDisclaimerFa = buildString {
                append("${res.verificationState.labelFa} — ${res.data.safetyDisclaimerFa}")
                if (!res.userNoticeFa.isNullOrBlank()) append(" (${res.userNoticeFa})")
              },
            ),
          )
      } catch (e: CancellationException) {
        throw e
      } catch (e: Exception) {
        _qaState.value = DocumentedQaUiState.Error(e.localizedMessage ?: "خطا در دریافت پاسخ مستند.")
      }
    }
  }
}
