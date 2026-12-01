package com.example.ui.viewmodel

import android.content.Context
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.example.data.ai.FirebaseAiLogicGatewayTransport
import com.example.domain.ai.ManoRestrictedAiGateway
import com.example.domain.ai.ModelCatalog
import com.example.domain.ai.VisitDraftRequest
import com.example.domain.model.ChildProfileDemo
import com.example.domain.model.DoctorVisitDraft
import com.example.domain.model.SymptomFlow
import com.example.domain.util.ClinicalNumberInput
import com.example.domain.util.FeverDoseTimelineEngine
import com.example.domain.util.FeverDoseTimelineSnapshot
import com.example.ui.util.CachedVisitPdf
import com.example.ui.util.VisitDraftPdfHelper
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

const val VISIT_DRAFT_GEMINI_MODEL = ModelCatalog.DEFAULT_TEXT_MODEL

sealed interface VisitDraftUiState {
  data object Idle : VisitDraftUiState
  data class Streaming(val partialTextFa: String = "") : VisitDraftUiState
  data class Ready(
    val draftId: String?,
    val titleFa: String,
    val symptomContextFa: String,
    val timelineSummaryFa: String,
    val draftTextFa: String,
    val parentNoteFa: String,
    val isSaved: Boolean,
    val isCloudSynced: Boolean,
    val userNoticeFa: String? = null,
  ) : VisitDraftUiState

  data class Error(val messageFa: String) : VisitDraftUiState
}

sealed interface VisitDraftPdfState {
  data object Idle : VisitDraftPdfState
  data object Generating : VisitDraftPdfState
  data class Ready(val cachedPdf: CachedVisitPdf) : VisitDraftPdfState
  data class Error(val messageFa: String) : VisitDraftPdfState
}

class ManoVisitDraftViewModel(
  private val gateway: ManoRestrictedAiGateway =
    ManoRestrictedAiGateway(transport = FirebaseAiLogicGatewayTransport()),
) : ViewModel() {
  private val _uiState = MutableStateFlow<VisitDraftUiState>(VisitDraftUiState.Idle)
  val uiState: StateFlow<VisitDraftUiState> = _uiState.asStateFlow()

  private val _pdfState = MutableStateFlow<VisitDraftPdfState>(VisitDraftPdfState.Idle)
  val pdfState: StateFlow<VisitDraftPdfState> = _pdfState.asStateFlow()

  fun generateAndSaveVisitDraft(
    snapshot: FeverDoseTimelineSnapshot,
    childProfile: ChildProfileDemo?,
    selectedSymptomFlow: SymptomFlow?,
    symptomWizard: SymptomWizardState,
    parentNoteFa: String,
    isCloudSignedIn: Boolean,
    onPersistNewDraft: (
      titleFa: String,
      symptomContextFa: String,
      timelineSummaryFa: String,
      draftTextFa: String,
      parentNoteFa: String,
      modelName: String,
      onSavedId: (String) -> Unit,
    ) -> Unit,
  ) {
    viewModelScope.launch {
      _pdfState.value = VisitDraftPdfState.Idle
      _uiState.value = VisitDraftUiState.Streaming("در حال آماده‌سازی خلاصه امن ویزیت...")
      try {
        val symptomTitle = selectedSymptomFlow?.titleFa ?: "پایش علائم خانگی"
        val symptomContext =
          buildString {
            append(symptomTitle)
            symptomWizard.selectedAgeBand?.let { append(" • سن: ${it.labelFa}") }
            symptomWizard.evaluation?.let { append(" • وضعیت تریاژ: ${it.outcome.labelFa}") }
          }
        val timelineSummary =
          buildString {
            append("${snapshot.doseCount24h} نوبت دارو در ۲۴ ساعت اخیر")
            snapshot.peakTemp24h?.let { append(" • بیشینه دما: ${FeverDoseTimelineEngine.formatTempC(it)}") }
          }
        val request =
          VisitDraftRequest(
            childAliasFa = childProfile?.aliasFa ?: "کودک",
            ageBandLabelFa = childProfile?.ageBand?.labelFa ?: symptomWizard.selectedAgeBand?.labelFa ?: "نامشخص",
            weightKgText = childProfile?.weightKgText ?: "",
            allergiesFa = childProfile?.allergiesFa ?: "",
            currentMedsFa = childProfile?.currentMedsFa ?: "",
            symptomTitleFa = symptomTitle,
            symptomSummaryFa = symptomContext,
            temperatureCelsius = ClinicalNumberInput.decimal(symptomWizard.temperatureText)?.toFloat(),
            timelineSnapshot = snapshot,
            parentNoteFa = parentNoteFa,
            modelId = VISIT_DRAFT_GEMINI_MODEL,
          )
        val result = gateway.prepareVisitDraft(request)
        var ready =
          VisitDraftUiState.Ready(
            draftId = null,
            titleFa = result.data.titleFa,
            symptomContextFa = symptomContext,
            timelineSummaryFa = timelineSummary,
            draftTextFa = result.data.draftTextFa,
            parentNoteFa = parentNoteFa,
            isSaved = false,
            isCloudSynced = false,
            userNoticeFa = result.userNoticeFa,
          )
        _uiState.value = ready
        onPersistNewDraft(
          ready.titleFa,
          ready.symptomContextFa,
          ready.timelineSummaryFa,
          ready.draftTextFa,
          ready.parentNoteFa,
          result.modelId,
        ) { savedId ->
          val current = _uiState.value as? VisitDraftUiState.Ready ?: ready
          ready = current.copy(draftId = savedId, isSaved = true, isCloudSynced = isCloudSignedIn)
          _uiState.value = ready
        }
      } catch (e: CancellationException) {
        throw e
      } catch (e: Exception) {
        _uiState.value =
          VisitDraftUiState.Error(e.localizedMessage ?: "خطا در آماده‌سازی پیش‌نویس ویزیت.")
      }
    }
  }

  fun editActiveDraft(
    titleFa: String? = null,
    draftTextFa: String? = null,
  ) {
    val current = _uiState.value as? VisitDraftUiState.Ready ?: return
    _pdfState.value = VisitDraftPdfState.Idle
    _uiState.value =
      current.copy(
        titleFa = titleFa ?: current.titleFa,
        draftTextFa = draftTextFa ?: current.draftTextFa,
        isSaved = false,
      )
  }

  fun markActiveDraftSaved(draftId: String, isCloudSynced: Boolean) {
    val current = _uiState.value as? VisitDraftUiState.Ready ?: return
    _uiState.value =
      current.copy(
        draftId = draftId,
        isSaved = true,
        isCloudSynced = isCloudSynced,
      )
  }

  fun exportActiveDraftToCachePdf(
    context: Context,
    childProfile: ChildProfileDemo?,
    snapshot: FeverDoseTimelineSnapshot,
    forceRegenerate: Boolean = false,
    onReady: (CachedVisitPdf) -> Unit = {},
  ) {
    val current = _uiState.value as? VisitDraftUiState.Ready ?: return
    val existingPdf = (_pdfState.value as? VisitDraftPdfState.Ready)?.cachedPdf
    if (!forceRegenerate && existingPdf != null && existingPdf.file.exists()) {
      onReady(existingPdf)
      return
    }
    viewModelScope.launch {
      _pdfState.value = VisitDraftPdfState.Generating
      val pdfResult =
        withContext(Dispatchers.IO) {
          VisitDraftPdfHelper.generateCachedPdf(
            context = context,
            titleFa = current.titleFa,
            symptomContextFa = current.symptomContextFa,
            timelineSummaryFa = current.timelineSummaryFa,
            draftTextFa = current.draftTextFa,
            parentNoteFa = current.parentNoteFa,
            childProfile = childProfile,
            snapshot = snapshot,
          )
        }
      pdfResult.fold(
        onSuccess = { cached ->
          _pdfState.value = VisitDraftPdfState.Ready(cached)
          onReady(cached)
        },
        onFailure = { err ->
          _pdfState.value =
            VisitDraftPdfState.Error(err.localizedMessage ?: "ساخت فایل PDF ناموفق بود.")
        },
      )
    }
  }

  fun loadSavedDraft(draft: DoctorVisitDraft) {
    _pdfState.value = VisitDraftPdfState.Idle
    _uiState.value =
      VisitDraftUiState.Ready(
        draftId = draft.id,
        titleFa = draft.titleFa,
        symptomContextFa = draft.symptomContextFa,
        timelineSummaryFa = draft.timelineSummaryFa,
        draftTextFa = draft.draftTextFa,
        parentNoteFa = draft.parentNoteFa,
        isSaved = true,
        isCloudSynced = draft.isSyncedCloud,
      )
  }

  fun resetToIdle() {
    _pdfState.value = VisitDraftPdfState.Idle
    _uiState.value = VisitDraftUiState.Idle
  }
}
